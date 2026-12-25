import { useEffect, useState } from 'react';
import { AppProvider, useApp } from './AppContext';
import type { RouteId } from './api/types';
import { AppShell } from './components/AppShell';
import { LoginView } from './components/LoginView';
import { ControlCenterPage } from './pages/ControlCenterPage';
import { EffectsPage } from './pages/EffectsPage';
import { LivePreviewPage } from './pages/LivePreviewPage';
import { HardwarePage } from './pages/HardwarePage';
import { ProcessingPage } from './pages/ProcessingPage';
import { CalibrationPage } from './pages/CalibrationPage';
import { CapturePage } from './pages/CapturePage';
import { InstancesPage } from './pages/InstancesPage';
import { NetworkPage } from './pages/NetworkPage';
import { LogsPage } from './pages/LogsPage';
import { SystemPage } from './pages/SystemPage';

function parseRoute(hash: string): RouteId {
  const clean = hash.replace(/^#\/?/, '').split('?')[0];
  switch (clean) {
    case 'effects': return 'effects';
    case 'preview': return 'preview';
    case 'hardware': return 'hardware';
    case 'processing': return 'processing';
    case 'calibration': return 'calibration';
    case 'capture': return 'capture';
    case 'instances': return 'instances';
    case 'network': return 'network';
    case 'logs': return 'logs';
    case 'system': return 'system';
    default: return 'control';
  }
}

function RoutedApp() {
  const { authRequired, showLoginPreview, setShowLoginPreview, submitLogin } = useApp();
  const [route, setRoute] = useState<RouteId>(() => parseRoute(window.location.hash));

  useEffect(() => {
    const onHash = () => setRoute(parseRoute(window.location.hash));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  if (authRequired || showLoginPreview) {
    return <LoginView onSubmit={submitLogin} onCancel={showLoginPreview ? () => setShowLoginPreview(false) : undefined} />;
  }

  let page = <ControlCenterPage />;
  if (route === 'effects') page = <EffectsPage />;
  else if (route === 'preview') page = <LivePreviewPage />;
  else if (route === 'hardware') page = <HardwarePage />;
  else if (route === 'processing') page = <ProcessingPage />;
  else if (route === 'calibration') page = <CalibrationPage />;
  else if (route === 'capture') page = <CapturePage />;
  else if (route === 'instances') page = <InstancesPage />;
  else if (route === 'network') page = <NetworkPage />;
  else if (route === 'logs') page = <LogsPage />;
  else if (route === 'system') page = <SystemPage />;

  return <AppShell route={route}>{page}</AppShell>;
}

export default function App() {
  return (
    <AppProvider>
      <RoutedApp />
    </AppProvider>
  );
}
