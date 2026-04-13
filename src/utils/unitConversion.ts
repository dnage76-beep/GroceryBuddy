// Unit conversion system for normalizing grocery prices
// Converts any size+unit to a standard base unit for fair comparison

export type UnitCategory = 'volume' | 'weight' | 'count';

// Conversion factors to base unit (fl oz for volume, oz for weight, each for count)
const volumeToFlOz: Record<string, number> = {
  'fl oz': 1,
  'floz': 1,
  'oz': 1, // fluid context
  'cup': 8,
  'pt': 16,
  'pint': 16,
  'qt': 32,
  'quart': 32,
  'half-gal': 64,
  'half gal': 64,
  'gal': 128,
  'gallon': 128,
  'l': 33.814,
  'liter': 33.814,
  'ml': 0.033814,
};

const weightToOz: Record<string, number> = {
  'oz': 1,
  'lb': 16,
  'lbs': 16,
  'g': 0.03527,
  'kg': 35.274,
};

const countToEach: Record<string, number> = {
  'each': 1,
  'ct': 1,
  'count': 1,
  'pk': 1,
  'pack': 1,
  'pkg': 1,
  'box': 1,
  'bag': 1,
  'can': 1,
  'jar': 1,
  'bottle': 1,
  'dozen': 12,
  'doz': 12,
  'pair': 2,
  'roll': 1,
  'rolls': 1,
};

// Detect which category a unit belongs to
export function getUnitCategory(unit: string): UnitCategory {
  const lower = unit.toLowerCase().trim();
  if (lower in volumeToFlOz || lower === 'gal' || lower === 'quart' || lower === 'pint') return 'volume';
  if (lower in weightToOz || lower === 'lb' || lower === 'lbs') return 'weight';
  return 'count';
}

// Preferred larger display units for readability
function friendlyUnitPrice(unitPrice: number, category: UnitCategory): { price: number; label: string } {
  if (category === 'weight') {
    // If price per oz is small, show per lb instead
    if (unitPrice < 1) {
      return { price: unitPrice * 16, label: '/lb' };
    }
    return { price: unitPrice, label: '/oz' };
  }
  if (category === 'volume') {
    // Show per gallon if unit price is tiny
    if (unitPrice < 0.10) {
      return { price: unitPrice * 128, label: '/gal' };
    }
    if (unitPrice < 0.50) {
      return { price: unitPrice * 32, label: '/qt' };
    }
    return { price: unitPrice, label: '/fl oz' };
  }
  // Count
  return { price: unitPrice, label: '/ea' };
}

export interface NormalizedPrice {
  unitPrice: number;        // price per base unit (fl oz, oz, or each)
  unitPriceLabel: string;   // e.g., "$2.33/lb", "$3.49/gal"
  displayPrice: number;     // the friendly unit price value
  displayUnit: string;      // the friendly unit label
}

/**
 * Normalize a product price to a standard per-unit price for comparison.
 *
 * @param price - the shelf price (e.g., 3.49)
 * @param size - the product size (e.g., 1)
 * @param sizeUnit - the unit (e.g., "gal")
 * @returns normalized price info for comparison and display
 */
export function normalizePrice(
  price: number,
  size: number,
  sizeUnit: string,
): NormalizedPrice {
  const category = getUnitCategory(sizeUnit);
  const lower = sizeUnit.toLowerCase().trim();

  let conversionFactor = 1;
  if (category === 'volume') {
    conversionFactor = volumeToFlOz[lower] ?? 1;
  } else if (category === 'weight') {
    conversionFactor = weightToOz[lower] ?? 1;
  } else {
    conversionFactor = countToEach[lower] ?? 1;
  }

  const totalBaseUnits = size * conversionFactor;
  const unitPrice = totalBaseUnits > 0 ? price / totalBaseUnits : price;

  const friendly = friendlyUnitPrice(unitPrice, category);

  return {
    unitPrice,
    unitPriceLabel: `$${friendly.price.toFixed(2)}${friendly.label}`,
    displayPrice: friendly.price,
    displayUnit: friendly.label,
  };
}

/**
 * Check if two units are in the same category (comparable).
 */
export function unitsAreComparable(unitA: string, unitB: string): boolean {
  return getUnitCategory(unitA) === getUnitCategory(unitB);
}

/**
 * Convert a quantity from one unit to another within the same category.
 * Returns null if units aren't compatible.
 */
export function convertQuantity(
  quantity: number,
  fromUnit: string,
  toUnit: string,
): number | null {
  const fromCat = getUnitCategory(fromUnit);
  const toCat = getUnitCategory(toUnit);
  if (fromCat !== toCat) return null;

  const fromLower = fromUnit.toLowerCase().trim();
  const toLower = toUnit.toLowerCase().trim();

  let fromFactor = 1;
  let toFactor = 1;

  if (fromCat === 'volume') {
    fromFactor = volumeToFlOz[fromLower] ?? 1;
    toFactor = volumeToFlOz[toLower] ?? 1;
  } else if (fromCat === 'weight') {
    fromFactor = weightToOz[fromLower] ?? 1;
    toFactor = weightToOz[toLower] ?? 1;
  } else {
    fromFactor = countToEach[fromLower] ?? 1;
    toFactor = countToEach[toLower] ?? 1;
  }

  const baseUnits = quantity * fromFactor;
  return baseUnits / toFactor;
}
