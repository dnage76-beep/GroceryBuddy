// Live product search via Kroger Products API.
//
// Accepts a search query + ZIP code, finds the nearest Kroger store,
// searches products, persists results to Supabase, and returns them.
// Results are cached in memory for 15 minutes to avoid redundant API hits.

import { findLocations, searchProducts } from '../adapters/kroger/client.js';
import { persistProduct } from './persist-product.js';
import { createLogger } from './log.js';

const log = createLogger('live-search');

// ---------------------------------------------------------------------------
// In-memory cache
// ---------------------------------------------------------------------------

interface CacheEntry {
  results: SearchResult[];
  expiresAt: number;
}

const cache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes

// ---------------------------------------------------------------------------
// Category guesser
// ---------------------------------------------------------------------------

const CATEGORY_RULES: [string[], string][] = [
  [['milk', 'cheese', 'yogurt', 'butter', 'cream', 'dairy', 'ice cream', 'half and half', 'sour cream', 'cottage cheese'], 'dairy'],
  [['chicken', 'beef', 'pork', 'turkey', 'steak', 'ground', 'sausage', 'bacon', 'ham', 'lamb', 'brisket', 'ribs', 'roast', 'meat'], 'meat'],
  [['salmon', 'tuna', 'shrimp', 'tilapia', 'cod', 'fish', 'seafood', 'crab', 'lobster', 'scallop'], 'seafood'],
  [['apple', 'banana', 'orange', 'strawberry', 'blueberry', 'grape', 'lemon', 'lime', 'peach', 'pear', 'melon', 'mango', 'pineapple', 'fruit'], 'produce'],
  [['lettuce', 'spinach', 'kale', 'broccoli', 'carrot', 'tomato', 'onion', 'potato', 'pepper', 'cucumber', 'celery', 'mushroom', 'vegetable', 'veggie', 'salad'], 'produce'],
  [['bread', 'bagel', 'roll', 'muffin', 'croissant', 'bun', 'toast', 'tortilla', 'pita', 'baguette'], 'bakery'],
  [['cereal', 'oatmeal', 'granola', 'oat', 'pop tart', 'poptart', 'toaster pastry', 'breakfast bar'], 'breakfast'],
  [['pasta', 'spaghetti', 'noodle', 'macaroni', 'rice', 'quinoa', 'couscous', 'farro'], 'grains'],
  [['soup', 'broth', 'stock', 'chili', 'stew', 'bisque', 'chowder'], 'canned-goods'],
  [['bean', 'lentil', 'chickpea', 'pea', 'canned', 'can of', 'tomato sauce', 'tomato paste', 'diced tomato'], 'canned-goods'],
  [['juice', 'soda', 'water', 'sparkling', 'tea', 'coffee', 'lemonade', 'drink', 'beverage', 'gatorade', 'energy drink'], 'beverages'],
  [['snack', 'chip', 'cracker', 'pretzel', 'popcorn', 'cookie', 'candy', 'chocolate', 'gummy', 'nut', 'trail mix', 'granola bar'], 'snacks'],
  [['frozen', 'pizza rolls', 'hot pocket', 'lean cuisine', 'tv dinner', 'edamame', 'waffle', 'frozen dinner'], 'frozen'],
  [['detergent', 'tide', 'soap', 'shampoo', 'conditioner', 'deodorant', 'toothpaste', 'razor', 'bleach', 'dish', 'laundry', 'fabric', 'softener', 'cleaner', 'toilet paper', 'paper towel', 'tissue'], 'household'],
  [['vitamin', 'supplement', 'medicine', 'ibuprofen', 'tylenol', 'advil', 'allergy', 'bandage', 'antacid'], 'health'],
  [['baby', 'diaper', 'formula', 'infant', 'toddler'], 'baby'],
  [['pet', 'dog food', 'cat food', 'kibble', 'treat', 'paw'], 'pet'],
  [['condiment', 'ketchup', 'mustard', 'mayo', 'mayonnaise', 'relish', 'syrup', 'jam', 'jelly', 'honey', 'peanut butter', 'nutella', 'hot sauce', 'soy sauce', 'vinegar', 'oil', 'olive oil'], 'condiments'],
  [['flour', 'sugar', 'baking', 'salt', 'pepper', 'spice', 'herb', 'seasoning', 'vanilla', 'cinnamon', 'yeast', 'baking powder', 'baking soda'], 'baking'],
  [['deli', 'lunch meat', 'bologna', 'salami', 'pepperoni', 'prosciutto', 'sliced'], 'deli'],
];

function guessCategory(description: string): string {
  const lower = description.toLowerCase();
  for (const [keywords, category] of CATEGORY_RULES) {
    if (keywords.some((kw) => lower.includes(kw))) {
      return category;
    }
  }
  return 'general';
}

// ---------------------------------------------------------------------------
// Slug helper
// ---------------------------------------------------------------------------

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

// ---------------------------------------------------------------------------
// Result type returned to callers
// ---------------------------------------------------------------------------

export interface SearchResult {
  productId: string;
  upc: string | null;
  name: string;
  brand: string | null;
  size: string | null;
  price: number | null;
  salePrice: number | null;
  onSale: boolean;
  inStock: boolean;
  imageUrl: string | null;
  category: string;
  sourceUrl: string | null;
}

// ---------------------------------------------------------------------------
// Main export
// ---------------------------------------------------------------------------

export async function liveSearch(query: string, zip: string): Promise<SearchResult[]> {
  const cacheKey = `${zip}:${query.toLowerCase().trim()}`;

  // Return cached results if still fresh
  const cached = cache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    log.debug(`cache hit for "${cacheKey}"`);
    return cached.results;
  }

  // Find nearest Kroger store for this ZIP
  const locations = await findLocations({ zipCode: zip, limit: 1 });
  if (locations.length === 0) {
    log.warn(`No Kroger locations found near ZIP ${zip}`);
    return [];
  }
  const location = locations[0];
  const locationId = location.locationId;

  // Derive a stable storeId that matches what the ingest pipeline would create
  const storeId = `kroger-${locationId}`;

  log.info(`Searching Kroger "${query}" at location ${locationId} (${location.name})`);
  const products = await searchProducts({ term: query, locationId, limit: 30 });

  // Build results + persist each to Supabase
  const results: SearchResult[] = [];

  await Promise.all(
    products.map(async (product) => {
      const item = product.items?.[0];
      const priceData = item?.price;
      const regular = priceData?.regular ?? 0;
      const promo = priceData?.promo ?? 0;
      const onSale = promo > 0 && promo < regular;
      const salePrice = onSale ? promo : null;
      const inStock = item?.inventory?.stockLevel !== 'TEMPORARILY_OUT_OF_STOCK' &&
                      item?.inventory?.stockLevel !== 'OUT_OF_STOCK';

      // Pick the first available image URL
      const imageUrl =
        product.images?.[0]?.sizes?.[0]?.url ??
        null;

      const sourceUrl = product.productPageURI
        ? `https://www.kroger.com${product.productPageURI}`
        : null;

      const category = guessCategory(product.description);

      const result: SearchResult = {
        productId: product.productId,
        upc: product.upc ?? null,
        name: product.description,
        brand: product.brand ?? null,
        size: item?.size ?? null,
        price: regular > 0 ? regular : null,
        salePrice,
        onSale,
        inStock,
        imageUrl,
        category,
        sourceUrl,
      };

      results.push(result);

      // Only persist if we have a usable price
      if (regular > 0) {
        const persistResult = await persistProduct({
          productId: product.productId,
          canonical: {
            itemId: `search-${slugify(query)}`,
            category,
          },
          storeId,
          chain: location.chain?.toLowerCase() ?? 'kroger',
          name: product.description,
          brand: product.brand ?? null,
          rawSize: item?.size ?? null,
          price: regular,
          salePrice,
          onSale,
          inStock,
          sourceUrl,
          sourceAdapter: 'kroger-live-search',
          imageUrl,
          upc: product.upc ?? null,
          confidence: 0.6,
        });

        if (!persistResult.ok) {
          log.warn(`Failed to persist ${product.productId}: ${persistResult.error}`);
        }
      }
    })
  );

  // Cache and return
  cache.set(cacheKey, { results, expiresAt: Date.now() + CACHE_TTL_MS });
  log.info(`liveSearch "${query}" ZIP ${zip}: ${results.length} results`);
  return results;
}
