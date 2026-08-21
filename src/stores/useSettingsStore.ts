import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UserSettings } from '../types';

interface SettingsState extends UserSettings {
  update: (settings: Partial<UserSettings>) => void;
  toggleStore: (storeId: string) => void;
  toggleDietaryFilter: (filter: string) => void;
  setZip: (zip: string) => void;
}

const defaults: UserSettings = {
  preferredStoreIds: [],
  maxDrivingDistanceMiles: 15,
  maxStoresPerTrip: 3,
  monthlyBudget: 500,
  budgetAlertsEnabled: true,
  dietaryFilters: [],
  zip: null,
  zipResolvedAt: null,
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...defaults,

      update: (settings) => set((state) => ({ ...state, ...settings })),

      toggleStore: (storeId) =>
        set((state) => {
          const ids = state.preferredStoreIds.includes(storeId)
            ? state.preferredStoreIds.filter((id) => id !== storeId)
            : [...state.preferredStoreIds, storeId];
          return { preferredStoreIds: ids };
        }),

      toggleDietaryFilter: (filter) =>
        set((state) => {
          const filters = state.dietaryFilters.includes(filter)
            ? state.dietaryFilters.filter((f) => f !== filter)
            : [...state.dietaryFilters, filter];
          return { dietaryFilters: filters };
        }),

      setZip: (zip) =>
        set({ zip, zipResolvedAt: new Date().toISOString() }),
    }),
    {
      name: 'grocery-buddy-settings',
    }
  )
);
