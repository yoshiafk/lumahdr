import { useEffect, useState } from 'react';
import { useApp } from '../AppContext';
import { MonitorBezelStage } from './MonitorBezelStage';
import { CloseIcon, PauseIcon, PlayIcon } from './Icons';

export function LivePreviewDrawer() {
  const { previewDrawerOpen, setPreviewDrawerOpen, hardware, leds, streamPaused, toggleStreamPaused, serverInfo } = useApp();
  const [showNumbers, setShowNumbers] = useState(false);
  const allOn = serverInfo?.components.find((c) => c.name === 'ALL')?.enabled ?? true;

  useEffect(() => {
    if (!previewDrawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [previewDrawerOpen, setPreviewDrawerOpen]);

  if (!previewDrawerOpen) return null;

  return (
    <aside className="drawer-panel" role="complementary" aria-label="Live LED Preview Drawer">
      <div className="card-header">
        <h2>Live LED Preview</h2>
        <button type="button" className="btn btn-ghost btn-icon" aria-label="Close live preview drawer" onClick={() => setPreviewDrawerOpen(false)}>
          <CloseIcon />
        </button>
      </div>
      <MonitorBezelStage
        layout={hardware.layout}
        leds={leds}
        poweredOn={allOn && !streamPaused}
        modeLabel={streamPaused ? 'PAUSED' : allOn ? 'LIVE' : 'STANDBY'}
        signalLabel={serverInfo?.videomode || 'No signal'}
        controllerLabel={hardware.controllerType.toUpperCase()}
        compact
        showNumbers={showNumbers}
      />
      <div className="btn-row">
        <button type="button" className="btn btn-chip" aria-pressed={streamPaused} onClick={toggleStreamPaused}>
          {streamPaused ? <PlayIcon /> : <PauseIcon />}
          <span>{streamPaused ? 'Resume stream' : 'Pause stream'}</span>
        </button>
        <button type="button" className="btn btn-chip" aria-pressed={showNumbers} onClick={() => setShowNumbers((v) => !v)}>
          {showNumbers ? 'Hide indices' : 'Show indices'}
        </button>
      </div>
      <p className="field-hint">
        Showing <span className="mono-num">{hardware.layout.top + hardware.layout.right + hardware.layout.bottom + hardware.layout.left}</span> mapped LEDs ({hardware.layout.direction}). Hover or tap any LED to inspect. Press Escape to close.
      </p>
    </aside>
  );
}
