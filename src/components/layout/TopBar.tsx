import { useLocation } from 'react-router';
import { Settings } from 'lucide-react';
import { useNavigate } from 'react-router';

const pageTitles: Record<string, string> = {
  '/': 'GroceryBuddy',
  '/list': 'My List',
  '/compare': 'Price Compare',
  '/route': 'Route Planner',
  '/stores': 'Nearby Stores',
  '/settings': 'Settings',
};

export function TopBar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const title = pageTitles[pathname] ?? 'GroceryBuddy';

  return (
    <header className="sticky top-0 z-40 bg-surface/80 backdrop-blur-lg border-b-2 border-sketch">
      <div className="flex items-center justify-between px-4 h-14 max-w-screen-lg mx-auto">
        <h1 className="text-xl text-[#3d3527]">
          {title === 'GroceryBuddy' ? (
            <span>
              <span className="text-primary-600">Grocery</span>
              <span>Buddy</span>
            </span>
          ) : (
            title
          )}
        </h1>

        <div className="flex items-center gap-1">
          <button
            onClick={() => navigate('/settings')}
            className="p-2 rounded-lg text-[#8a7e6b] hover:bg-surface-tertiary transition-colors"
            aria-label="Settings"
          >
            <Settings size={20} />
          </button>
        </div>
      </div>
    </header>
  );
}
