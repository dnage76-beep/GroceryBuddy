import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router';
import { AppShell } from './components/layout/AppShell';
import { HomePage } from './pages/HomePage';
import { ListPage } from './pages/ListPage';
import { ComparePage } from './pages/ComparePage';
import { RoutePage } from './pages/RoutePage';
import { StoresPage } from './pages/StoresPage';
import { SettingsPage } from './pages/SettingsPage';
import { LoginPage } from './pages/LoginPage';
import { ZipPrompt } from './components/ZipPrompt';
import { mockItems } from './data/mockItems';
import { usePriceStore } from './stores/usePriceStore';
import { useAuthStore } from './stores/useAuthStore';
import { useSettingsStore } from './stores/useSettingsStore';
import { liveEnabled } from './lib/api';

export default function App() {
  const hydrateLiveItem = usePriceStore((s) => s.hydrateLiveItem);
  const authMode = useAuthStore((s) => s.mode);
  const zip = useSettingsStore((s) => s.zip);
  const [showZipPrompt, setShowZipPrompt] = useState(false);

  useEffect(() => {
    if (!liveEnabled) return;
    for (const item of mockItems) {
      void hydrateLiveItem(item.id);
    }
  }, [hydrateLiveItem]);

  // Show ZIP prompt after auth if no ZIP is set
  useEffect(() => {
    if (authMode !== null && !zip) {
      setShowZipPrompt(true);
    }
  }, [authMode, zip]);

  const isAuthed = authMode !== null;

  return (
    <BrowserRouter>
      {showZipPrompt && (
        <ZipPrompt onComplete={() => setShowZipPrompt(false)} />
      )}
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
