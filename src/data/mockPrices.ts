import type { PriceEntry, ProductPrice } from '../types';
import { productVariants } from './productCatalog';
import { normalizePrice } from '../utils/unitConversion';

// Helper to generate prices. Base price is the "average" price.
// Each store has a multiplier to simulate real pricing tiers.
// ALDI/Walmart ~0.75-0.85x, Jewel/Mariano's/Target ~1.0x, Trader Joe's ~1.1x, Whole Foods ~1.3x, Costco ~0.7x per-unit

interface PriceRow {
  itemId: string;
  unit: string;
  base: number;
  // Per-store overrides: [storeId, price, onSale?, salePrice?]
  overrides?: [string, number, boolean?, number?][];
  // Stores that don't carry this item
  exclude?: string[];
}

const storeMultipliers: Record<string, number> = {
  'aldi-palatine': 0.78,
  'aldi-arlington': 0.78,
  'walmart-rolling-meadows': 0.85,
  'costco-schaumburg': 0.72,
  'jewel-palatine-dundee': 1.0,
  'jewel-palatine-plum': 1.0,
  'marianos-palatine': 0.97,
  'marianos-hoffman': 0.97,
  'marianos-arlington': 0.97,
  'marianos-des-plaines': 0.97,
  'target-arlington': 0.95,
  'trader-joes-arlington': 1.08,
  'trader-joes-schaumburg': 1.08,
  'whole-foods-schaumburg': 1.32,
  'fresh-thyme-mount-prospect': 0.95,
  'meijer-schaumburg': 0.93,
  'petes-fresh-market-willowbrook': 0.91,
  'hmart-niles': 1.05,
  'woodmans-lakemoor': 0.87,
  'sunset-foods-highland-park': 1.18,
  'butera-palatine': 0.88,
};

const allStoreIds = Object.keys(storeMultipliers);

const priceData: PriceRow[] = [
  // Produce
  { itemId: 'bananas', unit: 'lb', base: 0.69, exclude: ['costco-schaumburg'] },
  { itemId: 'apples', unit: 'lb', base: 1.99, overrides: [['whole-foods-schaumburg', 2.99], ['aldi-palatine', 1.29]] },
  { itemId: 'avocados', unit: 'each', base: 1.49, overrides: [['aldi-palatine', 0.89, true, 0.69]] },
  { itemId: 'tomatoes', unit: 'lb', base: 2.49 },
  { itemId: 'lettuce', unit: 'head', base: 1.99 },
  { itemId: 'onions', unit: 'lb', base: 1.29 },
  { itemId: 'potatoes', unit: '5 lb bag', base: 4.99, overrides: [['aldi-palatine', 2.99], ['costco-schaumburg', 5.99]] },
  { itemId: 'bell-peppers', unit: 'each', base: 1.29 },
  { itemId: 'garlic', unit: 'head', base: 0.69 },
  { itemId: 'lemons', unit: 'each', base: 0.69 },

  // Dairy
  { itemId: 'milk-gallon', unit: 'gal', base: 3.89, overrides: [['aldi-palatine', 2.79], ['costco-schaumburg', 3.49]] },
  { itemId: 'eggs', unit: 'dozen', base: 3.49, overrides: [['aldi-palatine', 2.19], ['costco-schaumburg', 4.99]] },
  { itemId: 'butter', unit: '1 lb', base: 4.99, overrides: [['trader-joes-arlington', 3.49], ['trader-joes-schaumburg', 3.49]] },
  { itemId: 'cheddar', unit: '8 oz block', base: 3.99, overrides: [['jewel-palatine-dundee', 3.99, true, 2.99]] },
  { itemId: 'greek-yogurt', unit: '32 oz', base: 5.49, overrides: [['costco-schaumburg', 6.99]] },
  { itemId: 'cream-cheese', unit: '8 oz', base: 2.99 },
  { itemId: 'sour-cream', unit: '16 oz', base: 2.49 },

  // Meat
  { itemId: 'chicken-breast', unit: 'lb', base: 4.99, overrides: [['aldi-palatine', 3.49], ['costco-schaumburg', 3.29], ['jewel-palatine-dundee', 4.99, true, 3.99]] },
  { itemId: 'ground-beef', unit: 'lb', base: 5.99, overrides: [['walmart-rolling-meadows', 4.97], ['costco-schaumburg', 4.49]] },
  { itemId: 'pork-chops', unit: 'lb', base: 4.49 },
  { itemId: 'bacon', unit: '16 oz', base: 6.99, overrides: [['costco-schaumburg', 12.99]] },
  { itemId: 'salmon', unit: 'lb', base: 10.99, overrides: [['whole-foods-schaumburg', 14.99], ['costco-schaumburg', 8.99], ['trader-joes-arlington', 9.99], ['trader-joes-schaumburg', 9.99]] },
  { itemId: 'deli-turkey', unit: 'lb', base: 8.99, exclude: ['aldi-palatine', 'aldi-arlington', 'costco-schaumburg'] },

  // Bakery
  { itemId: 'bread-white', unit: 'loaf', base: 2.99, overrides: [['aldi-palatine', 1.25], ['aldi-arlington', 1.25]] },
  { itemId: 'bread-wheat', unit: 'loaf', base: 3.99, overrides: [['aldi-palatine', 1.79], ['trader-joes-arlington', 3.49], ['trader-joes-schaumburg', 3.49]] },
  { itemId: 'tortillas', unit: '10 ct', base: 3.49 },
  { itemId: 'bagels', unit: '6 ct', base: 3.99 },

  // Pantry
  { itemId: 'pasta', unit: '1 lb', base: 1.79, overrides: [['aldi-palatine', 0.95], ['aldi-arlington', 0.95]] },
  { itemId: 'pasta-sauce', unit: '24 oz', base: 3.49, overrides: [['trader-joes-arlington', 2.99], ['trader-joes-schaumburg', 2.99], ['whole-foods-schaumburg', 7.99]] },
  { itemId: 'rice', unit: '2 lb', base: 2.99 },
  { itemId: 'olive-oil', unit: '16 oz', base: 6.99, overrides: [['trader-joes-arlington', 4.99], ['trader-joes-schaumburg', 4.99], ['costco-schaumburg', 9.99]] },
  { itemId: 'canned-tomatoes', unit: '14.5 oz', base: 1.49 },
  { itemId: 'chicken-broth', unit: '32 oz', base: 2.99 },
  { itemId: 'peanut-butter', unit: '16 oz', base: 3.49 },
  { itemId: 'cereal', unit: '18 oz', base: 4.49, overrides: [['marianos-palatine', 4.49, true, 2.99], ['marianos-hoffman', 4.49, true, 2.99]] },
  { itemId: 'black-beans', unit: '15 oz', base: 1.29 },

  // Frozen
  { itemId: 'frozen-pizza', unit: 'each', base: 5.99, overrides: [['aldi-palatine', 3.49], ['aldi-arlington', 3.49]] },
  { itemId: 'frozen-veggies', unit: '16 oz', base: 2.49 },
  { itemId: 'ice-cream', unit: '48 oz', base: 5.99, overrides: [['whole-foods-schaumburg', 7.99], ['trader-joes-arlington', 3.99], ['trader-joes-schaumburg', 3.99]] },
  { itemId: 'frozen-chicken-nuggets', unit: '24 oz', base: 7.49, exclude: ['trader-joes-arlington', 'trader-joes-schaumburg', 'whole-foods-schaumburg'] },

  // Beverages
  { itemId: 'water-case', unit: '24 ct', base: 4.99, overrides: [['costco-schaumburg', 3.49], ['aldi-palatine', 2.99], ['aldi-arlington', 2.99]] },
  { itemId: 'orange-juice', unit: '52 oz', base: 4.49 },
  { itemId: 'coffee', unit: '12 oz', base: 7.99, overrides: [['aldi-palatine', 4.99], ['aldi-arlington', 4.99], ['trader-joes-arlington', 5.99], ['trader-joes-schaumburg', 5.99]] },
  { itemId: 'soda-12pk', unit: '12 ct', base: 6.49, overrides: [['target-arlington', 4.99, true, 3.99]], exclude: ['trader-joes-arlington', 'trader-joes-schaumburg', 'whole-foods-schaumburg'] },

  // Snacks
  { itemId: 'chips', unit: '8 oz', base: 4.49, overrides: [['aldi-palatine', 1.99], ['aldi-arlington', 1.99]] },
  { itemId: 'granola-bars', unit: '6 ct', base: 3.99 },
  { itemId: 'pretzels', unit: '16 oz', base: 3.49 },
  { itemId: 'trail-mix', unit: '16 oz', base: 5.99, overrides: [['trader-joes-arlington', 4.99], ['trader-joes-schaumburg', 4.99], ['costco-schaumburg', 8.99]] },

  // Household
  { itemId: 'paper-towels', unit: '6 roll', base: 8.99, overrides: [['costco-schaumburg', 18.99]], exclude: ['trader-joes-arlington', 'trader-joes-schaumburg'] },
  { itemId: 'dish-soap', unit: '22 oz', base: 3.49 },
  { itemId: 'trash-bags', unit: '40 ct', base: 8.99, exclude: ['trader-joes-arlington', 'trader-joes-schaumburg'] },
  { itemId: 'laundry-detergent', unit: '50 oz', base: 9.99, exclude: ['trader-joes-arlington', 'trader-joes-schaumburg'] },
];

function round(n: number): number {
  // Round to x.x9 or x.x5 to look like real prices
  const rounded = Math.round(n * 100) / 100;
  const cents = Math.round((rounded % 1) * 100);
  if (cents % 10 >= 5) return Math.floor(rounded) + (Math.floor(cents / 10) * 10 + 9) / 100;
  return Math.floor(rounded) + (Math.floor(cents / 10) * 10 + 5) / 100;
}

function generatePrices(): PriceEntry[] {
  const entries: PriceEntry[] = [];

  for (const row of priceData) {
    const excludeSet = new Set(row.exclude ?? []);
    const overrideMap = new Map(
      (row.overrides ?? []).map(([sid, price, onSale, salePrice]) => [
        sid,
        { price, onSale: onSale ?? false, salePrice },
      ])
    );

    for (const storeId of allStoreIds) {
      if (excludeSet.has(storeId)) continue;

      const override = overrideMap.get(storeId);
      if (override) {
        entries.push({
          itemId: row.itemId,
          storeId,
          price: override.price,
          unit: row.unit,
          onSale: override.onSale,
          salePrice: override.salePrice,
          saleEnds: override.onSale ? '2026-04-15' : undefined,
        });
      } else {
        const multiplier = storeMultipliers[storeId];
        entries.push({
          itemId: row.itemId,
          storeId,
          price: round(row.base * multiplier),
          unit: row.unit,
          onSale: false,
        });
      }
    }
  }

  return entries;
}

export const mockPrices: PriceEntry[] = generatePrices();

// ── Variant-level pricing ──

// Base prices per variant (the "average" shelf price)
const variantBasePrices: Record<string, number> = {
  // Milk
  'milk-gallon-store-brand': 3.49,
  'milk-gallon-fairlife-lactose-free': 4.99,
  'milk-gallon-horizon-organic': 5.99,
  'milk-gallon-organic-valley': 5.49,
  // Eggs
  'eggs-store-brand': 3.29,
  'eggs-egglands-best': 4.49,
  'eggs-happy-egg-free-range': 5.99,
  'eggs-vital-farms-pasture-raised': 7.49,
  // Chicken
  'chicken-breast-store-brand': 4.49,
  'chicken-breast-tyson': 5.49,
  'chicken-breast-perdue-harvestland-organic': 8.99,
  'chicken-breast-bell-evans': 7.99,
  // Bread
  'bread-white-wonder': 2.79,
  'bread-white-sara-lee': 3.29,
  'bread-white-natures-own': 3.49,
  'bread-white-daves-killer-bread-organic': 5.49,
  // Butter
  'butter-store-brand': 4.49,
  'butter-land-o-lakes': 5.49,
  'butter-kerrygold-irish': 3.99,
  'butter-organic-valley': 6.99,
  // Greek yogurt
  'greek-yogurt-store-brand': 4.49,
  'greek-yogurt-chobani': 5.49,
  'greek-yogurt-fage': 5.99,
  'greek-yogurt-stonyfield-organic': 6.49,
  // Cheddar
  'cheddar-store-brand': 3.29,
  'cheddar-tillamook': 4.49,
  'cheddar-sargento-sliced': 3.99,
  'cheddar-organic-valley': 4.99,
  // Rice
  'rice-store-brand': 2.49,
  'rice-uncle-bens': 3.29,
  'rice-lundberg-organic-brown': 4.99,
  'rice-minute-rice': 2.99,
  // Pasta
  'pasta-store-brand': 1.29,
  'pasta-barilla': 1.79,
  'pasta-de-cecco': 2.49,
  'pasta-bionaturae-organic': 3.49,
  // Olive oil
  'olive-oil-store-brand': 5.49,
  'olive-oil-bertolli': 6.99,
  'olive-oil-california-olive-ranch': 8.99,
  'olive-oil-organic': 9.99,
  // Bananas
  'bananas-conventional': 0.59,
  'bananas-organic': 0.79,
  // Apples
  'apples-conventional-gala': 1.79,
  'apples-organic-gala': 2.49,
  'apples-honeycrisp': 2.99,
  // Coffee
  'coffee-folgers': 6.99,
  'coffee-dunkin': 8.49,
  'coffee-starbucks': 9.99,
  'coffee-stumptown-organic': 12.99,
  // Cereal
  'cereal-cheerios': 4.49,
  'cereal-honey-nut-cheerios': 4.69,
  'cereal-natures-path-organic': 5.49,
  // Paper towels
  'paper-towels-store-brand': 6.99,
  'paper-towels-bounty': 9.49,
  'paper-towels-bounty-select-a-size': 12.99,
  'paper-towels-seventh-generation': 10.49,
};

// Stores that don't carry certain brands
const variantExclusions: Record<string, string[]> = {
  'milk-gallon-fairlife-lactose-free': ['aldi-palatine', 'aldi-arlington'],
  'milk-gallon-organic-valley': ['aldi-palatine', 'aldi-arlington', 'walmart-rolling-meadows'],
  'eggs-vital-farms-pasture-raised': ['aldi-palatine', 'aldi-arlington', 'walmart-rolling-meadows'],
  'eggs-happy-egg-free-range': ['aldi-palatine', 'aldi-arlington'],
  'chicken-breast-bell-evans': ['aldi-palatine', 'aldi-arlington', 'walmart-rolling-meadows', 'costco-schaumburg'],
  'chicken-breast-perdue-harvestland-organic': ['aldi-palatine', 'aldi-arlington'],
  'bread-white-daves-killer-bread-organic': ['aldi-palatine', 'aldi-arlington'],
  'butter-kerrygold-irish': ['aldi-palatine', 'aldi-arlington'],
  'butter-organic-valley': ['aldi-palatine', 'aldi-arlington', 'walmart-rolling-meadows'],
  'greek-yogurt-stonyfield-organic': ['aldi-palatine', 'aldi-arlington', 'walmart-rolling-meadows'],
  'cheddar-organic-valley': ['aldi-palatine', 'aldi-arlington', 'walmart-rolling-meadows'],
  'rice-lundberg-organic-brown': ['aldi-palatine', 'aldi-arlington'],
  'pasta-bionaturae-organic': ['aldi-palatine', 'aldi-arlington', 'walmart-rolling-meadows', 'costco-schaumburg'],
  'pasta-de-cecco': ['aldi-palatine', 'aldi-arlington'],
  'olive-oil-california-olive-ranch': ['aldi-palatine', 'aldi-arlington'],
  'olive-oil-organic': ['aldi-palatine', 'aldi-arlington', 'walmart-rolling-meadows'],
  'coffee-stumptown-organic': ['aldi-palatine', 'aldi-arlington', 'walmart-rolling-meadows', 'costco-schaumburg', 'target-arlington'],
  'cereal-natures-path-organic': ['aldi-palatine', 'aldi-arlington'],
  'paper-towels-seventh-generation': ['aldi-palatine', 'aldi-arlington', 'costco-schaumburg'],
  'paper-towels-bounty-select-a-size': ['aldi-palatine', 'aldi-arlington'],
};

function generateProductPrices(): ProductPrice[] {
  const entries: ProductPrice[] = [];

  for (const variant of productVariants) {
    const base = variantBasePrices[variant.id];
    if (base == null) continue;

    const excluded = new Set(variantExclusions[variant.id] ?? []);

    for (const storeId of allStoreIds) {
      if (excluded.has(storeId)) continue;

      const multiplier = storeMultipliers[storeId];
      const price = round(base * multiplier);

      const norm = normalizePrice(price, variant.size, variant.sizeUnit);

      entries.push({
        variantId: variant.id,
        storeId,
        price,
        unitPrice: norm.unitPrice,
        unitPriceLabel: norm.unitPriceLabel,
        onSale: false,
      });
    }
  }

  return entries;
}

export const productPrices: ProductPrice[] = generateProductPrices();
