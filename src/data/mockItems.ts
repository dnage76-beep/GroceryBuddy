import type { AisleCategory } from '../types';

export interface MockItem {
  id: string;
  name: string;
  category: AisleCategory;
  unit: string;
  commonBrands: string[];
}

export const mockItems: MockItem[] = [
  // Produce
  { id: 'bananas', name: 'Bananas', category: 'produce', unit: 'lb', commonBrands: ['Dole', 'Chiquita'] },
  { id: 'apples', name: 'Apples (Gala)', category: 'produce', unit: 'lb', commonBrands: ['Organic', 'Honeycrisp'] },
  { id: 'avocados', name: 'Avocados', category: 'produce', unit: 'each', commonBrands: [] },
  { id: 'tomatoes', name: 'Tomatoes', category: 'produce', unit: 'lb', commonBrands: ['Roma', 'Vine-Ripened'] },
  { id: 'lettuce', name: 'Romaine Lettuce', category: 'produce', unit: 'head', commonBrands: [] },
  { id: 'onions', name: 'Yellow Onions', category: 'produce', unit: 'lb', commonBrands: [] },
  { id: 'potatoes', name: 'Russet Potatoes', category: 'produce', unit: '5 lb bag', commonBrands: [] },
  { id: 'bell-peppers', name: 'Bell Peppers', category: 'produce', unit: 'each', commonBrands: [] },
  { id: 'garlic', name: 'Garlic', category: 'produce', unit: 'head', commonBrands: [] },
  { id: 'lemons', name: 'Lemons', category: 'produce', unit: 'each', commonBrands: [] },

  // Dairy
  { id: 'milk-gallon', name: 'Whole Milk (gallon)', category: 'dairy', unit: 'gal', commonBrands: ['Dean\'s', 'Organic Valley', 'Fairlife'] },
  { id: 'eggs', name: 'Large Eggs (dozen)', category: 'dairy', unit: 'dozen', commonBrands: ['Eggland\'s Best', 'Happy Egg'] },
  { id: 'butter', name: 'Butter (unsalted)', category: 'dairy', unit: '1 lb', commonBrands: ['Land O\'Lakes', 'Kerrygold'] },
  { id: 'cheddar', name: 'Cheddar Cheese', category: 'dairy', unit: '8 oz block', commonBrands: ['Tillamook', 'Sargento', 'Kraft'] },
  { id: 'greek-yogurt', name: 'Greek Yogurt', category: 'dairy', unit: '32 oz', commonBrands: ['Chobani', 'Fage', 'Oikos'] },
  { id: 'cream-cheese', name: 'Cream Cheese', category: 'dairy', unit: '8 oz', commonBrands: ['Philadelphia'] },
  { id: 'sour-cream', name: 'Sour Cream', category: 'dairy', unit: '16 oz', commonBrands: ['Daisy'] },

  // Meat
  { id: 'chicken-breast', name: 'Chicken Breast (boneless)', category: 'meat', unit: 'lb', commonBrands: ['Tyson', 'Perdue'] },
  { id: 'ground-beef', name: 'Ground Beef (80/20)', category: 'meat', unit: 'lb', commonBrands: [] },
  { id: 'pork-chops', name: 'Pork Chops', category: 'meat', unit: 'lb', commonBrands: [] },
  { id: 'bacon', name: 'Bacon', category: 'meat', unit: '16 oz', commonBrands: ['Oscar Mayer', 'Applegate'] },
  { id: 'salmon', name: 'Salmon Fillets', category: 'meat', unit: 'lb', commonBrands: [] },
  { id: 'deli-turkey', name: 'Deli Turkey', category: 'meat', unit: 'lb', commonBrands: ['Boar\'s Head', 'Oscar Mayer'] },

  // Bakery
  { id: 'bread-white', name: 'White Bread', category: 'bakery', unit: 'loaf', commonBrands: ['Wonder', 'Sara Lee', 'Nature\'s Own'] },
  { id: 'bread-wheat', name: 'Whole Wheat Bread', category: 'bakery', unit: 'loaf', commonBrands: ['Dave\'s Killer Bread', 'Nature\'s Own'] },
  { id: 'tortillas', name: 'Flour Tortillas', category: 'bakery', unit: '10 ct', commonBrands: ['Mission'] },
  { id: 'bagels', name: 'Bagels', category: 'bakery', unit: '6 ct', commonBrands: ['Thomas\''] },

  // Pantry
  { id: 'pasta', name: 'Spaghetti', category: 'pantry', unit: '1 lb', commonBrands: ['Barilla', 'De Cecco'] },
  { id: 'pasta-sauce', name: 'Marinara Sauce', category: 'pantry', unit: '24 oz', commonBrands: ['Rao\'s', 'Prego', 'Bertolli'] },
  { id: 'rice', name: 'Long Grain White Rice', category: 'pantry', unit: '2 lb', commonBrands: ['Uncle Ben\'s', 'Minute Rice'] },
  { id: 'olive-oil', name: 'Extra Virgin Olive Oil', category: 'pantry', unit: '16 oz', commonBrands: ['Bertolli', 'California Olive Ranch'] },
  { id: 'canned-tomatoes', name: 'Diced Tomatoes (canned)', category: 'pantry', unit: '14.5 oz', commonBrands: ['Hunt\'s', 'Muir Glen'] },
  { id: 'chicken-broth', name: 'Chicken Broth', category: 'pantry', unit: '32 oz', commonBrands: ['Swanson', 'Pacific'] },
  { id: 'peanut-butter', name: 'Peanut Butter', category: 'pantry', unit: '16 oz', commonBrands: ['Jif', 'Skippy'] },
  { id: 'cereal', name: 'Cheerios', category: 'pantry', unit: '18 oz', commonBrands: ['General Mills'] },
  { id: 'black-beans', name: 'Black Beans (canned)', category: 'pantry', unit: '15 oz', commonBrands: ['Goya', 'Bush\'s'] },

  // Frozen
  { id: 'frozen-pizza', name: 'Frozen Pizza', category: 'frozen', unit: 'each', commonBrands: ['DiGiorno', 'Tombstone', 'Red Baron'] },
  { id: 'frozen-veggies', name: 'Frozen Mixed Vegetables', category: 'frozen', unit: '16 oz', commonBrands: ['Birds Eye', 'Green Giant'] },
  { id: 'ice-cream', name: 'Vanilla Ice Cream', category: 'frozen', unit: '48 oz', commonBrands: ['Ben & Jerry\'s', 'Haagen-Dazs', 'Edy\'s'] },
  { id: 'frozen-chicken-nuggets', name: 'Chicken Nuggets', category: 'frozen', unit: '24 oz', commonBrands: ['Tyson', 'Perdue'] },

  // Beverages
  { id: 'water-case', name: 'Bottled Water (24-pack)', category: 'beverages', unit: '24 ct', commonBrands: ['Dasani', 'Aquafina', 'Poland Spring'] },
  { id: 'orange-juice', name: 'Orange Juice', category: 'beverages', unit: '52 oz', commonBrands: ['Tropicana', 'Simply', 'Minute Maid'] },
  { id: 'coffee', name: 'Ground Coffee', category: 'beverages', unit: '12 oz', commonBrands: ['Folgers', 'Dunkin\'', 'Starbucks'] },
  { id: 'soda-12pk', name: 'Coca-Cola (12-pack)', category: 'beverages', unit: '12 ct', commonBrands: ['Coca-Cola', 'Pepsi'] },

  // Snacks
  { id: 'chips', name: 'Potato Chips', category: 'snacks', unit: '8 oz', commonBrands: ['Lay\'s', 'Kettle Brand', 'Ruffles'] },
  { id: 'granola-bars', name: 'Granola Bars', category: 'snacks', unit: '6 ct', commonBrands: ['Nature Valley', 'KIND', 'Clif'] },
  { id: 'pretzels', name: 'Pretzels', category: 'snacks', unit: '16 oz', commonBrands: ['Snyder\'s', 'Rold Gold'] },
  { id: 'trail-mix', name: 'Trail Mix', category: 'snacks', unit: '16 oz', commonBrands: ['Planters'] },

  // Household
  { id: 'paper-towels', name: 'Paper Towels', category: 'household', unit: '6 roll', commonBrands: ['Bounty', 'Viva'] },
  { id: 'dish-soap', name: 'Dish Soap', category: 'household', unit: '22 oz', commonBrands: ['Dawn', 'Palmolive'] },
  { id: 'trash-bags', name: 'Trash Bags (13 gal)', category: 'household', unit: '40 ct', commonBrands: ['Glad', 'Hefty'] },
  { id: 'laundry-detergent', name: 'Laundry Detergent', category: 'household', unit: '50 oz', commonBrands: ['Tide', 'All', 'Persil'] },
];
