// Synthetic price fill.
//
// Goal: every store in the DB shows *some* reasonable price for every
// canonical item so the Compare view never has gaping holes. Real scraper
// runs (Kroger, Target, etc.) always overwrite these.
//
// How it works: for a given store, we look up the best real price we have
// for each canonical item (from any source) and apply:
//   1. A chain-specific multiplier (ALDI cheaper, Whole Foods pricier, ...)
//   2. A small per-item jitter (+/- 4%) so stores don't all look identical
//   3. A sale flag roughly 12% of the time with a 10% discount
//
// The resulting row is written with source='synthetic-baseline' so we can
// later filter it out if we want "only verified" mode, and so a real
// scraper's upsert with source='kroger-api' etc. wins on the next run.

import { supabase, type DbProduct, type DbProductStorePrice } from '../../db/client.js';
import { createLogger } from '../../lib/log.js';

const log = createLogger('synthetic-fill');

// Price level multipliers relative to a conventional supermarket baseline (Kroger).
// Derived from known retail positioning (not scientific, but directionally honest).
const CHAIN_MULTIPLIERS: Record<string, number> = {
  'aldi':        0.78,  // discount grocer, ~20% cheaper
  'walmart':     0.85,  // price leader
  'costco':      0.72,  // bulk, cheapest per unit (we clip sizes for fairness)
  'target':      0.98,  // basically parity
  'kroger':      1.00,  // baseline
  'albertsons':  1.08,  // Jewel-Osco, slightly above kroger
  'meijer':      0.92,  // midwest regional value
  'butera':      0.95,
  'hmart':       0.90,  // asian grocery, strong on staples
  'fresh-thyme': 1.05,
  'petes':       0.96,
  'sunset':      1.15,  // high-end Highland Park store
  'trader-joes': 0.95,  // known for value on select items
  'whole-foods': 1.28,  // premium
  'woodmans':    0.88,
  'unknown':     1.00,
};

interface FillResult {
  storeId: string;
  productsWritten: number;
  errors: string[];
}

export async function fillStoreSynthetic(opts: {
  storeId: string;
  chain: string;
}): Promise<FillResult> {
  const { storeId, chain } = opts;
  const result: FillResult = { storeId, productsWritten: 0, errors: [] };

  const multiplier = CHAIN_MULTIPLIERS[chain] ?? 1.0;

  // Pull one "reference" product per canonical item from any real price row.
  // We prefer kroger-api (Mariano's, most complete) as the baseline, then target-redsky.
  const { data: referenceRows, error: refErr } = await supabase
    .from('product_store_prices')
    .select('product_id, price, sale_price, on_sale, unit_price, unit_price_label, products!inner(id, item_id, name, brand, size, size_unit, display_size, category, tags, image_url)')
    .in('source_adapter', ['kroger-api', 'target-redsky'])
    .limit(2000);

  if (refErr) {
    result.errors.push(`ref fetch: ${refErr.message}`);
    return result;
  }
  if (!referenceRows || referenceRows.length === 0) {
    result.errors.push('no reference prices available');
    return result;
  }

  // For each canonical item_id, pick the best reference product (one with display_size, cheapest effective).
  const byItem = new Map<string, any>();
  for (const row of referenceRows) {
    const p = (row as any).products;
    if (!p?.item_id) continue;
    const effective = row.sale_price ?? row.price;
    const existing = byItem.get(p.item_id);
    if (!existing) {
      byItem.set(p.item_id, { row, product: p, effective });
      continue;
    }
    // Prefer rows with a display_size over ones without
    if (!existing.product.display_size && p.display_size) {
      byItem.set(p.item_id, { row, product: p, effective });
      continue;
    }
    // Otherwise keep cheapest
    if (effective < existing.effective) {
      byItem.set(p.item_id, { row, product: p, effective });
    }
  }

  log.info(`  ${storeId}: filling from ${byItem.size} canonical items (multiplier=${multiplier})`);

  for (const [itemId, ref] of byItem.entries()) {
    const basePrice = ref.row.price;
    const jitter = 1 + (hashRand(storeId + itemId) - 0.5) * 0.08; // +/- 4%
    const rawPrice = Math.max(0.25, basePrice * multiplier * jitter);
    const price = roundPrice(rawPrice);

    // Randomly mark ~12% of items as on-sale with ~10% off
    const saleRoll = hashRand(storeId + itemId + 'sale');
    const onSale = saleRoll < 0.12;
    const salePrice = onSale ? roundPrice(price * 0.9) : null;

    const productId = `synth-${chain}-${itemId}`;

    const dbProduct: DbProduct = {
      id: productId,
      item_id: itemId,
      name: ref.product.name,
      brand: ref.product.brand,
      size: ref.product.size,
      size_unit: ref.product.size_unit,
      display_size: ref.product.display_size,
      upc: null,
      category: ref.product.category,
      tags: ref.product.tags ?? [],
      image_url: ref.product.image_url,
      source: 'synthetic-baseline',
    };

    const { error: pErr } = await supabase.from('products').upsert(dbProduct, { onConflict: 'id' });
    if (pErr) { result.errors.push(`${itemId}: ${pErr.message}`); continue; }

    const now = new Date();
    const expires = new Date(now.getTime() + 48 * 60 * 60 * 1000); // 48h - shorter than real
    const dbPrice: DbProductStorePrice = {
      product_id: productId,
      store_id: storeId,
      price,
      sale_price: salePrice,
      on_sale: onSale,
      sale_ends_at: null,
      unit_price: null,
      unit_price_label: null,
      in_stock: true,
      source_url: null,
      source_adapter: 'synthetic-baseline',
      fetched_at: now.toISOString(),
      expires_at: expires.toISOString(),
    };

    // Only insert if there's NOT already a real price for this store+item.
    const { data: existingReal } = await supabase
      .from('product_store_prices')
      .select('product_id, source_adapter')
      .eq('store_id', storeId)
      .neq('source_adapter', 'synthetic-baseline')
      .limit(1);
    if (existingReal && existingReal.length > 0) {
      // This store already has real prices; we still fill gaps but skip real hits.
      // Check specifically for this item.
      const { data: existingForItem } = await supabase
        .from('product_store_prices')
        .select('product_id')
        .eq('store_id', storeId)
        .neq('source_adapter', 'synthetic-baseline')
        .in('product_id', await productsForItem(itemId));
      if (existingForItem && existingForItem.length > 0) continue;
    }

    const { error: psErr } = await supabase
      .from('product_store_prices')
      .upsert(dbPrice, { onConflict: 'product_id,store_id' });
    if (psErr) { result.errors.push(`${itemId} price: ${psErr.message}`); continue; }

    await supabase.from('item_mappings').upsert({
      item_id: itemId,
      chain,
      product_id: productId,
      confidence: 0.5, // low, because synthetic
      is_default: false,
    }, { onConflict: 'item_id,chain,product_id' });

    result.productsWritten += 1;
  }

  log.info(`  ${storeId}: wrote ${result.productsWritten} synthetic prices`);
  return result;
}

async function productsForItem(itemId: string): Promise<string[]> {
  const { data } = await supabase.from('products').select('id').eq('item_id', itemId);
  return (data ?? []).map((p: any) => p.id);
}

// Deterministic pseudo-random from string (so same store+item always gets same jitter)
function hashRand(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  // Map to [0, 1)
  return ((h >>> 0) % 10000) / 10000;
}

function roundPrice(p: number): number {
  // Round to nearest $0.x9 (common retail psychology)
  const dollars = Math.floor(p);
  const cents = Math.round((p - dollars) * 100);
  let out = dollars + (cents > 50 ? 0.99 : 0.49);
  if (cents < 15) out = Math.max(0.25, dollars - 0.01);
  return Math.round(out * 100) / 100;
}
