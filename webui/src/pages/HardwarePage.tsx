import { useState } from 'react';
import { useApp } from '../AppContext';
import { LivePreviewCanvas } from '../components/LivePreviewCanvas';
import { StateNotice } from '../components/Controls';

export function HardwarePage() {
  const { dataMode, setDataMode, hardware, saveHardware, identifyDevice, leds } = useApp();
  const [draft, setDraft] = useState(hardware);
  const total = draft.layout.top + draft.layout.bottom + draft.layout.left + draft.layout.right;

  if (dataMode === 'loading') {
    return (
      <>
        <div className="page-header"><h1>LED Hardware</h1></div>
        <StateNotice tone="loading" title="Loading hardware schema" detail="Retrieving controller driver properties and LED geometry." />
      </>
    );
  }
  if (dataMode === 'error') {
    return (
      <>
        <div className="page-header"><h1>LED Hardware</h1></div>
        <StateNotice tone="error" title="Could not read LED configuration" detail="The hardware configuration schema is unavailable." actionLabel="Retry" onAction={() => setDataMode('populated')} />
      </>
    );
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>LED Hardware</h1>
          <p className="page-subtitle">Configure controller transport and map LED strip geometry with a live sticky preview.</p>
        </div>
        <div className="btn-row">
          <button type="button" className="btn" onClick={identifyDevice}>Identify Strip</button>
          <button type="button" className="btn btn-primary" onClick={() => saveHardware(draft)}>Save Hardware</button>
        </div>
      </div>

      <div className="hardware-split">
        <section className="card sticky-preview" aria-labelledby="layout-preview-heading">
          <div className="card-header">
            <h2 id="layout-preview-heading">Live Perimeter Map</h2>
            <span className="badge badge-info mono-num">{total} LEDs</span>
          </div>
          <LivePreviewCanvas layout={draft.layout} leds={leds} showNumbers poweredOn />
          <p className="field-hint">Changes update immediately in the preview. Click Save Hardware to write to the controller.</p>
        </section>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <section className="card" aria-labelledby="driver-heading">
            <h2 id="driver-heading">Controller Setup</h2>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="ctrl-type">Controller driver</label>
                <select id="ctrl-type" className="select" value={draft.controllerType} onChange={(e) => setDraft({ ...draft, controllerType: e.target.value })}>
                  <option value="wled">WLED (UDP/DDP)</option>
                  <option value="adalight">Adalight (USB Serial)</option>
                  <option value="philipshue">Philips Hue Entertainment</option>
                  <option value="rpi_ws281x">Raspberry Pi WS281x</option>
                  <option value="spi">SPI (APA102 / SK9822)</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="rgb-order">RGB byte order</label>
                <select id="rgb-order" className="select" value={draft.rgbOrder} onChange={(e) => setDraft({ ...draft, rgbOrder: e.target.value })}>
                  <option value="GRB">GRB</option>
                  <option value="RGB">RGB</option>
                  <option value="BRG">BRG</option>
                  <option value="BGR">BGR</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="ctrl-host">Host IP / address</label>
                <input id="ctrl-host" className="input mono-num" value={draft.host} onChange={(e) => setDraft({ ...draft, host: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="ctrl-port">Port</label>
                <input id="ctrl-port" type="number" className="input mono-num" value={draft.port} onChange={(e) => setDraft({ ...draft, port: Number(e.target.value) || 0 })} />
              </div>
            </div>

            <details className="disclosure">
              <summary>Advanced timing and serial options</summary>
              <div className="disclosure-body">
                <div className="grid-2">
                  <div className="field">
                    <label htmlFor="serial-path">Serial device path</label>
                    <input id="serial-path" className="input mono-num" value={draft.serialPath} onChange={(e) => setDraft({ ...draft, serialPath: e.target.value })} />
                  </div>
                  <div className="field">
                    <label htmlFor="baud-rate">Baud rate</label>
                    <input id="baud-rate" type="number" className="input mono-num" value={draft.baudRate} onChange={(e) => setDraft({ ...draft, baudRate: Number(e.target.value) || 115200 })} />
                  </div>
                  <div className="field">
                    <label htmlFor="refresh-ms">Refresh interval (ms)</label>
                    <input id="refresh-ms" type="number" className="input mono-num" value={draft.refreshTimeMs} onChange={(e) => setDraft({ ...draft, refreshTimeMs: Number(e.target.value) || 1 })} />
                  </div>
                  <div className="field">
                    <label htmlFor="latch-ms">Latch time (ms)</label>
                    <input id="latch-ms" type="number" className="input mono-num" value={draft.latchTimeMs} onChange={(e) => setDraft({ ...draft, latchTimeMs: Number(e.target.value) || 0 })} />
                  </div>
                </div>
              </div>
            </details>
          </section>

          <section className="card" aria-labelledby="geometry-heading">
            <h2 id="geometry-heading">LED Layout Geometry</h2>
            <div className="grid-2">
              {(['top', 'bottom', 'left', 'right', 'gap'] as const).map((edge) => (
                <div key={edge} className="field">
                  <label htmlFor={`edge-${edge}`}>{edge === 'gap' ? 'Bottom center gap' : `${edge.charAt(0).toUpperCase() + edge.slice(1)} edge LEDs`}</label>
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
                <label htmlFor="layout-dir">Strip direction</label>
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
