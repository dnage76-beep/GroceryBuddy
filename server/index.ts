// GroceryBuddy backend API.
//
// Run: npx tsx server/index.ts
//
// Endpoints:
//   GET  /api/health                  - liveness
//   GET  /api/stats                   - total products, stores with data, last refresh per store
//   GET  /api/stores                  - all active stores from DB
//   GET  /api/items/:itemId/prices    - all product_store_prices for a canonical item
//   GET  /api/items/:itemId/variants  - distinct products (variants) for a canonical item
//   GET  /api/items/:itemId/best      - best variant per store (lowest unit price)
//   POST /api/refresh/:chain          - kick off an ingest for a chain (fire and forget)
//   POST /api/location                - resolve ZIP to stores + data sources
//   GET  /api/prices/:zip             - cascaded prices for all items at a ZIP

import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { supabase } from './db/client.js';
import { env } from './env.js';
import { createLogger } from './lib/log.js';
import { ingestKrogerStore } from './adapters/kroger/ingest.js';
import { resolveZip } from './lib/zip-resolver.js';
import { getCascadedPrices } from './lib/price-cascade.js';
import { ingestBls } from './adapters/bls/ingest.js';
import { liveSearch } from './lib/live-search.js';

const log = createLogger('api');
const app = new Hono();

app.use('*', cors());

app.get('/api/health', async (c) => {
  // Quick DB ping
  const { count, error } = await supabase
    .from('product_store_prices')
    .select('*', { count: 'exact', head: true });
  return c.json({
    ok: !error,
    priceCount: count ?? 0,
    time: new Date().toISOString(),
    error: error?.message,
  });
});

app.get('/api/stats', async (c) => {
  const [productsRes, pricesRes, storeLastRefreshRes] = await Promise.all([
    supabase.from('products').select('*', { count: 'exact', head: true }),
    supabase.from('product_store_prices').select('*', { count: 'exact', head: true }),
    // Last updated_at per store (most recent price record for each store)
    supabase
      .from('product_store_prices')
      .select('store_id, updated_at')
      .order('updated_at', { ascending: false }),
  ]);

  // Collapse to one row per store (latest refresh time)
  const storeRefreshMap: Record<string, string> = {};
  for (const row of storeLastRefreshRes.data ?? []) {
    if (!storeRefreshMap[row.store_id]) {
      storeRefreshMap[row.store_id] = row.updated_at;
    }
  }

  return c.json({
    totalProducts: productsRes.count ?? 0,
    totalPrices: pricesRes.count ?? 0,
    storesWithData: Object.keys(storeRefreshMap).length,
    lastRefreshByStore: storeRefreshMap,
    generatedAt: new Date().toISOString(),
  });
});

app.get('/api/stores', async (c) => {
  const { data, error } = await supabase
    .from('stores')
    .select('*')
    .eq('active', true)
    .order('name');
  if (error) return c.json({ error: error.message }, 500);
  return c.json({ stores: data ?? [] });
});

// All prices for a given canonical itemId, across every store that has one.
// Shape: { prices: [{ store_id, product_id, name, brand, price, unit_price, on_sale, ... }] }
app.get('/api/items/:itemId/prices', async (c) => {
  const itemId = c.req.param('itemId');

  // Find all products mapped to this canonical item
  const { data: products, error: pErr } = await supabase
    .from('products')
    .select('id, name, brand, display_size, size, size_unit, tags, image_url, category')
    .eq('item_id', itemId);

  if (pErr) return c.json({ error: pErr.message }, 500);
  if (!products || products.length === 0) return c.json({ prices: [] });

  const productIds = products.map((p) => p.id);
  const { data: prices, error: psErr } = await supabase
    .from('product_store_prices')
    .select('*')
    .in('product_id', productIds);

  if (psErr) return c.json({ error: psErr.message }, 500);

  // Join manually
  const productMap = new Map(products.map((p) => [p.id, p]));
  const joined = (prices ?? []).map((pr) => ({
    ...pr,
    product: productMap.get(pr.product_id),
  }));

  return c.json({ prices: joined });
});

// Distinct variants for a canonical item (one row per product)
app.get('/api/items/:itemId/variants', async (c) => {
  const itemId = c.req.param('itemId');
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('item_id', itemId);
  if (error) return c.json({ error: error.message }, 500);
  return c.json({ variants: data ?? [] });
});

// Best (lowest-unit-price) variant per store for this canonical item.
app.get('/api/items/:itemId/best', async (c) => {
  const itemId = c.req.param('itemId');

  const { data: products, error: pErr } = await supabase
    .from('products')
    .select('id, name, brand, display_size, tags, image_url')
    .eq('item_id', itemId);
  if (pErr) return c.json({ error: pErr.message }, 500);
  if (!products || products.length === 0) return c.json({ best: [] });

  const productIds = products.map((p) => p.id);
  const { data: prices, error: psErr } = await supabase
    .from('product_store_prices')
    .select('*')
    .in('product_id', productIds);
  if (psErr) return c.json({ error: psErr.message }, 500);

  // Group by store_id, pick lowest unit_price (fallback to price)
  const productMap = new Map(products.map((p) => [p.id, p]));
  const byStore = new Map<string, any>();
  for (const pr of prices ?? []) {
    const score = pr.unit_price ?? pr.price;
    const cur = byStore.get(pr.store_id);
    const curScore = cur ? (cur.unit_price ?? cur.price) : Infinity;
    if (score < curScore) {
      byStore.set(pr.store_id, { ...pr, product: productMap.get(pr.product_id) });
    }
  }
  return c.json({ best: Array.from(byStore.values()) });
});

// Kick off a refresh for an entire chain. Returns immediately.
app.post('/api/refresh/:chain', async (c) => {
  const chain = c.req.param('chain');
  if (chain !== 'kroger') {
    return c.json({ error: `refresh not implemented for chain: ${chain}` }, 400);
  }

  const { data: stores, error } = await supabase
    .from('stores')
    .select('id, kroger_location_id')
    .eq('chain', 'kroger')
    .not('kroger_location_id', 'is', null);
  if (error) return c.json({ error: error.message }, 500);

  // Fire and forget
  (async () => {
    for (const store of stores ?? []) {
      try {
        await ingestKrogerStore({
          storeId: store.id,
          krogerLocationId: store.kroger_location_id!,
          chain: 'kroger',
        });
      } catch (e) {
        log.error(`refresh failed for ${store.id}`, e);
      }
    }
  })();

  return c.json({ started: true, stores: stores?.length ?? 0 });
});

// Resolve a ZIP code to available stores and data sources.
// Also triggers BLS ingest if no BLS data exists yet.
app.post('/api/location', async (c) => {
  const body = await c.req.json().catch(() => null);
  const zip = body?.zip;
  if (!zip || !/^\d{5}$/.test(zip)) {
    return c.json({ error: 'Invalid ZIP code. Expected 5-digit US ZIP.' }, 400);
  }

  try {
    // Ensure BLS data exists for this area
    const blsStoreId = `bls-${(await import('./adapters/bls/area-codes.js')).zipToAreaCode(zip)}`;
    const { count } = await supabase
      .from('product_store_prices')
      .select('*', { count: 'exact', head: true })
      .eq('store_id', blsStoreId)
      .gte('expires_at', new Date().toISOString());

    if (!count || count === 0) {
      log.info(`No BLS data for ZIP ${zip}, triggering ingest`);
      await ingestBls(zip);
    }

    const resolved = await resolveZip(zip);
    return c.json(resolved);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    log.error('location resolve failed', msg);
    return c.json({ error: msg }, 500);
  }
});

// Get cascaded prices for all canonical items at a ZIP.
app.get('/api/prices/:zip', async (c) => {
  const zip = c.req.param('zip');
  if (!/^\d{5}$/.test(zip)) {
    return c.json({ error: 'Invalid ZIP code' }, 400);
  }

  try {
    const result = await getCascadedPrices(zip);
    return c.json(result);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    log.error('price cascade failed', msg);
    return c.json({ error: msg }, 500);
  }
});

// Live product search
app.get('/api/search', async (c) => {
  const q = c.req.query('q');
  const zip = c.req.query('zip');

  if (!q || q.trim().length === 0) {
    return c.json({ error: 'Missing required query param: q' }, 400);
  }
  if (!zip || !/^\d{5}$/.test(zip)) {
    return c.json({ error: 'Missing or invalid query param: zip (expected 5-digit US ZIP)' }, 400);
  }

  try {
    const results = await liveSearch(q.trim(), zip);
    return c.json({ query: q.trim(), zip, results });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    log.error('live search failed', msg);
    return c.json({ error: msg }, 500);
  }
});

const port = env.PORT;
log.info(`API listening on http://localhost:${port}`);
serve({ fetch: app.fetch, port });
