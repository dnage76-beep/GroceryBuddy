# Feature Backlog

Everything still to build. Ordered loosely by priority within sections.

## Near-term (client-side, no backend needed)

### Intelligence
- [ ] **Purchase pattern learning** -- track item add/check frequency and cadence (see [intelligence-roadmap.md](./intelligence-roadmap.md))
- [ ] **Suggested Restock** section on ListPage -- show items "due" based on cadence, one-tap add all
- [ ] **Subcategory picker** -- tap item name to show middle layer (Breasts vs Thighs vs Whole for "Chicken")
- [ ] Track item-level purchase history, not just variant-level
- [ ] Cadence detection for staple vs occasional items

### Variants & Data
- [ ] Expand variant catalog beyond 15 items (full 67 items eventually)
- [ ] Add `productSubcategory` field for category-level browse
- [ ] Nutrition info fields (calories, protein, etc.) per variant
- [ ] Allergen flags (peanut, tree nut, shellfish, gluten) per variant

### UI Polish
- [ ] "Last updated" badge on prices (ghost feature until real data, but design it now)
- [ ] Loading skeleton states for Compare / Route pages
- [ ] Empty states for every section
- [ ] Dark mode toggle
- [ ] Better haptic feedback on mobile

### Smart features
- [ ] Meal-based list building ("Taco Tuesday" button adds all taco ingredients)
- [ ] Recipe import (paste ingredients list, auto-add to grocery list)
- [ ] Budget progress bar on list page, warn when approaching monthly cap
- [ ] "What's on sale this week" home screen section

### Import/Export
- [ ] Native Apple Reminders API integration (when packaged as iOS app, not clipboard hack)
- [ ] Google Tasks API for real Google Shopping List sync
- [ ] Export list as plain text / email / share sheet
- [ ] Import from photo (OCR a handwritten list)

## Backend-required (blocked until backend exists)

See [scraping-plan.md](./scraping-plan.md) for architecture details.

### Core backend
- [ ] Backend API skeleton (Node/Express or Bun/Hono)
- [ ] Postgres schema (products, product_store_prices, price_history, user_item_mappings, users)
- [ ] Authentication (Apple Sign-In, Google Sign-In, email)
- [ ] User accounts and settings sync across devices

### Scraping adapters
- [ ] Kroger developer API adapter (Mariano's, Jewel-Osco) -- **highest priority, legit access**
- [ ] Walmart affiliate API adapter
- [ ] Playwright adapter framework (stealth, throttling, retry logic)
- [ ] Whole Foods Playwright adapter
- [ ] Meijer Playwright adapter
- [ ] Fresh Thyme Playwright adapter
- [ ] H Mart Playwright adapter
- [ ] Weekly ad parser for ALDI
- [ ] Weekly ad parser for Trader Joe's
- [ ] Weekly ad parser for Lidl

### Item matching
- [ ] Fuzzy name matcher (fuse.js + Levenshtein + category)
- [ ] UPC-based exact matching when available
- [ ] Confidence scoring (0-1)
- [ ] User product pinning UI ("When you say Milk, do you mean X?")
- [ ] Pin persistence per user
- [ ] "Unpinned items" warning badge

### Scheduling & caching
- [ ] Daily cron (3 AM)
- [ ] 24-hour TTL on prices, stale badge after 48 hours
- [ ] Retry logic with exponential backoff
- [ ] Per-adapter health monitoring
- [ ] Price history daily snapshots
- [ ] Trend charts on item detail page

### Frontend integration
- [ ] Replace mock data imports with API fetches
- [ ] Loading/error states on all price displays
- [ ] Offline mode with cached prices
- [ ] Pull-to-refresh on list/compare/route pages

## Social / Multi-user

- [ ] Household sharing (multiple users, one list, real-time sync)
- [ ] Assign items to household members
- [ ] Check-off notifications (when your partner grabs something)
- [ ] Shopping assignment: "I got milk" prevents duplicates

## Advanced / Futuristic

- [ ] Barcode scanner for inventory tracking
- [ ] Pantry management (track what you have, not just what you need)
- [ ] "Running low" predictions based on usage patterns
- [ ] Voice input ("Hey Siri, add milk to grocery list")
- [ ] Apple Watch app (check off items while shopping)
- [ ] Widget for iOS home screen (quick add)
- [ ] Shortcuts integration
- [ ] CarPlay integration (hands-free list review)

## Monetization (if going commercial)

- [ ] Premium tier ($2.99/mo or $19.99/yr)
- [ ] Free tier: single user, limited stores
- [ ] Premium: household sharing, unlimited stores, price history charts, meal planning
- [ ] Affiliate revenue from Walmart/Kroger partner APIs
- [ ] Sponsored "this week's deals" placements (clearly labeled)

## Deferred / Parking Lot

Ideas we talked about but decided not to chase yet:
- Scraping Instacart directly (ToS violation, aggressive detection)
- Costco integration (behind membership wall, no API)
- Building our own store-partner integrations (not feasible as solo project)
- Full nutrition label OCR from product images (too error-prone)
