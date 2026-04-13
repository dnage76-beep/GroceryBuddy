// Kroger Developer API client.
//
// Public docs: https://developer.kroger.com/reference/
// Auth model: OAuth 2.0 client_credentials flow for server-to-server.
// Token TTL: 1800s (30 min). We cache in-memory and refresh lazily.
//
// Scopes used:
//   product.compact  - for /products search (public data, allowed)
//   (no scope)       - for /locations search (truly public)
//
// Kroger API structure:
//   GET  /v1/locations            -> find stores by ZIP, chain filter
//   GET  /v1/products             -> product search, requires locationId for prices
//   GET  /v1/products/{productId} -> single product
//
// Prices are ONLY returned when you include filter.locationId. Without it you
// get product metadata only. For Mariano's we use chain=MARIANOS, for Jewel
// we'd use chain=JEWEL (though Jewel is actually Albertsons, not Kroger — the
// Kroger API covers Mariano's in IL only).

import { env } from '../../env.js';
import { createLogger } from '../../lib/log.js';

const log = createLogger('kroger');

const BASE = 'https://api.kroger.com/v1';

interface TokenState {
  access_token: string;
  expires_at: number; // epoch ms
}

let cachedToken: TokenState | null = null;

/** Get a valid access token, refreshing if necessary. */
export async function getToken(): Promise<string> {
  if (cachedToken && cachedToken.expires_at > Date.now() + 30_000) {
    return cachedToken.access_token;
  }

  const basic = Buffer.from(
    `${env.KROGER_CLIENT_ID}:${env.KROGER_CLIENT_SECRET}`
  ).toString('base64');

  const body = new URLSearchParams({
    grant_type: 'client_credentials',
    scope: 'product.compact',
  });

  log.debug('Requesting new Kroger access token');

  const res = await fetch(`${BASE}/connect/oauth2/token`, {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${basic}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body,
  });

  if (!res.ok) {
    const text = await res.text();
    log.error(`Kroger OAuth failed: ${res.status}`, text);
    throw new Error(`Kroger OAuth failed: ${res.status} ${text}`);
  }

  const data = await res.json() as { access_token: string; expires_in: number; token_type: string };
  cachedToken = {
    access_token: data.access_token,
    expires_at: Date.now() + data.expires_in * 1000,
  };
  log.info(`Got Kroger token, valid for ${data.expires_in}s`);
  return cachedToken.access_token;
}

// ==========================================================================
// Locations API
// ==========================================================================

export interface KrogerLocation {
  locationId: string;
  chain: string;
  name: string;
  address: {
    addressLine1: string;
    city: string;
    state: string;
    zipCode: string;
  };
  geolocation?: { latitude: number; longitude: number };
  phone?: string;
  hours?: unknown;
}

/** Search Kroger locations by ZIP code. Optionally filter by chain. */
export async function findLocations(opts: {
  zipCode: string;
  chain?: string;   // e.g. 'MARIANOS'
  radiusInMiles?: number;
  limit?: number;
}): Promise<KrogerLocation[]> {
  const token = await getToken();
  const params = new URLSearchParams();
  params.set('filter.zipCode.near', opts.zipCode);
  if (opts.chain) params.set('filter.chain', opts.chain);
  if (opts.radiusInMiles) params.set('filter.radiusInMiles', String(opts.radiusInMiles));
  params.set('filter.limit', String(opts.limit ?? 10));

  const url = `${BASE}/locations?${params.toString()}`;
  log.debug(`GET ${url}`);

  const res = await fetch(url, {
    headers: { 'Authorization': `Bearer ${token}`, 'Accept': 'application/json' },
  });

  if (!res.ok) {
    const text = await res.text();
    log.error(`findLocations failed: ${res.status}`, text);
    throw new Error(`Kroger locations failed: ${res.status} ${text}`);
  }

  const json = await res.json() as { data: KrogerLocation[] };
  return json.data ?? [];
}

// ==========================================================================
// Products API
// ==========================================================================

export interface KrogerProduct {
  productId: string;
  upc: string;
  productPageURI?: string;
  categories?: string[];
  countryOrigin?: string;
  description: string;
  brand?: string;
  items: KrogerItem[];
  images?: KrogerImage[];
}

export interface KrogerItem {
  itemId: string;
  favorite?: boolean;
  fulfillment?: Record<string, boolean>;
  price?: {
    regular: number;
    promo: number;
  };
  size?: string;  // "1 gal", "12 oz"
  soldBy?: string;
  inventory?: { stockLevel: string };
  nationalPrice?: {
    regular: number;
    promo: number;
  };
}

export interface KrogerImage {
  perspective?: string;
  featured?: boolean;
  sizes: Array<{ size: string; url: string }>;
}

/** Search products by term at a specific location. Returns up to `limit` items. */
export async function searchProducts(opts: {
  term: string;
  locationId: string;
  limit?: number;
  start?: number;
}): Promise<KrogerProduct[]> {
  const token = await getToken();
  const params = new URLSearchParams();
  params.set('filter.term', opts.term);
  params.set('filter.locationId', opts.locationId);
  params.set('filter.limit', String(opts.limit ?? 20));
  if (opts.start) params.set('filter.start', String(opts.start));

  const url = `${BASE}/products?${params.toString()}`;
  log.debug(`GET ${url}`);

  const res = await fetch(url, {
    headers: { 'Authorization': `Bearer ${token}`, 'Accept': 'application/json' },
  });

  if (!res.ok) {
    const text = await res.text();
    log.error(`searchProducts failed: ${res.status}`, text);
    throw new Error(`Kroger products failed: ${res.status} ${text}`);
  }

  const json = await res.json() as { data: KrogerProduct[] };
  return json.data ?? [];
}

/**
 * Extract the best price from a Kroger product.
 * Kroger returns price on the item. If promo > 0 and less than regular, it's on sale.
 */
export function extractPrice(product: KrogerProduct): {
  regular: number;
  promo: number | null;
  onSale: boolean;
  size: string | null;
} | null {
  const item = product.items?.[0];
  if (!item || !item.price) return null;
  const regular = item.price.regular;
  const promo = item.price.promo > 0 ? item.price.promo : null;
  const onSale = promo !== null && promo < regular;
  return { regular, promo, onSale, size: item.size ?? null };
}
