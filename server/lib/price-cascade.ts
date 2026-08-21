// Price cascade: merge prices from all tiers for a given ZIP code.
//
// Priority order:
//   1. kroger-api        (real store prices, highest confidence)
//   2. aldi-playwright   (real store prices, scraped)
//      wfm-playwright    (real store prices, scraped)
//      heb-playwright    (real store prices, scraped)
//      costco-playwright (real store prices, scraped)
//   3. bls-average       (metro area monthly averages, government data)
//   4. synthetic-baseline (estimated from chain multipliers)

import { supabase } from '../db/client.js';
import { CANONICAL_ITEMS } from './canonical-items.js';
import { zipToAreaCode } from '../adapters/bls/area-codes.js';
import { createLogger } from './log.js';

const log = createLogger('price-cascade');

const SOURCE_PRIORITY: Record<string, number> = {
  'kroger-api': 1,
  'aldi-playwright': 2,
  'wholefoods-playwright': 2,
  'heb-playwright': 2,
  'costco-playwright': 2,
  'bls-average': 3,
  'synthetic-baseline': 4,
};

export interface CascadedPrice {
  itemId: string;
  category: string;
  productId: string;
  productName: string;
  brand: string | null;
  displaySize: string | null;
  storeId: string;
  storeName: string;
  price: number;
  salePrice: number | null;
  onSale: boolean;
  unitPrice: number | null;
  unitPriceLabel: string | null;
  sourceAdapter: string;
  sourcePriority: number;
  fetchedAt: string;
}

export interface CascadeResult {
  zip: string;
  items: Record<string, CascadedPrice[]>; // itemId -> prices sorted by priority then price
  coverage: { total: number; covered: number; percentage: number };
}

/**
 * Get cascaded prices for all canonical items at a given ZIP.
 * Queries all stores in the DB that serve this ZIP area, then
 * returns the best available price(s) per item.
 */
export async function getCascadedPrices(zip: string): Promise<CascadeResult> {
  const blsStoreId = `bls-${zipToAreaCode(zip)}`;

  // Find all stores relevant to this ZIP (exact match + BLS virtual store)
  const { data: stores } = await supabase
    .from('stores')
    .select('id, name, chain, zip')
    .or(`zip.eq.${zip},id.eq.${blsStoreId}`);

  const storeIds = (stores ?? []).map((s) => s.id);
  const storeMap = new Map((stores ?? []).map((s) => [s.id, s]));

  if (storeIds.length === 0) {
    log.warn(`No stores found for ZIP ${zip}`);
    return { zip, items: {}, coverage: { total: CANONICAL_ITEMS.length, covered: 0, percentage: 0 } };
  }

  // Fetch all current prices for these stores
  const { data: prices } = await supabase
    .from('product_store_prices')
    .select(`
      product_id,
      store_id,
      price,
      sale_price,
      on_sale,
      unit_price,
      unit_price_label,
      source_adapter,
      fetched_at,
      expires_at
    `)
    .in('store_id', storeIds)
    .gte('expires_at', new Date().toISOString());

  if (!prices || prices.length === 0) {
    log.warn(`No unexpired prices for ZIP ${zip}`);
    return { zip, items: {}, coverage: { total: CANONICAL_ITEMS.length, covered: 0, percentage: 0 } };
  }

  // Fetch product details for all matched prices
  const productIds = [...new Set(prices.map((p) => p.product_id))];
  const { data: products } = await supabase
    .from('products')
    .select('id, item_id, name, brand, display_size')
    .in('id', productIds);

  const productMap = new Map((products ?? []).map((p) => [p.id, p]));

  // Build cascaded results per canonical item
  const items: Record<string, CascadedPrice[]> = {};
  let covered = 0;

  for (const canonical of CANONICAL_ITEMS) {
    const itemPrices: CascadedPrice[] = [];

    for (const price of prices) {
      const product = productMap.get(price.product_id);
      if (!product || product.item_id !== canonical.itemId) continue;

      const store = storeMap.get(price.store_id);
      const priority = SOURCE_PRIORITY[price.source_adapter] ?? 5;

      itemPrices.push({
        itemId: canonical.itemId,
        category: canonical.category,
        productId: price.product_id,
        productName: product.name,
        brand: product.brand,
        displaySize: product.display_size,
        storeId: price.store_id,
        storeName: store?.name ?? price.store_id,
        price: price.price,
        salePrice: price.sale_price,
        onSale: price.on_sale,
        unitPrice: price.unit_price,
        unitPriceLabel: price.unit_price_label,
        sourceAdapter: price.source_adapter,
        sourcePriority: priority,
        fetchedAt: price.fetched_at,
      });
    }

    // Sort by source priority (lower = better), then by effective price
    itemPrices.sort((a, b) => {
      if (a.sourcePriority !== b.sourcePriority) return a.sourcePriority - b.sourcePriority;
      const aEff = a.onSale && a.salePrice ? a.salePrice : a.price;
      const bEff = b.onSale && b.salePrice ? b.salePrice : b.price;
      return aEff - bEff;
    });

    items[canonical.itemId] = itemPrices;
    if (itemPrices.length > 0) covered++;
  }

  return {
    zip,
    items,
    coverage: {
      total: CANONICAL_ITEMS.length,
      covered,
      percentage: Math.round((covered / CANONICAL_ITEMS.length) * 100),
    },
  };
}
