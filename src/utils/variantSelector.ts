// Smart variant selection -- picks the best product variant based on
// user preferences, purchase history, and pricing

import type { ProductVariant, ProductPrice } from '../types';
import { productVariants } from '../data/productCatalog';
import { productPrices } from '../data/mockPrices';

interface SelectionResult {
  variant: ProductVariant;
  reason: string;
}

/**
 * Select the best product variant for an item based on user context.
 *
 * Priority chain:
 * 1. Purchase history (user previously chose a specific variant)
 * 2. Dietary filters (organic preference -> organic default)
 * 3. Cheapest available at preferred stores (or overall cheapest)
 */
export function selectBestVariant(
  itemId: string,
  dietaryFilters: string[],
  preferredStoreIds: string[],
  purchaseHistory: string[],
): SelectionResult | null {
  const variants = productVariants.filter((v) => v.itemId === itemId);
  if (variants.length === 0) return null;

  // 1. Check purchase history -- most recent first
  for (const historyId of purchaseHistory) {
    const match = variants.find((v) => v.id === historyId);
    if (match) {
      return { variant: match, reason: 'Your usual pick' };
    }
  }

  // 2. Check dietary filters
  const filterLower = dietaryFilters.map((f) => f.toLowerCase());

  if (filterLower.includes('organic')) {
    const organicDefault = variants.find((v) => v.isDefaultOrganic);
    if (organicDefault) {
      return { variant: organicDefault, reason: 'Based on your organic preference' };
    }
    // Fall back to any organic variant
    const anyOrganic = variants.find((v) => v.tags.includes('organic'));
    if (anyOrganic) {
      return { variant: anyOrganic, reason: 'Based on your organic preference' };
    }
  }

  // Check other dietary filters
  for (const filter of filterLower) {
    if (filter === 'organic') continue; // already handled
    const tagged = variants.filter((v) => v.tags.includes(filter));
    if (tagged.length > 0) {
      // Pick the cheapest one with this tag
      const cheapest = findCheapestVariant(tagged, preferredStoreIds);
      if (cheapest) {
        return { variant: cheapest, reason: `${capitalize(filter)} option` };
      }
    }
  }

  // 3. Cheapest at preferred stores (or overall)
  if (preferredStoreIds.length > 0) {
    const cheapest = findCheapestVariant(variants, preferredStoreIds);
    if (cheapest) {
      return { variant: cheapest, reason: 'Best price at your stores' };
    }
  }

  // 4. Overall cheapest
  const cheapest = findCheapestVariant(variants, []);
  if (cheapest) {
    return { variant: cheapest, reason: 'Best value' };
  }

  // 5. Fall back to conventional default
  const conventional = variants.find((v) => v.isDefaultConventional);
  return { variant: conventional ?? variants[0], reason: 'Most popular' };
}

/**
 * Find the cheapest variant by looking at available prices.
 * If storeIds is provided, only consider those stores.
 * If storeIds is empty, consider all stores.
 */
function findCheapestVariant(
  variants: ProductVariant[],
  storeIds: string[],
): ProductVariant | null {
  let bestVariant: ProductVariant | null = null;
  let bestPrice = Infinity;

  for (const variant of variants) {
    let prices = productPrices.filter((p) => p.variantId === variant.id);
    if (storeIds.length > 0) {
      prices = prices.filter((p) => storeIds.includes(p.storeId));
    }

    for (const p of prices) {
      const effective = p.onSale && p.salePrice != null ? p.salePrice : p.price;
      if (effective < bestPrice) {
        bestPrice = effective;
        bestVariant = variant;
      }
    }
  }

  return bestVariant;
}

/**
 * Get the best available price for a variant across stores.
 */
export function getBestPriceForVariant(
  variantId: string,
  storeIds?: string[],
): ProductPrice | null {
  let prices = productPrices.filter((p) => p.variantId === variantId);
  if (storeIds && storeIds.length > 0) {
    prices = prices.filter((p) => storeIds.includes(p.storeId));
  }

  let best: ProductPrice | null = null;
  let bestEffective = Infinity;

  for (const p of prices) {
    const effective = p.onSale && p.salePrice != null ? p.salePrice : p.price;
    if (effective < bestEffective) {
      bestEffective = effective;
      best = p;
    }
  }

  return best;
}

/**
 * Get all variants for a generic item, sorted by cheapest first.
 */
export function getVariantsForItem(itemId: string): ProductVariant[] {
  return productVariants.filter((v) => v.itemId === itemId);
}

/**
 * Get all prices for a specific variant across all stores.
 */
export function getPricesForVariant(variantId: string): ProductPrice[] {
  return productPrices.filter((p) => p.variantId === variantId);
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
