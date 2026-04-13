import { create } from 'zustand';
import type { Store } from '../types';
import { mockStores } from '../data/mockStores';

interface StoreLocationsState {
  stores: Store[];
  selectedStoreId: string | null;
  filterType: Store['type'] | 'all';
  maxDistance: number;
  setSelectedStore: (id: string | null) => void;
  setFilterType: (type: Store['type'] | 'all') => void;
  setMaxDistance: (miles: number) => void;
  filteredStores: () => Store[];
}

export const useStoreLocations = create<StoreLocationsState>()((set, get) => ({
  stores: mockStores,
  selectedStoreId: null,
  filterType: 'all',
  maxDistance: 15,

  setSelectedStore: (id) => set({ selectedStoreId: id }),
  setFilterType: (type) => set({ filterType: type }),
  setMaxDistance: (miles) => set({ maxDistance: miles }),

  filteredStores: () => {
    const { stores, filterType, maxDistance } = get();
    return stores.filter((s) => {
      if (filterType !== 'all' && s.type !== filterType) return false;
      if (s.distanceMiles && s.distanceMiles > maxDistance) return false;
      return true;
    });
  },
}));
