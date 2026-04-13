import { create } from 'zustand';
import type { OptimizedRoute, RouteStrategy } from '../types';

interface RouteState {
  route: OptimizedRoute | null;
  strategy: RouteStrategy;
  isCalculating: boolean;
  setStrategy: (strategy: RouteStrategy) => void;
  setRoute: (route: OptimizedRoute | null) => void;
  setCalculating: (calculating: boolean) => void;
}

export const useRouteStore = create<RouteState>()((set) => ({
  route: null,
  strategy: 'balanced',
  isCalculating: false,

  setStrategy: (strategy) => set({ strategy }),
  setRoute: (route) => set({ route }),
  setCalculating: (calculating) => set({ isCalculating: calculating }),
}));
