import { useMemo, useState } from 'react';
import { BarChart3, ArrowRight, TrendingDown, Store as StoreIcon, Tag } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { EmptyState } from '../components/ui/EmptyState';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { AisleIcon } from '../components/ui/AisleIcon';
import { useGroceryStore } from '../stores/useGroceryStore';
import { usePriceStore } from '../stores/usePriceStore';
import { useStoreLocations } from '../stores/useStoreLocations';
import { useNavigate } from 'react-router';
import {
  getStoreCartTotals,
  getItemPriceComparisons,
  getSmartSplit,
} from '../utils/priceCompare';

type View = 'summary' | 'by-item' | 'by-store';

export function ComparePage() {
  const navigate = useNavigate();
  const items = useGroceryStore((s) => s.items);
  const prices = usePriceStore((s) => s.prices);
  const variantPrices = usePriceStore((s) => s.variantPrices);
  const stores = useStoreLocations((s) => s.stores);
  const [view, setView] = useState<View>('summary');

  const unchecked = items.filter((i) => !i.checked);

  const cartTotals = useMemo(
    () => getStoreCartTotals(unchecked, prices, stores, variantPrices),
    [unchecked, prices, stores, variantPrices]
  );

  const itemComparisons = useMemo(
    () => getItemPriceComparisons(unchecked, prices, stores, variantPrices),
    [unchecked, prices, stores, variantPrices]
  );

  const smartSplit = useMemo(
    () => getSmartSplit(unchecked, prices, stores, 3, variantPrices),
    [unchecked, prices, stores, variantPrices]
  );

  if (unchecked.length === 0) {
    return (
      <EmptyState
        icon={<BarChart3 size={48} />}
        title="Nothing to compare"
        description="Add items to your grocery list first, then compare prices across stores."
        action={{ label: 'Go to List', onClick: () => navigate('/list') }}
      />
    );
  }

  const mostExpensive = cartTotals[cartTotals.length - 1];

  return (
    <div className="space-y-4 pb-6">
      {/* View tabs */}
      <div className="flex gap-1 bg-surface-tertiary sketch-border-sm p-1">
        {(['summary', 'by-item', 'by-store'] as View[]).map((v) => (
          <button
            key={v}
            onClick={() => setView(v)}
            className={`flex-1 py-2 text-xs font-medium transition-colors ${
              view === v
                ? 'paper-bg sketch-border-sm text-[#3d3527] sketch-shadow'
                : 'text-[#8a7e6b]'
            }`}
          >
            {v === 'summary' ? 'Summary' : v === 'by-item' ? 'By Item' : 'By Store'}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {view === 'summary' && (
          <motion.div
            key="summary"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-4"
          >
            {/* Smart Split Card */}
            {smartSplit.savings > 0.5 && (
              <Card className="bg-primary-50 border-primary-200">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-primary-600 rounded-lg text-white shrink-0">
                    <TrendingDown size={18} />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-primary-800">
                      Save ${smartSplit.savings.toFixed(2)} by splitting your trip
                    </p>
                    <p className="text-xs text-primary-600 mt-0.5">
                      Visit {smartSplit.splitStores.length} stores instead of 1
                    </p>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {smartSplit.splitStores.map((s) => (
                        <Badge key={s.store.id} variant="primary">
                          {s.store.name} (${s.subtotal.toFixed(2)})
                        </Badge>
                      ))}
                    </div>
                    <button
                      onClick={() => navigate('/route')}
                      className="flex items-center gap-1 text-xs font-medium text-primary-700 mt-3 hover:underline"
                    >
                      Plan optimal route <ArrowRight size={12} />
                    </button>
                  </div>
                </div>
              </Card>
            )}

            {/* Top stores comparison */}
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8a7e6b] mb-2 font-[family-name:var(--font-heading)]">
                Cart total by store
              </h3>
              <div className="space-y-2">
                {cartTotals.slice(0, 6).map((ct, idx) => {
                  const isCheapest = idx === 0;
                  const maxTotal = mostExpensive?.total ?? 1;
                  const barWidth = maxTotal > 0 ? (ct.total / maxTotal) * 100 : 0;

                  return (
                    <Card key={ct.store.id} padding="sm" className={isCheapest ? 'border-primary-300' : ''}>
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <StoreIcon size={14} className="text-[#a89878] shrink-0" />
                          <span className="text-sm font-medium text-[#3d3527] truncate">
                            {ct.store.name}
                          </span>
                          {isCheapest && <Badge variant="primary">Cheapest</Badge>}
                          {ct.unavailableCount > 0 && (
                            <span className="text-xs text-[#a89878]">
                              ({ct.unavailableCount} unavail.)
                            </span>
                          )}
                        </div>
                        <span className={`text-sm font-bold shrink-0 font-[family-name:var(--font-heading)] ${
                          isCheapest ? 'text-primary-600' : 'text-[#3d3527]'
                        }`}>
                          ${ct.total.toFixed(2)}
                        </span>
                      </div>
                      {/* Price bar */}
                      <div className="h-1.5 bg-surface-tertiary rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            isCheapest ? 'bg-primary-500' : 'bg-sketch'
                          }`}
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>
                      <p className="text-xs text-[#a89878] mt-1">
                        {ct.store.distanceMiles} mi · ~{ct.store.driveMinutes} min
                      </p>
                    </Card>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}

        {view === 'by-item' && (
          <motion.div
            key="by-item"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-3"
          >
            {itemComparisons.map((comp) => (
              <Card key={comp.item.id} padding="sm">
                <div className="flex items-center gap-2 mb-2">
                  <AisleIcon category={comp.item.category} size={16} className="text-[#8a7e6b]" />
                  <div className="flex-1 min-w-0">
                    <span className="text-sm font-medium text-[#3d3527] truncate block">
                      {comp.item.name}
                    </span>
                    {comp.item.brand && (
                      <span className="text-[10px] text-[#a89878]">{comp.item.brand}</span>
                    )}
                  </div>
                  {comp.item.quantity > 1 && (
                    <span className="text-xs text-[#a89878]">x{comp.item.quantity}</span>
                  )}
                  {comp.savings > 0.1 && (
                    <Badge variant="accent">Save ${comp.savings.toFixed(2)}</Badge>
                  )}
                </div>
                <div className="space-y-1">
                  {comp.prices.slice(0, 4).map((p) => (
                    <div key={p.store.id} className="flex items-center justify-between text-xs">
                      <span className="text-[#5a4e3c] truncate mr-2">
                        {p.store.name}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {p.onSale && (
                          <Tag size={10} className="text-accent-500" />
                        )}
                        {'unitPriceLabel' in p && p.unitPriceLabel && (
                          <span className="text-[10px] text-[#a89878]">{p.unitPriceLabel}</span>
                        )}
                        <span
                          className={`font-medium ${
                            p.isCheapest
                              ? 'text-primary-600'
                              : 'text-[#5a4e3c]'
                          }`}
                        >
                          ${p.price.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            ))}
          </motion.div>
        )}

        {view === 'by-store' && (
          <motion.div
            key="by-store"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-3"
          >
            {cartTotals.slice(0, 6).map((ct, idx) => (
              <Card key={ct.store.id} padding="sm">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-semibold text-[#3d3527]">
                      {ct.store.name}
                    </h4>
                    {idx === 0 && <Badge variant="primary">Cheapest</Badge>}
                  </div>
                  <span className="text-sm font-bold text-[#3d3527] font-[family-name:var(--font-heading)]">
                    ${ct.total.toFixed(2)}
                  </span>
                </div>
                <div className="space-y-1">
                  {ct.items
                    .filter((i) => i.price !== null)
                    .map((i) => (
                      <div key={i.item.id} className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-1 truncate mr-2">
                          <AisleIcon category={i.item.category} size={12} className="text-[#a89878] shrink-0" />
                          <span className="text-[#5a4e3c] truncate">
                            {i.item.name}
                            {i.brand ? ` (${i.brand})` : ''}
                            {i.item.quantity > 1 ? ` x${i.item.quantity}` : ''}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {i.onSale && <Tag size={10} className="text-accent-500" />}
                          {i.unitPriceLabel && (
                            <span className="text-[10px] text-[#a89878]">{i.unitPriceLabel}</span>
                          )}
                          <span className="font-medium text-[#5a4e3c]">
                            ${(i.price!).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    ))}
                </div>
              </Card>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
