import { useMemo } from 'react';
import { useNavigate } from 'react-router';
import {
  Plus,
  Sparkles,
  TrendingDown,
  ShoppingCart,
  MapPin,
  Route as RouteIcon,
  Store as StoreIcon,
  ArrowRight,
  Search,
  Apple,
  Milk,
  Beef,
  Cookie,
  Wheat,
  Coffee,
  Bell,
  Check,
  PiggyBank,
  Package,
  Snowflake,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useGroceryStore } from '../stores/useGroceryStore';
import { usePriceStore } from '../stores/usePriceStore';
import { useAuthStore } from '../stores/useAuthStore';
import { mockStores } from '../data/mockStores';

const categories: { id: string; label: string; icon: LucideIcon; color: string; bg: string }[] = [
  { id: 'produce', label: 'Produce', icon: Apple, color: 'text-primary-700', bg: 'bg-primary-100' },
  { id: 'dairy', label: 'Dairy', icon: Milk, color: 'text-accent-700', bg: 'bg-accent-100' },
  { id: 'meat', label: 'Meat', icon: Beef, color: 'text-danger-600', bg: 'bg-danger-100' },
  { id: 'bakery', label: 'Bakery', icon: Wheat, color: 'text-accent-700', bg: 'bg-accent-100' },
  { id: 'snacks', label: 'Snacks', icon: Cookie, color: 'text-primary-700', bg: 'bg-primary-100' },
  { id: 'beverages', label: 'Drinks', icon: Coffee, color: 'text-accent-700', bg: 'bg-accent-100' },
];

export function HomePage() {
  const navigate = useNavigate();
  const items = useGroceryStore((s) => s.items);
  const deals = usePriceStore((s) => s.deals);
  const name = useAuthStore((s) => s.name);
  const mode = useAuthStore((s) => s.mode);

  const uncheckedCount = items.filter((i) => !i.checked).length;
  const checkedCount = items.length - uncheckedCount;
  const listProgress = items.length > 0 ? Math.round((checkedCount / items.length) * 100) : 0;

  const greeting = useMemo(() => getGreeting(), []);
  const firstName = name && name !== 'Guest' ? name.split(' ')[0] : mode === 'guest' ? 'friend' : 'there';

  // Savings data (placeholder / future: derive from price history + variant deltas)
  const savedThisMonth = 24.5;
  const savedLifetime = 318.72;
  const savedLastMonth = 19.2;
  const monthOverMonth = Math.round(((savedThisMonth - savedLastMonth) / savedLastMonth) * 100);
  // Simple 7-point sparkline (deterministic, not random)
  const sparkPoints = [6, 10, 7, 14, 11, 18, 24.5];
  const sparkMax = Math.max(...sparkPoints);

  const bestDeal = deals[0];
  const topDeals = deals.slice(0, 4);
  const nearStores = mockStores.slice(0, 6);

  return (
    <div className="space-y-7 pb-4 min-w-0">
      {/* Greeting header */}
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#a89878] font-semibold">
            {greeting}
          </p>
          <h1 className="font-[family-name:var(--font-heading)] text-[#3d3527] text-[28px] sm:text-3xl leading-tight mt-0.5 truncate">
            Hi, {firstName}
          </h1>
        </div>
        <button
          onClick={() => navigate('/settings')}
          aria-label="Notifications"
          className="shrink-0 h-11 w-11 flex items-center justify-center paper-bg sketch-border-sm sketch-shadow
                     hover:sketch-shadow-hover active:translate-y-0.5 active:shadow-none
                     transition-all duration-150 relative"
        >
          <Bell size={18} className="text-[#5a4e3c]" />
          <span className="absolute top-2 right-2 h-1.5 w-1.5 rounded-full bg-accent-500" />
        </button>
      </header>

      {/* Search bar */}
      <button
        onClick={() => navigate('/list')}
        className="w-full flex items-center gap-3 px-4 py-3.5 paper-bg sketch-border-sm sketch-shadow
                   hover:sketch-shadow-hover active:translate-y-0.5 active:shadow-none
                   transition-all duration-150 text-left"
      >
        <Search size={18} className="text-[#a89878] shrink-0" />
        <span className="text-sm text-[#a89878] flex-1 truncate">
          Search milk, eggs, bread...
        </span>
        <span className="hidden sm:inline text-[11px] text-[#c4b99a] bg-surface-tertiary sketch-border-sm px-1.5 py-0.5">
          ⌘K
        </span>
      </button>

      {/* Amount saved hero */}
      <section className="relative overflow-hidden paper-bg sketch-border sketch-shadow p-5">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-16 -right-12 h-52 w-52 rounded-full opacity-60 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(151,163,94,0.42) 0%, rgba(151,163,94,0) 70%)',
          }}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-16 -left-10 h-48 w-48 rounded-full opacity-50 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(219,160,64,0.22) 0%, rgba(219,160,64,0) 70%)',
          }}
        />

        <div className="relative">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 flex items-center justify-center bg-primary-100 text-primary-700 sketch-border-sm">
              <PiggyBank size={16} />
            </div>
            <p className="text-[11px] uppercase tracking-[0.16em] text-primary-700 font-semibold">
              Total saved this month
            </p>
          </div>

          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-[family-name:var(--font-heading)] text-[#3d3527] text-[44px] sm:text-5xl leading-none font-bold">
              ${savedThisMonth.toFixed(2)}
            </span>
            <span
              className={`inline-flex items-center gap-0.5 text-xs font-semibold px-2 py-0.5 sketch-border-sm ${
                monthOverMonth >= 0
                  ? 'bg-primary-100 text-primary-700'
                  : 'bg-danger-100 text-danger-600'
              }`}
            >
              <TrendingDown size={11} className={monthOverMonth >= 0 ? '' : 'rotate-180'} />
              {monthOverMonth >= 0 ? '+' : ''}
              {monthOverMonth}%
            </span>
          </div>

          <p className="text-xs text-[#8a7e6b] mt-1.5">
            vs. ${savedLastMonth.toFixed(2)} last month
          </p>

          {/* Sparkline */}
          <div className="mt-4 flex items-end gap-1.5 h-10">
            {sparkPoints.map((v, i) => {
              const pct = Math.max(8, (v / sparkMax) * 100);
              const isLast = i === sparkPoints.length - 1;
              return (
                <div
                  key={i}
                  className={`flex-1 rounded-sm transition-all duration-500 ${
                    isLast ? 'bg-primary-600' : 'bg-primary-200'
                  }`}
                  style={{ height: `${pct}%` }}
                />
              );
            })}
          </div>

          <div className="mt-4 pt-4 border-t border-[#e8e2d4] flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-[#a89878] font-semibold">
                Lifetime saved
              </p>
              <p className="font-[family-name:var(--font-heading)] text-lg font-bold text-[#3d3527] mt-0.5">
                ${savedLifetime.toFixed(2)}
              </p>
            </div>
            <button
              onClick={() => navigate('/compare')}
              className="shrink-0 inline-flex items-center gap-1 px-3 py-2
                         paper-bg text-primary-700 font-semibold text-xs sketch-border-sm sketch-shadow
                         hover:sketch-shadow-hover active:translate-y-0.5 active:shadow-none
                         transition-all duration-150"
            >
              See breakdown
              <ArrowRight size={12} />
            </button>
          </div>
        </div>
      </section>

      {/* Primary CTAs */}
      <section className="grid grid-cols-2 gap-3">
        <button
          onClick={() => navigate('/list')}
          className="group flex items-center gap-3 px-4 py-4
                     bg-primary-600 text-white sketch-border-alt sketch-shadow
                     hover:bg-primary-700 active:translate-y-0.5 active:shadow-none
                     transition-all duration-150"
        >
          <div className="h-10 w-10 flex items-center justify-center bg-white/15 rounded-lg">
            <Plus size={20} />
          </div>
          <div className="min-w-0 text-left flex-1">
            <p className="text-xs uppercase tracking-wider opacity-80">List</p>
            <p className="font-semibold text-sm truncate">
              {items.length === 0 ? 'Start one' : `${uncheckedCount} to buy`}
            </p>
          </div>
        </button>

        <button
          onClick={() => navigate('/route')}
          className="group flex items-center gap-3 px-4 py-4
                     paper-bg text-[#3d3527] sketch-border-alt sketch-shadow
                     hover:sketch-shadow-hover hover:bg-surface-tertiary
                     active:translate-y-0.5 active:shadow-none
                     transition-all duration-150"
        >
          <div className="h-10 w-10 flex items-center justify-center bg-accent-100 text-accent-700 rounded-lg">
            <RouteIcon size={20} />
          </div>
          <div className="min-w-0 text-left flex-1">
            <p className="text-xs uppercase tracking-wider text-[#a89878]">Route</p>
            <p className="font-semibold text-sm truncate">Plan trip</p>
          </div>
        </button>
      </section>

      {/* List progress (only if items) */}
      {items.length > 0 && (
        <section
          onClick={() => navigate('/list')}
          className="paper-bg sketch-border sketch-shadow p-5 cursor-pointer
                     hover:sketch-shadow-hover transition-shadow"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-10 w-10 flex items-center justify-center bg-primary-100 sketch-border-sm text-primary-700 shrink-0">
                <ShoppingCart size={18} />
              </div>
              <div className="min-w-0">
                <h3 className="font-semibold text-[#3d3527] text-sm truncate">
                  Today's list
                </h3>
                <p className="text-xs text-[#a89878]">
                  {uncheckedCount} to grab · {checkedCount} done
                </p>
              </div>
            </div>
            <div className="shrink-0 flex items-center gap-1 px-2 py-1 bg-primary-100 text-primary-700 sketch-border-sm text-[11px] font-semibold">
              {listProgress}%
            </div>
          </div>

          <div className="h-1.5 rounded-full bg-surface-tertiary overflow-hidden mb-4">
            <div
              className="h-full bg-primary-500 transition-all duration-500 ease-out"
              style={{ width: `${listProgress}%` }}
            />
          </div>

          <ul className="space-y-2.5">
            {items.slice(0, 4).map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 text-sm min-w-0"
              >
                <span
                  className={`flex items-center gap-2.5 min-w-0 flex-1 ${
                    item.checked ? 'text-[#c4b99a]' : 'text-[#5a4e3c]'
                  }`}
                >
                  <span
                    className={`shrink-0 h-[18px] w-[18px] sketch-border-sm flex items-center justify-center ${
                      item.checked ? 'bg-primary-500 border-primary-500' : 'bg-surface'
                    }`}
                  >
                    {item.checked && <Check size={10} className="text-white" strokeWidth={3.5} />}
                  </span>
                  <span className={`truncate ${item.checked ? 'line-through' : ''}`}>
                    {item.name}
                  </span>
                </span>
                <span className="text-[#a89878] text-xs shrink-0">x{item.quantity}</span>
              </li>
            ))}
          </ul>

          {items.length > 4 && (
            <div className="mt-4 pt-4 border-t border-[#e8e2d4] flex items-center justify-between text-xs">
              <span className="text-[#a89878]">+{items.length - 4} more items</span>
              <span className="text-primary-600 font-semibold flex items-center gap-1">
                View list <ArrowRight size={12} />
              </span>
            </div>
          )}
        </section>
      )}

      {/* Category pills */}
      <section>
        <SectionHeading title="Shop by category" onSeeAll={() => navigate('/list')} />
        <div className="-mx-4 px-4 overflow-x-auto scroll-strip">
          <div className="flex gap-3 w-max">
            {categories.map((cat) => {
              const Icon = cat.icon;
              return (
                <button
                  key={cat.id}
                  onClick={() => navigate('/list')}
                  className="shrink-0 w-[84px] flex flex-col items-center gap-2 p-3
                             paper-bg sketch-border-sm sketch-shadow
                             hover:sketch-shadow-hover active:translate-y-0.5 active:shadow-none
                             transition-all duration-150"
                >
                  <div className={`h-12 w-12 flex items-center justify-center ${cat.bg} ${cat.color} sketch-border-sm`}>
                    <Icon size={22} />
                  </div>
                  <span className="text-xs font-medium text-[#5a4e3c] text-center leading-tight">
                    {cat.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Deal of the day */}
      {bestDeal && (
        <section>
          <SectionHeading
            title="Featured deal"
            icon={<Sparkles size={14} className="text-accent-500" />}
            onSeeAll={() => navigate('/compare')}
          />
          <div
            onClick={() => navigate('/compare')}
            className="relative overflow-hidden paper-bg sketch-border sketch-shadow p-5 cursor-pointer
                       hover:sketch-shadow-hover transition-shadow"
          >
            <div
              aria-hidden
              className="absolute -right-12 -top-12 h-40 w-40 rounded-full opacity-50 blur-3xl"
              style={{
                background:
                  'radial-gradient(circle, rgba(219,160,64,0.45) 0%, transparent 70%)',
              }}
            />
            <div className="relative flex items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <div className="inline-flex items-center gap-1 px-2 py-0.5 bg-accent-100 text-accent-700 sketch-border-sm text-[11px] font-bold">
                  SAVE {bestDeal.discountPercent}%
                </div>
                <h4 className="font-[family-name:var(--font-heading)] text-[22px] text-[#3d3527] mt-2 truncate">
                  {bestDeal.itemName}
                </h4>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-2xl font-bold text-primary-600 font-[family-name:var(--font-heading)]">
                    ${bestDeal.salePrice.toFixed(2)}
                  </span>
                  <span className="text-sm text-[#a89878] line-through">
                    ${bestDeal.originalPrice.toFixed(2)}
                  </span>
                </div>
                <p className="text-xs text-[#8a7e6b] mt-1.5 flex items-center gap-1 truncate">
                  <MapPin size={11} />
                  {storeLabel(bestDeal.storeId)}
                </p>
              </div>
              <div className={`shrink-0 h-20 w-20 flex items-center justify-center sketch-border-sm ${categoryClasses(bestDeal.category)}`}>
                {(() => {
                  const Icon = categoryIcon(bestDeal.category);
                  return <Icon size={32} strokeWidth={2} />;
                })()}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Top deals grid 2-col */}
      {topDeals.length > 1 && (
        <section>
          <SectionHeading
            title="Top deals near you"
            icon={<TrendingDown size={14} className="text-primary-600" />}
            onSeeAll={() => navigate('/compare')}
          />
          <div className="grid grid-cols-2 gap-3">
            {topDeals.slice(0, 4).map((deal) => {
              const Icon = categoryIcon(deal.category);
              return (
                <button
                  key={deal.id}
                  onClick={() => navigate('/compare')}
                  className="paper-bg sketch-border-sm sketch-shadow p-3 text-left
                             hover:sketch-shadow-hover active:translate-y-0.5 active:shadow-none
                             transition-all duration-150 min-w-0"
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className={`h-9 w-9 flex items-center justify-center sketch-border-sm shrink-0 ${categoryClasses(deal.category)}`}>
                      <Icon size={16} strokeWidth={2} />
                    </div>
                    <div className="px-1.5 py-0.5 bg-accent-100 text-accent-700 sketch-border-sm text-[10px] font-bold">
                      -{deal.discountPercent}%
                    </div>
                  </div>
                  <p className="font-semibold text-sm text-[#3d3527] truncate">
                    {deal.itemName}
                  </p>
                  <div className="flex items-baseline gap-1.5 mt-1">
                    <span className="text-base font-bold text-primary-600 font-[family-name:var(--font-heading)]">
                      ${deal.salePrice.toFixed(2)}
                    </span>
                    <span className="text-[11px] text-[#a89878] line-through">
                      ${deal.originalPrice.toFixed(2)}
                    </span>
                  </div>
                  <p className="text-[10px] text-[#a89878] mt-1 truncate flex items-center gap-0.5">
                    <MapPin size={9} />
                    {storeLabel(deal.storeId)}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Nearby stores row */}
      <section>
        <SectionHeading
          title="Stores nearby"
          icon={<StoreIcon size={14} className="text-[#5a4e3c]" />}
          onSeeAll={() => navigate('/stores')}
        />
        <div className="-mx-4 px-4 overflow-x-auto scroll-strip">
          <div className="flex gap-3 w-max">
            {nearStores.map((store) => (
              <button
                key={store.id}
                onClick={() => navigate('/stores')}
                className="shrink-0 w-[200px] flex items-center gap-3 p-3
                           paper-bg sketch-border-sm sketch-shadow text-left
                           hover:sketch-shadow-hover active:translate-y-0.5 active:shadow-none
                           transition-all duration-150"
              >
                <div className="h-11 w-11 flex items-center justify-center bg-primary-100 text-primary-700 sketch-border-sm shrink-0">
                  <StoreIcon size={18} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-sm text-[#3d3527] truncate">
                    {store.name}
                  </p>
                  <p className="text-[11px] text-[#a89878] truncate flex items-center gap-1">
                    <MapPin size={9} />
                    {store.distanceMiles} mi · {store.driveMinutes} min
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Stats strip */}
      <section>
        <SectionHeading title="Your savings" />
        <div className="grid grid-cols-3 gap-3">
          <MiniStat label="Trips" value="7" tone="primary" />
          <MiniStat label="Avg/trip" value="$3.50" tone="accent" />
          <MiniStat label="Streak" value="4 wk" tone="neutral" />
        </div>
      </section>
    </div>
  );
}

function SectionHeading({
  title,
  icon,
  onSeeAll,
}: {
  title: string;
  icon?: React.ReactNode;
  onSeeAll?: () => void;
}) {
  return (
    <div className="flex items-center justify-between mb-3 min-w-0">
      <h3 className="font-semibold text-[#3d3527] text-[15px] flex items-center gap-1.5 min-w-0 truncate">
        {icon}
        {title}
      </h3>
      {onSeeAll && (
        <button
          onClick={onSeeAll}
          className="text-[13px] text-primary-600 font-semibold hover:underline shrink-0"
        >
          See all
        </button>
      )}
    </div>
  );
}

function MiniStat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: 'primary' | 'accent' | 'neutral';
}) {
  const toneBar = {
    primary: 'bg-primary-500',
    accent: 'bg-accent-500',
    neutral: 'bg-[#b8b0a2]',
  }[tone];

  return (
    <div className="paper-bg sketch-border-sm sketch-shadow p-3 min-w-0">
      <div className={`h-1 w-8 ${toneBar} mb-2 rounded-full`} />
      <p className="text-lg font-bold text-[#3d3527] font-[family-name:var(--font-heading)] leading-none truncate">
        {value}
      </p>
      <p className="text-[11px] text-[#8a7e6b] mt-1 truncate">{label}</p>
    </div>
  );
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 5) return 'Late night';
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  if (hour < 21) return 'Good evening';
  return 'Good night';
}

function storeLabel(storeId: string): string {
  const store = mockStores.find((s) => s.id === storeId);
  if (store) return store.name;
  return storeId
    .split('-')
    .slice(0, -1)
    .map((w) => w[0]?.toUpperCase() + w.slice(1))
    .join(' ');
}

function categoryIcon(category?: string): LucideIcon {
  switch (category) {
    case 'produce':
      return Apple;
    case 'dairy':
      return Milk;
    case 'meat':
      return Beef;
    case 'bakery':
      return Wheat;
    case 'snacks':
      return Cookie;
    case 'beverages':
      return Coffee;
    case 'frozen':
      return Snowflake;
    case 'pantry':
      return Package;
    default:
      return ShoppingCart;
  }
}

function categoryClasses(category?: string): string {
  switch (category) {
    case 'produce':
      return 'bg-primary-100 text-primary-700';
    case 'dairy':
      return 'bg-accent-100 text-accent-700';
    case 'meat':
      return 'bg-danger-100 text-danger-600';
    case 'bakery':
      return 'bg-accent-100 text-accent-700';
    case 'snacks':
      return 'bg-primary-100 text-primary-700';
    case 'beverages':
      return 'bg-accent-100 text-accent-700';
    case 'frozen':
      return 'bg-surface-tertiary text-[#5a4e3c]';
    case 'pantry':
      return 'bg-surface-tertiary text-[#5a4e3c]';
    default:
      return 'bg-primary-100 text-primary-700';
  }
}
