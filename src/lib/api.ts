// Live-price API client with graceful fallback to mock data.
//
// Enabled by setting VITE_USE_LIVE_PRICES=true in .env.local.
// If the API is unreachable, calls silently resolve to null so the
// frontend can fall back to mock prices. Never throws.

const API_BASE = import.meta.env.VITE_API_BASE ?? 'http://localhost:3001';
const USE_LIVE = import.meta.env.VITE_USE_LIVE_PRICES === 'true';

export const liveEnabled = USE_LIVE;

export interface LiveProduct {
  id: string;
  name: string;
  brand: string | null;
  display_size: string | null;
  size: number | null;
  size_unit: string | null;
  tags: string[] | null;
  image_url: string | null;
  category: string | null;
}

export interface LivePrice {
  product_id: string;
  store_id: string;
  price: number;
  sale_price: number | null;
  on_sale: boolean;
  unit_price: number | null;
  unit_price_label: string | null;
  in_stock: boolean;
  source_adapter: string;
  fetched_at: string;
  product?: LiveProduct;
}

async function safeFetch<T>(path: string): Promise<T | null> {
  if (!USE_LIVE) return null;
  try {
    const res = await fetch(`${API_BASE}${path}`);
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function fetchItemPrices(itemId: string): Promise<LivePrice[] | null> {
  const data = await safeFetch<{ prices: LivePrice[] }>(`/api/items/${encodeURIComponent(itemId)}/prices`);
  return data?.prices ?? null;
}

export async function fetchItemBest(itemId: string): Promise<LivePrice[] | null> {
  const data = await safeFetch<{ best: LivePrice[] }>(`/api/items/${encodeURIComponent(itemId)}/best`);
  return data?.best ?? null;
}

export async function fetchHealth(): Promise<{ ok: boolean; priceCount: number } | null> {
  return safeFetch<{ ok: boolean; priceCount: number }>('/api/health');
}

// ZIP-based endpoints (Ship 4)

export interface ResolvedLocation {
  zip: string;
  blsAreaCode: string;
  blsAreaName: string;
  krogerStores: { storeId: string; locationId: string; name: string; address: string; lat: number; lng: number }[];
  chains: string[];
}

export interface CascadedPrice {
  itemId: string;
  category: string;
  productId: string;
  productName: string;
  brand: string | null;
  displaySize: string | null;
  storeId: string;
  storeName: string;
  price: number;
  salePrice: number | null;
  onSale: boolean;
  unitPrice: number | null;
  unitPriceLabel: string | null;
  sourceAdapter: string;
  sourcePriority: number;
  fetchedAt: string;
}

export interface CascadeResult {
  zip: string;
  items: Record<string, CascadedPrice[]>;
  coverage: { total: number; covered: number; percentage: number };
}

export async function postLocation(zip: string): Promise<ResolvedLocation | null> {
  try {
    const res = await fetch(`${API_BASE}/api/location`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ zip }),
    });
    if (!res.ok) return null;
    return (await res.json()) as ResolvedLocation;
  } catch {
    return null;
  }
}

export async function fetchZipPrices(zip: string): Promise<CascadeResult | null> {
  try {
    const res = await fetch(`${API_BASE}/api/prices/${encodeURIComponent(zip)}`);
    if (!res.ok) return null;
    return (await res.json()) as CascadeResult;
  } catch {
    return null;
  }
}

export interface SearchProduct {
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

export interface SearchResult {
  query: string;
  zip: string;
  results: SearchProduct[];
}

export async function searchProducts(query: string, zip: string): Promise<SearchResult | null> {
  try {
    const params = new URLSearchParams({ q: query, zip });
    const res = await fetch(`${API_BASE}/api/search?${params.toString()}`);
    if (!res.ok) return null;
    return (await res.json()) as SearchResult;
  } catch {
    return null;
  }
}
