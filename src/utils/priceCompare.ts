import type { GroceryItem, PriceEntry, ProductPrice, Store } from '../types';
import { mockItems } from '../data/mockItems';
import { productPrices as defaultProductPrices } from '../data/mockPrices';

export interface StoreCartTotal {
  store: Store;
  total: number;
  itemCount: number;
  unavailableCount: number;
  items: {
    item: GroceryItem;
    price: number | null;
    onSale: boolean;
    salePrice?: number;
    unitPriceLabel?: string;
    brand?: string;
  }[];
}

export interface ItemPriceComparison {
  item: GroceryItem;
  prices: {
    store: Store;
    price: number;
    onSale: boolean;
    salePrice?: number;
    unitPriceLabel?: string;
    isCheapest: boolean;
  }[];
  cheapestStoreId: string;
  cheapestPrice: number;
  mostExpensivePrice: number;
  savings: number;
}

export interface SmartSplitResult {
  singleBest: StoreCartTotal;
  splitStores: {
    store: Store;
    items: { item: GroceryItem; price: number }[];
    subtotal: number;
  }[];
  splitTotal: number;
  savings: number;
}

function findMockId(item: GroceryItem): string | null {
  const lower = item.name.toLowerCase();
  const mock = mockItems.find(
    (m) =>
      m.name.toLowerCase() === lower ||
      lower.includes(m.name.toLowerCase().split('(')[0].trim().toLowerCase())
  );
  return mock?.id ?? null;
}

function effectivePrice(entry: PriceEntry): number {
  return entry.onSale && entry.salePrice ? entry.salePrice : entry.price;
}

function effectiveProductPrice(entry: ProductPrice): number {
  return entry.onSale && entry.salePrice != null ? entry.salePrice : entry.price;
}

function getVariantPriceAtStore(
  variantPrices: ProductPrice[],
  variantId: string,
  storeId: string
): ProductPrice | undefined {
  return variantPrices.find((p) => p.variantId === variantId && p.storeId === storeId);
}

export function getStoreCartTotals(
  groceryItems: GroceryItem[],
  prices: PriceEntry[],
  stores: Store[],
  variantPrices: ProductPrice[] = defaultProductPrices
): StoreCartTotal[] {
  return stores
    .map((store) => {
      const items = groceryItems.map((item) => {
        // Try variant-specific pricing first
        if (item.variantId) {
          const vp = getVariantPriceAtStore(variantPrices, item.variantId, store.id);
          if (vp) {
            const price = effectiveProductPrice(vp) * item.quantity;
            return {
              item,
              price,
              onSale: vp.onSale,
              salePrice: vp.salePrice != null ? vp.salePrice * item.quantity : undefined,
              unitPriceLabel: vp.unitPriceLabel,
              brand: item.brand,
            };
          }
        }

        // Fall back to generic item pricing
        const mockId = findMockId(item);
        if (!mockId) return { item, price: null, onSale: false };

        const entry = prices.find(
          (p) => p.itemId === mockId && p.storeId === store.id
        );
        if (!entry) return { item, price: null, onSale: false };

        return {
          item,
          price: effectivePrice(entry) * item.quantity,
          onSale: entry.onSale,
          salePrice: entry.salePrice ? entry.salePrice * item.quantity : undefined,
        };
      });

      const available = items.filter((i) => i.price !== null);
      const total = available.reduce((sum, i) => sum + (i.price ?? 0), 0);

      return {
        store,
        total,
        itemCount: available.length,
        unavailableCount: items.length - available.length,
        items,
      };
    })
    .sort((a, b) => a.total - b.total);
}

export function getItemPriceComparisons(
  groceryItems: GroceryItem[],
  prices: PriceEntry[],
  stores: Store[],
  variantPrices: ProductPrice[] = defaultProductPrices
): ItemPriceComparison[] {
  return groceryItems.map((item) => {
    const storePrices = stores
      .map((store) => {
        // Try variant-specific pricing first
        if (item.variantId) {
          const vp = getVariantPriceAtStore(variantPrices, item.variantId, store.id);
          if (vp) {
            return {
              store,
              price: effectiveProductPrice(vp),
              onSale: vp.onSale,
              salePrice: vp.salePrice,
              unitPriceLabel: vp.unitPriceLabel,
              isCheapest: false,
            };
          }
          return null;
        }

        // Fall back to generic item pricing
        const mockId = findMockId(item);
        if (!mockId) return null;
        const entry = prices.find(
          (p) => p.itemId === mockId && p.storeId === store.id
        );
        if (!entry) return null;
        return {
          store,
          price: effectivePrice(entry),
          onSale: entry.onSale,
          salePrice: entry.salePrice,
          isCheapest: false,
        };
      })
      .filter((p): p is NonNullable<typeof p> => p !== null)
      .sort((a, b) => a.price - b.price);

    if (storePrices.length > 0) {
      storePrices[0].isCheapest = true;
    }

    const cheapest = storePrices[0];
    const mostExpensive = storePrices[storePrices.length - 1];

    return {
      item,
      prices: storePrices,
      cheapestStoreId: cheapest?.store.id ?? '',
      cheapestPrice: cheapest?.price ?? 0,
      mostExpensivePrice: mostExpensive?.price ?? 0,
      savings: (mostExpensive?.price ?? 0) - (cheapest?.price ?? 0),
    };
  });
}

export function getSmartSplit(
  groceryItems: GroceryItem[],
  prices: PriceEntry[],
  stores: Store[],
  maxStores: number = 3,
  variantPrices: ProductPrice[] = defaultProductPrices
): SmartSplitResult {
  const cartTotals = getStoreCartTotals(groceryItems, prices, stores, variantPrices);
  const singleBest = cartTotals[0];

  // For each item, find the cheapest store
  const itemAssignments = new Map<string, { store: Store; item: GroceryItem; price: number }>();

  for (const item of groceryItems) {
    let cheapestEntry: { store: Store; price: number } | null = null;

    for (const store of stores) {
      let price: number | null = null;

      // Try variant-specific pricing first
      if (item.variantId) {
        const vp = getVariantPriceAtStore(variantPrices, item.variantId, store.id);
        if (vp) {
          price = effectiveProductPrice(vp) * item.quantity;
        }
      } else {
        // Fall back to generic item pricing
        const mockId = findMockId(item);
        if (mockId) {
          const entry = prices.find(
            (p) => p.itemId === mockId && p.storeId === store.id
          );
          if (entry) {
            price = effectivePrice(entry) * item.quantity;
          }
        }
      }

      if (price != null && (!cheapestEntry || price < cheapestEntry.price)) {
        cheapestEntry = { store, price };
      }
    }

    if (cheapestEntry) {
      itemAssignments.set(item.id, { ...cheapestEntry, item });
    }
  }

  // Group by store
  const storeMap = new Map<string, { store: Store; items: { item: GroceryItem; price: number }[]; subtotal: number }>();
  for (const assignment of itemAssignments.values()) {
    const existing = storeMap.get(assignment.store.id);
    if (existing) {
      existing.items.push({ item: assignment.item, price: assignment.price });
      existing.subtotal += assignment.price;
    } else {
      storeMap.set(assignment.store.id, {
        store: assignment.store,
        items: [{ item: assignment.item, price: assignment.price }],
        subtotal: assignment.price,
      });
    }
  }

  // If too many stores, consolidate smallest ones into the best single store
  let splitStores = [...storeMap.values()].sort((a, b) => b.subtotal - a.subtotal);
  while (splitStores.length > maxStores) {
    const smallest = splitStores.pop()!;
    // Move items to the cheapest remaining store that carries them
    for (const { item, price } of smallest.items) {
      const target = splitStores[0]; // Assign to the store with highest subtotal (most items)
      target.items.push({ item, price });
      target.subtotal += price;
    }
  }

  const splitTotal = splitStores.reduce((sum, s) => sum + s.subtotal, 0);

  return {
    singleBest,
    splitStores,
    splitTotal,
    savings: singleBest.total - splitTotal,
  };
}
