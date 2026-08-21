// ALDI ingest via Playwright scraper.

import { createBrowser, primeStore, searchProducts, type AldiProduct } from './client.js';
import { supabase } from '../../db/client.js';
import { createLogger } from '../../lib/log.js';
import { CANONICAL_ITEMS } from '../../lib/canonical-items.js';
import { persistProduct, type PersistInput } from '../../lib/persist-product.js';

const log = createLogger('aldi-ingest');

interface IngestResult {
  productsIndexed: number;
  pricesWritten: number;
  errors: string[];
}

export async function ingestAldiStore(opts: {
  storeId: string;
  zip: string;
  chain: string;
}): Promise<IngestResult> {
  const { storeId, zip, chain } = opts;

  const runStart = Date.now();
  const { data: runRow } = await supabase
    .from('scrape_runs')
    .insert({
      adapter: 'aldi-playwright',
      store_id: storeId,
      status: 'running',
    })
    .select()
    .single();
  const runId = runRow?.id;

  const result: IngestResult = { productsIndexed: 0, pricesWritten: 0, errors: [] };

  log.info(`ALDI ingest starting: storeId=${storeId}, zip=${zip}`);

  const { browser, context } = await createBrowser();
  try {
    await primeStore(context, zip);

    for (const canonical of CANONICAL_ITEMS) {
      try {
        const term = canonical.terms[0];
        const products = await searchProducts(context, term, 4);
        if (products.length === 0) continue;

        for (const ap of products) {
          const input: PersistInput = {
            productId: `aldi-${ap.slug.slice(0, 64)}`,
            canonical,
            storeId,
            chain,
            name: ap.title,
            brand: ap.brand,
            rawSize: ap.size,
            price: ap.price ?? 0,
            salePrice: null,
            onSale: false,
            inStock: true,
            sourceUrl: ap.url,
            sourceAdapter: 'aldi-playwright',
            imageUrl: ap.imageUrl,
            upc: null,
            confidence: 0.75,
          };
          const writeResult = await persistProduct(input);
          if (writeResult.ok) {
            result.productsIndexed += 1;
            result.pricesWritten += 1;
          } else if (writeResult.error) {
            result.errors.push(`${canonical.itemId}:${ap.slug}: ${writeResult.error}`);
          }
        }
        await sleep(800);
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

  log.info(`ALDI ingest complete: ${result.productsIndexed} products, ${result.pricesWritten} prices, ${result.errors.length} errors, ${duration}ms`);
  return result;
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}
