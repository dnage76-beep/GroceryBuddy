import { useState, useRef, useEffect, useMemo } from 'react';
import { Search, Plus, Sparkles, Loader2, Globe } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { mockItems, type MockItem } from '../../data/mockItems';
import { useGroceryStore } from '../../stores/useGroceryStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { AisleIcon } from '../ui/AisleIcon';
import { selectBestVariant, getBestPriceForVariant } from '../../utils/variantSelector';
import { getVariantsForItem } from '../../utils/variantSelector';
import { searchProducts, type SearchProduct } from '../../lib/api';
import type { GroceryItem, AisleCategory } from '../../types';

function generateId() {
  return `item-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

interface SuggestionWithVariant extends MockItem {
  variantBrand?: string;
  variantId?: string;
  variantReason?: string;
  variantPrice?: number;
}

// Map live search categories to our AisleCategory type
function toAisleCategory(cat: string): AisleCategory {
  const map: Record<string, AisleCategory> = {
    dairy: 'dairy', meat: 'meat', seafood: 'meat', produce: 'produce',
    bakery: 'bakery', breakfast: 'pantry', grains: 'pantry',
    'canned-goods': 'pantry', condiments: 'pantry', baking: 'pantry',
    deli: 'meat', beverages: 'beverages', snacks: 'snacks',
    frozen: 'frozen', household: 'household', health: 'household',
    baby: 'household', pet: 'household', general: 'pantry',
  };
  return map[cat] ?? 'pantry';
}

export function SmartInput() {
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [suggestions, setSuggestions] = useState<SuggestionWithVariant[]>([]);
  const [liveResults, setLiveResults] = useState<SearchProduct[]>([]);
  const [liveLoading, setLiveLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(null);
  const addItem = useGroceryStore((s) => s.addItem);
  const recordVariantChoice = useGroceryStore((s) => s.recordVariantChoice);
  const items = useGroceryStore((s) => s.items);
  const purchaseHistory = useGroceryStore((s) => s.purchaseHistory);
  const dietaryFilters = useSettingsStore((s) => s.dietaryFilters);
  const preferredStoreIds = useSettingsStore((s) => s.preferredStoreIds);
  const zip = useSettingsStore((s) => s.zip);

  const recentCategories = useMemo(() => items.slice(-5).map((i) => i.category), [items]);

  // Local mock suggestions
  useEffect(() => {
    const existingIds = new Set(items.map((i) => i.name.toLowerCase()));

    let matches: MockItem[];
    if (!query.trim()) {
      if (focused) {
        matches = mockItems
          .filter((m) => !existingIds.has(m.name.toLowerCase()))
          .slice(0, 6);
      } else {
        setSuggestions([]);
        return;
      }
    } else {
      const q = query.toLowerCase();
      matches = mockItems
        .filter((m) => {
          if (existingIds.has(m.name.toLowerCase())) return false;
          return (
            m.name.toLowerCase().includes(q) ||
            m.category.toLowerCase().includes(q) ||
            m.commonBrands.some((b) => b.toLowerCase().includes(q))
          );
        })
        .sort((a, b) => {
          const aStarts = a.name.toLowerCase().startsWith(q) ? 0 : 1;
          const bStarts = b.name.toLowerCase().startsWith(q) ? 0 : 1;
          if (aStarts !== bStarts) return aStarts - bStarts;
          const aRecent = recentCategories.includes(a.category) ? 0 : 1;
          const bRecent = recentCategories.includes(b.category) ? 0 : 1;
          return aRecent - bRecent;
        })
        .slice(0, 6);
    }

    // Enrich with variant info
    const enriched: SuggestionWithVariant[] = matches.map((m) => {
      const variants = getVariantsForItem(m.id);
      if (variants.length === 0) return m;

      const selection = selectBestVariant(m.id, dietaryFilters, preferredStoreIds, purchaseHistory);
      if (!selection) return m;

      const bestPrice = getBestPriceForVariant(selection.variant.id);
      return {
        ...m,
        variantBrand: selection.variant.brand,
        variantId: selection.variant.id,
        variantReason: selection.reason,
        variantPrice: bestPrice
          ? (bestPrice.onSale && bestPrice.salePrice != null ? bestPrice.salePrice : bestPrice.price)
          : undefined,
      };
    });

    setSuggestions(enriched);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, focused, items, dietaryFilters, preferredStoreIds, purchaseHistory]);

  // Live search when local results are sparse
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setLiveResults([]);

    const q = query.trim();
    if (q.length < 2 || !zip) return;

    // Only search live if local results are few
    if (suggestions.length >= 3) return;

    setLiveLoading(true);
    debounceRef.current = setTimeout(async () => {
      const result = await searchProducts(q, zip);
      setLiveLoading(false);
      if (result && result.results.length > 0) {
        // Filter out items already in the list
        const existingNames = new Set(items.map((i) => i.name.toLowerCase()));
        const filtered = result.results.filter(
          (r) => r.price !== null && r.price > 0 && !existingNames.has(r.name.toLowerCase())
        );
        setLiveResults(filtered.slice(0, 8));
      }
    }, 400);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, zip, suggestions.length]);

  function addFromSuggestion(s: SuggestionWithVariant) {
    const newItem: GroceryItem = {
      id: generateId(),
      name: s.name,
      category: s.category,
      quantity: 1,
      unit: s.unit,
      checked: false,
      catalogItemId: s.id,
      variantId: s.variantId,
      brand: s.variantBrand,
      estimatedPrice: s.variantPrice,
      autoSelected: !!s.variantId,
      autoReason: s.variantReason,
    };
    addItem(newItem);
    if (s.variantId) {
      recordVariantChoice(s.variantId);
    }
    setQuery('');
    setLiveResults([]);
    inputRef.current?.focus();
  }

  function addFromLiveResult(r: SearchProduct) {
    const newItem: GroceryItem = {
      id: generateId(),
      name: r.name,
      category: toAisleCategory(r.category),
      quantity: 1,
      unit: r.size ?? 'each',
      brand: r.brand ?? undefined,
      checked: false,
      estimatedPrice: r.onSale && r.salePrice ? r.salePrice : (r.price ?? undefined),
    };
    addItem(newItem);
    setQuery('');
    setLiveResults([]);
    inputRef.current?.focus();
  }

  function addCustomItem() {
    if (!query.trim()) return;
    const newItem: GroceryItem = {
      id: generateId(),
      name: query.trim(),
      category: 'pantry',
      quantity: 1,
      unit: 'each',
      checked: false,
    };
    addItem(newItem);
    setQuery('');
    setLiveResults([]);
    inputRef.current?.focus();
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter') {
      if (suggestions.length > 0) {
        addFromSuggestion(suggestions[0]);
      } else if (liveResults.length > 0) {
        addFromLiveResult(liveResults[0]);
      } else {
        addCustomItem();
      }
    }
  }

  const showDropdown = focused && (suggestions.length > 0 || liveResults.length > 0 || liveLoading || query.trim().length > 0);

  return (
    <div className="relative">
      <div className="flex items-center gap-2 paper-bg sketch-border sketch-shadow px-3 py-1 focus-within:border-primary-500 focus-within:ring-2 focus-within:ring-primary-500/20 transition-all">
        <Search size={18} className="text-[#a89878] shrink-0" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 200)}
          onKeyDown={handleKeyDown}
          placeholder="Add an item..."
          className="flex-1 py-2.5 text-base bg-transparent outline-none text-[#3d3527] placeholder:text-[#c4b99a] font-[family-name:var(--font-sans)]"
        />
        {query.trim() && (
          <button
            onMouseDown={(e) => {
              e.preventDefault();
              addCustomItem();
            }}
            className="p-1.5 bg-primary-600 text-white hover:bg-primary-700 transition-colors shrink-0 sketch-border-alt"
          >
            <Plus size={16} />
          </button>
        )}
      </div>

      <AnimatePresence>
        {showDropdown && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="absolute top-full left-0 right-0 mt-1 paper-bg sketch-border sketch-shadow z-20 overflow-hidden max-h-80 overflow-y-auto"
          >
            {/* Local catalog suggestions */}
            {suggestions.map((s) => (
              <button
                key={s.id}
                onMouseDown={(e) => {
                  e.preventDefault();
                  addFromSuggestion(s);
                }}
                className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-surface-tertiary transition-colors border-b border-sketch/30 last:border-0"
              >
                <AisleIcon category={s.category as AisleCategory} size={20} className="text-[#8a7e6b]" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[#3d3527] truncate">
                    {highlightMatch(s.name, query)}
                  </p>
                  <div className="flex items-center gap-1 mt-0.5">
                    {s.variantBrand ? (
                      <>
                        <Sparkles size={10} className="text-accent-500 shrink-0" />
                        <p className="text-xs text-[#8a7e6b] truncate">
                          {s.variantBrand}
                          {s.variantReason ? ` · ${s.variantReason}` : ''}
                        </p>
                      </>
                    ) : (
                      <p className="text-xs text-[#a89878] truncate">
                        {s.unit}{s.commonBrands.length > 0 ? ` · ${s.commonBrands[0]}` : ''}
                      </p>
                    )}
                  </div>
                </div>
                {s.variantPrice != null && (
                  <span className="text-xs font-medium text-primary-600 shrink-0">
                    ~${s.variantPrice.toFixed(2)}
                  </span>
                )}
                <Plus size={16} className="text-[#a89878] shrink-0" />
              </button>
            ))}

            {/* Live search results from Kroger */}
            {liveResults.length > 0 && (
              <>
                {suggestions.length > 0 && (
                  <div className="px-4 py-1.5 bg-surface-tertiary flex items-center gap-1.5">
                    <Globe size={11} className="text-[#a89878]" />
                    <span className="text-[10px] uppercase tracking-wider text-[#a89878] font-semibold">Store results</span>
                  </div>
                )}
                {liveResults.map((r) => (
                  <button
                    key={r.productId}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      addFromLiveResult(r);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-surface-tertiary transition-colors border-b border-sketch/30 last:border-0"
                  >
                    {r.imageUrl ? (
                      <img src={r.imageUrl} alt="" className="w-8 h-8 object-contain rounded shrink-0" />
                    ) : (
                      <AisleIcon category={toAisleCategory(r.category)} size={20} className="text-[#8a7e6b]" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[#3d3527] truncate">
                        {highlightMatch(r.name, query)}
                      </p>
                      <p className="text-xs text-[#a89878] truncate">
                        {r.brand ?? ''}{r.size ? ` · ${r.size}` : ''}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      {r.onSale && r.salePrice ? (
                        <>
                          <span className="text-xs font-bold text-red-600">${r.salePrice.toFixed(2)}</span>
                          <span className="text-[10px] text-[#a89878] line-through ml-1">${r.price?.toFixed(2)}</span>
                        </>
                      ) : r.price ? (
                        <span className="text-xs font-medium text-primary-600">${r.price.toFixed(2)}</span>
                      ) : null}
                    </div>
                    <Plus size={16} className="text-[#a89878] shrink-0" />
                  </button>
                ))}
              </>
            )}

            {/* Loading indicator */}
            {liveLoading && suggestions.length === 0 && (
              <div className="flex items-center justify-center gap-2 px-4 py-4">
                <Loader2 size={16} className="animate-spin text-[#a89878]" />
                <span className="text-xs text-[#a89878]">Searching stores...</span>
              </div>
            )}

            {/* Add custom */}
            {query.trim() && !suggestions.some((s) => s.name.toLowerCase() === query.toLowerCase()) && (
              <button
                onMouseDown={(e) => {
                  e.preventDefault();
                  addCustomItem();
                }}
                className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-surface-tertiary transition-colors"
              >
                <Plus size={18} className="text-primary-600" />
                <p className="text-sm text-primary-600 font-medium">
                  Add "{query.trim()}"
                </p>
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function highlightMatch(text: string, query: string) {
  if (!query.trim()) return text;
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <span className="text-primary-600 font-semibold">{text.slice(idx, idx + query.length)}</span>
      {text.slice(idx + query.length)}
    </>
  );
}
