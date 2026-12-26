import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useApp } from '../AppContext';
import type { RouteId } from '../api/types';
import { ConnectionLostBanner } from './ConnectionLostBanner';
import { LivePreviewDrawer } from './LivePreviewDrawer';
import {
  BrandIcon, CalibrationIcon, CaptureIcon, ChevronDownIcon, CloseIcon, ColorIcon,
  ControlIcon, LedStripIcon, LockIcon, LogsIcon, MenuIcon, MoonIcon, NetworkIcon,
  PreviewIcon, SlidersIcon, StackIcon, SunIcon, SystemIcon,
} from './Icons';

interface NavItem {
  id: RouteId;
  hash: string;
  label: string;
  icon: () => ReactNode;
  scopeTag?: string;
}

const NAV_GROUPS: Array<{ title: string; items: NavItem[] }> = [
  {
    title: 'Lights',
    items: [
      { id: 'control', hash: '#/', label: 'Home', icon: () => <ControlIcon /> },
      { id: 'effects', hash: '#/effects', label: 'Color', icon: () => <ColorIcon /> },
      { id: 'preview', hash: '#/preview', label: 'Preview', icon: () => <PreviewIcon /> },
    ],
  },
  {
    title: 'Setup',
    items: [
      { id: 'hardware', hash: '#/hardware', label: 'LED Strip', icon: () => <LedStripIcon /> },
      { id: 'processing', hash: '#/processing', label: 'Picture', icon: () => <SlidersIcon /> },
      { id: 'calibration', hash: '#/calibration', label: 'HDR / LUT', icon: () => <CalibrationIcon /> },
    ],
  },
  {
    title: 'System',
    items: [
      { id: 'capture', hash: '#/capture', label: 'Capture', icon: () => <CaptureIcon />, scopeTag: 'Global' },
      { id: 'instances', hash: '#/instances', label: 'Devices', icon: () => <StackIcon /> },
      { id: 'network', hash: '#/network', label: 'Network', icon: () => <NetworkIcon /> },
      { id: 'logs', hash: '#/logs', label: 'Logs', icon: () => <LogsIcon /> },
      { id: 'system', hash: '#/system', label: 'System', icon: () => <SystemIcon /> },
    ],
  },
];

export function AppShell({ route, children }: { route: RouteId; children: ReactNode }) {
  const {
    isMock, dataMode, setDataMode, theme, toggleTheme, serverInfo, activeInstance,
    switchInstance, lockSession, previewDrawerOpen, setPreviewDrawerOpen, toasts, dismissToast,
  } = useApp();

  const [navOpen, setNavOpen] = useState(false);
  const [instMenuOpen, setInstMenuOpen] = useState(false);
  const menuBtnRef = useRef<HTMLButtonElement | null>(null);
  const instBtnRef = useRef<HTMLButtonElement | null>(null);
  const instances = serverInfo?.instance ?? [];
  const currentInst = instances.find((i) => i.instance === activeInstance) ?? instances[0];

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
          {NAV_GROUPS.map((group) => (
            <div key={group.title}>
              <div className="nav-group-label">{group.title}</div>
              <ul className="nav-list">
                {group.items.map((item) => (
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
                      {item.scopeTag ? <span className="nav-scope-tag">{item.scopeTag}</span> : null}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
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
              aria-label={`Active device: ${currentInst?.friendly_name ?? 'None'} (${currentInst?.running ? 'On' : 'Off'})`}
              onClick={() => setInstMenuOpen((v) => !v)}
            >
              <span className={`badge ${currentInst?.running ? 'badge-ok' : 'badge-neutral'}`}>
                <span className="status-dot" aria-hidden="true" />
                <span className="instance-status-text">{currentInst?.running ? 'On' : 'Off'}</span>
              </span>
              <span className="instance-trigger-label">
                {currentInst?.friendly_name ?? 'No device'}
              </span>
              <span className="instance-chevron" aria-hidden="true"><ChevronDownIcon /></span>
            </button>

            {instMenuOpen ? (
              <div className="dropdown-panel" role="menu" aria-label="Select device">
                {instances.length === 0 ? (
                  <div className="field-hint" style={{ padding: 'var(--space-2)' }}>No devices.</div>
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
            className="btn btn-chip topbar-preview-btn"
            aria-label="Toggle preview drawer"
            aria-pressed={previewDrawerOpen}
            onClick={() => setPreviewDrawerOpen(!previewDrawerOpen)}
          >
            <PreviewIcon />
            <span className="brand-label-desktop">Preview</span>
          </button>
          <button
            type="button"
            className="btn btn-icon"
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Light' : 'Dark'}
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

      <LivePreviewDrawer />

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
