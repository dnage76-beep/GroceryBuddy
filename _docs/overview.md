# GroceryBuddy

A grocery list and price comparison app for the Palatine, IL area. Lets users build a shopping list, auto-picks the best product variant based on preferences, compares prices across 18 local stores, and plans optimal multi-store routes.

## Codebase
- **Location:** `/Users/Nagel/Coding Apps /GroceryBuddy`
- **Stack:** React 19, Vite, TypeScript, Tailwind v4, Zustand 5, react-router v7
- **Backend:** None yet -- all mock data in `src/data/`
- **Scraping plan:** [scraping-plan.md](./scraping-plan.md)

## Vision
Feel like magic. User types "milk," app picks the right product based on their preferences (organic, etc.), compares real per-unit prices across nearby stores, and plans the cheapest route. All without making the user think.

## Pages Built
- **HomePage** -- dashboard
- **ListPage** -- smart grocery list with variant auto-selection
- **ComparePage** -- price comparison (Summary / By Item / By Store views)
- **RoutePage** -- multi-store route optimizer with Google Maps export
- **StoresPage** -- browse 18 local stores
- **SettingsPage** -- dietary filters, preferred stores, budget

## Related Docs
- [current-state.md](./current-state.md) -- what's actually built and working
- [scraping-plan.md](./scraping-plan.md) -- how to get real data
- [intelligence-roadmap.md](./intelligence-roadmap.md) -- making it feel like magic
- [feature-backlog.md](./feature-backlog.md) -- everything still to build
- [open-questions.md](./open-questions.md) -- decisions to make
