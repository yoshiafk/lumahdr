import { useState } from 'react';
import { useApp } from '../AppContext';
import { StateNotice, Switch } from '../components/Controls';

const MODES = ['1920x1080@60 NV12', '1920x1080@30 MJPEG', '1280x720@60 NV12', '640x480@60 YUYV'];

export function CapturePage() {
  const { dataMode, setDataMode, capture, saveCapture } = useApp();
  const [draft, setDraft] = useState(capture);

  if (dataMode === 'loading') return (<><div className="page-header"><h1>Video Capturing</h1></div><StateNotice tone="loading" title="Scanning capture devices" detail="Querying USB HDMI grabbers and software screen-capture backends." /></>);
  if (dataMode === 'error') return (<><div className="page-header"><h1>Video Capturing</h1></div><StateNotice tone="error" title="Capture device scan failed" detail="Verify USB permissions or unplug and reconnect the capture card." actionLabel="Retry scan" onAction={() => setDataMode('populated')} /></>);
  if (dataMode === 'empty') return (<><div className="page-header"><h1>Video Capturing</h1></div><StateNotice title="No video capture hardware detected" detail="Plug in a USB HDMI capture card or enable software screen capture below." actionLabel="Show simulated device" onAction={() => setDataMode('populated')} /></>);

  return (
    <>
      <div className="page-header">
        <div>
          <div className="btn-row">
            <h1>Video Capturing</h1>
            <span className="badge badge-warn">Global Hardware</span>
          </div>
          <p className="page-subtitle">Settings on this page apply to all LED instances sharing this host.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => saveCapture(draft)}>Save Capture</button>
      </div>

      <section className="card">
        <div className="grid-2">
          <div className="field">
            <label htmlFor="grabber-device">Active capture device</label>
            <select id="grabber-device" className="select" value={draft.device} onChange={(e) => setDraft({ ...draft, device: e.target.value })}>
              <option value="USB Grabber MS2130">USB Grabber MS2130</option>
              <option value="Qt Screen Capture">Qt Screen Capture</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="grabber-decim">Size decimation</label>
            <select id="grabber-decim" className="select mono-num" value={draft.decimation} onChange={(e) => setDraft({ ...draft, decimation: Number(e.target.value) })}>
              <option value={1}>1x (Full)</option>
              <option value={2}>2x (Recommended)</option>
              <option value={4}>4x (Low CPU)</option>
            </select>
          </div>
        </div>

        <div className="field">
          <label>Video format and frame rate</label>
          <div className="btn-row" role="group" aria-label="Video capture modes">
            {MODES.map((m) => (
              <button key={m} type="button" className="btn btn-chip mono-num" aria-pressed={draft.videoMode === m} onClick={() => setDraft({ ...draft, videoMode: m })}>
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="setting-row">
          <div className="setting-meta">
            <strong>HDR10 Tone Mapping</strong>
            <span className="field-hint">Enable global LUT tone mapping for HDR HDMI capture streams.</span>
          </div>
          <Switch label="Global HDR tone mapping" checked={draft.hdrEnabled} onChange={(v) => setDraft({ ...draft, hdrEnabled: v })} />
        </div>
        <div className="setting-row">
          <div className="setting-meta">
            <strong>Software Screen Capture</strong>
            <span className="field-hint">Fallback desktop grabber when no USB HDMI card is active.</span>
          </div>
          <Switch label="Toggle software screen capture" checked={draft.softwareCaptureEnabled} onChange={(v) => setDraft({ ...draft, softwareCaptureEnabled: v })} />
        </div>
      </section>
    </>
  );
}
