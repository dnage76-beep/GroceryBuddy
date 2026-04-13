# Open Questions

Decisions still to make. Update this as things get resolved.

## Product

### Who is this for?
- Budget-conscious shoppers who comparison shop? (current positioning)
- Health-focused shoppers with dietary restrictions? (organic, allergens)
- Families managing weekly meal planning and shared lists?
- All of the above is risky -- probably need to pick one primary audience

### What's the killer feature?
- Smart variant auto-selection (what we just built)
- Multi-store route optimization (differentiated vs AnyList/Instacart)
- Suggested Restock / purchase pattern learning (not built yet but biggest potential)
- Probably Suggested Restock -- nothing else does this well

### App Store or web?
- Native iOS via React Native / Capacitor?
- PWA with "Add to Home Screen"?
- Native gives access to Reminders, contacts, better notifications, widgets
- PWA is faster to ship, works everywhere

## Business Model

### Free, premium, or freemium?
- Free with affiliate revenue only (Walmart/Kroger referrals)?
- $2.99/mo premium for household sync + price history charts?
- One-time purchase $9.99?

### Geographic scope
- Start with Palatine, IL only? (current scope)
- Expand to Chicagoland?
- Nationwide requires way more scraping infrastructure
- Premium tier could unlock expanded geos

## Technical

### Backend hosting
- Supabase? (Postgres + auth + storage in one, generous free tier)
- Railway? (simple Node hosting)
- Fly.io? (good for background workers like scrapers)
- Self-host on home server?

### Scraping infrastructure
- One big scraper process or per-store workers?
- Where does Playwright run? (memory-heavy, needs ~500MB per browser instance)
- Residential proxies needed to avoid IP bans? Extra cost
- How to handle CAPTCHAs when they appear?

### Real-time vs batch
- Scrape on user demand (slow, cold cache) or pre-warm popular items (expensive)?
- Probably hybrid: pre-warm top 500 items, on-demand for the rest

### Mobile framework
- React Native (reuse most code, one codebase for iOS + Android)
- Capacitor (wrap existing web app in native shell, minimal changes)
- Native Swift rewrite (best UX but doubles work)
- Leaning Capacitor for speed, upgrade to React Native later if needed

## Legal / Risk

### How aggressive to be with scraping?
- Only sites that allow it via robots.txt?
- Everything that's publicly visible?
- Where's the line between "price comparison" and "data theft"?

### What if a store sends a cease-and-desist?
- Have a plan: drop that adapter, show "prices not available" state
- Document that we only scrape publicly visible data
- Have a contact email for store relations

### User data / privacy
- What do we collect? (list contents, purchase history, preferences)
- Where is it stored? (local only? server-synced?)
- How do we comply with CCPA / GDPR?
- Privacy policy needs to be clear before App Store submission

## Design / UX

### Does the sketchy paper aesthetic scale?
- Currently looks great on the existing pages
- Might feel out of place if we add charts, graphs, data tables
- Alternative: keep paper aesthetic on primary screens, use cleaner style for data-dense views

### How much to guide vs get out of the way?
- Too much guidance: feels patronizing, slow
- Too little: back to 47-chicken problem
- Current instinct: defaults + easy override, no forced choices

## Competitive

### Who do we actually compete with?
- Flipp (sale/flyer browser)
- Basket (price comparison)
- AnyList (premium list app, no prices)
- Instacart (delivery, not price-focused)
- Target/Walmart/Kroger apps (single-store, not cross-store)
- **We're closest to Basket but with better UX and route optimization**

### What's our moat?
- Purchase pattern learning (nobody does this well yet)
- Multi-store route optimization (underrated)
- Local geo focus (Palatine today, could template to other metros)

## Needs User Decision
Derek, these are the ones that need your input specifically:
- [ ] Primary audience -- who is this really for?
- [ ] Free vs premium -- are you trying to make money or portfolio piece?
- [ ] Scope -- Palatine only or scale plan?
- [ ] iOS-first or web-first?
- [ ] Timeline -- launch when? MVP target?
