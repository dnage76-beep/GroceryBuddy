import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { GroceryItem } from '../types';

interface GroceryState {
  items: GroceryItem[];
  purchaseHistory: string[]; // recent variantIds, most recent first
  addItem: (item: GroceryItem) => void;
  removeItem: (id: string) => void;
  toggleChecked: (id: string) => void;
  updateItem: (id: string, updates: Partial<GroceryItem>) => void;
  updateQuantity: (id: string, quantity: number) => void;
  reorderItems: (items: GroceryItem[]) => void;
  recordVariantChoice: (variantId: string) => void;
  clearChecked: () => void;
  clearAll: () => void;
}

export const useGroceryStore = create<GroceryState>()(
  persist(
    (set) => ({
      items: [],
      purchaseHistory: [],

      addItem: (item) =>
        set((state) => ({ items: [...state.items, item] })),

      removeItem: (id) =>
        set((state) => ({ items: state.items.filter((i) => i.id !== id) })),

      toggleChecked: (id) =>
        set((state) => ({
          items: state.items.map((i) =>
            i.id === id ? { ...i, checked: !i.checked } : i
          ),
        })),

      updateItem: (id, updates) =>
        set((state) => ({
          items: state.items.map((i) =>
            i.id === id ? { ...i, ...updates } : i
          ),
        })),

      updateQuantity: (id, quantity) =>
        set((state) => ({
          items: state.items.map((i) =>
            i.id === id ? { ...i, quantity: Math.max(1, quantity) } : i
          ),
        })),

      reorderItems: (items) => set({ items }),

      recordVariantChoice: (variantId) =>
        set((state) => {
          // Keep last 50 choices, most recent first, no duplicates
          const filtered = state.purchaseHistory.filter((id) => id !== variantId);
          return { purchaseHistory: [variantId, ...filtered].slice(0, 50) };
        }),

      clearChecked: () =>
        set((state) => ({ items: state.items.filter((i) => !i.checked) })),

      clearAll: () => set({ items: [] }),
    }),
    { name: 'grocery-buddy-list' }
  )
);
