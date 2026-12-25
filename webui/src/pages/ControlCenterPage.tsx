import { useMemo, type CSSProperties } from 'react';
import { useApp } from '../AppContext';
import { StateNotice, Switch } from '../components/Controls';
import { LivePreviewCanvas } from '../components/LivePreviewCanvas';
import { PowerIcon } from '../components/Icons';

function rgbCss(c?: { r: number; g: number; b: number }) {
  return c ? `rgb(${c.r}, ${c.g}, ${c.b})` : 'var(--border-subtle)';
}

export function ControlCenterPage() {
  const {
    dataMode, setDataMode, serverInfo, perf, leds, hardware, controlMode,
    activeColor, activeEffect, setComponentState, setSolidColor, playEffect,
    returnToAutoSource, setSourcePriority, setHdrMode, setPreviewDrawerOpen,
  } = useApp();

  const ambientStyle = useMemo<CSSProperties>(() => {
    if (!leds.length) return {};
    const q = Math.max(1, Math.floor(leds.length / 4));
    return {
      '--ambient-top': rgbCss(leds[0]),
      '--ambient-right': rgbCss(leds[q]),
      '--ambient-bottom': rgbCss(leds[q * 2]),
      '--ambient-left': rgbCss(leds[q * 3]),
    } as CSSProperties;
  }, [leds]);

  if (dataMode === 'loading') {
    return (
      <>
        <div className="page-header"><div><h1>Control Center</h1></div></div>
        <StateNotice tone="loading" title="Reading engine status" detail="Waiting for active video source, component states, and LED telemetry from LumaHDR." />
      </>
    );
  }
  if (dataMode === 'error') {
    return (
      <>
        <div className="page-header"><div><h1>Control Center</h1></div></div>
        <StateNotice tone="error" title="Could not load lighting status" detail="The service returned an error while requesting serverinfo. Check the daemon logs or retry." actionLabel="Retry status" onAction={() => setDataMode('populated')} />
      </>
    );
  }
  if (dataMode === 'empty' || !serverInfo) {
    return (
      <>
        <div className="page-header"><div><h1>Control Center</h1></div></div>
        <StateNotice title="No active capture sources yet" detail="Connect an HDMI capture device, configure an LED strip, or pick a solid color to drive your lights." actionLabel="Open LED Hardware" onAction={() => { window.location.hash = '#/hardware'; }} />
      </>
    );
  }

  const allOn = serverInfo.components.find((c) => c.name === 'ALL')?.enabled ?? true;
  const totalLeds = hardware.layout.top + hardware.layout.right + hardware.layout.bottom + hardware.layout.left;
  const visibleSource = serverInfo.priorities.find((p) => p.visible);

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Control Center</h1>
          <p className="page-subtitle">Live lighting pipeline, active source priority, and daily controls.</p>
        </div>
        <div className="btn-row">
          <span className={`badge ${allOn ? 'badge-ok' : 'badge-neutral'}`}>
            <span className="status-dot" aria-hidden="true" />
            {allOn ? 'Output Active' : 'Output Paused'}
          </span>
        </div>
      </div>

      {perf.undervoltage ? (
        <div className="banner banner-danger" role="alert">
          <span><strong>Undervoltage detected.</strong> Check the host power supply to prevent LED flicker or USB capture drops.</span>
          <a href="#/logs" className="btn">Open logs</a>
        </div>
      ) : null}

      <section className="ambient-stage" style={ambientStyle} aria-label="Live Ambient Stage">
        <div className="ambient-stage-grid">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <div className="pipeline-strip" aria-label="Active signal pipeline">
              <span className="pipeline-node">{serverInfo.videomode || 'No signal'}</span>
              <span aria-hidden="true">/</span>
              <span className="pipeline-node">{visibleSource ? visibleSource.owner : 'Idle'}</span>
              <span aria-hidden="true">/</span>
              <span className="pipeline-node mono-num">{hardware.controllerType.toUpperCase()} ({totalLeds} LEDs)</span>
            </div>

            <div className="btn-row">
              <button
                type="button"
                className={`btn ${allOn ? 'btn-ok' : 'btn-primary'}`}
                aria-pressed={allOn}
                onClick={() => setComponentState('ALL', !allOn)}
              >
                <PowerIcon />
                <span>{allOn ? 'Lights ON' : 'Turn Lights ON'}</span>
              </button>
              <button type="button" className="btn" onClick={() => setPreviewDrawerOpen(true)}>
                Open Preview Drawer
              </button>
            </div>

            <div role="group" aria-label="Quick lighting mode" className="btn-row">
              <button type="button" className="btn btn-chip" aria-pressed={controlMode === 'auto'} onClick={returnToAutoSource}>
                Auto Capture
              </button>
              <button type="button" className="btn btn-chip" aria-pressed={controlMode === 'color'} onClick={() => setSolidColor(activeColor)}>
                Solid Color
              </button>
              <button type="button" className="btn btn-chip" aria-pressed={controlMode === 'effect'} onClick={() => playEffect(activeEffect)}>
                Effect: {activeEffect}
              </button>
              <button type="button" className="btn btn-chip" aria-pressed={!allOn} onClick={() => setComponentState('ALL', false)}>
                Pause Output
              </button>
            </div>
          </div>

          <LivePreviewCanvas layout={hardware.layout} leds={leds} poweredOn={allOn} label="Mini live LED perimeter preview" />
        </div>
      </section>

      <section aria-label="System health metrics" className="grid-stats">
        <div className="stat-tile">
          <span className="stat-label">Capture FPS</span>
          <span className="stat-value mono-num">{perf.grabberFps !== undefined ? perf.grabberFps.toFixed(1) : 'N/A'}</span>
        </div>
        <div className="stat-tile">
          <span className="stat-label">LED Output FPS</span>
          <span className="stat-value mono-num">{perf.ledFps !== undefined ? perf.ledFps.toFixed(1) : 'N/A'}</span>
        </div>
        <div className="stat-tile">
          <span className="stat-label">CPU Load</span>
          <span className="stat-value mono-num">{perf.cpuUsage !== undefined ? `${perf.cpuUsage.toFixed(1)}%` : 'N/A'}</span>
        </div>
        <div className="stat-tile">
          <span className="stat-label">Host Temp</span>
          <span className="stat-value mono-num">{perf.temperatureC !== undefined ? `${perf.temperatureC} C` : 'N/A'}</span>
        </div>
      </section>

      <div className="grid-2">
        <section className="card" aria-labelledby="sources-heading">
          <div className="card-header">
            <h2 id="sources-heading">Priority Sources</h2>
            <button type="button" className="btn btn-chip" aria-pressed={serverInfo.priorities_autoselect} onClick={returnToAutoSource}>
              Return to Auto
            </button>
          </div>
          <div>
            {serverInfo.priorities.length === 0 ? (
              <p className="text-muted">No input sources registered.</p>
            ) : (
              serverInfo.priorities.map((src) => (
                <div key={`${src.priority}-${src.owner}`} className="setting-row">
                  <div className="setting-meta">
                    <div className="btn-row">
                      <strong>{src.owner}</strong>
                      {src.visible ? <span className="badge badge-ok">Visible</span> : <span className="badge badge-neutral">Standby</span>}
                    </div>
                    <span className="field-hint mono-num">Priority {src.priority} ({src.componentId})</span>
                  </div>
                  <button type="button" className="btn" aria-pressed={src.visible} onClick={() => setSourcePriority(src.priority)}>
                    {src.visible ? 'Active' : 'Select'}
                  </button>
                </div>
              ))
            )}
          </div>
          <div className="setting-row">
            <div className="setting-meta">
              <strong>HDR Tone Mapping</strong>
              <span className="field-hint">Apply installed LUT when receiving HDR video frames.</span>
            </div>
            <Switch label="Toggle HDR tone mapping" checked={serverInfo.videomodehdr === 1} onChange={setHdrMode} />
          </div>
        </section>

        <section className="card" aria-labelledby="components-heading">
          <div className="card-header">
            <h2 id="components-heading">Components</h2>
            <a href="#/hardware" className="btn btn-ghost">Hardware setup</a>
          </div>
          <div>
            {serverInfo.components.map((comp) => (
              <div key={comp.name} className="setting-row">
                <div className="setting-meta">
                  <strong>{comp.name}</strong>
                  <span className="field-hint">{comp.name === 'ALL' ? 'Master output switch for this instance' : 'Pipeline module'}</span>
                </div>
                <Switch label={`Toggle ${comp.name}`} checked={comp.enabled} onChange={(next) => setComponentState(comp.name, next)} />
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
