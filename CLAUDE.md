# GroceryBuddy -- Project Instructions

## What this is
Grocery list + price comparison app for Palatine, IL. React 19 + Vite + TypeScript + Tailwind v4 + Zustand 5 frontend, plus a Hono/Node backend in `server/` that ingests real store prices into Supabase and serves them over `/api` routes.

## Run it
- `npm run dev` -- frontend (Vite, localhost:5173)
- `npx tsx server/index.ts` -- backend API (endpoint list in that file's header comment)
- `npm run build` (tsc -b && vite build), `npm run lint`
- Backend needs `.env.local` (Supabase + Kroger creds; see that file for key names). `VITE_USE_LIVE_PRICES` toggles the frontend between mock and live data.

## Documentation lives in two places
1. **Obsidian vault (source of truth):** `/Users/Nagel/Obsidian/Obsidian Vault/Projects/GroceryBuddy/`
2. **Repo mirror:** `_docs/` in this repo

When you ship a feature, make a decision, or learn something that changes the project picture, run the **sync-docs** skill (`.claude/skills/sync-docs/SKILL.md`). Vault first, repo mirror second.

## Key files to know
Frontend:
- `src/data/productCatalog.ts` -- product variant catalog
- `src/data/mockPrices.ts` -- variant-specific mock prices per store
- `src/utils/variantSelector.ts` -- variant auto-selection priority chain
- `src/utils/unitConversion.ts` -- normalizes prices to standard units
- `src/stores/useGroceryStore.ts` -- grocery list + purchaseHistory (persisted)
- `src/stores/usePriceStore.ts` -- price lookups, variant-aware
- `src/stores/useSettingsStore.ts` -- dietary filters + preferred stores

Backend (`server/`):
- `server/index.ts` -- Hono API entry
- `server/adapters/<chain>/` -- per-store price ingest (kroger, aldi, costco, wholefoods, heb, target, bls, synthetic)
- `server/lib/price-cascade.ts` -- price resolution logic
- `server/db/` -- Supabase client + schema

## Conventions
- Zustand stores persist to localStorage via middleware
- Variant-first pricing with fallback to legacy mockId lookup for backward compat
- Paper/sketchy aesthetic -- custom fonts, hand-drawn feel

## Before changing code
- Read the relevant file first, don't guess at structure
- Variant-pricing changes: check both `usePriceStore` and `mockPrices.ts` (and `server/lib/price-cascade.ts` if live prices are involved)
- If the change adds a feature or resolves an open question, run sync-docs afterward
