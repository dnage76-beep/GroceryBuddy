import type { Recipe } from '../types';

export const mockRecipes: Recipe[] = [
  {
    id: 'recipe-1',
    name: 'Quick Chicken Stir Fry',
    rawText: `2 boneless chicken breasts
1 red bell pepper, sliced
1 yellow onion, diced
3 cloves garlic, minced
2 tbsp olive oil
1 cup white rice
2 tbsp soy sauce
1 head broccoli`,
    parsedItems: [
      { name: 'Chicken Breast (boneless)', category: 'meat', quantity: 2, unit: 'lb' },
      { name: 'Bell Peppers', category: 'produce', quantity: 1, unit: 'each' },
      { name: 'Yellow Onions', category: 'produce', quantity: 1, unit: 'lb' },
      { name: 'Garlic', category: 'produce', quantity: 1, unit: 'head' },
      { name: 'Extra Virgin Olive Oil', category: 'pantry', quantity: 1, unit: '16 oz' },
      { name: 'Long Grain White Rice', category: 'pantry', quantity: 1, unit: '2 lb' },
    ],
  },
  {
    id: 'recipe-2',
    name: 'Spaghetti Bolognese',
    rawText: `1 lb spaghetti
1 lb ground beef
1 jar marinara sauce (24 oz)
1 can diced tomatoes (14.5 oz)
1 yellow onion, diced
4 cloves garlic, minced
Parmesan cheese for serving`,
    parsedItems: [
      { name: 'Spaghetti', category: 'pantry', quantity: 1, unit: '1 lb' },
      { name: 'Ground Beef (80/20)', category: 'meat', quantity: 1, unit: 'lb' },
      { name: 'Marinara Sauce', category: 'pantry', quantity: 1, unit: '24 oz' },
      { name: 'Diced Tomatoes (canned)', category: 'pantry', quantity: 1, unit: '14.5 oz' },
      { name: 'Yellow Onions', category: 'produce', quantity: 1, unit: 'lb' },
      { name: 'Garlic', category: 'produce', quantity: 1, unit: 'head' },
    ],
  },
  {
    id: 'recipe-3',
    name: 'Overnight Oats',
    rawText: `1 cup Greek yogurt (32 oz container)
1 banana
2 tbsp peanut butter
1/2 cup granola`,
    parsedItems: [
      { name: 'Greek Yogurt', category: 'dairy', quantity: 1, unit: '32 oz' },
      { name: 'Bananas', category: 'produce', quantity: 1, unit: 'lb' },
      { name: 'Peanut Butter', category: 'pantry', quantity: 1, unit: '16 oz' },
      { name: 'Granola Bars', category: 'snacks', quantity: 1, unit: '6 ct' },
    ],
  },
  {
    id: 'recipe-4',
    name: 'Taco Night',
    rawText: `1 lb ground beef
1 package flour tortillas (10 ct)
1 head romaine lettuce, shredded
2 tomatoes, diced
1 cup shredded cheddar cheese
1 container sour cream
1 can black beans`,
    parsedItems: [
      { name: 'Ground Beef (80/20)', category: 'meat', quantity: 1, unit: 'lb' },
      { name: 'Flour Tortillas', category: 'bakery', quantity: 1, unit: '10 ct' },
      { name: 'Romaine Lettuce', category: 'produce', quantity: 1, unit: 'head' },
      { name: 'Tomatoes', category: 'produce', quantity: 2, unit: 'lb' },
      { name: 'Cheddar Cheese', category: 'dairy', quantity: 1, unit: '8 oz block' },
      { name: 'Sour Cream', category: 'dairy', quantity: 1, unit: '16 oz' },
      { name: 'Black Beans (canned)', category: 'pantry', quantity: 1, unit: '15 oz' },
    ],
  },
];
