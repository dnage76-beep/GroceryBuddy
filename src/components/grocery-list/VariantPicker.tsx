import { useMemo } from 'react';
import { Check, Tag } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { useGroceryStore } from '../../stores/useGroceryStore';
import { usePriceStore } from '../../stores/usePriceStore';
import { productVariants } from '../../data/productCatalog';
import { mockItems } from '../../data/mockItems';
import type { GroceryItem, ProductVariant } from '../../types';

interface VariantPickerProps {
  item: GroceryItem | null;
  open: boolean;
  onClose: () => void;
}

const tagColors: Record<string, string> = {
  organic: 'bg-green-100 text-green-700',
  'gluten-free': 'bg-amber-100 text-amber-700',
  vegan: 'bg-emerald-100 text-emerald-700',
  kosher: 'bg-blue-100 text-blue-700',
  'dairy-free': 'bg-purple-100 text-purple-700',
  'nut-free': 'bg-orange-100 text-orange-700',
  'non-gmo': 'bg-lime-100 text-lime-700',
  'lactose-free': 'bg-teal-100 text-teal-700',
  'cage-free': 'bg-yellow-100 text-yellow-700',
  'grass-fed': 'bg-green-100 text-green-800',
  'wild-caught': 'bg-cyan-100 text-cyan-700',
  'nitrate-free': 'bg-rose-100 text-rose-700',
  'pasture-raised': 'bg-amber-100 text-amber-800',
};

function getTagColor(tag: string): string {
  return tagColors[tag] ?? 'bg-surface-tertiary text-[#5a4e3c]';
}

function findVariantsForGroceryItem(item: GroceryItem): ProductVariant[] {
  // If item has a variant, find siblings via the variant's itemId
  if (item.variantId) {
    const current = productVariants.find((v) => v.id === item.variantId);
    if (current) {
      return productVariants.filter((v) => v.itemId === current.itemId);
    }
  }

  // Fall back: match by grocery item name -> mockItem id -> variants
  const nameLower = item.name.toLowerCase();
  const mock = mockItems.find((m) => m.name.toLowerCase() === nameLower);
  if (mock) {
    return productVariants.filter((v) => v.itemId === mock.id);
  }

  return [];
}

export function VariantPicker({ item, open, onClose }: VariantPickerProps) {
  const updateItem = useGroceryStore((s) => s.updateItem);
  const recordVariantChoice = useGroceryStore((s) => s.recordVariantChoice);
  const getBestVariantPrice = usePriceStore((s) => s.getBestVariantPrice);

  const variantsWithPrices = useMemo(() => {
    if (!item) return [];
    const variants = findVariantsForGroceryItem(item);
    return variants.map((v) => {
      const best = getBestVariantPrice(v.id);
      const price = best
        ? (best.onSale && best.salePrice != null ? best.salePrice : best.price)
        : null;
      return { variant: v, price, unitPriceLabel: best?.unitPriceLabel ?? '' };
    }).sort((a, b) => {
      if (a.price == null) return 1;
      if (b.price == null) return -1;
      return a.price - b.price;
    });
  }, [item, getBestVariantPrice]);

  function handleSelect(variant: ProductVariant, price: number | null) {
    if (!item) return;
    updateItem(item.id, {
      variantId: variant.id,
      brand: variant.brand,
      estimatedPrice: price ?? undefined,
      autoSelected: false,
      autoReason: undefined,
    });
    recordVariantChoice(variant.id);
    onClose();
  }

  if (!item) return null;

  return (
    <Modal open={open} onClose={onClose} title={`Choose ${item.name}`}>
      <div className="space-y-2">
        {variantsWithPrices.length === 0 ? (
          <p className="text-sm text-[#a89878] text-center py-4">No variants available for this item.</p>
        ) : (
          variantsWithPrices.map(({ variant, price, unitPriceLabel }, idx) => {
            const isSelected = item.variantId === variant.id;
            const isCheapest = idx === 0;

            return (
              <button
                key={variant.id}
                onClick={() => handleSelect(variant, price)}
                className={`w-full flex items-start gap-3 p-3 sketch-border-sm text-left transition-all ${
                  isSelected
                    ? 'border-primary-400 bg-primary-50/50'
                    : 'hover:border-primary-300 hover:bg-surface-tertiary'
                }`}
              >
                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 ${
                  isSelected ? 'border-primary-600 bg-primary-600' : 'border-sketch'
                }`}>
                  {isSelected && <Check size={12} className="text-white" strokeWidth={3} />}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className={`text-sm font-medium truncate ${isSelected ? 'text-primary-700' : 'text-[#3d3527]'}`}>
                      {variant.brand}
                    </p>
                    {isCheapest && (
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-primary-600 bg-primary-50 px-1.5 py-0.5 rounded">
                        Best price
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#a89878] mt-0.5">
                    {variant.displaySize}
                    {unitPriceLabel ? ` · ${unitPriceLabel}` : ''}
                  </p>
                  {variant.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {variant.tags.map((tag) => (
                        <span
                          key={tag}
                          className={`inline-flex items-center gap-0.5 text-[10px] font-medium px-1.5 py-0.5 rounded-full ${getTagColor(tag)}`}
                        >
                          <Tag size={8} />
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {price != null && (
                  <span className="text-sm font-semibold text-[#3d3527] shrink-0">
                    ${price.toFixed(2)}
                  </span>
                )}
              </button>
            );
          })
        )}
      </div>
    </Modal>
  );
}
