import { useMemo, useState } from 'react';
import { ShoppingBag, Import } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { EmptyState } from '../components/ui/EmptyState';
import { SmartInput } from '../components/grocery-list/SmartInput';
import { QuickAddChips } from '../components/grocery-list/QuickAddChips';
import { CategoryGroup } from '../components/grocery-list/CategoryGroup';
import { ListSummary } from '../components/grocery-list/ListSummary';
import { ImportListModal } from '../components/grocery-list/ImportListModal';
import { VariantPicker } from '../components/grocery-list/VariantPicker';
import { useGroceryStore } from '../stores/useGroceryStore';
import type { AisleCategory, GroceryItem } from '../types';

const aisleOrder: AisleCategory[] = [
  'produce',
  'bakery',
  'dairy',
  'meat',
  'pantry',
  'frozen',
  'beverages',
  'snacks',
  'household',
];

export function ListPage() {
  const items = useGroceryStore((s) => s.items);
  const [importOpen, setImportOpen] = useState(false);
  const [variantItem, setVariantItem] = useState<GroceryItem | null>(null);

  const groups = useMemo(() => {
    const map = new Map<AisleCategory, typeof items>();
    for (const item of items) {
      const list = map.get(item.category) ?? [];
      list.push(item);
      map.set(item.category, list);
    }
    return aisleOrder
      .filter((cat) => map.has(cat))
      .map((cat) => ({ category: cat, items: map.get(cat)! }));
  }, [items]);

  return (
    <div className="space-y-4 pb-24">
      {/* Smart input + import button */}
      <div className="sticky top-14 z-20 bg-surface-secondary pt-2 pb-1 -mx-4 px-4 lg:static lg:pt-0 lg:pb-0 lg:mx-0 lg:px-0">
        <div className="flex gap-2">
          <div className="flex-1">
            <SmartInput />
          </div>
          <button
            onClick={() => setImportOpen(true)}
            className="shrink-0 w-11 h-11 flex items-center justify-center sketch-border-sm paper-bg text-[#8a7e6b] hover:border-primary-300 hover:text-primary-600 transition-colors"
            title="Import list"
          >
            <Import size={18} />
          </button>
        </div>
      </div>

      {/* Quick add chips */}
      <QuickAddChips />

      {items.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag size={48} />}
          title="Your list is empty"
          description="Type above to add items, or import from Google Keep or Apple Reminders."
          action={{ label: 'Import a List', onClick: () => setImportOpen(true) }}
        />
      ) : (
        <>
          {/* Category groups */}
          <div className="space-y-1">
            <AnimatePresence>
              {groups.map(({ category, items: catItems }) => (
                <motion.div
                  key={category}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  layout
                >
                  <CategoryGroup category={category} items={catItems} onOpenVariants={setVariantItem} />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {/* Summary bar */}
          <ListSummary />
        </>
      )}

      <ImportListModal open={importOpen} onClose={() => setImportOpen(false)} />
      <VariantPicker item={variantItem} open={!!variantItem} onClose={() => setVariantItem(null)} />
    </div>
  );
}
