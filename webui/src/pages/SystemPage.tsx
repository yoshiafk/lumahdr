import { useState, type FormEvent } from 'react';
import { useApp } from '../AppContext';
import { StateNotice } from '../components/Controls';

export function SystemPage() {
  const { dataMode, setDataMode, sysInfo, setShowLoginPreview, notify } = useApp();
  const [oldPw, setOldPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwMsg, setPwMsg] = useState('');

  if (dataMode === 'loading') return (<><div className="page-header"><h1>System</h1></div><StateNotice tone="loading" title="Loading..." detail="Reading system info." /></>);
  if (dataMode === 'error') return (<><div className="page-header"><h1>System</h1></div><StateNotice tone="error" title="Could not load info" detail="Try again." actionLabel="Retry" onAction={() => setDataMode('populated')} /></>);

  const canChange = oldPw.length >= 8 && newPw.length >= 8;

  const submitPw = (e: FormEvent) => {
    e.preventDefault();
    if (!canChange) {
      setPwMsg('Minimum 8 characters.');
      return;
    }
    setPwMsg('');
    setOldPw('');
    setNewPw('');
    notify('Password updated.', 'ok');
  };

  return (
    <>
      <div className="page-header">
        <h1>System</h1>
        <button type="button" className="btn btn-ghost" onClick={() => setShowLoginPreview(true)}>Preview Login</button>
      </div>

      <div className="grid-2">
        <section className="card-open">
          <h2>About</h2>
          <div>
            <div className="setting-row"><span className="text-muted">Version</span><span className="mono-num">{sysInfo?.hyperhdr.version ?? 'Unknown'}</span></div>
            <div className="setting-row"><span className="text-muted">Host</span><span className="mono-num">{sysInfo?.system.hostName ?? 'Unknown'}</span></div>
            <div className="setting-row"><span className="text-muted">OS</span><span>{sysInfo?.system.prettyName ?? 'Unknown'}</span></div>
            <div className="setting-row"><span className="text-muted">Source</span><a href="https://github.com/awawa-dev/HyperHDR" target="_blank" rel="noreferrer">HyperHDR (MIT)</a></div>
          </div>
        </section>

        <section className="card-open">
          <h2>Password</h2>
          <form onSubmit={submitPw} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <div className="field">
              <label htmlFor="old-pw">Current</label>
              <input id="old-pw" type="password" className="input" autoComplete="current-password" value={oldPw} onChange={(e) => setOldPw(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="new-pw">New (8+ characters)</label>
              <input id="new-pw" type="password" className="input" autoComplete="new-password" value={newPw} onChange={(e) => setNewPw(e.target.value)} />
            </div>
            {pwMsg ? <span className="field-error">{pwMsg}</span> : null}
            <div>
              <button type="submit" className="btn btn-primary" disabled={!canChange}>Save</button>
            </div>
          </form>
        </section>
      </div>
    </>
  );
}
