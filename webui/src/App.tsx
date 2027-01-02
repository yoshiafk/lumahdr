import { useEffect, useState } from 'react';
import { AppProvider, useApp } from './AppContext';
import type { RouteId, SettingsTab } from './api/types';
import { AppShell } from './components/AppShell';
import { LoginView } from './components/LoginView';
import { ControlCenterPage, type HomeModeTab } from './pages/ControlCenterPage';
import { HardwarePage } from './pages/HardwarePage';
import { CapturePage } from './pages/CapturePage';
import { LogsPage } from './pages/LogsPage';
import { SettingsPage } from './pages/SettingsPage';

interface ParsedRoute {
  route: RouteId;
  homeTab?: HomeModeTab;
  settingsTab?: SettingsTab;
}

function parseRoute(hash: string): ParsedRoute {
  const clean = hash.replace(/^#\/?/, '').split('?')[0].toLowerCase();
  switch (clean) {
    case 'strip':
    case 'hardware':
      return { route: 'strip' };
    case 'capture':
    case 'processing':
    case 'calibration':
      return { route: 'capture' };
    case 'logs':
      return { route: 'logs' };
    case 'settings':
    case 'instances':
      return { route: 'settings', settingsTab: 'zones' };
    case 'network':
      return { route: 'settings', settingsTab: 'network' };
    case 'system':
      return { route: 'settings', settingsTab: 'system' };
    case 'effects':
      return { route: 'home', homeTab: 'color' };
    case 'preview':
    default:
      return { route: 'home' };
  }
}

function RoutedApp() {
  const { authRequired, submitLogin } = useApp();
  const [parsed, setParsed] = useState<ParsedRoute>(() => parseRoute(window.location.hash));

  useEffect(() => {
    const onHash = () => setParsed(parseRoute(window.location.hash));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  if (authRequired) {
    return <LoginView onSubmit={submitLogin} />;
  }

  let page = <ControlCenterPage initialTab={parsed.homeTab} />;
  if (parsed.route === 'strip') page = <HardwarePage />;
  else if (parsed.route === 'capture') page = <CapturePage />;
  else if (parsed.route === 'logs') page = <LogsPage />;
  else if (parsed.route === 'settings') page = <SettingsPage initialTab={parsed.settingsTab} />;

  return <AppShell route={parsed.route}>{page}</AppShell>;
}

export default function App() {
  return (
    <AppProvider>
      <RoutedApp />
    </AppProvider>
  );
}
