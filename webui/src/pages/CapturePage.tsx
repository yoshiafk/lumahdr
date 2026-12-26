import { useState } from 'react';
import { useApp } from '../AppContext';
import { StateNotice, Switch } from '../components/Controls';

const MODES = ['1920x1080@60 NV12', '1920x1080@30 MJPEG', '1280x720@60 NV12', '640x480@60 YUYV'];

export function CapturePage() {
  const { dataMode, setDataMode, capture, saveCapture } = useApp();
  const [draft, setDraft] = useState(capture);

  if (dataMode === 'loading') return (<><div className="page-header"><h1>Capture</h1></div><StateNotice tone="loading" title="Scanning..." detail="Looking for video devices." /></>);
  if (dataMode === 'error') return (<><div className="page-header"><h1>Capture</h1></div><StateNotice tone="error" title="Scan failed" detail="Check your USB connection." actionLabel="Retry" onAction={() => setDataMode('populated')} /></>);
  if (dataMode === 'empty') return (<><div className="page-header"><h1>Capture</h1></div><StateNotice title="No capture device" detail="Plug in a USB capture card to start." actionLabel="Reload" onAction={() => setDataMode('populated')} /></>);

  return (
    <>
      <div className="page-header">
        <div className="btn-row">
          <h1>Capture</h1>
          <span className="field-hint">Global</span>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => saveCapture(draft)}>Save</button>
      </div>

      <section className="card-open" style={{ gap: 'var(--space-5)' }}>
        <div className="grid-2">
          <div className="field">
            <label htmlFor="grabber-device">Device</label>
            <select id="grabber-device" className="select" value={draft.device} onChange={(e) => setDraft({ ...draft, device: e.target.value })}>
              <option value="USB Grabber MS2130">USB Grabber MS2130</option>
              <option value="Qt Screen Capture">Screen Capture</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="grabber-decim">Scale</label>
            <select id="grabber-decim" className="select mono-num" value={draft.decimation} onChange={(e) => setDraft({ ...draft, decimation: Number(e.target.value) })}>
              <option value={1}>1x</option>
              <option value={2}>2x</option>
              <option value={4}>4x</option>
            </select>
          </div>
        </div>

        <div className="field">
          <label>Format</label>
          <div className="mode-rail" role="group" aria-label="Video format">
            {MODES.map((m) => (
              <button key={m} type="button" className="mode-rail-btn mono-num" aria-pressed={draft.videoMode === m} onClick={() => setDraft({ ...draft, videoMode: m })}>
                {m.replace('1920x1080', '1080p').replace('1280x720', '720p').replace('640x480', '480p').replace('@', ' ')}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="setting-row">
            <span>HDR</span>
            <Switch label="HDR" checked={draft.hdrEnabled} onChange={(v) => setDraft({ ...draft, hdrEnabled: v })} />
          </div>
          <div className="setting-row">
            <span>Screen Capture</span>
            <Switch label="Screen Capture" checked={draft.softwareCaptureEnabled} onChange={(v) => setDraft({ ...draft, softwareCaptureEnabled: v })} />
          </div>
        </div>
      </section>
    </>
  );
}
