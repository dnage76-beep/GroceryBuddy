// Shared product persistence logic.
//
// Every ingest adapter (Kroger, ALDI, WFM, Costco, H-E-B, BLS) writes
// products and prices through this module. Consolidates the duplicated
// upsert logic that was in each adapter's ingest.ts.

import { supabase, type DbProduct, type DbProductStorePrice } from '../db/client.js';
import { parseSize, calcUnitPrice } from './unit-normalize.js';

export interface PersistInput {
  productId: string;
  canonical: { itemId: string; category: string };
  storeId: string;
  chain: string;
  name: string;
  brand: string | null;
  rawSize: string | null;
  price: number;
  salePrice: number | null;
  onSale: boolean;
  inStock: boolean;
  sourceUrl: string | null;
  sourceAdapter: string;
  imageUrl: string | null;
  upc: string | null;
  confidence: number;
}

export async function persistProduct(input: PersistInput): Promise<{ ok: boolean; error?: string }> {
  if (input.price <= 0) return { ok: false };

  const parsed = input.rawSize ? parseSize(input.rawSize) : null;
  const effective = input.salePrice ?? input.price;
  const unitPrice = parsed ? calcUnitPrice(effective, parsed) : null;

  const dbProduct: DbProduct = {
    id: input.productId,
    item_id: input.canonical.itemId,
    name: input.name,
    brand: input.brand,
    size: parsed?.size ?? null,
    size_unit: parsed?.sizeUnit ?? null,
    display_size: parsed?.displaySize ?? input.rawSize,
    upc: input.upc,
    category: input.canonical.category,
    tags: extractTags(input.name + ' ' + (input.brand ?? '')),
    image_url: input.imageUrl,
    source: input.sourceAdapter,
  };

  const { error: pErr } = await supabase
    .from('products')
    .upsert(dbProduct, { onConflict: 'id' });
  if (pErr) return { ok: false, error: pErr.message };

  const now = new Date();
  const expires = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const dbPrice: DbProductStorePrice = {
    product_id: input.productId,
    store_id: input.storeId,
    price: input.price,
    sale_price: input.salePrice,
    on_sale: input.onSale,
    sale_ends_at: null,
    unit_price: unitPrice?.unitPrice ?? null,
    unit_price_label: unitPrice?.unitPriceLabel ?? null,
    in_stock: input.inStock,
    source_url: input.sourceUrl,
    source_adapter: input.sourceAdapter,
    fetched_at: now.toISOString(),
    expires_at: expires.toISOString(),
  };

  const { error: psErr } = await supabase
    .from('product_store_prices')
    .upsert(dbPrice, { onConflict: 'product_id,store_id' });
  if (psErr) return { ok: false, error: psErr.message };

  await supabase.from('price_history').insert({
    product_id: input.productId,
    store_id: input.storeId,
    price: effective,
    on_sale: input.onSale,
  });

  await supabase.from('item_mappings').upsert({
    item_id: input.canonical.itemId,
    chain: input.chain,
    product_id: input.productId,
    confidence: input.confidence,
    is_default: false,
  }, { onConflict: 'item_id,chain,product_id' });

  return { ok: true };
}

export function extractTags(text: string): string[] {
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
  if (t.includes('pasture raised') || t.includes('pasture-raised')) tags.push('pasture-raised');
  if (t.includes('kirkland')) tags.push('store-brand');
  return tags;
}
