import { useState, type ChangeEvent } from 'react';
import { useApp } from '../AppContext';
import { Modal, StateNotice } from '../components/Controls';

export function InstancesPage() {
  const { dataMode, setDataMode, serverInfo, createInstance, toggleInstanceRunning, deleteInstance, exportBackup, importBackup } = useApp();
  const [newName, setNewName] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; name: string } | null>(null);

  if (dataMode === 'loading') return (<><div className="page-header"><h1>Instances &amp; Backup</h1></div><StateNotice tone="loading" title="Loading instances" detail="Reading multi-instance definitions from the database." /></>);
  if (dataMode === 'error') return (<><div className="page-header"><h1>Instances &amp; Backup</h1></div><StateNotice tone="error" title="Could not load instances" detail="Database query failed while reading instance list." actionLabel="Retry" onAction={() => setDataMode('populated')} /></>);

  const instances = serverInfo?.instance ?? [];
  const validName = newName.trim().length >= 3;

  const onFileImport = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    file.text().then((txt) => importBackup(txt));
    e.target.value = '';
  };

  return (
    <>
      <div className="page-header">
        <div>
          <div className="btn-row">
            <h1>Instances &amp; Backup</h1>
            <span className="badge badge-warn">Global</span>
          </div>
          <p className="page-subtitle">Manage multiple independent LED outputs and back up configuration JSON.</p>
        </div>
      </div>

      <div className="grid-2">
        <section className="card">
          <h2>LED Instances</h2>
          {dataMode === 'empty' || instances.length === 0 ? (
            <StateNotice title="No LED instances" detail="Create your first LED instance below to start mapping lights." />
          ) : (
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr><th>Name</th><th>Status</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {instances.map((inst) => (
                    <tr key={inst.instance}>
                      <td><strong>{inst.friendly_name}</strong></td>
                      <td>
                        <span className={`badge ${inst.running ? 'badge-ok' : 'badge-neutral'}`}>{inst.running ? 'Running' : 'Stopped'}</span>
                      </td>
                      <td>
                        <div className="btn-row">
                          <button type="button" className="btn" onClick={() => toggleInstanceRunning(inst.instance, !inst.running)}>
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

          <div className="field" style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 'var(--space-4)' }}>
            <label htmlFor="new-instance-name">New instance name</label>
            <div className="btn-row">
              <input id="new-instance-name" className="input" style={{ flex: '1 1 200px' }} placeholder="e.g. Bedroom Strip" value={newName} onChange={(e) => setNewName(e.target.value)} />
              <button type="button" className="btn btn-primary" disabled={!validName} onClick={() => { createInstance(newName); setNewName(''); }}>
                Create Instance
              </button>
            </div>
            <span className="field-hint">Enter at least 3 characters to enable creation.</span>
          </div>
        </section>

        <section className="card">
          <h2>Configuration Backup</h2>
          <p className="text-muted">Export your current LumaHDR settings as a portable JSON file, or restore a previous backup.</p>
          <div className="field">
            <label htmlFor="backup-file-input">Import backup JSON</label>
            <input id="backup-file-input" type="file" accept=".json,application/json" className="input" onChange={onFileImport} />
          </div>
          <div className="btn-row">
            <button type="button" className="btn btn-primary" onClick={exportBackup}>Export Backup JSON</button>
          </div>
        </section>
      </div>

      <Modal
        open={deleteTarget !== null}
        title="Delete LED instance?"
        onClose={() => setDeleteTarget(null)}
        footer={
          <>
            <button type="button" className="btn" onClick={() => setDeleteTarget(null)}>Cancel</button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                if (deleteTarget) deleteInstance(deleteTarget.id);
                setDeleteTarget(null);
              }}
            >
              Confirm Delete
            </button>
          </>
        }
      >
        <p>This will permanently remove <strong>{deleteTarget?.name}</strong> and its LED layout configuration.</p>
      </Modal>
    </>
  );
}
