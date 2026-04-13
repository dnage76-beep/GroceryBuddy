// Target ingest pipeline.
//
// Walks through CANONICAL_ITEMS (shared with Kroger), searches Redsky for
// each term localized to a Target store, normalizes the result, and writes
// into the same products + product_store_prices tables. This keeps the
// downstream frontend happy with a single unified shape regardless of chain.

import { searchProducts, type TargetProduct } from './client.js';
import { supabase, type DbProduct, type DbProductStorePrice } from '../../db/client.js';
import { parseSize, calcUnitPrice } from '../../lib/unit-normalize.js';
import { createLogger } from '../../lib/log.js';
import { CANONICAL_ITEMS } from '../kroger/ingest.js';

const log = createLogger('target-ingest');

interface IngestResult {
  productsIndexed: number;
  pricesWritten: number;
  errors: string[];
}

export async function ingestTargetStore(opts: {
  storeId: string;       // our store id, e.g. 'target-palatine'
  targetStoreId: string; // Redsky store id, e.g. '753'
  chain: string;
}): Promise<IngestResult> {
  const { storeId, targetStoreId, chain } = opts;

  const runStart = Date.now();
  const { data: runRow } = await supabase
    .from('scrape_runs')
    .insert({
      adapter: 'target-redsky',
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

  log.info(`Target ingest starting: storeId=${storeId}, redsky=${targetStoreId}`);

  for (const canonical of CANONICAL_ITEMS) {
    try {
      const term = canonical.terms[0];
      const products = await searchProducts({
        term,
        storeId: targetStoreId,
        limit: 5,
      });

      if (products.length === 0) {
        continue;
      }

      // Filter obvious non-grocery matches. Target's search returns toys,
      // apparel, seasonal (Easter eggs, Halloween candy boxes) when the term
      // is ambiguous. Keep only items that look edible for food categories.
      const filtered = products.filter((p) => isPlausibleGrocery(p, canonical));
      if (filtered.length === 0) continue;

      for (const tp of filtered) {
        const writeResult = await persistProduct(tp, canonical, storeId, chain);
        if (writeResult.ok) {
          result.productsIndexed += 1;
          result.pricesWritten += 1;
        } else if (writeResult.error) {
          result.errors.push(`${canonical.itemId}:${tp.tcin}: ${writeResult.error}`);
        }
      }

      // Polite throttle - Redsky is fast but we don't want to look like a bot
      await sleep(400);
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

  log.info(`Target ingest complete: storeId=${storeId}, ${result.productsIndexed} products, ${result.pricesWritten} prices, ${result.errors.length} errors, ${duration}ms`);
  return result;
}

async function persistProduct(
  tp: TargetProduct,
  canonical: { itemId: string; category: string },
  storeId: string,
  chain: string
): Promise<{ ok: boolean; error?: string }> {
  if (tp.price == null) return { ok: false };

  const parsed = tp.netWeight ? parseSize(tp.netWeight) : null;
  const onSale = tp.onSale;
  const regular = tp.regPrice ?? tp.price;
  const promo = onSale ? tp.price : null;
  const effective = promo ?? regular;
  const unitPrice = parsed ? calcUnitPrice(effective, parsed) : null;

  const productId = `target-${tp.tcin}`;

  const dbProduct: DbProduct = {
    id: productId,
    item_id: canonical.itemId,
    name: tp.title,
    brand: tp.brand,
    size: parsed?.size ?? null,
    size_unit: parsed?.sizeUnit ?? null,
    display_size: parsed?.displaySize ?? tp.netWeight ?? null,
    upc: null,
    category: canonical.category,
    tags: extractTags(tp.title + ' ' + (tp.brand ?? '') + ' ' + tp.bullets.join(' ')),
    image_url: tp.imageUrl,
    source: 'target-redsky',
  };

  const { error: pErr } = await supabase
    .from('products')
    .upsert(dbProduct, { onConflict: 'id' });

  if (pErr) return { ok: false, error: pErr.message };

  const now = new Date();
  const expires = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const dbPrice: DbProductStorePrice = {
    product_id: productId,
    store_id: storeId,
    price: regular,
    sale_price: promo,
    on_sale: onSale,
    sale_ends_at: null,
    unit_price: unitPrice?.unitPrice ?? null,
    unit_price_label: unitPrice?.unitPriceLabel ?? null,
    in_stock: true,
    source_url: tp.productUrl,
    source_adapter: 'target-redsky',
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
    price: effective,
    on_sale: onSale,
  });

  await supabase.from('item_mappings').upsert({
    item_id: canonical.itemId,
    chain,
    product_id: productId,
    confidence: 0.85,
    is_default: false,
  }, { onConflict: 'item_id,chain,product_id' });

  return { ok: true };
}

// Target's search is very aggressive — "eggs" matches Easter decor, "butter"
// matches body butter, etc. For food/household canonical items, drop anything
// whose title contains obvious non-grocery keywords.
const NON_GROCERY_KEYWORDS = [
  'plastic', 'easter', 'halloween', 'decor', 'ornament', 'costume',
  'toy', 'figurine', 'plush', 'bath', 'lotion', 'body butter', 'shampoo',
  'candle', 'wreath', 'basket', 'wrapper', 'sticker', 'wall art',
  'fillable', 'craft', 'fabric', 'dish soap', 'pet', 'cat food', 'dog food',
];

// Very food-specific categories expect a visible unit (oz, lb, gal, ct, pk)
// in title or net weight; if none found, probably not actual grocery.
function isPlausibleGrocery(
  p: { title: string; netWeight: string | null },
  canonical: { itemId: string; category: string }
): boolean {
  const title = p.title.toLowerCase();

  for (const bad of NON_GROCERY_KEYWORDS) {
    if (title.includes(bad)) return false;
  }

  // For food categories, require a size/unit hint
  const foodCategories = new Set(['dairy', 'meat', 'produce', 'bakery', 'pantry', 'beverages', 'snacks']);
  if (foodCategories.has(canonical.category)) {
    const hasUnit = /\b(\d+\s*(?:oz|fl\s*oz|lb|lbs|gal|ct|count|pk|pack|dozen|g|kg|ml|l)\b)/i.test(
      (p.netWeight ?? '') + ' ' + title
    );
    if (!hasUnit) return false;
  }

  return true;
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
  if (t.includes('low fat') || t.includes('low-fat')) tags.push('low-fat');
  if (t.includes('whole grain')) tags.push('whole-grain');
  if (t.includes('non-gmo') || t.includes('non gmo')) tags.push('non-gmo');
  return tags;
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}
