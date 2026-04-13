// Smart list parser -- takes raw text (pasted from Google Keep, Notes, etc.)
// and extracts grocery items with auto-categorization

import type { GroceryItem, AisleCategory } from '../types';
import { mockItems } from '../data/mockItems';

const categoryKeywords: Record<AisleCategory, string[]> = {
  produce: ['apple', 'banana', 'tomato', 'lettuce', 'onion', 'potato', 'pepper', 'garlic', 'lemon', 'avocado', 'carrot', 'broccoli', 'spinach', 'celery', 'cucumber', 'fruit', 'vegetable', 'berries', 'grapes', 'orange', 'strawberry', 'mushroom'],
  dairy: ['milk', 'cheese', 'yogurt', 'butter', 'cream', 'egg', 'sour cream', 'cottage', 'whip'],
  meat: ['chicken', 'beef', 'pork', 'turkey', 'bacon', 'sausage', 'steak', 'salmon', 'fish', 'shrimp', 'deli', 'ham', 'ground'],
  bakery: ['bread', 'bagel', 'tortilla', 'bun', 'roll', 'muffin', 'croissant', 'pita'],
  pantry: ['pasta', 'rice', 'sauce', 'oil', 'cereal', 'peanut butter', 'beans', 'soup', 'broth', 'can', 'flour', 'sugar', 'salt', 'spice', 'vinegar', 'honey'],
  frozen: ['frozen', 'ice cream', 'pizza', 'nugget', 'waffle', 'fries'],
  beverages: ['water', 'juice', 'coffee', 'tea', 'soda', 'beer', 'wine', 'drink', 'coke', 'pepsi', 'gatorade'],
  snacks: ['chip', 'cracker', 'pretzel', 'granola', 'trail mix', 'cookie', 'popcorn', 'nuts'],
  household: ['paper towel', 'toilet paper', 'soap', 'detergent', 'trash bag', 'sponge', 'bleach', 'ziplock', 'foil', 'wrap'],
};

function categorizeItem(name: string): AisleCategory {
  const lower = name.toLowerCase();
  const mock = mockItems.find(
    (m) => m.name.toLowerCase() === lower || lower.includes(m.name.toLowerCase().split(' ')[0])
  );
  if (mock) return mock.category;

  for (const [category, keywords] of Object.entries(categoryKeywords)) {
    if (keywords.some((kw) => lower.includes(kw))) {
      return category as AisleCategory;
    }
  }

  return 'pantry';
}

function generateId() {
  return `parsed-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

interface ParsedLine {
  name: string;
  quantity: number;
  unit: string;
}

// Parse a quantity prefix like "2 bananas", "3x milk", "1 lb chicken"
function parseLine(raw: string): ParsedLine | null {
  let line = raw.trim();
  if (!line) return null;

  // Remove common list prefixes: "- ", "* ", "• ", "[ ] ", "[x] ", numbers "1. "
  // Also handle Apple Reminders Unicode checkboxes (☐ ☑ ⬜ ✅)
  line = line.replace(/^[-*•]\s*/, '');
  line = line.replace(/^\[[ x✓]?\]\s*/i, '');
  line = line.replace(/^\d+[.)]\s*/, '');
  line = line.replace(/^[☐☑⬜✓✅🔲◻◼▪▫]\s*/, '');
  line = line.trim();

  if (!line || line.length < 2) return null;

  // Try to extract quantity: "2 bananas", "3x milk"
  const qtyMatch = line.match(/^(\d+)\s*[x×]?\s+(.+)$/i);
  if (qtyMatch) {
    const qty = parseInt(qtyMatch[1], 10);
    if (qty > 0 && qty <= 99) {
      return { name: qtyMatch[2].trim(), quantity: qty, unit: 'each' };
    }
  }

  // Try "1 lb chicken", "2 gal milk"
  const unitMatch = line.match(/^(\d+)\s*(lb|lbs|oz|gal|gallon|ct|count|pkg|pack|bag|box|can|jar|bottle|dozen|doz)\s+(.+)$/i);
  if (unitMatch) {
    return {
      name: unitMatch[3].trim(),
      quantity: parseInt(unitMatch[1], 10),
      unit: unitMatch[2].toLowerCase(),
    };
  }

  return { name: line, quantity: 1, unit: 'each' };
}

function matchToDatabase(name: string) {
  const lower = name.toLowerCase();

  // Exact match
  const exact = mockItems.find((m) => m.name.toLowerCase() === lower);
  if (exact) return exact;

  // Contains match (e.g., "bananas" matches "Bananas")
  const contains = mockItems.find(
    (m) =>
      m.name.toLowerCase().includes(lower) ||
      lower.includes(m.name.toLowerCase().split('(')[0].trim().toLowerCase())
  );
  if (contains) return contains;

  // Single-word match (e.g., "milk" matches "Whole Milk (gallon)")
  const words = lower.split(/\s+/);
  for (const word of words) {
    if (word.length < 3) continue;
    const wordMatch = mockItems.find((m) =>
      m.name.toLowerCase().includes(word)
    );
    if (wordMatch) return wordMatch;
  }

  return null;
}

export function parseGroceryText(text: string): GroceryItem[] {
  // Split by newlines, commas, or semicolons
  const lines = text
    .split(/[\n,;]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const items: GroceryItem[] = [];
  const seenNames = new Set<string>();

  for (const raw of lines) {
    const parsed = parseLine(raw);
    if (!parsed) continue;

    const match = matchToDatabase(parsed.name);
    const name = match ? match.name : parsed.name;
    const normalizedName = name.toLowerCase();

    if (seenNames.has(normalizedName)) continue;
    seenNames.add(normalizedName);

    items.push({
      id: generateId(),
      name,
      category: match ? match.category : categorizeItem(parsed.name),
      quantity: parsed.quantity,
      unit: match ? match.unit : parsed.unit,
      checked: false,
    });
  }

  return items;
}
