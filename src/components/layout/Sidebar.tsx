import { NavLink } from 'react-router';
import { Home, ListChecks, BarChart3, Route, MapPin, Settings } from 'lucide-react';

const navItems = [
  { to: '/', icon: Home, label: 'Home' },
  { to: '/list', icon: ListChecks, label: 'My List' },
  { to: '/compare', icon: BarChart3, label: 'Compare' },
  { to: '/route', icon: Route, label: 'Route' },
  { to: '/stores', icon: MapPin, label: 'Stores' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

export function Sidebar() {
  return (
    <aside className="hidden lg:flex flex-col w-60 border-r-2 border-sketch bg-surface h-screen sticky top-0">
      <div className="px-5 h-16 flex items-center border-b-2 border-sketch">
        <span className="text-2xl">
          <span className="text-primary-600 font-[family-name:var(--font-heading)]">Grocery</span>
          <span className="text-[#3d3527] font-[family-name:var(--font-heading)]">Buddy</span>
        </span>
      </div>

      <nav className="flex-1 py-4 px-3 space-y-1">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) => `
              flex items-center gap-3 px-3 py-2.5 text-base font-medium
              transition-colors duration-150 sketch-border-sm
              ${
                isActive
                  ? 'bg-primary-50 text-primary-700 border-primary-300'
                  : 'text-[#5a4e3c] border-transparent hover:bg-surface-tertiary'
              }
            `}
          >
            <Icon size={20} />
            {label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
