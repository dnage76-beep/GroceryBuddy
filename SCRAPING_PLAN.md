# Grocery Price Scraping -- Implementation Plan

## Goal
Replace mock price data with real, up-to-date prices scraped from grocery store websites in the Palatine, IL area.

---

## Architecture Overview

```
Browser (React app)
    |
    v
Backend API (Node/Express or Bun)
    |
    v
Scraping Workers (per-store adapters)
    |
    v
Database (SQLite or Postgres)
```

The frontend stays the same -- it just fetches from the API instead of importing mock data. Scraping runs on a schedule server-side, never in the browser.

---

## Phase 1: Backend API + Database

**Stack:** Node.js + Express (or Bun + Hono) + SQLite (easy local dev, upgrade to Postgres later)

**Tables:**
- `stores` -- id, name, address, lat, lng, type, etc.
- `items` -- id, name, category, unit, brand
- `prices` -- item_id, store_id, price, sale_price, sale_ends, scraped_at
- `price_history` -- item_id, store_id, price, recorded_at (daily snapshots)

**API Endpoints:**
- `GET /api/prices?items=id1,id2&stores=id1,id2` -- current prices
- `GET /api/prices/history?item=id&store=id` -- price trend data
- `GET /api/deals` -- active sales across all stores
- `GET /api/stores` -- store list with metadata
- `POST /api/scrape/trigger` -- manual scrape trigger (admin only)

---

## Phase 2: Store Scrapers

Each store gets its own adapter module. Three scraping strategies depending on what the store exposes:

### Strategy A: Public API / Weekly Ad API
**Stores:** Walmart, Target, Costco (Instacart proxy)
- Walmart has a product search API (via affiliate program or reverse-engineered)
- Target's Redsky API returns pricing by store location
- These are the most reliable and fastest

### Strategy B: Headless Browser (Playwright)
**Stores:** Jewel-Osco, Mariano's (Kroger family), Whole Foods, H Mart
- Use Playwright to load the store's online shopping page
- Set the store location/ZIP to 60067 (Palatine)
- Search for each item, extract price from DOM
- Handle anti-bot: rotate user agents, add delays, use stealth plugin

### Strategy C: Weekly Ad / Flyer Parsing
**Stores:** ALDI, Lidl, Trader Joe's (limited online pricing)
- Scrape their weekly ad pages or PDF flyers
- Use OCR (Tesseract) or structured HTML parsing for prices
- Less granular -- mainly captures sale items, not full catalog

### Adapter Interface
```typescript
interface StoreAdapter {
  storeId: string;
  name: string;
  scrape(itemNames: string[]): Promise<ScrapedPrice[]>;
}

interface ScrapedPrice {
  itemName: string;
  price: number;
  unit: string;
  onSale: boolean;
  salePrice?: number;
  saleEnds?: string;
  confidence: number; // 0-1, how sure we matched the right product
}
```

Each adapter handles its own login, pagination, and error recovery.

---

## Phase 3: Item Matching

The hardest part. "Milk" on your list could match dozens of products. We need fuzzy matching.

**Approach:**
1. Normalize item names (lowercase, remove plurals, expand abbreviations)
2. Each adapter returns candidate matches with confidence scores
3. Prefer exact UPC matches when available
4. Fall back to name similarity (Levenshtein distance + category match)
5. Let user confirm/pin specific products the first time ("When you say Milk, do you mean Fairlife 2% or Great Value Whole?")
6. Store pinned mappings in `item_product_map` table

---

## Phase 4: Scheduling + Caching

- **Cron job** runs scraping once per day (e.g., 3 AM) -- prices don't change more often than that
- **Stale threshold:** prices older than 48 hours get flagged with a "last updated" badge
- **Rate limiting:** max 1 request per 2 seconds per store domain to avoid bans
- **Retry logic:** 3 retries with exponential backoff per failed scrape
- **Price history:** snapshot current prices into `price_history` table daily for trend charts

---

## Phase 5: Frontend Integration

Minimal changes needed:
1. Replace `usePriceStore` mock data initialization with an API fetch
2. Add loading/error states to ComparePage and RoutePage
3. Add "last updated" timestamp to price displays
4. Add product pinning UI (modal when ambiguous match detected)

---

## Legal / Ethical Considerations

- Scraping publicly visible prices is generally legal (see hiQ v. LinkedIn)
- Respect `robots.txt` -- skip stores that explicitly disallow scraping
- Don't scrape behind login walls or bypass CAPTCHAs
- Cache aggressively to minimize request volume
- Consider using official affiliate APIs where available (Walmart, Target)
- Add a `User-Agent` string identifying the app, not impersonating a browser

---

## Recommended Build Order

1. **Week 1:** Backend API skeleton + SQLite schema + one easy adapter (Walmart or Target API)
2. **Week 2:** Playwright-based adapters for Kroger family (Mariano's, Jewel-Osco)
3. **Week 3:** Item matching engine + product pinning
4. **Week 4:** Scheduling, caching, price history snapshots
5. **Week 5:** Frontend integration, error states, "last updated" UI
6. **Week 6:** Remaining store adapters + testing + polish

---

## Dependencies to Add

```
playwright          -- headless browser scraping
cheerio             -- HTML parsing for simpler pages
better-sqlite3      -- SQLite driver (or drizzle-orm for type safety)
node-cron           -- scheduling
fuse.js             -- fuzzy item name matching
```

---

## Risks

| Risk | Mitigation |
|------|------------|
| Stores change their DOM/API | Each adapter is isolated; breakage in one doesn't affect others. Add health checks that alert on scrape failures. |
| Anti-bot detection | Playwright stealth plugin, request throttling, rotating user agents. Worst case, fall back to weekly ad data. |
| Inaccurate item matching | Confidence scores + user pinning. Never show a price with <0.5 confidence without a warning badge. |
| Legal pushback | Stick to public data, respect robots.txt, use official APIs when available. |
