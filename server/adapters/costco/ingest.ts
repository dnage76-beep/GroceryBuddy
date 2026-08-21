// Costco ingest via Playwright (sameday.costco.com / Instacart).

import { createBrowser, primeStore, searchProducts, type CostcoProduct } from './client.js';
import { supabase } from '../../db/client.js';
import { createLogger } from '../../lib/log.js';
import { CANONICAL_ITEMS } from '../../lib/canonical-items.js';
import { persistProduct, type PersistInput } from '../../lib/persist-product.js';

const log = createLogger('costco-ingest');

interface IngestResult {
  productsIndexed: number;
  pricesWritten: number;
  errors: string[];
}

export async function ingestCostcoStore(opts: {
  storeId: string;
  zip: string;
  chain: string;
}): Promise<IngestResult> {
  const { storeId, zip, chain } = opts;

  const runStart = Date.now();
  const { data: runRow } = await supabase
    .from('scrape_runs')
    .insert({
      adapter: 'costco-playwright',
      store_id: storeId,
      status: 'running',
    })
    .select()
    .single();
  const runId = runRow?.id;

  const result: IngestResult = { productsIndexed: 0, pricesWritten: 0, errors: [] };

  log.info(`Costco ingest starting: storeId=${storeId}, zip=${zip}`);

  const { browser, context } = await createBrowser();
  try {
    await primeStore(context, zip);

    for (const canonical of CANONICAL_ITEMS) {
      try {
        const term = canonical.terms[0];
        const products = await searchProducts(context, term, 4);
        if (products.length === 0) continue;

        const filtered = products.filter((p) => isPlausibleGrocery(p, canonical));
        if (filtered.length === 0) continue;

        for (const cp of filtered) {
          const input: PersistInput = {
            productId: `costco-${cp.slug.slice(0, 64)}`,
            canonical,
            storeId,
            chain,
            name: cp.title,
            brand: cp.brand,
            rawSize: cp.size,
            price: cp.price ?? 0,
            salePrice: null,
            onSale: false,
            inStock: true,
            sourceUrl: cp.url,
            sourceAdapter: 'costco-playwright',
            imageUrl: cp.imageUrl,
            upc: null,
            confidence: 0.70,
          };
          const writeResult = await persistProduct(input);
          if (writeResult.ok) {
            result.productsIndexed += 1;
            result.pricesWritten += 1;
          } else if (writeResult.error) {
            result.errors.push(`${canonical.itemId}:${cp.slug}: ${writeResult.error}`);
          }
        }
        // Instacart can be touchy about rapid requests
        await sleep(1200);
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        log.error(`Error on ${canonical.itemId}`, msg);
        result.errors.push(`${canonical.itemId}: ${msg}`);
      }
    }
  } finally {
    await browser.close();
  }

  const duration = Date.now() - runStart;
  if (runId) {
    await supabase
      .from('scrape_runs')
      .update({
        finished_at: new Date().toISOString(),
        status: result.errors.length === 0 ? 'success' : 'error',
        items_found: result.productsIndexed,
        prices_updated: result.pricesWritten,
        error: result.errors.length > 0 ? result.errors.slice(0, 5).join('; ') : null,
        duration_ms: duration,
      })
      .eq('id', runId);
  }

  log.info(`Costco ingest complete: ${result.productsIndexed} products, ${result.pricesWritten} prices, ${result.errors.length} errors, ${duration}ms`);
  return result;
}

const NON_GROCERY_KEYWORDS = [
  'office', 'furniture', 'clothing', 'apparel', 'electronics',
  'tire', 'battery', 'vitamin', 'supplement', 'pharmacy',
  'cleaning', 'detergent', 'trash bag',
];

function isPlausibleGrocery(
  p: { title: string; size: string | null },
  canonical: { itemId: string; category: string }
): boolean {
  const title = p.title.toLowerCase();
  for (const bad of NON_GROCERY_KEYWORDS) {
    if (title.includes(bad)) return false;
  }

  const foodCategories = new Set(['dairy', 'meat', 'produce', 'bakery', 'pantry', 'beverages', 'snacks']);
  if (foodCategories.has(canonical.category)) {
    const hasUnit = /\b(\d+\s*(?:oz|fl\s*oz|lb|lbs|gal|ct|count|pk|pack|dozen|g|kg|ml|l)\b)/i.test(
      (p.size ?? '') + ' ' + title
    );
    if (!hasUnit) return false;
  }

  return true;
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}
