// Whole Foods ingest via Playwright scraper.

import { createBrowser, primeStore, searchProducts, type WfmProduct } from './client.js';
import { supabase, type DbProduct, type DbProductStorePrice } from '../../db/client.js';
import { parseSize, calcUnitPrice } from '../../lib/unit-normalize.js';
import { createLogger } from '../../lib/log.js';
import { CANONICAL_ITEMS } from '../kroger/ingest.js';

const log = createLogger('wholefoods-ingest');

interface IngestResult {
  productsIndexed: number;
  pricesWritten: number;
  errors: string[];
}

export async function ingestWholeFoodsStore(opts: {
  storeId: string;
  storeSlug: string;  // WFM URL slug, e.g. "schaumburg"
  chain: string;
}): Promise<IngestResult> {
  const { storeId, storeSlug, chain } = opts;

  const runStart = Date.now();
  const { data: runRow } = await supabase
    .from('scrape_runs')
    .insert({
      adapter: 'wholefoods-playwright',
      store_id: storeId,
      status: 'running',
    })
    .select()
    .single();
  const runId = runRow?.id;

  const result: IngestResult = { productsIndexed: 0, pricesWritten: 0, errors: [] };

  log.info(`Whole Foods ingest starting: storeId=${storeId}, slug=${storeSlug}`);

  const { browser, context } = await createBrowser();
  try {
    await primeStore(context, storeSlug);

    for (const canonical of CANONICAL_ITEMS) {
      try {
        const term = canonical.terms[0];
        const products = await searchProducts(context, term, 4);
        if (products.length === 0) continue;

        for (const wp of products) {
          const writeResult = await persistProduct(wp, canonical, storeId, chain);
          if (writeResult.ok) {
            result.productsIndexed += 1;
            result.pricesWritten += 1;
          } else if (writeResult.error) {
            result.errors.push(`${canonical.itemId}:${wp.slug}: ${writeResult.error}`);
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

  log.info(`Whole Foods ingest complete: ${result.productsIndexed} products, ${result.pricesWritten} prices, ${result.errors.length} errors, ${duration}ms`);
  return result;
}

async function persistProduct(
  wp: WfmProduct,
  canonical: { itemId: string; category: string },
  storeId: string,
  chain: string
): Promise<{ ok: boolean; error?: string }> {
  if (wp.price == null) return { ok: false };

  const parsed = wp.size ? parseSize(wp.size) : null;
  const unitPrice = parsed ? calcUnitPrice(wp.price, parsed) : null;

  const productId = `wfm-${wp.slug.slice(0, 64)}`;

  const dbProduct: DbProduct = {
    id: productId,
    item_id: canonical.itemId,
    name: wp.title,
    brand: wp.brand,
    size: parsed?.size ?? null,
    size_unit: parsed?.sizeUnit ?? null,
    display_size: parsed?.displaySize ?? wp.size,
    upc: null,
    category: canonical.category,
    tags: extractTags(wp.title + ' ' + (wp.brand ?? '')),
    image_url: wp.imageUrl,
    source: 'wholefoods-playwright',
  };

  const { error: pErr } = await supabase.from('products').upsert(dbProduct, { onConflict: 'id' });
  if (pErr) return { ok: false, error: pErr.message };

  const now = new Date();
  const expires = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const dbPrice: DbProductStorePrice = {
    product_id: productId,
    store_id: storeId,
    price: wp.price,
    sale_price: null,
    on_sale: false,
    sale_ends_at: null,
    unit_price: unitPrice?.unitPrice ?? null,
    unit_price_label: unitPrice?.unitPriceLabel ?? null,
    in_stock: true,
    source_url: wp.url,
    source_adapter: 'wholefoods-playwright',
    fetched_at: now.toISOString(),
    expires_at: expires.toISOString(),
  };

  const { error: psErr } = await supabase
    .from('product_store_prices')
    .upsert(dbPrice, { onConflict: 'product_id,store_id' });
  if (psErr) return { ok: false, error: psErr.message };

  await supabase.from('price_history').insert({
    product_id: productId,
    store_id: storeId,
    price: wp.price,
    on_sale: false,
  });

  await supabase.from('item_mappings').upsert({
    item_id: canonical.itemId,
    chain,
    product_id: productId,
    confidence: 0.75,
    is_default: false,
  }, { onConflict: 'item_id,chain,product_id' });

  return { ok: true };
}

function extractTags(text: string): string[] {
  const tags: string[] = [];
  const t = text.toLowerCase();
  if (t.includes('organic')) tags.push('organic');
  if (t.includes('lactose')) tags.push('lactose-free');
  if (t.includes('gluten free') || t.includes('gluten-free')) tags.push('gluten-free');
  if (t.includes('grass fed') || t.includes('grass-fed')) tags.push('grass-fed');
  if (t.includes('free range') || t.includes('free-range')) tags.push('free-range');
  if (t.includes('cage free') || t.includes('cage-free')) tags.push('cage-free');
  if (t.includes('non-gmo') || t.includes('non gmo')) tags.push('non-gmo');
  if (t.includes('pasture raised') || t.includes('pasture-raised')) tags.push('pasture-raised');
  return tags;
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}
