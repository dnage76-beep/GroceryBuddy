import { useCallback, useMemo, useState } from 'react';
import { Route as RouteIcon, MapPin, Clock, DollarSign, Car, Navigation, Home as HomeIcon, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { EmptyState } from '../components/ui/EmptyState';
import { Card } from '../components/ui/Card';
import { AisleIcon } from '../components/ui/AisleIcon';
import { useGroceryStore } from '../stores/useGroceryStore';
import { usePriceStore } from '../stores/usePriceStore';
import { useStoreLocations } from '../stores/useStoreLocations';
import { useSettingsStore } from '../stores/useSettingsStore';
import { useNavigate } from 'react-router';
import { optimizeRoute } from '../utils/routeOptimizer';
import type { RouteStrategy } from '../types';

const strategies: { key: RouteStrategy; label: string; desc: string }[] = [
  { key: 'cheapest', label: 'Cheapest', desc: 'Lowest total cost' },
  { key: 'balanced', label: 'Balanced', desc: 'Best value for time' },
  { key: 'fastest', label: 'Fastest', desc: 'One store, quick trip' },
];

export function RoutePage() {
  const navigate = useNavigate();
  const items = useGroceryStore((s) => s.items);
  const prices = usePriceStore((s) => s.prices);
  const stores = useStoreLocations((s) => s.stores);
  const maxStores = useSettingsStore((s) => s.maxStoresPerTrip);
  const [strategy, setStrategy] = useState<RouteStrategy>('balanced');
  const [gettingLocation, setGettingLocation] = useState(false);

  const unchecked = items.filter((i) => !i.checked);

  const route = useMemo(
    () => optimizeRoute(items, prices, stores, strategy, maxStores),
    [items, prices, stores, strategy, maxStores]
  );

  if (unchecked.length === 0) {
    return (
      <EmptyState
        icon={<RouteIcon size={48} />}
        title="No route to plan"
        description="Add items to your list first. We'll find your optimal shopping route."
        action={{ label: 'Go to List', onClick: () => navigate('/list') }}
      />
    );
  }

  const buildMapsUrl = useCallback((lat?: number, lng?: number) => {
    if (route.stops.length === 0) return '#';
    const hasCoords = lat != null && lng != null;
    const origin = hasCoords ? `${lat},${lng}` : 'Current+Location';
    // Use lat/lng for each stop -- more reliable than address geocoding
    const waypoints = route.stops
      .map((s) => `${s.store.lat},${s.store.lng}`)
      .join('/');
    // Add origin as final destination to create a round trip back home
    const returnHome = hasCoords ? `/${lat},${lng}` : '';
    return `https://www.google.com/maps/dir/${origin}/${waypoints}${returnHome}`;
  }, [route.stops]);

  function handleStartNavigation() {
    if (route.stops.length === 0) return;
    if (!navigator.geolocation) {
      window.open(buildMapsUrl(), '_blank');
      return;
    }
    setGettingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGettingLocation(false);
        window.open(buildMapsUrl(pos.coords.latitude, pos.coords.longitude), '_blank');
      },
      () => {
        setGettingLocation(false);
        window.open(buildMapsUrl(), '_blank');
      },
      { timeout: 5000, enableHighAccuracy: false }
    );
  }

  return (
    <div className="space-y-4 pb-6">
      {/* Strategy selector */}
      <div className="flex gap-1 bg-surface-tertiary sketch-border-sm p-1">
        {strategies.map((s) => (
          <button
            key={s.key}
            onClick={() => setStrategy(s.key)}
            className={`flex-1 py-2.5 text-center transition-colors ${
              strategy === s.key
                ? 'paper-bg sketch-border-sm sketch-shadow'
                : ''
            }`}
          >
            <p className={`text-xs font-semibold ${
              strategy === s.key
                ? 'text-primary-600'
                : 'text-[#8a7e6b]'
            }`}>
              {s.label}
            </p>
            <p className="text-[10px] text-[#a89878] mt-0.5">{s.desc}</p>
          </button>
        ))}
      </div>

      {/* Route summary */}
      <Card className="bg-primary-50 border-primary-200">
        <div className="grid grid-cols-3 gap-3 text-center">
          <div>
            <div className="flex items-center justify-center gap-1 text-primary-600 mb-0.5">
              <MapPin size={14} />
            </div>
            <p className="text-lg font-bold text-[#3d3527] font-[family-name:var(--font-heading)]">
              {route.stops.length}
            </p>
            <p className="text-xs text-[#8a7e6b]">
              {route.stops.length === 1 ? 'store' : 'stores'}
            </p>
          </div>
          <div>
            <div className="flex items-center justify-center gap-1 text-primary-600 mb-0.5">
              <Clock size={14} />
            </div>
            <p className="text-lg font-bold text-[#3d3527] font-[family-name:var(--font-heading)]">
              {route.totalDriveMinutes}
            </p>
            <p className="text-xs text-[#8a7e6b]">min total</p>
          </div>
          <div>
            <div className="flex items-center justify-center gap-1 text-primary-600 mb-0.5">
              <DollarSign size={14} />
            </div>
            <p className="text-lg font-bold text-[#3d3527] font-[family-name:var(--font-heading)]">
              ${route.totalCost.toFixed(2)}
            </p>
            <p className="text-xs text-[#8a7e6b]">total</p>
          </div>
        </div>

        {route.savingsVsSingleStore > 0.5 && (
          <div className="mt-3 pt-3 border-t border-primary-200 text-center">
            <p className="text-xs text-primary-700">
              Saving <span className="font-bold">${route.savingsVsSingleStore.toFixed(2)}</span> vs shopping only at {route.singleStoreBest.store.name}
            </p>
          </div>
        )}
      </Card>

      {/* Stop timeline */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8a7e6b] mb-3 font-[family-name:var(--font-heading)]">
          Your route
        </h3>

        <div className="relative">
          {/* Timeline line */}
          <div className="absolute left-4 top-6 bottom-6 w-0.5 bg-sketch" style={{ borderRight: '1px dashed var(--color-sketch-dark)' }} />

          <div className="space-y-3">
            {/* Home start */}
            <div className="flex items-center gap-3 pl-1">
              <div className="w-7 h-7 rounded-full bg-surface-tertiary flex items-center justify-center z-10">
                <HomeIcon size={14} className="text-[#8a7e6b]" />
              </div>
              <span className="text-xs text-[#a89878]">Start from home</span>
            </div>

            <AnimatePresence>
              {route.stops.map((stop, idx) => (
                <motion.div
                  key={stop.store.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.1 }}
                >
                  {/* Drive time */}
                  {stop.driveMinutesFromPrev != null && (
                    <div className="flex items-center gap-3 pl-1 mb-2">
                      <div className="w-7 flex justify-center">
                        <Car size={12} className="text-[#a89878]" />
                      </div>
                      <span className="text-xs text-[#a89878]">
                        ~{stop.driveMinutesFromPrev} min drive
                      </span>
                    </div>
                  )}

                  {/* Store stop */}
                  <Card padding="sm" className="ml-10 relative">
                    {/* Stop number */}
                    <div className="absolute -left-[2.35rem] top-3 w-7 h-7 rounded-full bg-primary-600 text-white flex items-center justify-center text-xs font-bold z-10">
                      {idx + 1}
                    </div>

                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h4 className="text-sm font-semibold text-[#3d3527]">
                          {stop.store.name}
                        </h4>
                        <p className="text-xs text-[#a89878]">{stop.store.address}</p>
                      </div>
                      <span className="text-sm font-bold text-primary-600 font-[family-name:var(--font-heading)]">
                        ${stop.subtotal.toFixed(2)}
                      </span>
                    </div>

                    <div className="space-y-0.5">
                      {stop.items.map(({ item, price }) => (
                        <div key={item.id} className="flex items-center justify-between text-xs">
                          <span className="text-[#5a4e3c] truncate mr-2 flex items-center gap-1">
                            <AisleIcon category={item.category} size={12} className="text-[#a89878]" /> {item.name}
                            {item.quantity > 1 ? ` x${item.quantity}` : ''}
                          </span>
                          <span className="font-medium text-[#5a4e3c] shrink-0">
                            ${price.toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>

                    {stop.driveMinutesToNext && (
                      <p className="text-xs text-[#a89878] mt-2 pt-2 border-t border-sketch/30">
                        {stop.driveMinutesToNext} min to next stop
                      </p>
                    )}
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>

            {/* Home end */}
            <div className="flex items-center gap-3 pl-1">
              <div className="w-7 h-7 rounded-full bg-surface-tertiary flex items-center justify-center z-10">
                <HomeIcon size={14} className="text-[#8a7e6b]" />
              </div>
              <span className="text-xs text-[#a89878]">Return home</span>
            </div>
          </div>
        </div>
      </div>

      {/* Start navigation button */}
      <button
        onClick={handleStartNavigation}
        disabled={gettingLocation}
        className="flex items-center justify-center gap-2 w-full py-3 bg-primary-600 text-white sketch-border-alt font-medium hover:bg-primary-700 active:bg-primary-800 disabled:opacity-70 transition-colors sketch-shadow font-[family-name:var(--font-heading)] text-lg"
      >
        {gettingLocation ? (
          <Loader2 size={18} className="animate-spin" />
        ) : (
          <Navigation size={18} />
        )}
        {gettingLocation ? 'Getting location...' : 'Start Navigation'}
      </button>
    </div>
  );
}
