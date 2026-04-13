import { useGroceryStore } from '../../stores/useGroceryStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { mockItems } from '../../data/mockItems';
import { selectBestVariant, getBestPriceForVariant } from '../../utils/variantSelector';
import type { GroceryItem } from '../../types';

const quickAddItems: { id: string; label: string }[] = [
  { id: 'milk-gallon', label: 'Milk' },
  { id: 'eggs', label: 'Eggs' },
  { id: 'bread-white', label: 'Bread' },
  { id: 'bananas', label: 'Bananas' },
  { id: 'chicken-breast', label: 'Chicken' },
  { id: 'butter', label: 'Butter' },
  { id: 'rice', label: 'Rice' },
  { id: 'pasta', label: 'Pasta' },
  { id: 'apples', label: 'Apples' },
  { id: 'cheddar', label: 'Cheese' },
];

function generateId() {
  return `item-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function QuickAddChips() {
  const addItem = useGroceryStore((s) => s.addItem);
  const recordVariantChoice = useGroceryStore((s) => s.recordVariantChoice);
  const items = useGroceryStore((s) => s.items);
  const purchaseHistory = useGroceryStore((s) => s.purchaseHistory);
  const dietaryFilters = useSettingsStore((s) => s.dietaryFilters);
  const preferredStoreIds = useSettingsStore((s) => s.preferredStoreIds);
  const existingNames = new Set(items.map((i) => i.name.toLowerCase()));

  // Filter to items not already on the list
  const available = quickAddItems
    .map(({ id, label }) => {
      const mock = mockItems.find((m) => m.id === id);
      return mock && !existingNames.has(mock.name.toLowerCase()) ? { ...mock, label } : null;
    })
    .filter((m): m is NonNullable<typeof m> => m != null);

  if (available.length === 0) return null;

  function handleAdd(mock: typeof available[0]) {
    const variant = selectBestVariant(mock.id, dietaryFilters, preferredStoreIds, purchaseHistory);
    const bestPrice = variant ? getBestPriceForVariant(variant.variant.id, preferredStoreIds) : null;
    const priceNum = bestPrice
      ? (bestPrice.onSale && bestPrice.salePrice != null ? bestPrice.salePrice : bestPrice.price)
      : undefined;

    const newItem: GroceryItem = {
      id: generateId(),
      name: mock.name,
      category: mock.category,
      quantity: 1,
      unit: mock.unit,
      checked: false,
      ...(variant && {
        variantId: variant.variant.id,
        brand: variant.variant.brand,
        estimatedPrice: priceNum,
        autoSelected: true,
        autoReason: variant.reason,
      }),
    };
    addItem(newItem);
    if (variant) {
      recordVariantChoice(variant.variant.id);
    }
  }

  return (
    <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 scrollbar-hide">
      {available.map((m) => (
        <button
          key={m.id}
          onClick={() => handleAdd(m)}
          className="shrink-0 px-3 py-1.5 text-xs font-medium
            bg-primary-50 text-primary-700 sketch-border-sm border-primary-200
            hover:bg-primary-100 active:bg-primary-200
            transition-colors whitespace-nowrap"
        >
          + {m.label}
        </button>
      ))}
    </div>
  );
}
