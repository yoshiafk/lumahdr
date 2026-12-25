import { useState } from 'react';
import { useApp } from '../AppContext';
import { MonitorBezelStage } from '../components/MonitorBezelStage';
import { LivePreviewCanvas } from '../components/LivePreviewCanvas';
import { StateNotice } from '../components/Controls';
import { PauseIcon, PlayIcon } from '../components/Icons';

export function LivePreviewPage() {
  const { dataMode, setDataMode, hardware, leds, streamPaused, toggleStreamPaused, serverInfo, controlMode, activeEffect, notify } = useApp();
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
    const canvas = document.querySelector('#export-canvas-host .preview-canvas') as HTMLCanvasElement | null;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = 'lumahdr-led-preview.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
    notify('Saved preview snapshot as PNG.', 'ok');
  };

  const modeLabel = !allOn
    ? 'STANDBY'
    : streamPaused
      ? 'STREAM PAUSED'
      : controlMode === 'color'
        ? 'SOLID COLOR'
        : controlMode === 'effect'
          ? `EFFECT: ${activeEffect.toUpperCase()}`
          : 'SCREEN SYNC LIVE';

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Live Preview</h1>
          <p className="page-subtitle">Interactive monitor bezel map with LED pin inspection, pause control, and PNG export.</p>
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
        <MonitorBezelStage
          layout={hardware.layout}
          leds={leds}
          poweredOn={allOn && !streamPaused}
          modeLabel={modeLabel}
          signalLabel={serverInfo?.videomode || 'No signal'}
          controllerLabel={hardware.controllerType.toUpperCase()}
          showNumbers={showNumbers}
        />

        <div id="export-canvas-host" className="sr-only" aria-hidden="true">
          <LivePreviewCanvas layout={hardware.layout} leds={leds} showNumbers={showNumbers} poweredOn={allOn && !streamPaused} />
        </div>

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
