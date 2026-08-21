// Shared canonical item catalog.
//
// Every adapter (Kroger API, Playwright scrapers, BLS, synthetic) imports
// this list. Each item maps to a generic item_id used across the DB and
// frontend, plus one or more search terms for store APIs/scrapers.

export interface CanonicalItem {
  itemId: string;
  category: string;
  terms: string[];
}

export const CANONICAL_ITEMS: CanonicalItem[] = [
  // Dairy
  { itemId: 'milk-gallon',   category: 'dairy',  terms: ['whole milk gallon', 'milk 1 gallon'] },
  { itemId: 'eggs',          category: 'dairy',  terms: ['large eggs dozen', 'eggs 12 count'] },
  { itemId: 'butter',        category: 'dairy',  terms: ['butter 1 lb', 'unsalted butter'] },
  { itemId: 'cheddar',       category: 'dairy',  terms: ['cheddar cheese block 8 oz'] },
  { itemId: 'greek-yogurt',  category: 'dairy',  terms: ['greek yogurt plain 32 oz'] },
  { itemId: 'cream-cheese',  category: 'dairy',  terms: ['cream cheese 8 oz'] },
  { itemId: 'sour-cream',    category: 'dairy',  terms: ['sour cream 16 oz'] },

  // Meat
  { itemId: 'chicken-breast',category: 'meat',   terms: ['boneless skinless chicken breast'] },
  { itemId: 'ground-beef',   category: 'meat',   terms: ['ground beef 1 lb', '80/20 ground beef'] },
  { itemId: 'bacon',         category: 'meat',   terms: ['bacon 16 oz'] },
  { itemId: 'salmon',        category: 'meat',   terms: ['salmon fillet'] },
  { itemId: 'pork-chops',    category: 'meat',   terms: ['boneless pork chops'] },
  { itemId: 'deli-turkey',   category: 'meat',   terms: ['sliced deli turkey'] },

  // Produce
  { itemId: 'bananas',       category: 'produce',terms: ['bananas'] },
  { itemId: 'apples',        category: 'produce',terms: ['gala apples', 'fuji apples'] },
  { itemId: 'avocados',      category: 'produce',terms: ['hass avocados'] },
  { itemId: 'tomatoes',      category: 'produce',terms: ['roma tomatoes'] },
  { itemId: 'lettuce',       category: 'produce',terms: ['romaine lettuce'] },
  { itemId: 'onions',        category: 'produce',terms: ['yellow onions'] },
  { itemId: 'potatoes',      category: 'produce',terms: ['russet potatoes 5 lb'] },
  { itemId: 'bell-peppers',  category: 'produce',terms: ['bell peppers'] },
  { itemId: 'garlic',        category: 'produce',terms: ['garlic bulb'] },
  { itemId: 'lemons',        category: 'produce',terms: ['lemons'] },

  // Bakery
  { itemId: 'bread-white',   category: 'bakery', terms: ['white sandwich bread'] },
  { itemId: 'bread-wheat',   category: 'bakery', terms: ['wheat sandwich bread'] },
  { itemId: 'tortillas',     category: 'bakery', terms: ['flour tortillas 10 count'] },
  { itemId: 'bagels',        category: 'bakery', terms: ['plain bagels 6 count'] },

  // Pantry
  { itemId: 'pasta',         category: 'pantry', terms: ['spaghetti pasta 1 lb'] },
  { itemId: 'pasta-sauce',   category: 'pantry', terms: ['marinara pasta sauce 24 oz'] },
  { itemId: 'rice',          category: 'pantry', terms: ['long grain white rice'] },
  { itemId: 'olive-oil',     category: 'pantry', terms: ['extra virgin olive oil'] },
  { itemId: 'cereal',        category: 'pantry', terms: ['cheerios cereal', 'honey nut cheerios'] },
  { itemId: 'coffee',        category: 'pantry', terms: ['ground coffee 12 oz'] },
  { itemId: 'peanut-butter', category: 'pantry', terms: ['creamy peanut butter'] },

  // Beverages
  { itemId: 'bottled-water', category: 'beverages', terms: ['bottled water 24 pack'] },
  { itemId: 'orange-juice',  category: 'beverages', terms: ['orange juice 64 oz'] },

  // Snacks
  { itemId: 'tortilla-chips',category: 'snacks',  terms: ['tortilla chips'] },

  // Household
  { itemId: 'paper-towels',  category: 'household',terms: ['paper towels 6 rolls'] },
  { itemId: 'toilet-paper',  category: 'household',terms: ['toilet paper 12 rolls'] },
];

export function getItemById(id: string): CanonicalItem | undefined {
  return CANONICAL_ITEMS.find((i) => i.itemId === id);
}

export function getItemsByCategory(cat: string): CanonicalItem[] {
  return CANONICAL_ITEMS.filter((i) => i.category === cat);
}
