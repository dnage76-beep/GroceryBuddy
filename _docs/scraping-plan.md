# Backend & Scraping Plan

How to replace mock data with real prices. Full scraping reference doc lives at `../SCRAPING_PLAN.md`; this note captures the key decisions and nuances.

## Architecture
```
Browser (React app)
    |
    v
Backend API (Node/Express or Bun/Hono)
    |
    v
Scraping Workers (per-store adapters)
    |
    v
Database (Postgres)
```

The frontend doesn't change much -- it just fetches from an API instead of importing mock data.

## How Instacart Actually Does It
Not scraping. **Direct partnerships** with retailers. Each store sends Instacart a product catalog feed via:
- Direct API integrations (retailer pushes price/inventory updates)
- EDI (same format retailers use with distributors/POS systems)
- Catalog management platforms (Salsify, Syndigo)

The retailer *wants* Instacart to have accurate data because Instacart is a sales channel for them. We can't get these feeds without a partnership.

## Data Access Strategies (by viability)

### Legit APIs (best case)
- **Kroger developer API** (`developer.kroger.com`) -- covers Mariano's and Jewel-Osco. Free signup, OAuth, product search and pricing by store location. Probably approved for a real App Store app. **Highest value first target.**
- **Walmart affiliate API** -- product search and pricing, designed for deal/price apps
- **Target Redsky API** -- technically internal/unofficial, no developer program, would need scraping

### Playwright scraping (medium effort)
For stores without APIs: Jewel-Osco (if Kroger API isn't enough), Whole Foods, H Mart, Meijer, Fresh Thyme
- Set store ZIP to 60067 (Palatine)
- Search each item, extract price from DOM
- Stealth plugin, rotating user agents, 1 req per 2 sec throttling

### Weekly ad parsing (last resort)
ALDI, Trader Joe's, Lidl -- limited online pricing
- Scrape HTML flyers or PDFs
- Only captures sale items, not full catalog

### Out of reach
- **Costco** -- behind membership wall, no public API, aggressive anti-bot
- **Instacart itself** -- ToS prohibits scraping, aggressive detection

## The Scale Problem
- 18 stores × ~30K SKUs each = ~540K product-store combinations
- With daily price history: 100M+ rows after a year
- Plus dietary tags, unit prices, sale flags, timestamps

## The Insight
**Don't index everything.** Users only care about items they actually buy. Typical grocery list is 10-30 items.

### Two-tier approach
1. **On-demand pricing.** When user adds "milk," fetch prices for milk variants across their nearby stores at that moment. Cache 24 hours. Most users will only ever touch a few thousand unique items total.
2. **Background catalog index.** Lightweight product table (name, brand, category, UPC, size -- no prices). ~50-100MB. Build once from Kroger/Walmart APIs, refresh weekly. Powers search and autocomplete.

This keeps the hot dataset small, the scraping footprint minimal, and the cost manageable.

## Database Schema (Postgres, not SQLite)
SQLite can't handle concurrent users. Use Supabase or Railway for managed Postgres.

- **`products`** -- ~100K rows, the catalog index
- **`product_store_prices`** -- ~50K active rows with TTL, expires_at column for cache invalidation
- **`price_history`** -- partitioned by month, older partitions compressed/archived
- **`user_item_mappings`** -- user-specific pinning ("when I say milk, I mean Fairlife 2% 52oz")
- **`stores`** -- static data, 18 rows for now

## Scheduling
- Daily scrape at 3 AM (prices don't change more often)
- 48-hour staleness threshold -> show "last updated" badge
- Exponential backoff on failure, 3 retries
- Health checks per adapter -- alert on scrape failures (individual store adapters fail independently)

## Build Order
1. **Phase 1:** Backend API skeleton, Postgres schema, Kroger API adapter (covers 2 stores)
2. **Phase 2:** Walmart API adapter + item matching engine (fuse.js + confidence scores)
3. **Phase 3:** Playwright adapters for top 3-4 stores without APIs
4. **Phase 4:** Scheduling, caching, price history snapshots, TTL expiration
5. **Phase 5:** Frontend integration (loading states, "last updated" badges, error handling)
6. **Phase 6:** Remaining store adapters + user product pinning UI

## Legal Stance
- Scraping public prices is generally legal (hiQ v. LinkedIn precedent)
- Respect robots.txt
- Don't bypass CAPTCHAs or login walls
- Use official APIs where available
- User-Agent identifies the app, not impersonating a browser
- Cache aggressively to minimize request volume

## Dependencies (future)
- `playwright` + stealth plugin
- `cheerio` for HTML parsing
- `drizzle-orm` + `postgres` (or Supabase client)
- `node-cron` for scheduling
- `fuse.js` for fuzzy item matching
