import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useApp } from '../AppContext';
import type { RouteId } from '../api/types';
import { ConnectionLostBanner } from './ConnectionLostBanner';
import {
  BrandIcon, CaptureIcon, ChevronDownIcon, CloseIcon, ControlIcon,
  LedStripIcon, LockIcon, LogsIcon, MenuIcon, MoonIcon, SunIcon, SystemIcon,
} from './Icons';

interface NavItem {
  id: RouteId;
  hash: string;
  label: string;
  icon: () => ReactNode;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'home', hash: '#/', label: 'Home', icon: () => <ControlIcon /> },
  { id: 'strip', hash: '#/strip', label: 'LED Strip', icon: () => <LedStripIcon /> },
  { id: 'capture', hash: '#/capture', label: 'Capture & Picture', icon: () => <CaptureIcon /> },
  { id: 'logs', hash: '#/logs', label: 'Logs', icon: () => <LogsIcon /> },
  { id: 'settings', hash: '#/settings', label: 'Settings', icon: () => <SystemIcon /> },
];

export function AppShell({ route, children }: { route: RouteId; children: ReactNode }) {
  const {
    isMock, dataMode, setDataMode, theme, toggleTheme, serverInfo, activeInstance,
    switchInstance, lockSession, toasts, dismissToast,
  } = useApp();

  const [navOpen, setNavOpen] = useState(false);
  const [instMenuOpen, setInstMenuOpen] = useState(false);
  const menuBtnRef = useRef<HTMLButtonElement | null>(null);
  const instBtnRef = useRef<HTMLButtonElement | null>(null);
  const instances = serverInfo?.instance ?? [];
  const currentInst = instances.find((i) => i.instance === activeInstance) ?? instances[0];

  const allOn = serverInfo?.components.find((c) => c.name === 'ALL')?.enabled ?? false;
  const ledOn = serverInfo?.components.find((c) => c.name === 'LEDDEVICE')?.enabled ?? true;
  const hasHealthIssue = Boolean(serverInfo?.lastError) || (allOn && !ledOn);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (instMenuOpen) {
          setInstMenuOpen(false);
          instBtnRef.current?.focus();
        } else if (navOpen) {
          setNavOpen(false);
          menuBtnRef.current?.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navOpen, instMenuOpen]);

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">Skip to content</a>
      {navOpen ? (
        <button type="button" className="sidebar-backdrop" aria-label="Close menu" onClick={() => setNavOpen(false)} />
      ) : null}

      <aside className={`sidebar ${navOpen ? 'is-open' : ''}`} aria-label="Primary navigation">
        <div className="sidebar-header-mobile">
          <a href="#/" className="brand-mark" onClick={() => setNavOpen(false)}>
            <BrandIcon className="brand-icon" />
            <span>LumaHDR</span>
          </a>
          <button
            type="button"
            className="btn btn-icon sidebar-close-btn"
            aria-label="Close menu"
            onClick={() => {
              setNavOpen(false);
              menuBtnRef.current?.focus();
            }}
          >
            <CloseIcon />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Primary">
          <ul className="nav-list">
            {NAV_ITEMS.map((item) => (
              <li key={item.id}>
                <a
                  href={item.hash}
                  className="nav-link"
                  aria-current={route === item.id ? 'page' : undefined}
                  onClick={() => setNavOpen(false)}
                >
                  <span className="nav-link-inner">
                    {item.icon()}
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'logs' && hasHealthIssue ? (
                    <span className="nav-status-dot" aria-label="Issue detected" />
                  ) : null}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="sidebar-footer">LumaHDR</div>
      </aside>

      <header className="topbar">
        <div className="topbar-left">
          <button
            ref={menuBtnRef}
            type="button"
            className="btn btn-ghost topbar-menu-btn"
            aria-expanded={navOpen}
            aria-label="Open menu"
            onClick={() => setNavOpen((v) => !v)}
          >
            <MenuIcon />
            <span>Menu</span>
          </button>

          <div className="dropdown-anchor">
            <button
              ref={instBtnRef}
              type="button"
              className="btn instance-trigger"
              aria-haspopup="menu"
              aria-expanded={instMenuOpen}
              aria-label={`Active zone: ${currentInst?.friendly_name ?? 'None'} (${currentInst?.running ? 'On' : 'Off'})`}
              onClick={() => setInstMenuOpen((v) => !v)}
            >
              <span className={`badge ${currentInst?.running ? 'badge-ok' : 'badge-neutral'}`}>
                <span className="status-dot" aria-hidden="true" />
                <span className="instance-status-text">{currentInst?.running ? 'On' : 'Off'}</span>
              </span>
              <span className="instance-trigger-label">
                {currentInst?.friendly_name ?? 'No zone'}
              </span>
              <span className="instance-chevron" aria-hidden="true"><ChevronDownIcon /></span>
            </button>

            {instMenuOpen ? (
              <div className="dropdown-panel glass-panel" role="menu" aria-label="Select zone">
                {instances.length === 0 ? (
                  <div className="field-hint" style={{ padding: 'var(--space-2)' }}>No zones.</div>
                ) : (
                  instances.map((inst) => (
                    <button
                      key={inst.instance}
                      type="button"
                      role="menuitem"
                      className="dropdown-item"
                      aria-current={inst.instance === activeInstance ? 'true' : undefined}
                      onClick={() => {
                        switchInstance(inst.instance);
                        setInstMenuOpen(false);
                      }}
                    >
                      <span>{inst.friendly_name}</span>
                      <span className={`badge ${inst.running ? 'badge-ok' : 'badge-neutral'}`}>
                        {inst.running ? 'On' : 'Off'}
                      </span>
                    </button>
                  ))
                )}
              </div>
            ) : null}
          </div>
        </div>

        <div className="topbar-right">
          <button
            type="button"
            className="btn btn-icon"
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
            onClick={toggleTheme}
          >
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          </button>
          <button
            type="button"
            className="btn btn-icon"
            aria-label="Lock"
            title="Lock"
            onClick={lockSession}
          >
            <LockIcon />
          </button>
        </div>
      </header>

      <main id="main-content" className="main-area" tabIndex={-1}>
        <div className="page-container">
          {isMock ? (
            <div className="demo-strip" role="status">
              <span>Demo data (simulated)</span>
              <div className="demo-strip-links">
                {(['populated', 'empty', 'loading', 'error'] as const).map((m) => (
                  <button key={m} type="button" className="demo-link-btn" aria-pressed={dataMode === m} onClick={() => setDataMode(m)}>
                    {m === 'populated' ? 'Normal' : m}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          <ConnectionLostBanner />
          {children}
        </div>
      </main>

      <div className="toast-region" role="status" aria-live="polite" aria-atomic="false">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.kind}`}>
            <span>{t.text}</span>
            <button type="button" className="btn btn-icon" aria-label="Dismiss" onClick={() => dismissToast(t.id)}>
              <CloseIcon />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
