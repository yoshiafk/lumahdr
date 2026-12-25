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
    title: 'Control',
    items: [
      { id: 'control', hash: '#/', label: 'Control Center', icon: () => <ControlIcon /> },
      { id: 'effects', hash: '#/effects', label: 'Effects & Colors', icon: () => <ColorIcon /> },
      { id: 'preview', hash: '#/preview', label: 'Live Preview', icon: () => <PreviewIcon /> },
    ],
  },
  {
    title: 'Instance Setup',
    items: [
      { id: 'hardware', hash: '#/hardware', label: 'LED Hardware', icon: () => <LedStripIcon /> },
      { id: 'processing', hash: '#/processing', label: 'Image Processing', icon: () => <SlidersIcon /> },
      { id: 'calibration', hash: '#/calibration', label: 'Color & LUT', icon: () => <CalibrationIcon /> },
    ],
  },
  {
    title: 'System',
    items: [
      { id: 'capture', hash: '#/capture', label: 'Video Capturing', icon: () => <CaptureIcon />, scopeTag: 'Global' },
      { id: 'instances', hash: '#/instances', label: 'Instances & Backup', icon: () => <StackIcon />, scopeTag: 'Global' },
      { id: 'network', hash: '#/network', label: 'Network & API', icon: () => <NetworkIcon />, scopeTag: 'Global' },
      { id: 'logs', hash: '#/logs', label: 'Logs', icon: () => <LogsIcon /> },
      { id: 'system', hash: '#/system', label: 'System & Updates', icon: () => <SystemIcon /> },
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
      <a href="#main-content" className="skip-link">Skip to main content</a>
      {navOpen ? (
        <button type="button" className="sidebar-backdrop" aria-label="Close navigation menu" onClick={() => setNavOpen(false)} />
      ) : null}

      <aside className={`sidebar ${navOpen ? 'is-open' : ''}`} aria-label="Primary navigation">
        <div className="sidebar-header-mobile">
          <a href="#/" className="brand-mark" onClick={() => setNavOpen(false)}>
            <BrandIcon className="brand-icon" />
            <span>LumaHDR</span>
          </a>
          <button
            type="button"
            className="btn btn-ghost btn-icon sidebar-close-btn"
            aria-label="Close navigation menu"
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

        <div className="sidebar-footer">
          <span>LumaHDR (HyperHDR fork)</span>
          <span className="mono-num">MIT License</span>
        </div>
      </aside>

      <header className="topbar">
        <div className="topbar-left">
          <button
            ref={menuBtnRef}
            type="button"
            className="btn menu-toggle-btn topbar-menu-btn"
            aria-expanded={navOpen}
            aria-label="Open navigation menu"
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
              aria-label={`Active instance: ${currentInst?.friendly_name ?? 'None'} (${currentInst?.running ? 'ON' : 'OFF'})`}
              onClick={() => setInstMenuOpen((v) => !v)}
            >
              <span className={`badge ${currentInst?.running ? 'badge-ok' : 'badge-neutral'}`}>
                <span className="status-dot" aria-hidden="true" />
                <span className="instance-status-text">{currentInst?.running ? 'ON' : 'OFF'}</span>
              </span>
              <span className="instance-trigger-label">
                {currentInst?.friendly_name ?? 'No instance'}
              </span>
              <span className="instance-chevron" aria-hidden="true"><ChevronDownIcon /></span>
            </button>

            {instMenuOpen ? (
              <div className="dropdown-panel" role="menu" aria-label="Select LED instance">
                {instances.length === 0 ? (
                  <div className="field-hint" style={{ padding: 'var(--space-2)' }}>No LED instances configured.</div>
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
                        {inst.running ? 'ON' : 'OFF'}
                      </span>
                    </button>
                  ))
                )}
              </div>
            ) : null}
          </div>
        </div>

        <div className="topbar-right">
          <button type="button" className="btn btn-chip topbar-preview-btn" aria-label="Toggle live preview drawer" aria-pressed={previewDrawerOpen} onClick={() => setPreviewDrawerOpen(!previewDrawerOpen)}>
            <PreviewIcon />
            <span className="brand-label-desktop">Preview</span>
          </button>
          <button
            type="button"
            className="btn btn-icon"
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            onClick={toggleTheme}
          >
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          </button>
          <button type="button" className="btn btn-icon" aria-label="Lock controls" title="Lock controls" onClick={lockSession}>
            <LockIcon />
          </button>
        </div>
      </header>

      <main id="main-content" className="main-area" tabIndex={-1}>
        <div className="page-container">
          {isMock ? (
            <div className="banner banner-warn" role="status">
              <span><strong>[SIMULATED HARDWARE]</strong> Showing preview data because mock mode (?mock=1) is active.</span>
              <div className="btn-row">
                {(['populated', 'empty', 'loading', 'error'] as const).map((m) => (
                  <button key={m} type="button" className="btn btn-chip" aria-pressed={dataMode === m} onClick={() => setDataMode(m)}>
                    {m}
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
            <button type="button" className="btn btn-ghost btn-icon" aria-label="Dismiss notification" onClick={() => dismissToast(t.id)}>
              <CloseIcon />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
