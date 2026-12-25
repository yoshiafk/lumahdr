import { useState } from 'react';
import { useApp } from '../AppContext';
import { LivePreviewCanvas } from '../components/LivePreviewCanvas';
import { StateNotice } from '../components/Controls';
import { PauseIcon, PlayIcon } from '../components/Icons';

export function LivePreviewPage() {
  const { dataMode, setDataMode, hardware, leds, streamPaused, toggleStreamPaused, serverInfo, notify } = useApp();
  const [showNumbers, setShowNumbers] = useState(true);
  const allOn = serverInfo?.components.find((c) => c.name === 'ALL')?.enabled ?? true;
  const total = hardware.layout.top + hardware.layout.right + hardware.layout.bottom + hardware.layout.left;

  if (dataMode === 'loading') {
    return (
      <>
        <div className="page-header"><h1>Live Preview</h1></div>
        <StateNotice tone="loading" title="Connecting LED stream" detail="Subscribing to real-time LED color frames from LumaHDR." />
      </>
    );
  }
  if (dataMode === 'error') {
    return (
      <>
        <div className="page-header"><h1>Live Preview</h1></div>
        <StateNotice tone="error" title="Preview stream interrupted" detail="Could not receive live frames from the engine WebSocket." actionLabel="Reconnect" onAction={() => setDataMode('populated')} />
      </>
    );
  }
  if (dataMode === 'empty' || total === 0) {
    return (
      <>
        <div className="page-header"><h1>Live Preview</h1></div>
        <StateNotice title="No LEDs mapped yet" detail="Define your top, bottom, left, and right LED counts in LED Hardware to preview output." actionLabel="Configure LEDs" onAction={() => { window.location.hash = '#/hardware'; }} />
      </>
    );
  }

  const downloadSnapshot = () => {
    const canvas = document.querySelector('.preview-canvas') as HTMLCanvasElement | null;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = 'lumahdr-led-preview.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
    notify('Saved preview snapshot as PNG.', 'ok');
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Live Preview</h1>
          <p className="page-subtitle">Real-time perimeter output map with pause control and snapshot export.</p>
        </div>
        <div className="btn-row">
          <button type="button" className="btn btn-chip" aria-pressed={streamPaused} onClick={toggleStreamPaused}>
            {streamPaused ? <PlayIcon /> : <PauseIcon />}
            <span>{streamPaused ? 'Resume stream' : 'Pause stream'}</span>
          </button>
          <button type="button" className="btn btn-chip" aria-pressed={showNumbers} onClick={() => setShowNumbers((v) => !v)}>
            {showNumbers ? 'Hide indices' : 'Show indices'}
          </button>
          <button type="button" className="btn btn-primary" onClick={downloadSnapshot}>
            Download PNG
          </button>
        </div>
      </div>

      <section className="card">
        <LivePreviewCanvas layout={hardware.layout} leds={leds} showNumbers={showNumbers} poweredOn={allOn && !streamPaused} label="Full-size live LED perimeter preview" />
        <div className="grid-stats">
          <div className="stat-tile"><span className="stat-label">Total LEDs</span><span className="stat-value mono-num">{total}</span></div>
          <div className="stat-tile"><span className="stat-label">Direction</span><span className="stat-value" style={{ fontSize: '1rem' }}>{hardware.layout.direction}</span></div>
          <div className="stat-tile"><span className="stat-label">Controller</span><span className="stat-value mono-num" style={{ fontSize: '1rem' }}>{hardware.controllerType.toUpperCase()}</span></div>
          <div className="stat-tile"><span className="stat-label">Stream</span><span className="stat-value" style={{ fontSize: '1rem' }}>{streamPaused ? 'Paused' : 'Live'}</span></div>
        </div>
      </section>
    </>
  );
}
