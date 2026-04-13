-- GroceryBuddy Postgres schema
-- Run this in the Supabase SQL editor, or via the migration script at server/db/migrate.ts
-- Safe to run multiple times (uses IF NOT EXISTS / CREATE OR REPLACE)

-- ============================================================================
-- stores: physical store locations in the Palatine area
-- ============================================================================
CREATE TABLE IF NOT EXISTS stores (
  id            TEXT PRIMARY KEY,           -- e.g. 'marianos-palatine'
  name          TEXT NOT NULL,              -- "Mariano's"
  chain         TEXT,                       -- 'kroger' | 'albertsons' | 'walmart' | 'aldi' | 'costco' | 'trader-joes' | 'whole-foods' | 'meijer' | 'butera' | 'hmart' | 'petes' | 'fresh-thyme' | 'woodmans' | 'sunset' | 'target'
  address       TEXT NOT NULL,
  city          TEXT NOT NULL,
  zip           TEXT,
  lat           DOUBLE PRECISION NOT NULL,
  lng           DOUBLE PRECISION NOT NULL,
  type          TEXT,                       -- 'standard' | 'discount' | 'wholesale' | 'premium' | 'specialty'
  price_level   INT,                        -- 1 (cheapest) - 4 (premium)
  hours         TEXT,
  phone         TEXT,
  kroger_location_id TEXT,                  -- when applicable, for Kroger API
  adapter       TEXT,                       -- which scraping adapter owns this store
  active        BOOLEAN DEFAULT TRUE,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_stores_chain ON stores(chain);
CREATE INDEX IF NOT EXISTS idx_stores_active ON stores(active);

-- ============================================================================
-- products: the canonical product catalog (brand/size/SKU)
-- A "product" is a specific purchasable thing: "Horizon Organic Whole Milk 1 gal"
-- ============================================================================
CREATE TABLE IF NOT EXISTS products (
  id            TEXT PRIMARY KEY,           -- e.g. 'milk-whole-gal-horizon-organic'
  item_id       TEXT NOT NULL,              -- generic item, e.g. 'milk-gallon'
  name          TEXT NOT NULL,              -- "Whole Milk"
  brand         TEXT,                       -- "Horizon"
  size          DOUBLE PRECISION,           -- 1
  size_unit     TEXT,                       -- 'gal'
  display_size  TEXT,                       -- "1 gal"
  upc           TEXT,                       -- 12-digit UPC when available
  category      TEXT,                       -- 'dairy' | 'produce' | ...
  tags          TEXT[],                     -- ['organic', 'lactose-free']
  image_url     TEXT,
  source        TEXT,                       -- which adapter first indexed this
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_item_id ON products(item_id);
CREATE INDEX IF NOT EXISTS idx_products_upc ON products(upc) WHERE upc IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_products_name_trgm ON products USING gin (name gin_trgm_ops);

-- Need pg_trgm for fuzzy name matching
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- ============================================================================
-- product_store_prices: current cached prices per product per store
-- TTL'd via expires_at. Hot table, small (only items users have queried).
-- ============================================================================
CREATE TABLE IF NOT EXISTS product_store_prices (
  product_id       TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  store_id         TEXT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  price            NUMERIC(10, 2) NOT NULL,
  sale_price       NUMERIC(10, 2),
  on_sale          BOOLEAN DEFAULT FALSE,
  sale_ends_at     TIMESTAMPTZ,
  unit_price       NUMERIC(10, 4),          -- normalized $/std unit
  unit_price_label TEXT,                    -- "$3.49/gal"
  in_stock         BOOLEAN DEFAULT TRUE,
  source_url       TEXT,                    -- where we scraped/fetched this
  source_adapter   TEXT NOT NULL,           -- 'kroger-api' | 'walmart-api' | 'playwright-mariano' | ...
  fetched_at       TIMESTAMPTZ DEFAULT NOW(),
  expires_at       TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '24 hours'),
  PRIMARY KEY (product_id, store_id)
);

CREATE INDEX IF NOT EXISTS idx_psp_store ON product_store_prices(store_id);
CREATE INDEX IF NOT EXISTS idx_psp_expires ON product_store_prices(expires_at);
CREATE INDEX IF NOT EXISTS idx_psp_on_sale ON product_store_prices(on_sale) WHERE on_sale = TRUE;

-- ============================================================================
-- price_history: long-term snapshots for trend charts
-- Partitioned by month eventually; for now a single table is fine.
-- ============================================================================
CREATE TABLE IF NOT EXISTS price_history (
  id               BIGSERIAL PRIMARY KEY,
  product_id       TEXT NOT NULL,
  store_id         TEXT NOT NULL,
  price            NUMERIC(10, 2) NOT NULL,
  on_sale          BOOLEAN DEFAULT FALSE,
  fetched_at       TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ph_product_store ON price_history(product_id, store_id, fetched_at DESC);
CREATE INDEX IF NOT EXISTS idx_ph_fetched ON price_history(fetched_at);

-- ============================================================================
-- item_mappings: how generic grocery items map to real products per chain
-- Lets us say "when user adds 'milk', at Mariano's it means Kroger SKU 0001234"
-- ============================================================================
CREATE TABLE IF NOT EXISTS item_mappings (
  item_id          TEXT NOT NULL,           -- generic, 'milk-gallon'
  chain            TEXT NOT NULL,           -- 'kroger', 'walmart', etc.
  product_id       TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  confidence       NUMERIC(3, 2) DEFAULT 1.0,  -- 0.0 to 1.0
  is_default       BOOLEAN DEFAULT FALSE,   -- the one we pick when auto-selecting
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (item_id, chain, product_id)
);

CREATE INDEX IF NOT EXISTS idx_im_item_chain ON item_mappings(item_id, chain);

-- ============================================================================
-- scrape_runs: health/monitoring log for each adapter run
-- ============================================================================
CREATE TABLE IF NOT EXISTS scrape_runs (
  id               BIGSERIAL PRIMARY KEY,
  adapter          TEXT NOT NULL,
  store_id         TEXT,
  started_at       TIMESTAMPTZ DEFAULT NOW(),
  finished_at      TIMESTAMPTZ,
  status           TEXT,                    -- 'running' | 'success' | 'error'
  items_found      INT,
  prices_updated   INT,
  error            TEXT,
  duration_ms      INT
);

CREATE INDEX IF NOT EXISTS idx_sr_adapter_started ON scrape_runs(adapter, started_at DESC);

-- ============================================================================
-- Views & helper functions
-- ============================================================================

-- Active (non-expired) prices with store join
CREATE OR REPLACE VIEW v_current_prices AS
SELECT
  psp.*,
  p.item_id,
  p.name       AS product_name,
  p.brand,
  p.display_size,
  p.tags,
  s.name       AS store_name,
  s.chain,
  s.city
FROM product_store_prices psp
JOIN products p ON p.id = psp.product_id
JOIN stores   s ON s.id = psp.store_id
WHERE psp.expires_at > NOW()
  AND s.active = TRUE;

-- Best (lowest) current price per item across all stores
CREATE OR REPLACE VIEW v_best_prices AS
SELECT DISTINCT ON (p.item_id)
  p.item_id,
  psp.product_id,
  psp.store_id,
  p.brand,
  p.display_size,
  COALESCE(psp.sale_price, psp.price) AS effective_price,
  psp.unit_price,
  psp.unit_price_label,
  psp.on_sale,
  psp.fetched_at
FROM product_store_prices psp
JOIN products p ON p.id = psp.product_id
WHERE psp.expires_at > NOW()
ORDER BY p.item_id, COALESCE(psp.sale_price, psp.price) ASC;
