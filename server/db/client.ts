// Supabase client (service role) for backend writes.
// Uses the secret key which bypasses RLS. NEVER expose this in a browser.

import { createClient } from '@supabase/supabase-js';
import { env } from '../env.js';

export const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// Types that match our schema. Keep in sync with server/db/schema.sql
export interface DbStore {
  id: string;
  name: string;
  chain: string | null;
  address: string;
  city: string;
  zip: string | null;
  lat: number;
  lng: number;
  type: string | null;
  price_level: number | null;
  hours: string | null;
  phone: string | null;
  kroger_location_id: string | null;
  adapter: string | null;
  active: boolean;
}

export interface DbProduct {
  id: string;
  item_id: string;
  name: string;
  brand: string | null;
  size: number | null;
  size_unit: string | null;
  display_size: string | null;
  upc: string | null;
  category: string | null;
  tags: string[] | null;
  image_url: string | null;
  source: string | null;
}

export interface DbProductStorePrice {
  product_id: string;
  store_id: string;
  price: number;
  sale_price: number | null;
  on_sale: boolean;
  sale_ends_at: string | null;
  unit_price: number | null;
  unit_price_label: string | null;
  in_stock: boolean;
  source_url: string | null;
  source_adapter: string;
  fetched_at: string;
  expires_at: string;
}

export interface DbItemMapping {
  item_id: string;
  chain: string;
  product_id: string;
  confidence: number;
  is_default: boolean;
}
