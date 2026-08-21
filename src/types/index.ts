// ── Grocery Items ──

export type AisleCategory =
  | 'produce'
  | 'dairy'
  | 'meat'
  | 'bakery'
  | 'pantry'
  | 'frozen'
  | 'beverages'
  | 'snacks'
  | 'household';

export const AISLE_LABELS: Record<AisleCategory, string> = {
  produce: 'Produce',
  dairy: 'Dairy & Eggs',
  meat: 'Meat & Seafood',
  bakery: 'Bakery',
  pantry: 'Pantry',
  frozen: 'Frozen',
  beverages: 'Beverages',
  snacks: 'Snacks',
  household: 'Household',
};

export const AISLE_ICONS: Record<AisleCategory, string> = {
  produce: '🥬',
  dairy: '🥛',
  meat: '🥩',
  bakery: '🍞',
  pantry: '🥫',
  frozen: '🧊',
  beverages: '🥤',
  snacks: '🍿',
  household: '🧹',
};

export interface GroceryItem {
  id: string;
  name: string;
  category: AisleCategory;
  quantity: number;
  unit: string;
  brand?: string;
  note?: string;
  checked: boolean;
  estimatedPrice?: number;
  catalogItemId?: string; // links to mockItems[].id, used for live-price hydration
  variantId?: string;
  autoSelected?: boolean;
  autoReason?: string;
}

// ── Product Variants ──

export interface ProductVariant {
  id: string;
  itemId: string;
  brand: string;
  size: number;
  sizeUnit: string;
  displaySize: string;
  tags: string[];
  isDefaultConventional: boolean;
  isDefaultOrganic: boolean;
}

export interface ProductPrice {
  variantId: string;
  storeId: string;
  price: number;
  unitPrice: number;
  unitPriceLabel: string;
  onSale: boolean;
  salePrice?: number;
  saleEnds?: string;
}

// ── Stores ──

export interface Store {
  id: string;
  name: string;
  address: string;
  city: string;
  lat: number;
  lng: number;
  type: 'discount' | 'standard' | 'premium' | 'wholesale' | 'specialty';
  priceLevel: 1 | 2 | 3 | 4; // 1 = cheapest, 4 = most expensive
  logo?: string;
  hours: string;
  phone?: string;
  distanceMiles?: number;
  driveMinutes?: number;
}

// ── Prices ──

export interface PriceEntry {
  itemId: string;
  storeId: string;
  price: number;
  unit: string;
  onSale: boolean;
  salePrice?: number;
  saleEnds?: string; // ISO date
}

export interface PriceHistory {
  itemId: string;
  storeId: string;
  prices: { date: string; price: number }[];
}

export type PriceTrend = 'up' | 'down' | 'stable';

// ── Deals ──

export interface Deal {
  id: string;
  storeId: string;
  itemName: string;
  originalPrice: number;
  salePrice: number;
  discountPercent: number;
  expiresAt: string; // ISO date
  category: AisleCategory;
}

// ── Route Optimization ──

export type RouteStrategy = 'cheapest' | 'fastest' | 'balanced';

export interface RouteStop {
  store: Store;
  items: { item: GroceryItem; price: number }[];
  subtotal: number;
  driveMinutesFromPrev?: number;
  driveMinutesToNext?: number;
  distanceToNextMiles?: number;
}

export interface OptimizedRoute {
  strategy: RouteStrategy;
  stops: RouteStop[];
  totalCost: number;
  totalDriveMinutes: number;
  totalDistanceMiles: number;
  savingsVsSingleStore: number;
  singleStoreBest: { store: Store; total: number };
}

// ── Recipes ──

export interface Recipe {
  id: string;
  name: string;
  rawText: string;
  parsedItems: Omit<GroceryItem, 'id' | 'checked'>[];
}

// ── Settings ──

export interface UserSettings {
  preferredStoreIds: string[];
  maxDrivingDistanceMiles: number;
  maxStoresPerTrip: number;
  monthlyBudget: number;
  budgetAlertsEnabled: boolean;
  dietaryFilters: string[];
  zip: string | null;
  zipResolvedAt: string | null;
}
