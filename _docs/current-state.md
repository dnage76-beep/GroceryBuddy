# Current State

What's actually built and verified working as of 2026-04-09.

## Smart Item Intelligence (DONE)
Two-level product model: generic items ("Whole Milk") and product variants ("Horizon Organic 1 gal"). Auto-picks the right variant based on preferences.

### Backend pieces
- **`src/utils/unitConversion.ts`** -- normalizes prices to standard units ($/gal, $/lb, $/ea) for fair cross-size comparison
- **`src/data/productCatalog.ts`** -- 53 product variants across 15 key items (milk, eggs, chicken, bread, butter, yogurt, cheddar, rice, pasta, olive oil, bananas, apples, coffee, cereal, paper towels)
- **`src/data/mockPrices.ts`** -- generates variant-specific prices per store with realistic markups (organic +30-40%, store brands -20%, premium brands excluded from ALDI/Walmart)
- **`src/utils/variantSelector.ts`** -- priority chain: purchase history > dietary filters > cheapest at preferred stores > overall cheapest > conventional default

### Stores updated
- **`usePriceStore`** -- new `variantPrices` state, `getBestVariantPrice()` etc.
- **`useGroceryStore`** -- tracks `purchaseHistory` (last 50 variant choices, persisted)
- **`useSettingsStore`** -- dietary filters + preferred stores flow into variant selection

### UI pieces
- **SmartInput** -- autocomplete shows brand + reason + price per suggestion
- **GroceryItemCard** -- shows brand, auto-pick reason, estimated price, tap to open variant picker
- **VariantPicker** modal -- all variants for an item, sorted cheapest first, with unit prices and dietary tags
- **CategoryGroup** -- passes variant picker callback through
- **ListSummary** -- total uses variant prices
- **QuickAddChips** -- fixed to run variant selection on add
- **ComparePage** -- Summary / By Item / By Store views all show brand names, unit price labels, variant-specific pricing
- **RoutePage** -- optimizer uses variant-aware pricing

## Other Features Built (before this session)
- Apple Reminders import (clipboard-based guide, App Store safe)
- Google Shopping List import (simulated OAuth)
- Paste-a-list import
- Google Maps route export with lat/lng waypoints and round-trip return-home
- Browser Geolocation API for route start
- 18 Palatine-area stores with real addresses and coordinates
- Sketchy paper aesthetic with custom fonts

## What Works End-to-End
Verified in browser:
1. Set "organic" filter in Settings -> add items via chips -> all auto-pick organic variants with reason text
2. 6 items totaling ~$25.86 using variant prices
3. Compare page shows unit prices ($4.69/gal, $0.65/lb) per store
4. Route page finds cheapest store (ALDI $14.16) using variant-aware pricing
5. Variant picker modal lets user override auto-selection, updates item and records choice to history

## Known Issues / Paper Cuts
- Only 15 of 67 items have variants. Rest fall back to generic pricing.
- Purchase history only tracks variant IDs, not frequency or timing patterns
- No "last updated" indication on prices (they're all mock anyway)
- No real backend -- all data in client bundle
