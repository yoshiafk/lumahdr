import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { useApp } from '../AppContext';
import type { SettingsTab } from '../api/types';
import { Modal, StateNotice, Switch } from '../components/Controls';

export function SettingsPage({ initialTab }: { initialTab?: SettingsTab }) {
  const {
    dataMode, setDataMode, serverInfo, sysInfo,
    createInstance, toggleInstanceRunning, deleteInstance, exportBackup, importBackup,
    network, saveNetwork, tokens, refreshTokens, createToken, deleteToken,
    changePassword, sendRawRpc, notify,
  } = useApp();

  const [tab, setTab] = useState<SettingsTab>(initialTab ?? 'zones');
  const [newName, setNewName] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; name: string } | null>(null);

  const [netDraft, setNetDraft] = useState(network);
  const [tokenComment, setTokenComment] = useState('');
  const [newToken, setNewToken] = useState<string | null>(null);
  const [rpcCommand, setRpcCommand] = useState('sysinfo');
  const [rpcSub, setRpcSub] = useState('');
  const [rpcPayload, setRpcPayload] = useState('');
  const [rpcOutput, setRpcOutput] = useState('');
  const [rpcError, setRpcError] = useState('');

  const [oldPw, setOldPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwError, setPwError] = useState('');
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);

  useEffect(() => setNetDraft(network), [network]);

  useEffect(() => {
    if (tab === 'network') void refreshTokens();
  }, [tab, refreshTokens]);

  if (dataMode === 'loading') return (<><div className="page-header"><h1>Settings</h1></div><StateNotice tone="loading" title="Loading..." detail="Reading settings." /></>);
  if (dataMode === 'error') return (<><div className="page-header"><h1>Settings</h1></div><StateNotice tone="error" title="Could not load settings" detail="Try again." actionLabel="Retry" onAction={() => setDataMode('populated')} /></>);

  const instances = serverInfo?.instance ?? [];
  const validName = newName.trim().length >= 3;
  const canChangePw = oldPw.length >= 8 && newPw.length >= 8;

  const onFileImport = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    file.text().then((txt) => void importBackup(txt));
    e.target.value = '';
  };

  const handleCreateToken = async () => {
    const tok = await createToken(tokenComment);
    setTokenComment('');
    if (tok) setNewToken(tok);
  };

  const runRpc = async () => {
    setRpcError('');
    try {
      setRpcOutput(await sendRawRpc(rpcCommand, rpcSub, rpcPayload));
    } catch (err) {
      setRpcError(err instanceof Error ? err.message : 'Invalid JSON.');
    }
  };

  const submitPw = async (e: FormEvent) => {
    e.preventDefault();
    if (!canChangePw) {
      setPwError('Minimum 8 characters.');
      return;
    }
    setSavingPw(true);
    setPwError('');
    try {
      const res = await changePassword(oldPw, newPw);
      if (res.ok) {
        setOldPw('');
        setNewPw('');
      } else {
        setPwError(res.error || 'Could not update password.');
      }
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <>
      <div className="page-header">
        <h1>Settings</h1>
        <div className="tabs-rail" role="tablist" aria-label="Settings sections">
          <button type="button" role="tab" className="mode-rail-btn" aria-selected={tab === 'zones'} onClick={() => setTab('zones')}>
            Zones &amp; Backup
          </button>
          <button type="button" role="tab" className="mode-rail-btn" aria-selected={tab === 'network'} onClick={() => setTab('network')}>
            Network &amp; API
          </button>
          <button type="button" role="tab" className="mode-rail-btn" aria-selected={tab === 'system'} onClick={() => setTab('system')}>
            System &amp; Security
          </button>
        </div>
      </div>

      {tab === 'zones' ? (
        <div className="grid-2" role="tabpanel" aria-label="Zones and backup">
          <section className="tonal-panel">
            <h2>Zones</h2>
            {instances.length === 0 ? (
              <StateNotice title="No zones" detail="Add a zone below." />
            ) : (
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr><th>Name</th><th>State</th><th>Actions</th></tr>
                  </thead>
                  <tbody>
                    {instances.map((inst) => (
                      <tr key={inst.instance}>
                        <td>{inst.friendly_name}</td>
                        <td>
                          <span className={`badge ${inst.running ? 'badge-ok' : 'badge-neutral'}`}>{inst.running ? 'On' : 'Off'}</span>
                        </td>
                        <td>
                          <div className="btn-row">
                            <button type="button" className="btn btn-chip" onClick={() => toggleInstanceRunning(inst.instance, !inst.running)}>
                              {inst.running ? 'Stop' : 'Start'}
                            </button>
                            {inst.instance !== 0 ? (
                              <button type="button" className="btn btn-danger" onClick={() => setDeleteTarget({ id: inst.instance, name: inst.friendly_name })}>
                                Delete
                              </button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="field">
              <label htmlFor="new-instance-name">Add zone</label>
              <div className="btn-row">
                <input id="new-instance-name" className="input" style={{ flex: '1 1 160px' }} placeholder="Bedroom Strip" value={newName} onChange={(e) => setNewName(e.target.value)} />
                <button type="button" className="btn btn-primary" disabled={!validName} onClick={() => { createInstance(newName); setNewName(''); }}>
                  Add
                </button>
              </div>
            </div>
          </section>

          <section className="tonal-panel">
            <h2>Backup &amp; Restore</h2>
            <p className="field-hint">Export your full config JSON before making major layout or driver changes.</p>
            <div>
              <button type="button" className="btn btn-primary" onClick={exportBackup}>Export Backup JSON</button>
            </div>
            <div className="field">
              <label htmlFor="backup-file-input">Import Backup JSON</label>
              <input id="backup-file-input" type="file" accept=".json,application/json" className="input" onChange={onFileImport} />
            </div>
          </section>
        </div>
      ) : null}

      {tab === 'network' ? (
        <div role="tabpanel" aria-label="Network and API" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
          <div className="grid-2">
            <section className="tonal-panel">
              <div className="card-header">
                <h2>Ports</h2>
                <button type="button" className="btn btn-primary" onClick={() => void saveNetwork(netDraft)}>Save</button>
              </div>
              <div className="grid-2">
                {([
                  ['webPort', 'Web UI'],
                  ['jsonPort', 'JSON API'],
                  ['flatbufPort', 'Flatbuffers'],
                  ['protoPort', 'Protobuf'],
                ] as const).map(([key, label]) => (
                  <div key={key} className="field">
                    <label htmlFor={`net-${key}`}>{label}</label>
                    <input id={`net-${key}`} type="number" className="input mono-num" value={netDraft[key]} onChange={(e) => setNetDraft({ ...netDraft, [key]: Number(e.target.value) || 0 })} />
                  </div>
                ))}
              </div>
              <div className="setting-row">
                <span>Require password on LAN</span>
                <Switch label="Require password on LAN" checked={netDraft.localAdminAuth} onChange={(v) => setNetDraft({ ...netDraft, localAdminAuth: v })} />
              </div>
            </section>

            <section className="tonal-panel">
              <h2>API Keys</h2>
              <div className="btn-row">
                <label htmlFor="token-comment" className="sr-only">Key name</label>
                <input id="token-comment" className="input" style={{ flex: '1 1 160px' }} placeholder="Home Assistant" value={tokenComment} onChange={(e) => setTokenComment(e.target.value)} />
                <button type="button" className="btn btn-primary" onClick={() => void handleCreateToken()}>Create</button>
              </div>
              {newToken ? (
                <div className="banner banner-warn" role="status">
                  <div className="setting-meta">
                    <span>Copy this key now (shown once):</span>
                    <code className="mono-num" style={{ wordBreak: 'break-all' }}>{newToken}</code>
                  </div>
                  <button
                    type="button"
                    className="btn btn-chip"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(newToken);
                        notify('Key copied.', 'ok');
                      } catch {
                        notify('Copy blocked.', 'danger');
                      }
                    }}
                  >
                    Copy
                  </button>
                </div>
              ) : null}
              {tokens.length === 0 ? (
                <p className="field-hint">No API keys created.</p>
              ) : (
                <div>
                  {tokens.map((t) => (
                    <div key={t.id} className="setting-row">
                      <div className="setting-meta">
                        <span>{t.comment}</span>
                        <span className="field-hint mono-num">{t.lastUse}</span>
                      </div>
                      <button type="button" className="btn btn-danger" onClick={() => void deleteToken(t.id)}>Revoke</button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <details className="disclosure">
            <summary>API Console</summary>
            <div className="disclosure-body">
              <div className="grid-2">
                <div className="field">
                  <label htmlFor="rpc-command">Command</label>
                  <input id="rpc-command" className="input mono-num" value={rpcCommand} onChange={(e) => setRpcCommand(e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="rpc-sub">Subcommand</label>
                  <input id="rpc-sub" className="input mono-num" value={rpcSub} onChange={(e) => setRpcSub(e.target.value)} />
                </div>
              </div>
              <div className="field">
                <label htmlFor="rpc-payload">Payload (JSON)</label>
                <textarea id="rpc-payload" className="textarea" placeholder='{"priority": 50}' value={rpcPayload} onChange={(e) => setRpcPayload(e.target.value)} />
                {rpcError ? <span className="field-error">{rpcError}</span> : null}
              </div>
              <div>
                <button type="button" className="btn btn-primary" onClick={() => void runRpc()}>Send</button>
              </div>
              {rpcOutput ? <pre className="log-viewer" aria-live="polite" style={{ maxHeight: '220px', margin: 0 }}>{rpcOutput}</pre> : null}
            </div>
          </details>
        </div>
      ) : null}

      {tab === 'system' ? (
        <div className="grid-2" role="tabpanel" aria-label="System and security">
          <section className="tonal-panel">
            <h2>About</h2>
            <div>
              <div className="setting-row"><span className="text-muted">Version</span><span className="mono-num">{sysInfo?.hyperhdr.version ?? 'Unknown'}</span></div>
              <div className="setting-row"><span className="text-muted">Host</span><span className="mono-num">{sysInfo?.system.hostName ?? 'Unknown'}</span></div>
              <div className="setting-row"><span className="text-muted">OS</span><span>{sysInfo?.system.prettyName ?? 'Unknown'}</span></div>
              <div className="setting-row"><span className="text-muted">Source</span><a href="https://github.com/awawa-dev/HyperHDR" target="_blank" rel="noreferrer">HyperHDR (MIT)</a></div>
            </div>
          </section>

          <section className="tonal-panel">
            <h2>Change Password</h2>
            <form onSubmit={(e) => void submitPw(e)} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              <div className="field">
                <label htmlFor="old-pw">Current password</label>
                <input id="old-pw" type="password" className="input" autoComplete="current-password" value={oldPw} onChange={(e) => setOldPw(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="new-pw">New password (8+ characters)</label>
                <input id="new-pw" type="password" className="input" autoComplete="new-password" value={newPw} onChange={(e) => setNewPw(e.target.value)} />
              </div>
              {pwError ? <span className="field-error">{pwError}</span> : null}
              <div>
                <button type="submit" className="btn btn-primary" disabled={!canChangePw || savingPw}>
                  {savingPw ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </section>
        </div>
      ) : null}

      <Modal
        open={deleteTarget !== null}
        title="Delete zone?"
        onClose={() => setDeleteTarget(null)}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setDeleteTarget(null)}>Cancel</button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                if (deleteTarget) deleteInstance(deleteTarget.id);
                setDeleteTarget(null);
              }}
            >
              Delete
            </button>
          </>
        }
      >
        <p>Remove <strong>{deleteTarget?.name}</strong> and its layout?</p>
      </Modal>
    </>
  );
}
