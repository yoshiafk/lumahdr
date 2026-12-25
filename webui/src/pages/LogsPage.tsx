import { useState } from 'react';
import { useApp } from '../AppContext';
import { StateNotice } from '../components/Controls';

const LEVELS = ['ALL', 'DEBUG', 'INFO', 'WARNING', 'ERROR'] as const;

export function LogsPage() {
  const { dataMode, setDataMode, logs, logsPaused, toggleLogsPaused, clearLogs, notify } = useApp();
  const [level, setLevel] = useState<(typeof LEVELS)[number]>('ALL');
  const [query, setQuery] = useState('');

  if (dataMode === 'loading') return (<><div className="page-header"><h1>Logs</h1></div><StateNotice tone="loading" title="Subscribing to log stream" detail="Opening live diagnostic stream from LumaHDR." /></>);
  if (dataMode === 'error') return (<><div className="page-header"><h1>Logs</h1></div><StateNotice tone="error" title="Log stream unavailable" detail="Could not open the live log feed." actionLabel="Retry" onAction={() => setDataMode('populated')} /></>);

  const filtered = logs.filter((entry) => {
    if (level !== 'ALL' && entry.level !== level) return false;
    if (query.trim() && !`${entry.logger} ${entry.message}`.toLowerCase().includes(query.trim().toLowerCase())) return false;
    return true;
  });

  const copyLogs = async () => {
    const text = filtered.map((l) => `${l.timestamp} [${l.level}] ${l.logger}: ${l.message}`).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      notify('Copied visible logs to clipboard.', 'ok');
    } catch {
      notify('Clipboard permission blocked by browser.', 'danger');
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Logs</h1>
          <p className="page-subtitle">Real-time diagnostic output with severity filtering and pause control.</p>
        </div>
        <div className="btn-row">
          <button type="button" className="btn btn-chip" aria-pressed={logsPaused} onClick={toggleLogsPaused}>
            {logsPaused ? 'Resume stream' : 'Pause stream'}
          </button>
          <button type="button" className="btn" onClick={copyLogs}>Copy visible</button>
          <button type="button" className="btn btn-danger" onClick={clearLogs}>Clear</button>
        </div>
      </div>

      <section className="card">
        <div className="btn-row" role="group" aria-label="Filter logs by severity">
          {LEVELS.map((lvl) => (
            <button key={lvl} type="button" className="btn btn-chip" aria-pressed={level === lvl} onClick={() => setLevel(lvl)}>
              {lvl}
            </button>
          ))}
        </div>
        <div className="field">
          <label htmlFor="log-search">Search logs</label>
          <input id="log-search" type="search" className="input" placeholder="Filter by logger or message..." value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>

        {dataMode === 'empty' || filtered.length === 0 ? (
          <StateNotice title="No log entries match" detail={query || level !== 'ALL' ? 'Adjust your severity filter or search query to see more entries.' : 'No log messages have been emitted yet.'} />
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
                <span className="mono-num">[{entry.logger}]</span>
                <span>{entry.message}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
