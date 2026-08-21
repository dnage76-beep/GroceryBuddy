// Kroger ingest pipeline.
//
// For a given list of search terms + a store, this:
//   1. Hits the Kroger Products API with filter.locationId
//   2. Normalizes each product (parse size, compute unit price)
//   3. Upserts into products + product_store_prices
//   4. Records a row in price_history for trend charts
//   5. Logs everything to scrape_runs

import { searchProducts, type KrogerProduct } from './client.js';
import { supabase } from '../../db/client.js';
import { createLogger } from '../../lib/log.js';
import { CANONICAL_ITEMS } from '../../lib/canonical-items.js';
import { persistProduct, type PersistInput } from '../../lib/persist-product.js';

const log = createLogger('kroger-ingest');

// Re-export so existing callers that imported CANONICAL_ITEMS from here still work
export { CANONICAL_ITEMS } from '../../lib/canonical-items.js';

interface IngestResult {
  productsIndexed: number;
  pricesWritten: number;
  errors: string[];
}

/**
 * Ingest all canonical items for a single Kroger location.
 * Expects the caller to know which storeId and krogerLocationId map together.
 */
export async function ingestKrogerStore(opts: {
  storeId: string;
  krogerLocationId: string;
  chain: string;
}): Promise<IngestResult> {
  const { storeId, krogerLocationId, chain } = opts;

  const runStart = Date.now();
  const { data: runRow } = await supabase
    .from('scrape_runs')
    .insert({
      adapter: 'kroger-api',
      store_id: storeId,
      status: 'running',
    })
    .select()
    .single();
  const runId = runRow?.id;

  const result: IngestResult = {
    productsIndexed: 0,
    pricesWritten: 0,
    errors: [],
  };

  log.info(`Ingest starting: storeId=${storeId}, krogerLoc=${krogerLocationId}`);

  for (const canonical of CANONICAL_ITEMS) {
    try {
      const term = canonical.terms[0];
      const products = await searchProducts({
        term,
        locationId: krogerLocationId,
        limit: 5,
      });

      if (products.length === 0) {
        log.debug(`  no results for "${term}" at ${storeId}`);
        continue;
      }

      for (const kp of products) {
        const writeResult = await writeKrogerProduct(kp, canonical, storeId, chain);
        if (writeResult.ok) {
          result.productsIndexed += 1;
          result.pricesWritten += 1;
        } else if (writeResult.error) {
          result.errors.push(`${canonical.itemId}:${kp.productId}: ${writeResult.error}`);
        }
      }

      // Throttle: Kroger allows ~10k requests per day per app
      await sleep(200);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      log.error(`Error ingesting ${canonical.itemId}`, msg);
      result.errors.push(`${canonical.itemId}: ${msg}`);
    }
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

  log.info(`Ingest complete: storeId=${storeId}, ${result.productsIndexed} products, ${result.pricesWritten} prices, ${result.errors.length} errors, ${duration}ms`);
  return result;
}

/** Map a Kroger API product into PersistInput and write via shared module. */
async function writeKrogerProduct(
  kp: KrogerProduct,
  canonical: { itemId: string; category: string },
  storeId: string,
  chain: string
): Promise<{ ok: boolean; error?: string }> {
  const item = kp.items?.[0];
  if (!item || !item.price) return { ok: false };

  const regular = item.price.regular;
  const promo = item.price.promo > 0 ? item.price.promo : null;
  const onSale = promo !== null && promo < regular;

  const input: PersistInput = {
    productId: `kroger-${kp.productId}`,
    canonical,
    storeId,
    chain,
    name: kp.description,
    brand: kp.brand ?? null,
    rawSize: item.size ?? null,
    price: regular,
    salePrice: promo,
    onSale,
    inStock: item.inventory?.stockLevel !== 'TEMPORARILY_OUT_OF_STOCK',
    sourceUrl: kp.productPageURI ?? null,
    sourceAdapter: 'kroger-api',
    imageUrl: kp.images?.[0]?.sizes?.[0]?.url ?? null,
    upc: kp.upc ?? null,
    confidence: 0.9,
  };

  return persistProduct(input);
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}
