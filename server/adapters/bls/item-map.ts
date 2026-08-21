// Maps canonical item IDs to BLS Average Price series item codes.
//
// BLS Average Price data uses series IDs in the format:
//   AP + seasonal_adj(U/S) + area_code(4 chars) + item_code(6+ chars)
//
// We use unadjusted (U) series since we want actual current prices.
// The item codes below come from the BLS AP survey item structure.
// See: https://download.bls.gov/pub/time.series/ap/ap.item

export interface BlsItemMapping {
  itemId: string;        // our canonical item ID
  blsItemCode: string;   // BLS item code suffix
  blsUnit: string;       // what the BLS price represents
  displayUnit: string;   // how we show it to users
}

// Not every canonical item has a BLS equivalent. These are the ones that do.
export const BLS_ITEM_MAP: BlsItemMapping[] = [
  // Dairy
  { itemId: 'milk-gallon',    blsItemCode: '709112', blsUnit: 'per gallon',     displayUnit: 'gal' },
  { itemId: 'eggs',           blsItemCode: '708111', blsUnit: 'per dozen',      displayUnit: 'doz' },
  { itemId: 'butter',         blsItemCode: '710111', blsUnit: 'per lb',         displayUnit: 'lb' },
  { itemId: 'cheddar',        blsItemCode: '710212', blsUnit: 'per lb',         displayUnit: 'lb' },

  // Meat
  { itemId: 'chicken-breast', blsItemCode: '706111', blsUnit: 'per lb',         displayUnit: 'lb' },
  { itemId: 'ground-beef',    blsItemCode: '703112', blsUnit: 'per lb',         displayUnit: 'lb' },
  { itemId: 'bacon',          blsItemCode: '704111', blsUnit: 'per lb',         displayUnit: 'lb' },

  // Produce
  { itemId: 'bananas',        blsItemCode: '711111', blsUnit: 'per lb',         displayUnit: 'lb' },
  { itemId: 'apples',         blsItemCode: '711311', blsUnit: 'per lb',         displayUnit: 'lb' },
  { itemId: 'tomatoes',       blsItemCode: '712311', blsUnit: 'per lb',         displayUnit: 'lb' },
  { itemId: 'potatoes',       blsItemCode: '712112', blsUnit: 'per lb',         displayUnit: 'lb' },
  { itemId: 'lettuce',        blsItemCode: '712211', blsUnit: 'per lb',         displayUnit: 'lb' },

  // Bakery
  { itemId: 'bread-white',    blsItemCode: '702111', blsUnit: 'per lb',         displayUnit: 'lb' },
  { itemId: 'bread-wheat',    blsItemCode: '702212', blsUnit: 'per lb',         displayUnit: 'lb' },

  // Pantry
  { itemId: 'rice',           blsItemCode: '701322', blsUnit: 'per lb',         displayUnit: 'lb' },
  { itemId: 'pasta',          blsItemCode: '701111', blsUnit: 'per lb',         displayUnit: 'lb' },
  { itemId: 'coffee',         blsItemCode: '717311', blsUnit: 'per lb',         displayUnit: 'lb' },
  { itemId: 'peanut-butter',  blsItemCode: '715211', blsUnit: 'per lb',         displayUnit: 'lb' },

  // Beverages
  { itemId: 'orange-juice',   blsItemCode: '713111', blsUnit: 'per 16 oz',      displayUnit: '16 oz' },
];

/**
 * Build a full BLS series ID from area code and item code.
 * Format: APU{areaCode}{itemCode}
 */
export function buildSeriesId(areaCode: string, itemCode: string): string {
  return `APU${areaCode}${itemCode}`;
}

/**
 * Get all series IDs for a given area code.
 */
export function getSeriesIdsForArea(areaCode: string): { seriesId: string; mapping: BlsItemMapping }[] {
  return BLS_ITEM_MAP.map((m) => ({
    seriesId: buildSeriesId(areaCode, m.blsItemCode),
    mapping: m,
  }));
}
