# GroceryBuddy

Smart grocery list and price comparison app for the Palatine, IL area. Type "milk", get the right product auto-picked based on your preferences, compare real per-unit prices across 18 local stores, and plan the cheapest multi-store route.

## Stack
- React 19 + Vite + TypeScript
- Tailwind CSS v4
- Zustand 5 (state, persisted to localStorage)
- react-router v7
- motion/react for animations
- lucide-react for icons

## Run It
```bash
npm install
npm run dev      # start vite dev server (port 5173)
npm run build    # type-check + production build
npm run lint     # eslint
```

## Project Structure
```
src/
  App.tsx                    # router setup
  main.tsx                   # entry point
  index.css                  # tailwind + global styles
  components/
    dashboard/               # HomePage widgets
    grocery-list/            # SmartInput, ItemCard, VariantPicker, etc.
    layout/                  # AppShell, BottomNav, TopBar, Sidebar
    prices/                  # ComparePage building blocks
    route/                   # RoutePage building blocks
    stores/                  # StoresPage building blocks
    ui/                      # generic primitives (Card, Badge, Modal, etc.)
  pages/                     # one file per route
  stores/                    # zustand stores (grocery, price, settings, etc.)
  data/                      # mock data (items, prices, variants, stores, deals, recipes)
  utils/                     # unit conversion, variant selection, route optimization, etc.
  types/                     # shared TypeScript interfaces
```

## Key Features
- **Smart variant selection** -- auto-picks the right product based on dietary filters and purchase history
- **Unit price normalization** -- fair cross-size comparison ($/gal, $/lb, $/ea)
- **Multi-store route optimizer** -- cheapest, balanced, or fastest strategies
- **Google Maps export** -- lat/lng waypoints with return-home round trip
- **List imports** -- paste text, Apple Reminders (clipboard), Google Shopping List (simulated)
- **18 stores** -- real addresses and coordinates across Palatine, IL

## Planning & Documentation
Detailed planning, feature backlog, and architectural decisions live in Derek's Obsidian vault:
`~/Documents/Obsidian Vault/Projects/GroceryBuddy/`

The `_docs/` folder in this repo mirrors a subset of those notes for anyone reading the code without Obsidian access. See `_docs/README.md` for the index.

## Current State
Frontend shell is complete with mock data. Backend/scraping is planned but not built. See `_docs/scraping-plan.md` or the Obsidian note "Backend & Scraping Plan" for details.
