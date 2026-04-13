import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router';
import { AppShell } from './components/layout/AppShell';
import { HomePage } from './pages/HomePage';
import { ListPage } from './pages/ListPage';
import { ComparePage } from './pages/ComparePage';
import { RoutePage } from './pages/RoutePage';
import { StoresPage } from './pages/StoresPage';
import { SettingsPage } from './pages/SettingsPage';
import { LoginPage } from './pages/LoginPage';
import { mockItems } from './data/mockItems';
import { usePriceStore } from './stores/usePriceStore';
import { useAuthStore } from './stores/useAuthStore';
import { liveEnabled } from './lib/api';

export default function App() {
  // On boot, eagerly hydrate live prices for every catalog item so the whole
  // app sees real Mariano's prices where we have them. Safe no-op when the
  // feature flag is off or the API is unreachable.
  const hydrateLiveItem = usePriceStore((s) => s.hydrateLiveItem);
  const authMode = useAuthStore((s) => s.mode);

  useEffect(() => {
    if (!liveEnabled) return;
    for (const item of mockItems) {
      void hydrateLiveItem(item.id);
    }
  }, [hydrateLiveItem]);

  const isAuthed = authMode !== null;

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={isAuthed ? <Navigate to="/" replace /> : <LoginPage />}
        />
        <Route
          element={isAuthed ? <AppShell /> : <Navigate to="/login" replace />}
        >
          <Route index element={<HomePage />} />
          <Route path="list" element={<ListPage />} />
          <Route path="compare" element={<ComparePage />} />
          <Route path="route" element={<RoutePage />} />
          <Route path="stores" element={<StoresPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
