# GroceryBuddy -- Project Instructions

## What this is
Grocery list + price comparison app for Palatine, IL. React 19 + Vite + TypeScript + Tailwind v4 + Zustand 5. Frontend shell only, no backend yet.

## Documentation lives in two places
1. **Obsidian vault (source of truth):** `/Users/Nagel/Documents/Obsidian Vault/Projects/GroceryBuddy/`
2. **Repo mirror:** `_docs/` in this repo

When you ship a feature, make a decision, or learn something that changes the project picture, use the **sync-docs** skill at `.claude/skills/sync-docs/SKILL.md` to keep both in sync. Obsidian first, repo mirror second.

## Key files to know
- `src/data/productCatalog.ts` -- 53 product variants for 15 key items
- `src/data/mockPrices.ts` -- generates variant-specific prices per store
- `src/utils/variantSelector.ts` -- smart variant auto-selection priority chain
- `src/utils/unitConversion.ts` -- normalizes prices to standard units
- `src/stores/useGroceryStore.ts` -- grocery list + purchaseHistory (persisted)
- `src/stores/usePriceStore.ts` -- price lookups, variant-aware
- `src/stores/useSettingsStore.ts` -- dietary filters + preferred stores

## Conventions
- Zustand stores are persisted to localStorage via middleware
- Mock data imports, no network calls yet
- Variant-first pricing with fallback to legacy mockId lookup for backward compat
- Paper/sketchy aesthetic -- custom fonts, hand-drawn feel

## Before recommending code changes
- Read the relevant file first, don't guess at structure
- If the change touches variant pricing, check both `usePriceStore` and `mockPrices.ts`
- If the change adds a feature or resolves an open question, run sync-docs afterward
