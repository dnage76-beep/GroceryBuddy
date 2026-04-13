import { create } from 'zustand';
import type { PriceEntry, Deal, ProductPrice } from '../types';
import { mockPrices, productPrices } from '../data/mockPrices';
import { mockDeals } from '../data/mockDeals';
import { productVariants } from '../data/productCatalog';
import { fetchItemBest, fetchItemPrices, liveEnabled, type LivePrice } from '../lib/api';

// Map variantId -> parent canonical itemId so variant lookups can fall back to
// live prices fetched for the generic item.
const variantToItemId = new Map<string, string>(
  productVariants.map((v) => [v.id, v.itemId])
);

type CompareView = 'by-item' | 'by-store';

interface PriceState {
  prices: PriceEntry[];
  variantPrices: ProductPrice[];
  deals: Deal[];
  compareView: CompareView;
  liveItemsHydrated: Set<string>;
  setCompareView: (view: CompareView) => void;
  getPricesForItem: (itemId: string) => PriceEntry[];
  getPricesForStore: (storeId: string) => PriceEntry[];
  getCheapestStore: (itemId: string) => PriceEntry | null;
  getCartTotal: (storeId: string, itemIds: string[]) => number;
  getVariantPrices: (variantId: string) => ProductPrice[];
  getVariantPriceAtStore: (variantId: string, storeId: string) => ProductPrice | null;
  getBestVariantPrice: (variantId: string, storeIds?: string[]) => ProductPrice | null;
  hydrateLiveItem: (itemId: string) => Promise<void>;
}

// Overlay live prices onto a variant's mock price list. For any store that has
// a hydrated live price for the canonical parent item (Mariano's), replace the
// mock entry with a synthesized ProductPrice keyed to this variantId. Non-Kroger
// stores keep their mock prices.
function overlayLive(
  getState: () => PriceState,
  variantId: string,
  base: ProductPrice[]
): ProductPrice[] {
  if (!liveEnabled) return base;
  const canonicalId = variantToItemId.get(variantId);
  if (!canonicalId) return base;
  const state = getState();
  if (!state.liveItemsHydrated.has(canonicalId)) {
    void state.hydrateLiveItem(canonicalId);
    return base;
  }
  const liveEntries = state.prices.filter(
    (p) => p.itemId === canonicalId && p.storeId.startsWith('marianos-')
  );
  if (liveEntries.length === 0) return base;
  let out = base;
  for (const le of liveEntries) {
    const synth: ProductPrice = {
      variantId,
      storeId: le.storeId,
      price: le.price,
      unitPrice: 0,
      unitPriceLabel: '',
      onSale: le.onSale,
      salePrice: le.salePrice,
      saleEnds: le.saleEnds,
    };
    out = out.filter((p) => p.storeId !== le.storeId).concat(synth);
  }
  return out;
}

// Convert a live price row into a PriceEntry for the "by itemId" legacy store.
// When multiple products map to the same itemId at the same store, we pick the
// lowest effective price so the user sees the best deal.
function liveToEntries(itemId: string, live: LivePrice[]): PriceEntry[] {
  const byStore = new Map<string, LivePrice>();
  for (const p of live) {
    const eff = p.on_sale && p.sale_price != null ? p.sale_price : p.price;
    const cur = byStore.get(p.store_id);
    if (!cur) {
      byStore.set(p.store_id, p);
      continue;
    }
    const curEff = cur.on_sale && cur.sale_price != null ? cur.sale_price : cur.price;
    if (eff < curEff) byStore.set(p.store_id, p);
  }
  return Array.from(byStore.values()).map((p) => ({
    itemId,
    storeId: p.store_id,
    price: p.price,
    unit: p.product?.display_size ?? 'each',
    onSale: p.on_sale,
    salePrice: p.sale_price ?? undefined,
  }));
}

export const usePriceStore = create<PriceState>()((set, get) => ({
  prices: mockPrices,
  variantPrices: productPrices,
  deals: mockDeals,
  compareView: 'by-item',
  liveItemsHydrated: new Set<string>(),

  setCompareView: (view) => set({ compareView: view }),

  getPricesForItem: (itemId) => {
    // Kick off a background hydration the first time this itemId is asked for.
    if (liveEnabled && !get().liveItemsHydrated.has(itemId)) {
      void get().hydrateLiveItem(itemId);
    }
    return get().prices.filter((p) => p.itemId === itemId);
  },

  getPricesForStore: (storeId) =>
    get().prices.filter((p) => p.storeId === storeId),

  getCheapestStore: (itemId) => {
    const prices = get().getPricesForItem(itemId);
    if (prices.length === 0) return null;
    return prices.reduce((min, p) => {
      const effectivePrice = p.onSale && p.salePrice ? p.salePrice : p.price;
      const minEffective = min.onSale && min.salePrice ? min.salePrice : min.price;
      return effectivePrice < minEffective ? p : min;
    });
  },

  getCartTotal: (storeId, itemIds) => {
    const prices = get().prices;
    return itemIds.reduce((total, itemId) => {
      const entry = prices.find((p) => p.itemId === itemId && p.storeId === storeId);
      if (!entry) return total;
      const price = entry.onSale && entry.salePrice ? entry.salePrice : entry.price;
      return total + price;
    }, 0);
  },

  getVariantPrices: (variantId) => {
    const base = get().variantPrices.filter((p) => p.variantId === variantId);
    return overlayLive(get, variantId, base);
  },

  getVariantPriceAtStore: (variantId, storeId) => {
    const overlay = overlayLive(get, variantId, get().variantPrices.filter((p) => p.variantId === variantId));
    return overlay.find((p) => p.storeId === storeId) ?? null;
  },

  getBestVariantPrice: (variantId, storeIds) => {
    let prices = overlayLive(get, variantId, get().variantPrices.filter((p) => p.variantId === variantId));
    if (storeIds && storeIds.length > 0) {
      prices = prices.filter((p) => storeIds.includes(p.storeId));
    }
    if (prices.length === 0) return null;
    return prices.reduce((best, p) => {
      const eff = p.onSale && p.salePrice != null ? p.salePrice : p.price;
      const bestEff = best.onSale && best.salePrice != null ? best.salePrice : best.price;
      return eff < bestEff ? p : best;
    });
  },

  hydrateLiveItem: async (itemId) => {
    if (!liveEnabled) return;
    if (get().liveItemsHydrated.has(itemId)) return;
    // Mark optimistically so we don't double-fire
    set((s) => ({ liveItemsHydrated: new Set(s.liveItemsHydrated).add(itemId) }));

    const [all, best] = await Promise.all([
      fetchItemPrices(itemId),
      fetchItemBest(itemId),
    ]);
    const source = all ?? best;
    if (!source || source.length === 0) return;

    const liveEntries = liveToEntries(itemId, source);
    if (liveEntries.length === 0) return;

    // Synthesize variantPrice rows: for every known variant that maps to this
    // canonical item, create ProductPrice rows for each live store so components
    // reading `variantPrices` directly (priceCompare.ts) can see them.
    const matchingVariants = productVariants.filter((v) => v.itemId === itemId);
    const synthVariantPrices: ProductPrice[] = [];
    for (const v of matchingVariants) {
      for (const le of liveEntries) {
        synthVariantPrices.push({
          variantId: v.id,
          storeId: le.storeId,
          price: le.price,
          unitPrice: 0,
          unitPriceLabel: '',
          onSale: le.onSale,
          salePrice: le.salePrice,
          saleEnds: le.saleEnds,
        });
      }
    }

    set((s) => {
      const liveStoreIds = new Set(liveEntries.map((e) => e.storeId));
      // Drop any legacy entry for this item+store, then append live ones
      const filteredPrices = s.prices.filter(
        (p) => !(p.itemId === itemId && liveStoreIds.has(p.storeId))
      );
      // For variantPrices: drop any existing entries for our variants at these stores,
      // then append synthesized ones
      const variantIdsForItem = new Set(matchingVariants.map((v) => v.id));
      const filteredVariantPrices = s.variantPrices.filter(
        (vp) => !(variantIdsForItem.has(vp.variantId) && liveStoreIds.has(vp.storeId))
      );
      return {
        prices: [...filteredPrices, ...liveEntries],
        variantPrices: [...filteredVariantPrices, ...synthVariantPrices],
      };
    });
  },
}));
