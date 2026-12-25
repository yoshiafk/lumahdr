import { useState } from 'react';
import { useApp } from '../AppContext';
import { StateNotice, Switch } from '../components/Controls';

export function ProcessingPage() {
  const { dataMode, setDataMode, processing, saveProcessing } = useApp();
  const [draft, setDraft] = useState(processing);

  if (dataMode === 'loading') return (<><div className="page-header"><h1>Image Processing</h1></div><StateNotice tone="loading" title="Loading calibration values" detail="Reading smoothing, blackbar, and gamma parameters." /></>);
  if (dataMode === 'error') return (<><div className="page-header"><h1>Image Processing</h1></div><StateNotice tone="error" title="Could not load image processing" detail="Failed to retrieve color calibration settings." actionLabel="Retry" onAction={() => setDataMode('populated')} /></>);

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Image Processing</h1>
          <p className="page-subtitle">Tune smoothing response, letterbox detection, and per-channel gamma curves.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => saveProcessing(draft)}>Save Processing</button>
      </div>

      <div className="grid-2">
        <section className="card">
          <div className="card-header">
            <h2>Smoothing</h2>
            <Switch label="Enable smoothing" checked={draft.smoothingEnabled} onChange={(v) => setDraft({ ...draft, smoothingEnabled: v })} />
          </div>
          <div className="field">
            <label htmlFor="smooth-ms">Transition time (ms)</label>
            <div className="range-row">
              <input id="smooth-ms" type="range" className="range-input" min={0} max={500} step={10} value={draft.smoothingTimeMs} onChange={(e) => setDraft({ ...draft, smoothingTimeMs: Number(e.target.value) })} />
              <span className="mono-num" style={{ minWidth: '58px', textAlign: 'right' }}>{draft.smoothingTimeMs} ms</span>
            </div>
          </div>
          <div className="field">
            <label htmlFor="smooth-hz">Update frequency (Hz)</label>
            <div className="range-row">
              <input id="smooth-hz" type="range" className="range-input" min={15} max={120} step={5} value={draft.smoothingUpdateHz} onChange={(e) => setDraft({ ...draft, smoothingUpdateHz: Number(e.target.value) })} />
              <span className="mono-num" style={{ minWidth: '58px', textAlign: 'right' }}>{draft.smoothingUpdateHz} Hz</span>
            </div>
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <h2>Blackbar Detection</h2>
            <Switch label="Enable blackbar detection" checked={draft.blackbarEnabled} onChange={(v) => setDraft({ ...draft, blackbarEnabled: v })} />
          </div>
          <div className="field">
            <label htmlFor="bb-mode">Detection mode</label>
            <select id="bb-mode" className="select" value={draft.blackbarMode} onChange={(e) => setDraft({ ...draft, blackbarMode: e.target.value as typeof draft.blackbarMode })}>
              <option value="default">Default (4-edge)</option>
              <option value="classic">Classic</option>
              <option value="osd">OSD aware</option>
              <option value="letterbox">Letterbox only</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="bb-thresh">Luma threshold (%)</label>
            <div className="range-row">
              <input id="bb-thresh" type="range" className="range-input" min={0} max={40} value={draft.blackbarThreshold} onChange={(e) => setDraft({ ...draft, blackbarThreshold: Number(e.target.value) })} />
              <span className="mono-num" style={{ minWidth: '48px', textAlign: 'right' }}>{draft.blackbarThreshold}%</span>
            </div>
          </div>
        </section>
      </div>

      <section className="card">
        <h2>Gamma and Luminance</h2>
        <div className="grid-2">
          {([
            ['gammaRed', 'Red gamma'],
            ['gammaGreen', 'Green gamma'],
            ['gammaBlue', 'Blue gamma'],
            ['luminanceGain', 'Luminance gain'],
          ] as const).map(([key, label]) => (
            <div key={key} className="field">
              <label htmlFor={`proc-${key}`}>{label}</label>
              <div className="range-row">
                <input
                  id={`proc-${key}`}
                  type="range"
                  className="range-input"
                  min={key === 'luminanceGain' ? 0.2 : 1.0}
                  max={key === 'luminanceGain' ? 2.5 : 3.5}
                  step={0.05}
                  value={draft[key]}
                  onChange={(e) => setDraft({ ...draft, [key]: Number(e.target.value) })}
                />
                <span className="mono-num" style={{ minWidth: '48px', textAlign: 'right' }}>{draft[key].toFixed(2)}</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
