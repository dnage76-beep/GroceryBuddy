import type { GroceryItem, Store, PriceEntry, OptimizedRoute, RouteStop, RouteStrategy } from '../types';
import { mockItems } from '../data/mockItems';

function findMockId(item: GroceryItem): string | null {
  const lower = item.name.toLowerCase();
  const mock = mockItems.find(
    (m) =>
      m.name.toLowerCase() === lower ||
      lower.includes(m.name.toLowerCase().split('(')[0].trim().toLowerCase())
  );
  return mock?.id ?? null;
}

function effectivePrice(entry: PriceEntry): number {
  return entry.onSale && entry.salePrice ? entry.salePrice : entry.price;
}

// Haversine distance in miles
function haversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 3959; // Earth radius in miles
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Estimate drive time: ~2 min per mile in suburbs
function estimateDriveMinutes(miles: number): number {
  return Math.round(miles * 2);
}

// Home location (Palatine, IL center)
const HOME = { lat: 42.1103, lng: -88.0342 };

// Nearest-neighbor TSP solver
function solveTSP(points: { lat: number; lng: number }[]): number[] {
  if (points.length <= 1) return points.map((_, i) => i);

  const visited = new Set<number>();
  const order: number[] = [];

  // Start from home -> find nearest store
  let current = HOME;
  for (let step = 0; step < points.length; step++) {
    let nearestIdx = -1;
    let nearestDist = Infinity;
    for (let i = 0; i < points.length; i++) {
      if (visited.has(i)) continue;
      const d = haversine(current.lat, current.lng, points[i].lat, points[i].lng);
      if (d < nearestDist) {
        nearestDist = d;
        nearestIdx = i;
      }
    }
    if (nearestIdx >= 0) {
      visited.add(nearestIdx);
      order.push(nearestIdx);
      current = points[nearestIdx];
    }
  }

  return order;
}

function calculateRouteDistance(stops: Store[]): { totalMiles: number; totalMinutes: number; legs: { miles: number; minutes: number }[] } {
  const legs: { miles: number; minutes: number }[] = [];
  let totalMiles = 0;
  let totalMinutes = 0;

  // Home to first stop
  if (stops.length > 0) {
    const d = haversine(HOME.lat, HOME.lng, stops[0].lat, stops[0].lng);
    const m = estimateDriveMinutes(d);
    legs.push({ miles: d, minutes: m });
    totalMiles += d;
    totalMinutes += m;
  }

  // Between stops
  for (let i = 0; i < stops.length - 1; i++) {
    const d = haversine(stops[i].lat, stops[i].lng, stops[i + 1].lat, stops[i + 1].lng);
    const m = estimateDriveMinutes(d);
    legs.push({ miles: d, minutes: m });
    totalMiles += d;
    totalMinutes += m;
  }

  // Last stop to home
  if (stops.length > 0) {
    const last = stops[stops.length - 1];
    const d = haversine(last.lat, last.lng, HOME.lat, HOME.lng);
    const m = estimateDriveMinutes(d);
    legs.push({ miles: d, minutes: m });
    totalMiles += d;
    totalMinutes += m;
  }

  // Add ~5 min shopping time per store
  totalMinutes += stops.length * 5;

  return { totalMiles, totalMinutes, legs };
}

export function optimizeRoute(
  groceryItems: GroceryItem[],
  prices: PriceEntry[],
  stores: Store[],
  strategy: RouteStrategy,
  maxStores: number = 3
): OptimizedRoute {
  const unchecked = groceryItems.filter((i) => !i.checked);

  if (strategy === 'fastest') {
    // Single store with best overall value (cheapest that has most items)
    return buildSingleStoreRoute(unchecked, prices, stores, 'fastest');
  }

  if (strategy === 'cheapest') {
    // Split across stores to minimize cost, respect maxStores
    return buildCheapestRoute(unchecked, prices, stores, maxStores);
  }

  // Balanced: split only if savings > $3 and adds < 15 min drive time
  const single = buildSingleStoreRoute(unchecked, prices, stores, 'balanced');
  const split = buildCheapestRoute(unchecked, prices, stores, maxStores);

  const worthSplitting = split.savingsVsSingleStore > 3 &&
    split.totalDriveMinutes - single.totalDriveMinutes < 15;

  return worthSplitting ? split : single;
}

function buildSingleStoreRoute(
  items: GroceryItem[],
  prices: PriceEntry[],
  stores: Store[],
  strategy: RouteStrategy = 'fastest'
): OptimizedRoute {
  // Find store with lowest total that carries the most items
  let bestStore: Store | null = null;
  let bestTotal = Infinity;
  let bestItems: { item: GroceryItem; price: number }[] = [];

  for (const store of stores) {
    const storeItems: { item: GroceryItem; price: number }[] = [];
    let total = 0;

    for (const item of items) {
      const mockId = findMockId(item);
      if (!mockId) continue;
      const entry = prices.find((p) => p.itemId === mockId && p.storeId === store.id);
      if (!entry) continue;
      const price = effectivePrice(entry) * item.quantity;
      storeItems.push({ item, price });
      total += price;
    }

    // Prefer stores that carry more items, then cheaper
    if (storeItems.length > bestItems.length || (storeItems.length === bestItems.length && total < bestTotal)) {
      bestStore = store;
      bestTotal = total;
      bestItems = storeItems;
    }
  }

  if (!bestStore) {
    return emptyRoute();
  }

  const { totalMiles, totalMinutes, legs } = calculateRouteDistance([bestStore]);

  const stop: RouteStop = {
    store: bestStore,
    items: bestItems,
    subtotal: bestTotal,
    driveMinutesFromPrev: legs[0]?.minutes,
  };

  return {
    strategy,
    stops: [stop],
    totalCost: bestTotal,
    totalDriveMinutes: totalMinutes,
    totalDistanceMiles: totalMiles,
    savingsVsSingleStore: 0,
    singleStoreBest: { store: bestStore, total: bestTotal },
  };
}

function buildCheapestRoute(
  items: GroceryItem[],
  prices: PriceEntry[],
  stores: Store[],
  maxStores: number
): OptimizedRoute {
  // Assign each item to its cheapest store
  const assignments = new Map<string, { store: Store; items: { item: GroceryItem; price: number }[] }>();

  for (const item of items) {
    const mockId = findMockId(item);
    if (!mockId) continue;

    let cheapest: { store: Store; price: number } | null = null;
    for (const store of stores) {
      const entry = prices.find((p) => p.itemId === mockId && p.storeId === store.id);
      if (!entry) continue;
      const price = effectivePrice(entry) * item.quantity;
      if (!cheapest || price < cheapest.price) {
        cheapest = { store, price };
      }
    }

    if (cheapest) {
      const existing = assignments.get(cheapest.store.id);
      if (existing) {
        existing.items.push({ item, price: cheapest.price });
      } else {
        assignments.set(cheapest.store.id, {
          store: cheapest.store,
          items: [{ item, price: cheapest.price }],
        });
      }
    }
  }

  // Consolidate if too many stores
  let storeList = [...assignments.values()].sort((a, b) =>
    b.items.reduce((s, i) => s + i.price, 0) - a.items.reduce((s, i) => s + i.price, 0)
  );

  while (storeList.length > maxStores) {
    const smallest = storeList.pop()!;
    // Move to the store that would be cheapest for these items
    for (const assignment of smallest.items) {
      const target = storeList[0];
      target.items.push(assignment);
    }
  }

  // Solve TSP for the selected stores
  const storePoints = storeList.map((s) => ({ lat: s.store.lat, lng: s.store.lng }));
  const order = solveTSP(storePoints);
  const orderedStores = order.map((i) => storeList[i]);

  const stops: RouteStop[] = orderedStores.map((s) => {
    const subtotal = s.items.reduce((sum, i) => sum + i.price, 0);
    return {
      store: s.store,
      items: s.items,
      subtotal,
    };
  });

  // Add drive times between stops
  const orderedStoreList = orderedStores.map((s) => s.store);
  const { totalMiles, totalMinutes, legs } = calculateRouteDistance(orderedStoreList);

  // Leg 0 = home->first store, leg 1 = store0->store1, etc.
  for (let i = 0; i < stops.length; i++) {
    stops[i].driveMinutesFromPrev = legs[i]?.minutes;
    if (i < stops.length - 1) {
      stops[i].driveMinutesToNext = legs[i + 1]?.minutes;
      stops[i].distanceToNextMiles = legs[i + 1]?.miles;
    }
  }

  const totalCost = stops.reduce((sum, s) => sum + s.subtotal, 0);
  const singleStore = buildSingleStoreRoute(items, prices, stores);

  return {
    strategy: 'cheapest',
    stops,
    totalCost,
    totalDriveMinutes: totalMinutes,
    totalDistanceMiles: totalMiles,
    savingsVsSingleStore: singleStore.totalCost - totalCost,
    singleStoreBest: singleStore.singleStoreBest,
  };
}

function emptyRoute(): OptimizedRoute {
  return {
    strategy: 'balanced',
    stops: [],
    totalCost: 0,
    totalDriveMinutes: 0,
    totalDistanceMiles: 0,
    savingsVsSingleStore: 0,
    singleStoreBest: { store: {} as Store, total: 0 },
  };
}
