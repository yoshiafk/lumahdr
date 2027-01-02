import { useEffect, useState } from 'react';
import { useApp } from '../AppContext';
import { StateNotice } from '../components/Controls';

const LEVELS = ['ALL', 'DEBUG', 'INFO', 'WARNING', 'ERROR'] as const;

export function LogsPage() {
  const {
    dataMode, setDataMode, serverInfo, logs, logsPaused,
    toggleLogsPaused, setLogsActive, clearLogs,
    reconnectLedDevice, restartCapture, notify,
  } = useApp();
  const [level, setLevel] = useState<(typeof LEVELS)[number]>('ALL');
  const [query, setQuery] = useState('');

  useEffect(() => {
    setLogsActive(true);
    return () => setLogsActive(false);
  }, [setLogsActive]);

  if (dataMode === 'loading') return (<><div className="page-header"><h1>Logs</h1></div><StateNotice tone="loading" title="Loading..." detail="Waiting for log messages." /></>);
  if (dataMode === 'error') return (<><div className="page-header"><h1>Logs</h1></div><StateNotice tone="error" title="Logs unavailable" detail="Try again." actionLabel="Retry" onAction={() => setDataMode('populated')} /></>);

  const ledOn = serverInfo?.components.find((c) => c.name === 'LEDDEVICE')?.enabled ?? false;
  const sysOn = serverInfo?.components.find((c) => c.name === 'SYSTEMGRABBER')?.enabled ?? false;

  const filtered = logs.filter((entry) => {
    if (level !== 'ALL' && entry.level !== level) return false;
    if (query.trim() && !`${entry.logger} ${entry.message}`.toLowerCase().includes(query.trim().toLowerCase())) return false;
    return true;
  });

  const copyLogs = async () => {
    const text = filtered.map((l) => `${l.timestamp} [${l.level}] ${l.logger}: ${l.message}`).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      notify('Copied logs.', 'ok');
    } catch {
      notify('Copy blocked.', 'danger');
    }
  };

  return (
    <>
      <div className="page-header">
        <h1>Logs</h1>
        <div className="btn-row">
          <button type="button" className="btn btn-chip" aria-pressed={logsPaused} onClick={toggleLogsPaused}>
            {logsPaused ? 'Resume' : 'Pause'}
          </button>
          <button type="button" className="btn btn-chip" onClick={copyLogs}>Copy</button>
          <button type="button" className="btn btn-danger" onClick={clearLogs}>Clear</button>
        </div>
      </div>

      <section className="tonal-panel" aria-label="Quick diagnostics">
        <div className="card-header">
          <div className="health-group">
            <span className="health-item">
              <span className="text-muted">LED Strip</span>
              <span className={`badge ${ledOn ? 'badge-ok' : 'badge-danger'}`}>{ledOn ? 'Connected' : 'Disconnected'}</span>
            </span>
            <span className="health-item">
              <span className="text-muted">Capture</span>
              <span className={`badge ${sysOn ? 'badge-ok' : 'badge-neutral'}`}>{sysOn ? 'Active' : 'Off'}</span>
            </span>
          </div>
          <div className="btn-row">
            <button type="button" className="btn btn-primary" onClick={reconnectLedDevice}>Reconnect LED Strip</button>
            <button type="button" className="btn btn-chip" onClick={restartCapture}>Restart Capture</button>
          </div>
        </div>
        {serverInfo?.lastError ? (
          <div className="banner banner-danger" role="alert">
            <span className="mono-num">{serverInfo.lastError}</span>
          </div>
        ) : null}
      </section>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)', alignItems: 'center', justifyContent: 'space-between' }}>
        <div className="mode-rail" role="group" aria-label="Filter level">
          {LEVELS.map((lvl) => (
            <button key={lvl} type="button" className="mode-rail-btn" aria-pressed={level === lvl} onClick={() => setLevel(lvl)}>
              {lvl === 'ALL' ? 'All' : lvl === 'WARNING' ? 'Warn' : lvl.charAt(0) + lvl.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
        <div className="field" style={{ flex: '1 1 200px', maxWidth: '300px' }}>
          <label htmlFor="log-search" className="sr-only">Search logs</label>
          <input id="log-search" type="search" className="input" placeholder="Filter..." value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
      </div>

      {dataMode === 'empty' || filtered.length === 0 ? (
        <StateNotice title="No entries" detail="Live logs stream here while this page is open." />
      ) : (
        <div className="log-viewer" role="log" aria-live={logsPaused ? 'off' : 'polite'}>
          {filtered.map((entry) => (
            <div key={entry.id} className="log-line">
              <span className="text-muted mono-num">{entry.timestamp}</span>
              <span
                className={
                  entry.level === 'ERROR' ? 'badge badge-danger' :
                  entry.level === 'WARNING' ? 'badge badge-warn' :
                  entry.level === 'INFO' ? 'badge badge-info' : 'badge badge-neutral'
                }
              >
                {entry.level}
              </span>
              <span className="mono-num">{entry.logger}</span>
              <span>{entry.message}</span>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
