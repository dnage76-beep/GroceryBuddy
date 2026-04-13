# Intelligence & UX Roadmap

How to make GroceryBuddy feel like magic. The variant/price comparison system we built is a second-order feature. The first-order feature is the app knowing what the user wants before they do.

## The Core Problem
User types "chicken." There are 47 results: bone-in thighs, boneless breast, organic whole, rotisserie, tenders, ground, frozen nuggets. User just wants chicken for dinner. Too many choices = paralysis.

## How The Best Apps Solve It

### Instacart -- "Buy it again" dominates everything
After first order, Instacart barely shows search results. It shows YOUR chicken -- the one you bought last time. Purchase history predicts next purchase with ~80% accuracy for staples. **We have `purchaseHistory` but only at the variant level -- should also track item-level patterns.**

### Amazon Fresh -- progressive disclosure
They don't show 47 chickens. They show 5 categories first: Breasts, Whole, Thighs, Ground, Tenders. Pick category, THEN see brands. Two 5-choice decisions beat one 47-choice decision. **We jump straight to brand variants -- missing the middle "what kind" layer.**

### AnyList / OurGroceries -- don't solve it
Just store text. "Chicken" means whatever you grab at the store. No price comparison. Users love the simplicity. **Lesson: most people don't want to decide at list-building time. They want to decide at the store.**

### Flipp / Basket -- sale-driven discovery
Flip the model: "show me what's cheap and I'll plan around that." Works for deal-hunters but not everyone.

## The Three Layers (what to build)

### Layer 1: Smart defaults, zero decisions (DONE)
User types "chicken" -> we add "Chicken Breast (boneless)" (most common national pick, eventually what THIS user buys) -> auto-pick variant based on preferences. Never have to choose anything. **Already built.**

### Layer 2: Easy override when they care (PARTIAL)
Tapping the brand opens the variant picker. Built.

**Missing:** Tapping the item NAME should show the category level: "Did you mean breasts, thighs, whole, or ground?" That middle layer we don't have. This matters when the default is wrong for today's meal (user wants whole chicken but default is breasts).

### Layer 3: Learn and disappear (NOT STARTED) -- **BIGGEST WIN**
After 3-4 trips, app predicts entire list. "You buy milk, eggs, bananas, and chicken breast every week. Bread and butter every 2 weeks. Rice once a month." A "suggested restock" section on ListPage that's one-tap to re-add all regulars.

**This is the magic moment** -- app goes from useful to indispensable.

## Purchase Pattern Learning (how to build Layer 3)

### Data to track
- Which items get added to lists (item ID + timestamp)
- Which items get checked off (actual purchase confirmation)
- Frequency/cadence between additions of same item
- Which variants get chosen, which get overridden

### Storage
All client-side to start (Zustand persisted). Move server-side when we have a backend.

```typescript
interface PurchasePattern {
  itemId: string;
  addCount: number;        // how many times added to list
  checkCount: number;      // how many times actually purchased
  lastAddedAt: number;     // timestamp
  averageCadenceDays: number;  // inferred restock interval
  preferredVariantId?: string;
}
```

### The "Suggested Restock" feature
- Calculate days since last purchase for each pattern
- If days elapsed >= average cadence, item is "due"
- Show top ~10 due items at top of ListPage as chips: "Looks like restock time -- add your usual?"
- One tap adds them all with pre-selected variants

### Edge cases
- New users: fall back to QuickAddChips (what we have now)
- Seasonal items: detect by looking at gap between uses (>30 days = occasional, don't suggest aggressively)
- Skipped weeks: don't spam suggestions if user manually builds a list without the "usual" items

## Category-Level Browse (Layer 2 completion)
When user taps item name (not brand), show middle layer:

```
Tap "Chicken" on list ->
  [ Breasts ] [ Thighs ] [ Whole ] [ Ground ] [ Tenders ]
     ^ current pick
```

Requires:
- Adding a `productSubcategory` field to mock items (e.g., chicken-breast, chicken-thigh, chicken-whole, chicken-ground)
- New modal or inline picker for subcategory selection
- Re-running variant selector after subcategory change

## Other Intelligence Ideas

### Meal-based list building
"Taco Tuesday" -> adds ground beef, tortillas, cheese, lettuce, salsa, sour cream in one tap. Recipe-driven shopping. Good for meal planners, not just restock.

### Budget-aware suggestions
Already tracking `monthlyBudget` in settings. As list grows, show progress toward budget and suggest cheaper variants when approaching cap.

### "What's on sale this week" prompt
When opening the app, show top 3-5 relevant sales based on the user's usual items. "Your usual chicken breast is $1.50 off at Mariano's this week."

### Multi-user household sync
Shared lists between family members. Real-time sync. Huge for couples and families. Requires backend.

### Barcode scan for pantry tracking
Scan items as you use them -> app knows what you need to restock. Futuristic but not impossible -- camera + UPC lookup against catalog.

## Priority Order
1. **Purchase pattern learning + Suggested Restock** (biggest UX win, mostly client-side)
2. **Category-level browse / subcategory picker** (completes Layer 2)
3. **Meal-based list building** (differentiated feature vs competitors)
4. **"What's on sale" home screen prompt** (re-engagement hook)
5. **Multi-user household sync** (needs backend)
6. **Barcode scanning** (cool but deferrable)
