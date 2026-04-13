import { Outlet } from 'react-router';
import { TopBar } from './TopBar';
import { BottomNav } from './BottomNav';
import { Sidebar } from './Sidebar';

export function AppShell() {
  return (
    <div className="flex min-h-dvh [overflow-x:clip]">
      <Sidebar />

      <div className="flex-1 flex flex-col min-h-dvh min-w-0">
        <div className="lg:hidden">
          <TopBar />
        </div>

        <main className="flex-1 pb-24 lg:pb-0 min-w-0">
          <div className="max-w-screen-lg mx-auto px-4 py-4">
            <Outlet />
          </div>
        </main>
      </div>

      <BottomNav />
    </div>
  );
}
