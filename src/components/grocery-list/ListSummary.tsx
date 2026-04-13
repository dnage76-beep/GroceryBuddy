import { useNavigate } from 'react-router';
import { BarChart3, Trash2 } from 'lucide-react';
import { useGroceryStore } from '../../stores/useGroceryStore';
import { usePriceStore } from '../../stores/usePriceStore';
import { mockItems } from '../../data/mockItems';

export function ListSummary() {
  const navigate = useNavigate();
  const items = useGroceryStore((s) => s.items);
  const clearChecked = useGroceryStore((s) => s.clearChecked);
  const prices = usePriceStore((s) => s.prices);

  const unchecked = items.filter((i) => !i.checked);
  const checked = items.filter((i) => i.checked);

  // Estimate total -- prefer variant-specific price, fall back to generic cheapest
  const estimatedTotal = unchecked.reduce((total, item) => {
    // If item has a variant with an estimated price, use it
    if (item.estimatedPrice != null) {
      return total + item.estimatedPrice * item.quantity;
    }

    // Fall back to cheapest generic price
    const mock = mockItems.find(
      (m) => m.name.toLowerCase() === item.name.toLowerCase()
    );
    if (!mock) return total;

    const itemPrices = prices.filter((p) => p.itemId === mock.id);
    if (itemPrices.length === 0) return total;

    const cheapest = itemPrices.reduce((min, p) => {
      const eff = p.onSale && p.salePrice ? p.salePrice : p.price;
      const minEff = min.onSale && min.salePrice ? min.salePrice : min.price;
      return eff < minEff ? p : min;
    });
    const price = cheapest.onSale && cheapest.salePrice ? cheapest.salePrice : cheapest.price;
    return total + price * item.quantity;
  }, 0);

  return (
    <div className="fixed bottom-16 left-0 right-0 z-30 lg:bottom-0 px-4 pb-2">
      <div className="max-w-screen-lg mx-auto paper-bg sketch-border sketch-shadow px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-bold text-[#3d3527] font-[family-name:var(--font-heading)]">
                {unchecked.length} items
              </span>
              {estimatedTotal > 0 && (
                <span className="text-sm text-[#8a7e6b]">
                  ~${estimatedTotal.toFixed(2)}
                </span>
              )}
            </div>
            {checked.length > 0 && (
              <button
                onClick={clearChecked}
                className="text-xs text-[#a89878] hover:text-danger-500 flex items-center gap-1 mt-0.5 transition-colors"
              >
                <Trash2 size={10} />
                Clear {checked.length} checked
              </button>
            )}
          </div>

          <button
            onClick={() => navigate('/compare')}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary-600 text-white text-sm font-medium sketch-border-alt hover:bg-primary-700 active:bg-primary-800 transition-colors sketch-shadow"
          >
            <BarChart3 size={16} />
            Compare Prices
          </button>
        </div>
      </div>
    </div>
  );
}
