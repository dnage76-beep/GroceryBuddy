import { NavLink } from 'react-router';
import { Home, ListChecks, BarChart3, Route, MapPin } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const navItems: { to: string; icon: LucideIcon; label: string }[] = [
  { to: '/', icon: Home, label: 'Home' },
  { to: '/list', icon: ListChecks, label: 'List' },
  { to: '/compare', icon: BarChart3, label: 'Compare' },
  { to: '/route', icon: Route, label: 'Route' },
  { to: '/stores', icon: MapPin, label: 'Stores' },
];

export function BottomNav() {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-surface/90 backdrop-blur-lg border-t-2 border-sketch lg:hidden">
      <div className="flex items-center justify-around h-16 max-w-screen-lg mx-auto px-2">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) => `
              flex flex-col items-center justify-center gap-0.5 px-3 py-1 rounded-xl
              transition-colors duration-150 min-w-[3.5rem]
              ${
                isActive
                  ? 'text-primary-600'
                  : 'text-[#a89878] hover:text-[#5a4e3c]'
              }
            `}
          >
            {({ isActive }) => (
              <>
                <Icon size={22} strokeWidth={isActive ? 2.5 : 2} />
                <span className="text-[10px] font-medium leading-tight font-[family-name:var(--font-sans)]">{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
