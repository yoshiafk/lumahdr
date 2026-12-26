import { useState } from 'react';
import { useApp } from '../AppContext';
import { MonitorBezelStage } from '../components/MonitorBezelStage';
import { LivePreviewCanvas } from '../components/LivePreviewCanvas';
import { StateNotice } from '../components/Controls';
import { formatSignalSummary } from '../utils/format';
import { PauseIcon, PlayIcon } from '../components/Icons';

export function LivePreviewPage() {
  const { dataMode, setDataMode, hardware, leds, streamPaused, toggleStreamPaused, serverInfo, controlMode, activeEffect, notify } = useApp();
  const [showNumbers, setShowNumbers] = useState(true);
  const allOn = serverInfo?.components.find((c) => c.name === 'ALL')?.enabled ?? true;
  const total = hardware.layout.top + hardware.layout.right + hardware.layout.bottom + hardware.layout.left;

  if (dataMode === 'loading') return (<><div className="page-header"><h1>Preview</h1></div><StateNotice tone="loading" title="Connecting..." detail="Waiting for LED stream." /></>);
  if (dataMode === 'error') return (<><div className="page-header"><h1>Preview</h1></div><StateNotice tone="error" title="Stream interrupted" detail="Reconnect to resume." actionLabel="Retry" onAction={() => setDataMode('populated')} /></>);
  if (dataMode === 'empty' || total === 0) return (<><div className="page-header"><h1>Preview</h1></div><StateNotice title="No LEDs mapped" detail="Set your LED counts in LED Strip." actionLabel="Open LED Strip" onAction={() => { window.location.hash = '#/hardware'; }} /></>);

  const downloadSnapshot = () => {
    const canvas = document.querySelector('#export-canvas-host .preview-canvas') as HTMLCanvasElement | null;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = 'lumahdr-preview.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
    notify('Saved PNG.', 'ok');
  };

  const modeLabel = !allOn ? 'Off' : streamPaused ? 'Paused' : controlMode === 'color' ? 'Color' : controlMode === 'effect' ? activeEffect : 'Sync';

  return (
    <>
      <div className="page-header">
        <h1>Preview</h1>
        <div className="btn-row">
          <button type="button" className="btn btn-chip" aria-pressed={streamPaused} onClick={toggleStreamPaused}>
            {streamPaused ? <PlayIcon /> : <PauseIcon />}
            <span>{streamPaused ? 'Resume' : 'Pause'}</span>
          </button>
          <button type="button" className="btn btn-chip" aria-pressed={showNumbers} onClick={() => setShowNumbers((v) => !v)}>
            {showNumbers ? 'Hide numbers' : 'Show numbers'}
          </button>
          <button type="button" className="btn btn-primary" onClick={downloadSnapshot}>
            Save PNG
          </button>
        </div>
      </div>

      <MonitorBezelStage
        layout={hardware.layout}
        leds={leds}
        poweredOn={allOn && !streamPaused}
        modeLabel={modeLabel}
        signalLabel={formatSignalSummary(serverInfo?.videomode, total)}
        showNumbers={showNumbers}
      />

      <div id="export-canvas-host" className="sr-only" aria-hidden="true">
        <LivePreviewCanvas layout={hardware.layout} leds={leds} showNumbers={showNumbers} poweredOn={allOn && !streamPaused} />
      </div>

      <div className="grid-stats">
        <div className="stat-tile"><span className="stat-label">LEDs</span><span className="stat-value mono-num">{total}</span></div>
        <div className="stat-tile"><span className="stat-label">Direction</span><span className="stat-value" style={{ fontSize: '1.0625rem' }}>{hardware.layout.direction === 'clockwise' ? 'Clockwise' : 'Counter-clockwise'}</span></div>
        <div className="stat-tile"><span className="stat-label">Controller</span><span className="stat-value mono-num" style={{ fontSize: '1.0625rem' }}>{hardware.controllerType.toUpperCase()}</span></div>
        <div className="stat-tile"><span className="stat-label">Status</span><span className="stat-value" style={{ fontSize: '1.0625rem' }}>{streamPaused ? 'Paused' : 'Live'}</span></div>
      </div>
    </>
  );
}
