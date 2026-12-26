import { useEffect, useState } from 'react';
import { useApp } from '../AppContext';
import { MonitorBezelStage } from './MonitorBezelStage';
import { formatSignalSummary } from '../utils/format';
import { CloseIcon, PauseIcon, PlayIcon } from './Icons';

export function LivePreviewDrawer() {
  const { previewDrawerOpen, setPreviewDrawerOpen, hardware, leds, streamPaused, toggleStreamPaused, serverInfo } = useApp();
  const [showNumbers, setShowNumbers] = useState(false);
  const allOn = serverInfo?.components.find((c) => c.name === 'ALL')?.enabled ?? true;
  const total = hardware.layout.top + hardware.layout.right + hardware.layout.bottom + hardware.layout.left;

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
    <aside className="drawer-panel" role="complementary" aria-label="Preview">
      <div className="card-header">
        <h2>Preview</h2>
        <button type="button" className="btn btn-icon" aria-label="Close preview" onClick={() => setPreviewDrawerOpen(false)}>
          <CloseIcon />
        </button>
      </div>
      <MonitorBezelStage
        layout={hardware.layout}
        leds={leds}
        poweredOn={allOn && !streamPaused}
        modeLabel={streamPaused ? 'Paused' : allOn ? 'Live' : 'Off'}
        signalLabel={formatSignalSummary(serverInfo?.videomode, total)}
        compact
        showNumbers={showNumbers}
      />
      <div className="btn-row">
        <button type="button" className="btn btn-chip" aria-pressed={streamPaused} onClick={toggleStreamPaused}>
          {streamPaused ? <PlayIcon /> : <PauseIcon />}
          <span>{streamPaused ? 'Resume' : 'Pause'}</span>
        </button>
        <button type="button" className="btn btn-chip" aria-pressed={showNumbers} onClick={() => setShowNumbers((v) => !v)}>
          {showNumbers ? 'Hide numbers' : 'Show numbers'}
        </button>
      </div>
    </aside>
  );
}
