import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GroceryItemCard } from './GroceryItemCard';
import { AisleIcon } from '../ui/AisleIcon';
import { AISLE_LABELS, type AisleCategory, type GroceryItem } from '../../types';

interface CategoryGroupProps {
  category: AisleCategory;
  items: GroceryItem[];
  onOpenVariants?: (item: GroceryItem) => void;
}

export function CategoryGroup({ category, items, onOpenVariants }: CategoryGroupProps) {
  const [collapsed, setCollapsed] = useState(false);
  const checkedCount = items.filter((i) => i.checked).length;

  return (
    <div>
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="w-full flex items-center gap-2 px-1 py-2 text-left group"
      >
        <AisleIcon category={category} size={18} className="text-[#8a7e6b]" />
        <span className="text-xs font-semibold uppercase tracking-wider text-[#8a7e6b] flex-1 font-[family-name:var(--font-heading)]">
          {AISLE_LABELS[category]}
        </span>
        <span className="text-xs text-[#a89878]">
          {checkedCount > 0 && `${checkedCount}/`}{items.length}
        </span>
        <ChevronDown
          size={14}
          className={`text-[#a89878] transition-transform duration-200 ${
            collapsed ? '-rotate-90' : ''
          }`}
        />
      </button>

      <AnimatePresence initial={false}>
        {!collapsed && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="space-y-1.5 pb-3">
              {items.map((item) => (
                <GroceryItemCard key={item.id} item={item} onOpenVariants={onOpenVariants} />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
