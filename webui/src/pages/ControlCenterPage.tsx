import { useEffect, useState } from 'react';
import { useApp } from '../AppContext';
import { StateNotice, Switch } from '../components/Controls';
import { LedStripStage } from '../components/LedStripStage';
import { formatComponentName } from '../utils/format';
import { PauseIcon, PlayIcon, PowerIcon } from '../components/Icons';

export type HomeModeTab = 'sync' | 'color' | 'effects';

const SWATCHES = ['#F59E0B', '#F8FAFC', '#EF4444', '#EC4899', '#8B5CF6', '#2563EB', '#06B6D4', '#10B981'];

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const num = Number.parseInt(clean.length === 6 ? clean : 'F59E0B', 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function rgbToHex(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('')}`;
}

export function ControlCenterPage({ initialTab }: { initialTab?: HomeModeTab }) {
  const {
    dataMode, setDataMode, serverInfo, perf, leds, ledCoords, hardware, processing, controlMode,
    activeColor, activeEffect, streamPaused, toggleStreamPaused,
    setComponentState, setBrightness, setSolidColor, playEffect,
    returnToAutoSource, setSourcePriority, setHdrMode, reconnectLedDevice,
  } = useApp();

  const [tab, setTab] = useState<HomeModeTab>(initialTab ?? (controlMode === 'color' ? 'color' : controlMode === 'effect' ? 'effects' : 'sync'));
  const [hex, setHex] = useState(rgbToHex(activeColor.r, activeColor.g, activeColor.b));
  const [duration, setDuration] = useState(0);
  const [effectSearch, setEffectSearch] = useState('');

  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);

  if (dataMode === 'loading') {
    return (
      <>
        <div className="page-header"><h1>Home</h1></div>
        <StateNotice tone="loading" title="Connecting..." detail="Loading lights and status." />
      </>
    );
  }
  if (dataMode === 'error') {
    return (
      <>
        <div className="page-header"><h1>Home</h1></div>
        <StateNotice tone="error" title="Could not load lights" detail="Check that LumaHDR is running." actionLabel="Retry" onAction={() => setDataMode('populated')} />
      </>
    );
  }
  if (dataMode === 'empty' || !serverInfo) {
    return (
      <>
        <div className="page-header"><h1>Home</h1></div>
        <StateNotice title="No lights set up yet" detail="Configure your LED strip to get started." actionLabel="Open LED Strip" onAction={() => { window.location.hash = '#/strip'; }} />
      </>
    );
  }

  const allOn = serverInfo.components.find((c) => c.name === 'ALL')?.enabled ?? true;
  const ledOn = serverInfo.components.find((c) => c.name === 'LEDDEVICE')?.enabled ?? false;
  const sysGrabOn = serverInfo.components.find((c) => c.name === 'SYSTEMGRABBER')?.enabled ?? false;
  const hasLedIssue = allOn && !ledOn;
  const totalLeds =
    ledCoords.length > 0
      ? ledCoords.length
      : hardware.layout.top + hardware.layout.right + hardware.layout.bottom + hardware.layout.left;
  const brightnessPct = Math.round(processing.luminanceGain * 100);

  const modeLabel = !allOn
    ? 'Lights Off'
    : streamPaused
      ? 'Indicator Paused'
      : controlMode === 'color'
        ? 'Solid Color'
        : controlMode === 'effect'
          ? activeEffect
          : 'Screen Sync';

  const effects = (serverInfo.effects ?? []).filter((e) =>
    e.name.toLowerCase().includes(effectSearch.trim().toLowerCase()),
  );
  const endpointLabel = hardware.controllerType === 'wled' || hardware.controllerType === 'philipshue'
    ? hardware.host
    : hardware.serialPath || 'auto';

  const handleSelectTab = (next: HomeModeTab) => {
    setTab(next);
    if (next === 'sync' && controlMode !== 'auto') {
      returnToAutoSource();
    }
  };

  return (
    <>
      <h1 className="sr-only">Home</h1>

      {perf.undervoltage ? (
        <div className="banner banner-danger" role="alert">
          <span>Low power warning. Check your power supply.</span>
          <a href="#/logs" className="btn">Logs</a>
        </div>
      ) : null}

      {hasLedIssue || serverInfo.lastError ? (
        <div className="banner banner-danger" role="alert">
          <div className="setting-meta">
            <strong>{hasLedIssue ? 'LED strip disconnected' : 'Recent error'}</strong>
            <span className="field-hint mono-num" style={{ color: 'inherit' }}>
              {serverInfo.lastError || `Unable to reach ${hardware.controllerType.toUpperCase()} on ${endpointLabel}.`}
            </span>
          </div>
          <div className="btn-row">
            <button type="button" className="btn btn-primary" onClick={reconnectLedDevice}>
              Reconnect LED Strip
            </button>
            <a href="#/logs" className="btn btn-ghost" style={{ color: 'inherit' }}>Logs</a>
          </div>
        </div>
      ) : null}

      <LedStripStage
        layout={hardware.layout}
        ledCoords={ledCoords}
        leds={leds}
        poweredOn={allOn && !streamPaused}
        modeLabel={modeLabel}
        totalLeds={totalLeds}
      />

      <section className="glass-panel" aria-label="Lighting controls">
        <div className="console-top-row">
          <div className="btn-row">
            <button
              type="button"
              className={`btn ${allOn ? 'btn-ok' : 'btn-primary'}`}
              aria-pressed={allOn}
              onClick={() => setComponentState('ALL', !allOn)}
            >
              <PowerIcon />
              <span>{allOn ? 'On' : 'Turn On'}</span>
            </button>
            <button
              type="button"
              className="btn btn-icon"
              aria-pressed={streamPaused}
              aria-label={streamPaused ? 'Resume live LED indicator' : 'Pause live LED indicator'}
              title={streamPaused ? 'Resume indicator' : 'Pause indicator'}
              onClick={toggleStreamPaused}
            >
              {streamPaused ? <PlayIcon /> : <PauseIcon />}
            </button>
          </div>

          <div className="mode-rail" role="tablist" aria-label="Lighting mode">
            <button type="button" role="tab" className="mode-rail-btn" aria-selected={tab === 'sync'} onClick={() => handleSelectTab('sync')}>
              Sync
            </button>
            <button type="button" role="tab" className="mode-rail-btn" aria-selected={tab === 'color'} onClick={() => handleSelectTab('color')}>
              Color
            </button>
            <button type="button" role="tab" className="mode-rail-btn" aria-selected={tab === 'effects'} onClick={() => handleSelectTab('effects')}>
              Effects
            </button>
          </div>
        </div>

        <div className="brightness-row">
          <label htmlFor="home-brightness" className="brightness-label">Brightness</label>
          <input
            id="home-brightness"
            type="range"
            className="range-input"
            min={0.2}
            max={2.0}
            step={0.05}
            value={processing.luminanceGain}
            onChange={(e) => setBrightness(Number(e.target.value))}
          />
          <span className="brightness-value mono-num">{brightnessPct}%</span>
        </div>

        {tab === 'sync' ? (
          <div className="mode-panel" role="tabpanel" aria-label="Screen sync">
            {serverInfo.priorities.length === 0 ? (
              <p className="text-muted">No active inputs found.</p>
            ) : (
              serverInfo.priorities.map((src) => (
                <div key={`${src.priority}-${src.owner}`} className="setting-row">
                  <div className="setting-meta">
                    <div className="btn-row">
                      <span>{src.owner}</span>
                      {src.visible ? <span className="badge badge-ok">Active</span> : null}
                    </div>
                  </div>
                  <button type="button" className="btn btn-chip" aria-pressed={src.visible} onClick={() => setSourcePriority(src.priority)}>
                    {src.visible ? 'Selected' : 'Use'}
                  </button>
                </div>
              ))
            )}
            <div className="setting-row">
              <span>HDR Tone Mapping</span>
              <Switch label="HDR Tone Mapping" checked={serverInfo.videomodehdr === 1} onChange={setHdrMode} />
            </div>
          </div>
        ) : null}

        {tab === 'color' ? (
          <div className="mode-panel" role="tabpanel" aria-label="Solid color">
            <div className="swatch-grid" role="group" aria-label="Color swatches">
              {SWATCHES.map((s) => (
                <button
                  key={s}
                  type="button"
                  className="swatch-btn"
                  aria-label={`Apply color ${s}`}
                  style={{ backgroundColor: s }}
                  onClick={() => {
                    setHex(s);
                    setSolidColor(hexToRgb(s), duration);
                  }}
                />
              ))}
            </div>
            <div style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'flex-end', flexWrap: 'wrap' }}>
              <div className="field">
                <label htmlFor="home-color-picker">Pick</label>
                <input id="home-color-picker" type="color" className="input-color" value={hex} onChange={(e) => setHex(e.target.value)} />
              </div>
              <div className="field" style={{ flex: '1 1 110px' }}>
                <label htmlFor="home-color-hex">Hex</label>
                <input id="home-color-hex" type="text" className="input mono-num" value={hex} onChange={(e) => setHex(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="home-color-timer">Timer (s)</label>
                <div className="stepper">
                  <button type="button" className="btn btn-icon" aria-label="Decrease timer" onClick={() => setDuration((d) => Math.max(0, d - 5))}>-</button>
                  <input id="home-color-timer" type="number" min={0} step={5} className="input mono-num" value={duration} onChange={(e) => setDuration(Math.max(0, Number(e.target.value) || 0))} />
                  <button type="button" className="btn btn-icon" aria-label="Increase timer" onClick={() => setDuration((d) => d + 5)}>+</button>
                </div>
              </div>
              <button type="button" className="btn btn-primary" onClick={() => setSolidColor(hexToRgb(hex), duration)}>
                Apply
              </button>
            </div>
          </div>
        ) : null}

        {tab === 'effects' ? (
          <div className="mode-panel" role="tabpanel" aria-label="Effects">
            <div className="field">
              <label htmlFor="home-effect-search" className="sr-only">Search effects</label>
              <input id="home-effect-search" type="search" className="input" placeholder="Search effects..." value={effectSearch} onChange={(e) => setEffectSearch(e.target.value)} />
            </div>
            {effects.length === 0 ? (
              <p className="text-muted">No matching effects.</p>
            ) : (
              <div className="effect-grid">
                {effects.map((eff) => {
                  const running = controlMode === 'effect' && activeEffect === eff.name;
                  return (
                    <div key={eff.name} className={`effect-card ${running ? 'is-active' : ''}`}>
                      <span style={{ fontWeight: running ? 600 : 500, overflow: 'hidden', textOverflow: 'ellipsis' }}>{eff.name}</span>
                      <button
                        type="button"
                        className={`btn ${running ? 'btn-danger' : 'btn-primary'}`}
                        onClick={() => (running ? returnToAutoSource() : playEffect(eff.name, duration))}
                      >
                        {running ? 'Stop' : 'Play'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : null}
      </section>

      <section className="health-strip" aria-label="System health">
        <div className="health-group">
          <div className="health-item">
            <span className="text-muted">Strip</span>
            <span className="mono-num">{hardware.controllerType.toUpperCase()} · {endpointLabel}</span>
            <span className={`badge ${ledOn ? 'badge-ok' : 'badge-danger'}`}>
              {ledOn ? 'Connected' : 'Disconnected'}
            </span>
            {!ledOn && allOn ? (
              <button type="button" className="btn btn-chip" onClick={reconnectLedDevice}>Reconnect</button>
            ) : null}
          </div>
          <div className="health-item">
            <span className="text-muted">Capture</span>
            <span className={`badge ${sysGrabOn ? 'badge-ok' : 'badge-neutral'}`}>
              {sysGrabOn ? 'Active' : 'Off'}
            </span>
          </div>
        </div>

        <div className="health-group">
          {perf.ledFps !== undefined ? (
            <span className="metric-chip">LED <strong className="mono-num">{perf.ledFps.toFixed(0)} fps</strong></span>
          ) : null}
          {perf.grabberFps !== undefined ? (
            <span className="metric-chip">Capture <strong className="mono-num">{perf.grabberFps.toFixed(0)} fps</strong></span>
          ) : null}
          {perf.cpuUsage !== undefined ? (
            <span className="metric-chip">CPU <strong className="mono-num">{perf.cpuUsage.toFixed(1)}%</strong></span>
          ) : null}
          {perf.temperatureC !== undefined ? (
            <span className="metric-chip">Temp <strong className="mono-num">{perf.temperatureC}°C</strong></span>
          ) : null}
        </div>
      </section>

      <details className="disclosure">
        <summary>Advanced toggles</summary>
        <div className="disclosure-body">
          {serverInfo.components.map((comp) => (
            <div key={comp.name} className="setting-row">
              <span>{formatComponentName(comp.name)}</span>
              <Switch label={formatComponentName(comp.name)} checked={comp.enabled} onChange={(next) => setComponentState(comp.name, next)} />
            </div>
          ))}
        </div>
      </details>
    </>
  );
}
