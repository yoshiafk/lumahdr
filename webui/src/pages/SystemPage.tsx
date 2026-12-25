import { useState, type FormEvent } from 'react';
import { useApp } from '../AppContext';
import { StateNotice } from '../components/Controls';

export function SystemPage() {
  const { dataMode, setDataMode, sysInfo, setShowLoginPreview, notify } = useApp();
  const [oldPw, setOldPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwMsg, setPwMsg] = useState('');

  if (dataMode === 'loading') return (<><div className="page-header"><h1>System &amp; Updates</h1></div><StateNotice tone="loading" title="Loading system info" detail="Reading host architecture and build metadata." /></>);
  if (dataMode === 'error') return (<><div className="page-header"><h1>System &amp; Updates</h1></div><StateNotice tone="error" title="Could not read system metadata" detail="The sysinfo command failed." actionLabel="Retry" onAction={() => setDataMode('populated')} /></>);

  const canChange = oldPw.length >= 8 && newPw.length >= 8;

  const submitPw = (e: FormEvent) => {
    e.preventDefault();
    if (!canChange) {
      setPwMsg('Both current and new passwords must be at least 8 characters.');
      return;
    }
    setPwMsg('');
    setOldPw('');
    setNewPw('');
    notify('Password updated (simulated in demo mode).', 'ok');
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>System &amp; Updates</h1>
          <p className="page-subtitle">Host environment details, administrator password, and open-source attribution.</p>
        </div>
        <button type="button" className="btn" onClick={() => setShowLoginPreview(true)}>Preview Login Screen</button>
      </div>

      <div className="grid-2">
        <section className="card">
          <h2>Environment</h2>
          <div className="setting-row"><span className="text-muted">Engine Version</span><strong className="mono-num">{sysInfo?.hyperhdr.version ?? 'Unknown'}</strong></div>
          <div className="setting-row"><span className="text-muted">Host Name</span><strong className="mono-num">{sysInfo?.system.hostName ?? 'Unknown'}</strong></div>
          <div className="setting-row"><span className="text-muted">Architecture</span><strong className="mono-num">{sysInfo?.system.architecture ?? 'Unknown'}</strong></div>
          <div className="setting-row"><span className="text-muted">OS</span><strong>{sysInfo?.system.prettyName ?? 'Unknown'}</strong></div>
        </section>

        <section className="card">
          <h2>Change Password</h2>
          <form onSubmit={submitPw} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <div className="field">
              <label htmlFor="old-pw">Current password</label>
              <input id="old-pw" type="password" className="input" autoComplete="current-password" value={oldPw} onChange={(e) => setOldPw(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="new-pw">New password (minimum 8 characters)</label>
              <input id="new-pw" type="password" className="input" autoComplete="new-password" value={newPw} onChange={(e) => setNewPw(e.target.value)} />
            </div>
            {pwMsg ? <span className="field-error">{pwMsg}</span> : null}
            <div>
              <button type="submit" className="btn btn-primary" disabled={!canChange}>Update Password</button>
            </div>
          </form>
        </section>
      </div>

      <section className="card">
        <h2>About LumaHDR</h2>
        <p className="text-muted">
          LumaHDR is a native-from-source ambient lighting engine and redesigned control interface forked from{' '}
          <a href="https://github.com/awawa-dev/HyperHDR" target="_blank" rel="noreferrer">HyperHDR by awawa-dev</a>.
        </p>
        <p className="field-hint">Distributed under the MIT License. Original HyperHDR copyright notice is preserved in <code>LICENSE</code>.</p>
      </section>
    </>
  );
}
