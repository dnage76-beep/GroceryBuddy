import { useState, useRef } from 'react';
import { motion, useMotionValue, useTransform, type PanInfo } from 'motion/react';
import { Trash2, Check, Sparkles, ChevronDown } from 'lucide-react';
import { useGroceryStore } from '../../stores/useGroceryStore';
import { AisleIcon } from '../ui/AisleIcon';
import type { GroceryItem } from '../../types';

interface GroceryItemCardProps {
  item: GroceryItem;
  onOpenVariants?: (item: GroceryItem) => void;
}

const SWIPE_THRESHOLD = -80;

export function GroceryItemCard({ item, onOpenVariants }: GroceryItemCardProps) {
  const { toggleChecked, updateQuantity, removeItem } = useGroceryStore();
  const x = useMotionValue(0);
  const deleteOpacity = useTransform(x, [-120, -60], [1, 0]);
  const deleteScale = useTransform(x, [-120, -60], [1, 0.8]);
  const [swiping, setSwiping] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  function handleDragEnd(_: unknown, info: PanInfo) {
    setSwiping(false);
    if (info.offset.x < SWIPE_THRESHOLD) {
      removeItem(item.id);
    }
  }

  return (
    <div className="relative overflow-hidden sketch-border-sm">
      {/* Delete background */}
      <motion.div
        style={{ opacity: deleteOpacity, scale: deleteScale }}
        className="absolute inset-0 bg-danger-500 flex items-center justify-end pr-6"
      >
        <Trash2 size={20} className="text-white" />
      </motion.div>

      {/* Card */}
      <motion.div
        ref={cardRef}
        style={{ x }}
        drag="x"
        dragConstraints={{ left: -140, right: 0 }}
        dragElastic={0.1}
        onDragStart={() => setSwiping(true)}
        onDragEnd={handleDragEnd}
        className={`
          relative paper-bg
          border-b border-sketch/50
          px-3 py-3 flex items-center gap-3
          transition-opacity duration-200
          ${item.checked ? 'opacity-50' : ''}
          ${swiping ? 'cursor-grabbing' : ''}
        `}
      >
        {/* Checkbox */}
        <button
          onClick={() => toggleChecked(item.id)}
          className={`
            shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center
            transition-all duration-200
            ${
              item.checked
                ? 'bg-primary-600 border-primary-600'
                : 'border-sketch hover:border-primary-400'
            }
          `}
        >
          {item.checked && <Check size={14} className="text-white" strokeWidth={3} />}
        </button>

        {/* Icon */}
        <AisleIcon category={item.category} size={18} className="text-[#8a7e6b] shrink-0" />

        {/* Name + brand */}
        <div className="flex-1 min-w-0">
          <p
            className={`text-sm font-medium truncate ${
              item.checked
                ? 'line-through text-[#c4b99a]'
                : 'text-[#3d3527]'
            }`}
          >
            {item.name}
          </p>
          {item.brand && !item.checked && (
            <button
              onClick={() => onOpenVariants?.(item)}
              className="flex items-center gap-0.5 group"
            >
              <p className="text-xs text-[#a89878] truncate group-hover:text-primary-600 transition-colors">
                {item.brand}
                {item.autoSelected && item.autoReason && (
                  <span className="inline-flex items-center gap-0.5 ml-1 text-accent-600">
                    <Sparkles size={9} />
                    {item.autoReason}
                  </span>
                )}
              </p>
              {item.variantId && (
                <ChevronDown size={10} className="text-[#c4b99a] group-hover:text-primary-600 shrink-0" />
              )}
            </button>
          )}
        </div>

        {/* Price estimate */}
        {item.estimatedPrice != null && !item.checked && (
          <span className="text-xs font-medium text-[#8a7e6b] shrink-0 mr-1">
            ${(item.estimatedPrice * item.quantity).toFixed(2)}
          </span>
        )}

        {/* Quantity stepper */}
        {!item.checked && (
          <div className="flex items-center gap-0 shrink-0 bg-surface-tertiary sketch-border-sm">
            <button
              onClick={() => {
                if (item.quantity <= 1) {
                  removeItem(item.id);
                } else {
                  updateQuantity(item.id, item.quantity - 1);
                }
              }}
              className="w-7 h-7 flex items-center justify-center text-[#8a7e6b] hover:text-[#3d3527] hover:bg-surface-secondary transition-colors text-sm font-medium"
            >
              -
            </button>
            <span className="w-7 h-7 flex items-center justify-center text-xs font-semibold text-[#3d3527]">
              {item.quantity}
            </span>
            <button
              onClick={() => updateQuantity(item.id, item.quantity + 1)}
              className="w-7 h-7 flex items-center justify-center text-[#8a7e6b] hover:text-[#3d3527] hover:bg-surface-secondary transition-colors text-sm font-medium"
            >
              +
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
}
