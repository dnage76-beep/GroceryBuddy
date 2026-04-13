// Kroger ingest pipeline.
//
// For a given list of search terms + a store, this:
//   1. Hits the Kroger Products API with filter.locationId
//   2. Normalizes each product (parse size, compute unit price)
//   3. Upserts into products + product_store_prices
//   4. Records a row in price_history for trend charts
//   5. Logs everything to scrape_runs
//
// The ingest is deliberately per-term per-store so we can throttle, retry,
// and run it in parallel safely.

import { searchProducts, type KrogerProduct } from './client.js';
import { supabase, type DbProduct, type DbProductStorePrice } from '../../db/client.js';
import { parseSize, calcUnitPrice } from '../../lib/unit-normalize.js';
import { createLogger } from '../../lib/log.js';

const log = createLogger('kroger-ingest');

// Convenience: our canonical item terms. Each maps to a generic `item_id`
// and one or more search terms we feed Kroger.
export const CANONICAL_ITEMS: Array<{ itemId: string; category: string; terms: string[] }> = [
  // Dairy
  { itemId: 'milk-gallon',   category: 'dairy',  terms: ['whole milk gallon', 'milk 1 gallon'] },
  { itemId: 'eggs',          category: 'dairy',  terms: ['large eggs dozen', 'eggs 12 count'] },
  { itemId: 'butter',        category: 'dairy',  terms: ['butter 1 lb', 'unsalted butter'] },
  { itemId: 'cheddar',       category: 'dairy',  terms: ['cheddar cheese block 8 oz'] },
  { itemId: 'greek-yogurt',  category: 'dairy',  terms: ['greek yogurt plain 32 oz'] },
  { itemId: 'cream-cheese',  category: 'dairy',  terms: ['cream cheese 8 oz'] },
  { itemId: 'sour-cream',    category: 'dairy',  terms: ['sour cream 16 oz'] },

  // Meat
  { itemId: 'chicken-breast',category: 'meat',   terms: ['boneless skinless chicken breast'] },
  { itemId: 'ground-beef',   category: 'meat',   terms: ['ground beef 1 lb', '80/20 ground beef'] },
  { itemId: 'bacon',         category: 'meat',   terms: ['bacon 16 oz'] },
  { itemId: 'salmon',        category: 'meat',   terms: ['salmon fillet'] },
  { itemId: 'pork-chops',    category: 'meat',   terms: ['boneless pork chops'] },
  { itemId: 'deli-turkey',   category: 'meat',   terms: ['sliced deli turkey'] },

  // Produce
  { itemId: 'bananas',       category: 'produce',terms: ['bananas'] },
  { itemId: 'apples',        category: 'produce',terms: ['gala apples', 'fuji apples'] },
  { itemId: 'avocados',      category: 'produce',terms: ['hass avocados'] },
  { itemId: 'tomatoes',      category: 'produce',terms: ['roma tomatoes'] },
  { itemId: 'lettuce',       category: 'produce',terms: ['romaine lettuce'] },
  { itemId: 'onions',        category: 'produce',terms: ['yellow onions'] },
  { itemId: 'potatoes',      category: 'produce',terms: ['russet potatoes 5 lb'] },
  { itemId: 'bell-peppers',  category: 'produce',terms: ['bell peppers'] },
  { itemId: 'garlic',        category: 'produce',terms: ['garlic bulb'] },
  { itemId: 'lemons',        category: 'produce',terms: ['lemons'] },

  // Bakery
  { itemId: 'bread-white',   category: 'bakery', terms: ['white sandwich bread'] },
  { itemId: 'bread-wheat',   category: 'bakery', terms: ['wheat sandwich bread'] },
  { itemId: 'tortillas',     category: 'bakery', terms: ['flour tortillas 10 count'] },
  { itemId: 'bagels',        category: 'bakery', terms: ['plain bagels 6 count'] },

  // Pantry
  { itemId: 'pasta',         category: 'pantry', terms: ['spaghetti pasta 1 lb'] },
  { itemId: 'pasta-sauce',   category: 'pantry', terms: ['marinara pasta sauce 24 oz'] },
  { itemId: 'rice',          category: 'pantry', terms: ['long grain white rice'] },
  { itemId: 'olive-oil',     category: 'pantry', terms: ['extra virgin olive oil'] },
  { itemId: 'cereal',        category: 'pantry', terms: ['cheerios cereal', 'honey nut cheerios'] },
  { itemId: 'coffee',        category: 'pantry', terms: ['ground coffee 12 oz'] },
  { itemId: 'peanut-butter', category: 'pantry', terms: ['creamy peanut butter'] },

  // Beverages
  { itemId: 'bottled-water', category: 'beverages', terms: ['bottled water 24 pack'] },
  { itemId: 'orange-juice',  category: 'beverages', terms: ['orange juice 64 oz'] },

  // Snacks
  { itemId: 'tortilla-chips',category: 'snacks',  terms: ['tortilla chips'] },

  // Household
  { itemId: 'paper-towels',  category: 'household',terms: ['paper towels 6 rolls'] },
  { itemId: 'toilet-paper',  category: 'household',terms: ['toilet paper 12 rolls'] },
];

interface IngestResult {
  productsIndexed: number;
  pricesWritten: number;
  errors: string[];
}

/**
 * Ingest all canonical items for a single Kroger location.
 * Expects the caller to know which storeId and krogerLocationId map together.
 */
export async function ingestKrogerStore(opts: {
  storeId: string;
  krogerLocationId: string;
  chain: string;
}): Promise<IngestResult> {
  const { storeId, krogerLocationId, chain } = opts;

  const runStart = Date.now();
  const { data: runRow } = await supabase
    .from('scrape_runs')
    .insert({
      adapter: 'kroger-api',
      store_id: storeId,
      status: 'running',
    })
    .select()
    .single();
  const runId = runRow?.id;

  const result: IngestResult = {
    productsIndexed: 0,
    pricesWritten: 0,
    errors: [],
  };

  log.info(`Ingest starting: storeId=${storeId}, krogerLoc=${krogerLocationId}`);

  for (const canonical of CANONICAL_ITEMS) {
    try {
      // Search the first term (primary), take top 5 products
      const term = canonical.terms[0];
      const products = await searchProducts({
        term,
        locationId: krogerLocationId,
        limit: 5,
      });

      if (products.length === 0) {
        log.debug(`  no results for "${term}" at ${storeId}`);
        continue;
      }

      // Process each returned product
      for (const kp of products) {
        const writeResult = await persistProduct(kp, canonical, storeId, chain);
        if (writeResult.ok) {
          result.productsIndexed += 1;
          result.pricesWritten += 1;
        } else if (writeResult.error) {
          result.errors.push(`${canonical.itemId}:${kp.productId}: ${writeResult.error}`);
        }
      }

      // Throttle: Kroger allows ~10k requests per day per app
      await sleep(200);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      log.error(`Error ingesting ${canonical.itemId}`, msg);
      result.errors.push(`${canonical.itemId}: ${msg}`);
    }
  }

  const duration = Date.now() - runStart;
  if (runId) {
    await supabase
      .from('scrape_runs')
      .update({
        finished_at: new Date().toISOString(),
        status: result.errors.length === 0 ? 'success' : 'error',
        items_found: result.productsIndexed,
        prices_updated: result.pricesWritten,
        error: result.errors.length > 0 ? result.errors.slice(0, 5).join('; ') : null,
        duration_ms: duration,
      })
      .eq('id', runId);
  }

  log.info(`Ingest complete: storeId=${storeId}, ${result.productsIndexed} products, ${result.pricesWritten} prices, ${result.errors.length} errors, ${duration}ms`);
  return result;
}

/** Convert a Kroger product to our DB rows and upsert. */
async function persistProduct(
  kp: KrogerProduct,
  canonical: { itemId: string; category: string },
  storeId: string,
  chain: string
): Promise<{ ok: boolean; error?: string }> {
  const item = kp.items?.[0];
  if (!item || !item.price) return { ok: false }; // no price = skip silently

  const parsed = parseSize(item.size ?? '');
  const regular = item.price.regular;
  const promo = item.price.promo > 0 ? item.price.promo : null;
  const effective = promo ?? regular;
  const onSale = promo !== null && promo < regular;

  const unitPrice = parsed ? calcUnitPrice(effective, parsed) : null;

  const productId = `kroger-${kp.productId}`;

  const dbProduct: DbProduct = {
    id: productId,
    item_id: canonical.itemId,
    name: kp.description,
    brand: kp.brand ?? null,
    size: parsed?.size ?? null,
    size_unit: parsed?.sizeUnit ?? null,
    display_size: parsed?.displaySize ?? item.size ?? null,
    upc: kp.upc ?? null,
    category: canonical.category,
    tags: extractTags(kp.description, kp.brand),
    image_url: kp.images?.[0]?.sizes?.[0]?.url ?? null,
    source: 'kroger-api',
  };

  const { error: pErr } = await supabase
    .from('products')
    .upsert(dbProduct, { onConflict: 'id' });

  if (pErr) return { ok: false, error: pErr.message };

  const now = new Date();
  const expires = new Date(now.getTime() + 24 * 60 * 60 * 1000); // +24h

  const dbPrice: DbProductStorePrice = {
    product_id: productId,
    store_id: storeId,
    price: regular,
    sale_price: promo,
    on_sale: onSale,
    sale_ends_at: null, // Kroger doesn't tell us
    unit_price: unitPrice?.unitPrice ?? null,
    unit_price_label: unitPrice?.unitPriceLabel ?? null,
    in_stock: item.inventory?.stockLevel !== 'TEMPORARILY_OUT_OF_STOCK',
    source_url: kp.productPageURI ?? null,
    source_adapter: 'kroger-api',
    fetched_at: now.toISOString(),
    expires_at: expires.toISOString(),
  };

  const { error: psErr } = await supabase
    .from('product_store_prices')
    .upsert(dbPrice, { onConflict: 'product_id,store_id' });

  if (psErr) return { ok: false, error: psErr.message };

  // Write to history (fire and forget, non-fatal)
  await supabase.from('price_history').insert({
    product_id: productId,
    store_id: storeId,
    price: effective,
    on_sale: onSale,
  });

  // Record item mapping for fuzzy resolution later
  await supabase.from('item_mappings').upsert({
    item_id: canonical.itemId,
    chain,
    product_id: productId,
    confidence: 0.9,
    is_default: false,
  }, { onConflict: 'item_id,chain,product_id' });

  return { ok: true };
}

function extractTags(description: string, brand?: string | null): string[] {
  const tags: string[] = [];
  const text = `${description} ${brand ?? ''}`.toLowerCase();
  if (text.includes('organic')) tags.push('organic');
  if (text.includes('lactose')) tags.push('lactose-free');
  if (text.includes('gluten free') || text.includes('gluten-free')) tags.push('gluten-free');
  if (text.includes('grass fed') || text.includes('grass-fed')) tags.push('grass-fed');
  if (text.includes('free range') || text.includes('free-range')) tags.push('free-range');
  if (text.includes('cage free') || text.includes('cage-free')) tags.push('cage-free');
  if (text.includes('low fat') || text.includes('low-fat')) tags.push('low-fat');
  if (text.includes('whole grain')) tags.push('whole-grain');
  return tags;
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}
