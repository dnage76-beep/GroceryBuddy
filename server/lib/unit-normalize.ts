// Parse Kroger size strings like "1 gal", "12 oz", "16 ct", "2 lb"
// Returns standardized size + unit + unit price.
//
// Kroger sizes are inconsistent: "1 gal", "1/2 gal", "64 fl oz", "24 oz",
// "12 ct", "1 lb", "1.31 lb". Also sometimes "Half Gallon", "Dozen", etc.

export type UnitCategory = 'volume' | 'weight' | 'count';

export interface ParsedSize {
  size: number;              // numeric amount
  sizeUnit: string;          // normalized unit, e.g. 'oz', 'lb', 'ct'
  category: UnitCategory;
  displaySize: string;       // "1 gal" formatted
}

export interface UnitPrice {
  unitPrice: number;         // price per standard unit
  unitPriceLabel: string;    // "$0.03/oz"
  standardUnit: string;      // 'oz' for weight/volume, 'ea' for count
}

const FL_OZ_PER = {
  'gal':  128,
  'gallon': 128,
  'half gallon': 64,
  'half-gallon': 64,
  'qt':   32,
  'quart': 32,
  'pt':   16,
  'pint': 16,
  'cup':  8,
  'fl oz': 1,
  'fl-oz': 1,
  'floz': 1,
  'ml':   0.033814,
  'l':    33.814,
  'liter': 33.814,
};

const OZ_PER = {
  'lb':    16,
  'lbs':   16,
  'pound': 16,
  'pounds': 16,
  'oz':    1,
  'ounce': 1,
  'ounces': 1,
  'g':     0.035274,
  'gram':  0.035274,
  'kg':    35.274,
};

const COUNT_UNITS = new Set([
  'ct', 'count', 'ea', 'each', 'pk', 'pack', 'pkg', 'dozen', 'doz', 'bunch',
]);

export function parseSize(raw: string | null | undefined): ParsedSize | null {
  if (!raw) return null;
  const s = raw.trim().toLowerCase();
  if (!s) return null;

  // Handle fractions like "1/2 gal"
  const fracMatch = s.match(/^(\d+)\s*\/\s*(\d+)\s*(.+)$/);
  if (fracMatch) {
    const n = parseInt(fracMatch[1], 10);
    const d = parseInt(fracMatch[2], 10);
    if (d > 0) {
      return parseNormalized(n / d, fracMatch[3].trim());
    }
  }

  // Normal "1 gal", "12 oz", "1.31 lb"
  const numMatch = s.match(/^(\d+(?:\.\d+)?)\s*(.+)$/);
  if (numMatch) {
    const n = parseFloat(numMatch[1]);
    return parseNormalized(n, numMatch[2].trim());
  }

  // Special words: "dozen", "half gallon"
  if (s.includes('dozen')) return { size: 12, sizeUnit: 'ct', category: 'count', displaySize: '1 dozen' };
  if (s.includes('half gallon') || s.includes('half-gallon')) {
    return { size: 64, sizeUnit: 'fl oz', category: 'volume', displaySize: '1/2 gal' };
  }

  return null;
}

function parseNormalized(n: number, unitRaw: string): ParsedSize | null {
  const unit = unitRaw.replace(/[.,]/g, '').trim();

  // Try volume
  for (const [key, factor] of Object.entries(FL_OZ_PER)) {
    if (unit === key || unit.startsWith(key + ' ') || unit.startsWith(key + 's')) {
      return {
        size: n * factor,
        sizeUnit: 'fl oz',
        category: 'volume',
        displaySize: `${n} ${key}`,
      };
    }
  }

  // Try weight
  for (const [key, factor] of Object.entries(OZ_PER)) {
    if (unit === key || unit.startsWith(key + ' ') || unit.startsWith(key + 's')) {
      return {
        size: n * factor,
        sizeUnit: 'oz',
        category: 'weight',
        displaySize: `${n} ${key}`,
      };
    }
  }

  // Count
  for (const key of COUNT_UNITS) {
    if (unit === key || unit.startsWith(key + ' ')) {
      return {
        size: n,
        sizeUnit: 'ct',
        category: 'count',
        displaySize: `${n} ${key}`,
      };
    }
  }

  return null;
}

/** Calculate unit price for a given total price and parsed size. */
export function calcUnitPrice(totalPrice: number, parsed: ParsedSize): UnitPrice {
  if (parsed.category === 'volume') {
    const perOz = totalPrice / parsed.size;
    // For larger quantities, use /gal; for smaller use /fl oz
    if (parsed.size >= 32) {
      return { unitPrice: perOz * 128, unitPriceLabel: `$${(perOz * 128).toFixed(2)}/gal`, standardUnit: 'gal' };
    }
    return { unitPrice: perOz, unitPriceLabel: `$${perOz.toFixed(3)}/fl oz`, standardUnit: 'fl oz' };
  }
  if (parsed.category === 'weight') {
    const perOz = totalPrice / parsed.size;
    // For larger quantities, use /lb
    if (parsed.size >= 8) {
      return { unitPrice: perOz * 16, unitPriceLabel: `$${(perOz * 16).toFixed(2)}/lb`, standardUnit: 'lb' };
    }
    return { unitPrice: perOz, unitPriceLabel: `$${perOz.toFixed(3)}/oz`, standardUnit: 'oz' };
  }
  // count
  const perEa = totalPrice / parsed.size;
  return { unitPrice: perEa, unitPriceLabel: `$${perEa.toFixed(2)}/ea`, standardUnit: 'ea' };
}
