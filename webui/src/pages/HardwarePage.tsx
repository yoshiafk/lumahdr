import { useState } from 'react';
import { useApp } from '../AppContext';
import { LivePreviewCanvas } from '../components/LivePreviewCanvas';
import { StateNotice } from '../components/Controls';

export function HardwarePage() {
  const { dataMode, setDataMode, hardware, saveHardware, identifyDevice, leds } = useApp();
  const [draft, setDraft] = useState(hardware);
  const total = draft.layout.top + draft.layout.bottom + draft.layout.left + draft.layout.right;

  if (dataMode === 'loading') return (<><div className="page-header"><h1>LED Strip</h1></div><StateNotice tone="loading" title="Loading..." detail="Reading LED settings." /></>);
  if (dataMode === 'error') return (<><div className="page-header"><h1>LED Strip</h1></div><StateNotice tone="error" title="Could not load settings" detail="Try again." actionLabel="Retry" onAction={() => setDataMode('populated')} /></>);

  return (
    <>
      <div className="page-header">
        <h1>LED Strip</h1>
        <div className="btn-row">
          <button type="button" className="btn btn-ghost" onClick={identifyDevice}>Test</button>
          <button type="button" className="btn btn-primary" onClick={() => saveHardware(draft)}>Save</button>
        </div>
      </div>

      <div className="hardware-split">
        <section className="card-open sticky-preview" aria-labelledby="layout-preview-heading">
          <div className="card-header">
            <h2 id="layout-preview-heading">Layout</h2>
            <span className="field-hint mono-num">{total} LEDs</span>
          </div>
          <LivePreviewCanvas layout={draft.layout} leds={leds} showNumbers poweredOn />
        </section>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
          <section className="card-open" aria-labelledby="driver-heading">
            <h2 id="driver-heading">Controller</h2>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="ctrl-type">Type</label>
                <select id="ctrl-type" className="select" value={draft.controllerType} onChange={(e) => setDraft({ ...draft, controllerType: e.target.value })}>
                  <option value="wled">WLED</option>
                  <option value="adalight">Adalight (USB)</option>
                  <option value="philipshue">Philips Hue</option>
                  <option value="rpi_ws281x">WS281x</option>
                  <option value="spi">SPI (APA102)</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="rgb-order">Color order</label>
                <select id="rgb-order" className="select" value={draft.rgbOrder} onChange={(e) => setDraft({ ...draft, rgbOrder: e.target.value })}>
                  <option value="GRB">GRB</option>
                  <option value="RGB">RGB</option>
                  <option value="BRG">BRG</option>
                  <option value="BGR">BGR</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="ctrl-host">Address</label>
                <input id="ctrl-host" className="input mono-num" value={draft.host} onChange={(e) => setDraft({ ...draft, host: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="ctrl-port">Port</label>
                <input id="ctrl-port" type="number" className="input mono-num" value={draft.port} onChange={(e) => setDraft({ ...draft, port: Number(e.target.value) || 0 })} />
              </div>
            </div>

            <details className="disclosure">
              <summary>Advanced</summary>
              <div className="disclosure-body">
                <div className="grid-2">
                  <div className="field">
                    <label htmlFor="serial-path">USB port</label>
                    <input id="serial-path" className="input mono-num" value={draft.serialPath} onChange={(e) => setDraft({ ...draft, serialPath: e.target.value })} />
                  </div>
                  <div className="field">
                    <label htmlFor="baud-rate">Baud rate</label>
                    <input id="baud-rate" type="number" className="input mono-num" value={draft.baudRate} onChange={(e) => setDraft({ ...draft, baudRate: Number(e.target.value) || 115200 })} />
                  </div>
                  <div className="field">
                    <label htmlFor="refresh-ms">Refresh (ms)</label>
                    <input id="refresh-ms" type="number" className="input mono-num" value={draft.refreshTimeMs} onChange={(e) => setDraft({ ...draft, refreshTimeMs: Number(e.target.value) || 1 })} />
                  </div>
                  <div className="field">
                    <label htmlFor="latch-ms">Latch (ms)</label>
                    <input id="latch-ms" type="number" className="input mono-num" value={draft.latchTimeMs} onChange={(e) => setDraft({ ...draft, latchTimeMs: Number(e.target.value) || 0 })} />
                  </div>
                </div>
              </div>
            </details>
          </section>

          <section className="card-open" aria-labelledby="geometry-heading">
            <h2 id="geometry-heading">Counts</h2>
            <div className="grid-2">
              {(['top', 'bottom', 'left', 'right', 'gap'] as const).map((edge) => (
                <div key={edge} className="field">
                  <label htmlFor={`edge-${edge}`}>{edge === 'gap' ? 'Bottom gap' : edge.charAt(0).toUpperCase() + edge.slice(1)}</label>
                  <input
                    id={`edge-${edge}`}
                    type="number"
                    min={0}
                    max={400}
                    className="input mono-num"
                    value={draft.layout[edge]}
                    onChange={(e) => setDraft({ ...draft, layout: { ...draft.layout, [edge]: Math.max(0, Number(e.target.value) || 0) } })}
                  />
                </div>
              ))}
              <div className="field">
                <label htmlFor="layout-dir">Direction</label>
                <select
                  id="layout-dir"
                  className="select"
                  value={draft.layout.direction}
                  onChange={(e) => setDraft({ ...draft, layout: { ...draft.layout, direction: e.target.value as 'clockwise' | 'counter-clockwise' } })}
                >
                  <option value="clockwise">Clockwise</option>
                  <option value="counter-clockwise">Counter-clockwise</option>
                </select>
              </div>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
