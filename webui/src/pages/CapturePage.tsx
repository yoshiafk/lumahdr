import { useEffect, useState } from 'react';
import { useApp } from '../AppContext';
import { StateNotice, Switch } from '../components/Controls';

export function CapturePage() {
  const {
    dataMode, setDataMode, serverInfo,
    capture, processing, saveCaptureAndProcessing, restartCapture,
  } = useApp();

  const [capDraft, setCapDraft] = useState(capture);
  const [procDraft, setProcDraft] = useState(processing);
  const [saving, setSaving] = useState(false);

  useEffect(() => setCapDraft(capture), [capture]);
  useEffect(() => setProcDraft(processing), [processing]);

  if (dataMode === 'loading') return (<><div className="page-header"><h1>Capture &amp; Picture</h1></div><StateNotice tone="loading" title="Loading..." detail="Reading capture and picture settings." /></>);
  if (dataMode === 'error') return (<><div className="page-header"><h1>Capture &amp; Picture</h1></div><StateNotice tone="error" title="Could not load settings" detail="Try again." actionLabel="Retry" onAction={() => setDataMode('populated')} /></>);

  const screenModes = serverInfo?.systemGrabbers?.modes ?? [];
  const usbDevices = serverInfo?.grabbers?.available ?? [];

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveCaptureAndProcessing(capDraft, procDraft);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="page-header">
        <h1>Capture &amp; Picture</h1>
        <div className="btn-row">
          <button type="button" className="btn btn-chip" onClick={restartCapture}>Restart Capture</button>
          <button type="button" className="btn btn-primary" disabled={saving} onClick={handleSave}>
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>

      <section className="tonal-panel" aria-labelledby="screen-capture-heading">
        <div className="card-header">
          <h2 id="screen-capture-heading">Screen Capture</h2>
          <Switch label="Screen Capture" checked={capDraft.screenEnabled} onChange={(v) => setCapDraft({ ...capDraft, screenEnabled: v })} />
        </div>

        <div className="grid-2">
          <div className="field">
            <label htmlFor="screen-device">Display</label>
            <select
              id="screen-device"
              className="select"
              value={capDraft.screenDevice}
              onChange={(e) => setCapDraft({ ...capDraft, screenDevice: e.target.value })}
            >
              <option value="auto">Auto (primary)</option>
              {screenModes.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
              {capDraft.screenDevice !== 'auto' && !screenModes.includes(capDraft.screenDevice) ? (
                <option value={capDraft.screenDevice}>{capDraft.screenDevice}</option>
              ) : null}
            </select>
          </div>
          <div className="field">
            <label htmlFor="screen-fps">Frame rate</label>
            <select
              id="screen-fps"
              className="select mono-num"
              value={[15, 30, 60].includes(capDraft.screenFps) ? capDraft.screenFps : 'custom'}
              onChange={(e) => {
                const fps = Number(e.target.value);
                if (Number.isFinite(fps)) setCapDraft({ ...capDraft, screenFps: fps });
              }}
            >
              <option value={15}>15 fps</option>
              <option value={30}>30 fps</option>
              <option value={60}>60 fps</option>
              {![15, 30, 60].includes(capDraft.screenFps) ? (
                <option value="custom">{capDraft.screenFps} fps</option>
              ) : null}
            </select>
          </div>
        </div>

        <div>
          <div className="setting-row">
            <span>Hardware acceleration</span>
            <Switch label="Hardware acceleration" checked={capDraft.screenHardware} onChange={(v) => setCapDraft({ ...capDraft, screenHardware: v })} />
          </div>
          <div className="setting-row">
            <span>HDR tone mapping</span>
            <Switch label="HDR tone mapping" checked={capDraft.hdrEnabled} onChange={(v) => setCapDraft({ ...capDraft, hdrEnabled: v })} />
          </div>
        </div>
      </section>

      <div className="grid-2">
        <section className="tonal-panel" aria-labelledby="smoothing-heading">
          <div className="card-header">
            <h2 id="smoothing-heading">Motion &amp; Smoothing</h2>
            <Switch label="Smoothing" checked={procDraft.smoothingEnabled} onChange={(v) => setProcDraft({ ...procDraft, smoothingEnabled: v })} />
          </div>
          <div className="field">
            <label htmlFor="smooth-ms">Transition speed</label>
            <div className="range-row">
              <input id="smooth-ms" type="range" className="range-input" min={0} max={500} step={5} value={procDraft.smoothingTimeMs} onChange={(e) => setProcDraft({ ...procDraft, smoothingTimeMs: Number(e.target.value) })} />
              <span className="mono-num" style={{ minWidth: '58px', textAlign: 'right' }}>{procDraft.smoothingTimeMs} ms</span>
            </div>
          </div>
          <div className="field">
            <label htmlFor="smooth-hz">Update rate</label>
            <div className="range-row">
              <input id="smooth-hz" type="range" className="range-input" min={20} max={120} step={5} value={procDraft.smoothingUpdateHz} onChange={(e) => setProcDraft({ ...procDraft, smoothingUpdateHz: Number(e.target.value) })} />
              <span className="mono-num" style={{ minWidth: '58px', textAlign: 'right' }}>{procDraft.smoothingUpdateHz} Hz</span>
            </div>
          </div>
          <div>
            <div className="setting-row">
              <div className="setting-meta">
                <span>Continuous output</span>
                <span className="field-hint">Recommended for USB LED strips to prevent idle drops.</span>
              </div>
              <Switch label="Continuous output" checked={procDraft.continuousOutput} onChange={(v) => setProcDraft({ ...procDraft, continuousOutput: v })} />
            </div>
            <div className="setting-row">
              <span>Anti-flickering filter</span>
              <Switch label="Anti-flickering filter" checked={procDraft.antiFlickeringFilter} onChange={(v) => setProcDraft({ ...procDraft, antiFlickeringFilter: v })} />
            </div>
          </div>
        </section>

        <section className="tonal-panel" aria-labelledby="blackbar-heading">
          <div className="card-header">
            <h2 id="blackbar-heading">Black Bars</h2>
            <Switch label="Black Bars" checked={procDraft.blackbarEnabled} onChange={(v) => setProcDraft({ ...procDraft, blackbarEnabled: v })} />
          </div>
          <div className="field">
            <label htmlFor="bb-mode">Mode</label>
            <select id="bb-mode" className="select" value={procDraft.blackbarMode} onChange={(e) => setProcDraft({ ...procDraft, blackbarMode: e.target.value as typeof procDraft.blackbarMode })}>
              <option value="default">Default</option>
              <option value="classic">Classic</option>
              <option value="osd">OSD safe</option>
              <option value="letterbox">Letterbox</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="bb-thresh">Threshold</label>
            <div className="range-row">
              <input id="bb-thresh" type="range" className="range-input" min={0} max={40} value={procDraft.blackbarThreshold} onChange={(e) => setProcDraft({ ...procDraft, blackbarThreshold: Number(e.target.value) })} />
              <span className="mono-num" style={{ minWidth: '48px', textAlign: 'right' }}>{procDraft.blackbarThreshold}%</span>
            </div>
          </div>
        </section>
      </div>

      <section className="tonal-panel" aria-labelledby="color-balance-heading">
        <div className="card-header">
          <h2 id="color-balance-heading">Color Balance</h2>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setProcDraft({ ...procDraft, gammaRed: 2.2, gammaGreen: 2.2, gammaBlue: 2.2, luminanceGain: 1.0 })}
          >
            Reset
          </button>
        </div>
        <div className="grid-2">
          {([
            ['luminanceGain', 'Brightness', 0.2, 2.0],
            ['gammaRed', 'Red gamma', 1.0, 3.5],
            ['gammaGreen', 'Green gamma', 1.0, 3.5],
            ['gammaBlue', 'Blue gamma', 1.0, 3.5],
          ] as const).map(([key, label, min, max]) => (
            <div key={key} className="field">
              <label htmlFor={`proc-${key}`}>{label}</label>
              <div className="range-row">
                <input
                  id={`proc-${key}`}
                  type="range"
                  className="range-input"
                  min={min}
                  max={max}
                  step={0.05}
                  value={procDraft[key]}
                  onChange={(e) => setProcDraft({ ...procDraft, [key]: Number(e.target.value) })}
                />
                <span className="mono-num" style={{ minWidth: '48px', textAlign: 'right' }}>
                  {key === 'luminanceGain' ? `${Math.round(procDraft[key] * 100)}%` : procDraft[key].toFixed(2)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <details className="disclosure" open={usbDevices.length > 0}>
        <summary>USB / HDMI Capture ({usbDevices.length})</summary>
        <div className="disclosure-body">
          {usbDevices.length === 0 ? (
            <p className="field-hint">No USB capture card detected.</p>
          ) : (
            usbDevices.map((dev) => (
              <div key={dev} className="setting-row">
                <span>{dev}</span>
                <span className="badge badge-neutral">Available</span>
              </div>
            ))
          )}
        </div>
      </details>
    </>
  );
}
