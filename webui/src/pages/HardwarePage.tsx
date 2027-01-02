import { useEffect, useState } from 'react';
import { useApp } from '../AppContext';
import type { DiscoveredDevice } from '../api/types';
import { LivePreviewCanvas } from '../components/LivePreviewCanvas';
import { StateNotice, Switch } from '../components/Controls';

const KNOWN_CONTROLLERS = [
  { value: 'adalight', label: 'Adalight (USB Serial)' },
  { value: 'skydimo', label: 'Skydimo (USB Serial)' },
  { value: 'synclight', label: 'SyncLight (USB HID)' },
  { value: 'wled', label: 'WLED (Wi-Fi)' },
  { value: 'philipshue', label: 'Philips Hue' },
  { value: 'rpi_ws281x', label: 'WS281x (PWM)' },
  { value: 'spi', label: 'SPI (APA102)' },
];

const BAUD_RATES = [115200, 230400, 500000, 921600, 1000000, 1500000, 2000000];

export function HardwarePage() {
  const { dataMode, setDataMode, hardware, saveHardware, discoverDevices, identifyDevice, leds, ledCoords, notify } = useApp();
  const [draft, setDraft] = useState(hardware);
  const [discovered, setDiscovered] = useState<DiscoveredDevice[]>([]);
  const [scanning, setScanning] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(hardware);
  }, [hardware]);

  if (dataMode === 'loading') return (<><div className="page-header"><h1>LED Strip</h1></div><StateNotice tone="loading" title="Loading..." detail="Reading LED settings." /></>);
  if (dataMode === 'error') return (<><div className="page-header"><h1>LED Strip</h1></div><StateNotice tone="error" title="Could not load settings" detail="Try again." actionLabel="Retry" onAction={() => setDataMode('populated')} /></>);

  const total = draft.layout.top + draft.layout.bottom + draft.layout.left + draft.layout.right;
  const layoutDirty =
    draft.layout.top !== hardware.layout.top ||
    draft.layout.right !== hardware.layout.right ||
    draft.layout.bottom !== hardware.layout.bottom ||
    draft.layout.left !== hardware.layout.left ||
    draft.layout.gap !== hardware.layout.gap ||
    draft.layout.direction !== hardware.layout.direction;
  const t = draft.controllerType.toLowerCase();
  const isSerial = t === 'adalight' || t === 'skydimo';
  const isNetwork = t === 'wled' || t === 'philipshue' || t === 'philipshuev2';
  const isHid = t === 'synclight';
  const hasKnownType = KNOWN_CONTROLLERS.some((c) => c.value === draft.controllerType);

  const handleScan = async () => {
    setScanning(true);
    try {
      const found = await discoverDevices(draft.controllerType);
      setDiscovered(found);
      if (found.length === 0) notify('No matching devices found.', 'info');
      else notify(`Found ${found.length} device(s).`, 'ok');
    } finally {
      setScanning(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveHardware(draft);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="page-header">
        <h1>LED Strip</h1>
        <div className="btn-row">
          <button type="button" className="btn btn-chip" onClick={identifyDevice}>Test</button>
          <button type="button" className="btn btn-primary" disabled={saving} onClick={handleSave}>
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>

      <div className="hardware-split">
        <section className="tonal-panel sticky-preview" aria-labelledby="layout-preview-heading">
          <div className="card-header">
            <h2 id="layout-preview-heading">Layout</h2>
            <span className="badge badge-info mono-num">{total} LEDs</span>
          </div>
          <LivePreviewCanvas layout={draft.layout} ledCoords={layoutDirty ? undefined : ledCoords} leds={leds} showNumbers poweredOn />
          <p className="field-hint">
            {!layoutDirty && ledCoords.length > 0
              ? 'Mapped from controller coordinates'
              : `Direction: ${draft.layout.direction === 'clockwise' ? 'Clockwise' : 'Counter-clockwise'}`}
          </p>
        </section>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
          <section className="tonal-panel" aria-labelledby="driver-heading">
            <div className="card-header">
              <h2 id="driver-heading">Controller</h2>
              {(isSerial || isNetwork || isHid) ? (
                <button type="button" className="btn btn-chip" disabled={scanning} onClick={handleScan}>
                  {scanning ? 'Scanning...' : isNetwork ? 'Scan Network' : isHid ? 'Scan USB' : 'Scan Ports'}
                </button>
              ) : null}
            </div>

            <div className="grid-2">
              <div className="field">
                <label htmlFor="ctrl-type">Type</label>
                <select
                  id="ctrl-type"
                  className="select"
                  value={draft.controllerType}
                  onChange={(e) => {
                    setDiscovered([]);
                    setDraft({ ...draft, controllerType: e.target.value });
                  }}
                >
                  {!hasKnownType ? <option value={draft.controllerType}>{draft.controllerType}</option> : null}
                  {KNOWN_CONTROLLERS.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="rgb-order">Color order</label>
                <select id="rgb-order" className="select" value={draft.rgbOrder} onChange={(e) => setDraft({ ...draft, rgbOrder: e.target.value })}>
                  <option value="RGB">RGB</option>
                  <option value="GRB">GRB</option>
                  <option value="BRG">BRG</option>
                  <option value="BGR">BGR</option>
                  <option value="RBG">RBG</option>
                  <option value="GBR">GBR</option>
                </select>
              </div>

              {isSerial || isHid ? (
                <div className="field">
                  <label htmlFor="serial-path">{isHid ? 'Device path' : 'Serial port'}</label>
                  <input
                    id="serial-path"
                    className="input mono-num"
                    placeholder="COM3 or auto"
                    value={draft.serialPath}
                    onChange={(e) => setDraft({ ...draft, serialPath: e.target.value })}
                  />
                </div>
              ) : null}

              {isSerial ? (
                <div className="field">
                  <label htmlFor="baud-rate">Baud rate</label>
                  <select
                    id="baud-rate"
                    className="select mono-num"
                    value={BAUD_RATES.includes(draft.baudRate) ? draft.baudRate : 'custom'}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (Number.isFinite(val)) setDraft({ ...draft, baudRate: val });
                    }}
                  >
                    {BAUD_RATES.map((rate) => (
                      <option key={rate} value={rate}>{rate}</option>
                    ))}
                    {!BAUD_RATES.includes(draft.baudRate) ? (
                      <option value="custom">{draft.baudRate}</option>
                    ) : null}
                  </select>
                </div>
              ) : null}

              {isNetwork ? (
                <>
                  <div className="field">
                    <label htmlFor="ctrl-host">Host / IP</label>
                    <input id="ctrl-host" className="input mono-num" placeholder="192.168.1.50" value={draft.host} onChange={(e) => setDraft({ ...draft, host: e.target.value })} />
                  </div>
                  <div className="field">
                    <label htmlFor="ctrl-port">Port</label>
                    <input id="ctrl-port" type="number" className="input mono-num" value={draft.port} onChange={(e) => setDraft({ ...draft, port: Number(e.target.value) || 0 })} />
                  </div>
                </>
              ) : null}
            </div>

            {discovered.length > 0 ? (
              <div className="field">
                <span className="field-hint">Discovered devices (tap to select):</span>
                <div className="btn-row">
                  {discovered.map((d) => (
                    <button
                      key={d.value}
                      type="button"
                      className="btn btn-chip mono-num"
                      aria-pressed={(isNetwork ? draft.host : draft.serialPath) === d.value}
                      onClick={() =>
                        setDraft(isNetwork ? { ...draft, host: d.value } : { ...draft, serialPath: d.value })
                      }
                    >
                      {d.name}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <details className="disclosure">
              <summary>Advanced</summary>
              <div className="disclosure-body">
                <div className="grid-2">
                  <div className="field">
                    <label htmlFor="refresh-ms">Refresh time (ms)</label>
                    <input id="refresh-ms" type="number" min={0} className="input mono-num" value={draft.refreshTimeMs} onChange={(e) => setDraft({ ...draft, refreshTimeMs: Math.max(0, Number(e.target.value) || 0) })} />
                    <span className="field-hint">Keep at 0 when smoothing is enabled.</span>
                  </div>
                  <div className="field">
                    <label htmlFor="max-retry">Max retries</label>
                    <input id="max-retry" type="number" min={0} max={120} className="input mono-num" value={draft.maxRetry} onChange={(e) => setDraft({ ...draft, maxRetry: Math.max(0, Number(e.target.value) || 0) })} />
                    <span className="field-hint">Reconnect attempts after USB or network drop.</span>
                  </div>
                </div>
                {t === 'adalight' ? (
                  <div>
                    <div className="setting-row">
                      <span>AWA protocol mode</span>
                      <Switch label="AWA protocol mode" checked={draft.awaMode} onChange={(v) => setDraft({ ...draft, awaMode: v })} />
                    </div>
                    <div className="setting-row">
                      <span>ESP handshake</span>
                      <Switch label="ESP handshake" checked={draft.espHandshake} onChange={(v) => setDraft({ ...draft, espHandshake: v })} />
                    </div>
                  </div>
                ) : null}
              </div>
            </details>
          </section>

          <section className="tonal-panel" aria-labelledby="geometry-heading">
            <h2 id="geometry-heading">Counts &amp; direction</h2>
            <div className="grid-2">
              {(['top', 'right', 'bottom', 'left', 'gap'] as const).map((edge) => (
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
