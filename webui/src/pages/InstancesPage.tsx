import { useState, type ChangeEvent } from 'react';
import { useApp } from '../AppContext';
import { Modal, StateNotice } from '../components/Controls';

export function InstancesPage() {
  const { dataMode, setDataMode, serverInfo, createInstance, toggleInstanceRunning, deleteInstance, exportBackup, importBackup } = useApp();
  const [newName, setNewName] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; name: string } | null>(null);

  if (dataMode === 'loading') return (<><div className="page-header"><h1>Devices</h1></div><StateNotice tone="loading" title="Loading..." detail="Reading devices." /></>);
  if (dataMode === 'error') return (<><div className="page-header"><h1>Devices</h1></div><StateNotice tone="error" title="Could not load devices" detail="Try again." actionLabel="Retry" onAction={() => setDataMode('populated')} /></>);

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
        <h1>Devices</h1>
      </div>

      <div className="grid-2">
        <section className="card-open">
          <h2>Zones</h2>
          {dataMode === 'empty' || instances.length === 0 ? (
            <StateNotice title="No devices" detail="Add a zone below." />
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
                          <button type="button" className="btn btn-ghost" onClick={() => toggleInstanceRunning(inst.instance, !inst.running)}>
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

          <div className="field" style={{ marginTop: 'var(--space-3)' }}>
            <label htmlFor="new-instance-name">Add zone</label>
            <div className="btn-row">
              <input id="new-instance-name" className="input" style={{ flex: '1 1 180px' }} placeholder="Bedroom Strip" value={newName} onChange={(e) => setNewName(e.target.value)} />
              <button type="button" className="btn btn-primary" disabled={!validName} onClick={() => { createInstance(newName); setNewName(''); }}>
                Add
              </button>
            </div>
          </div>
        </section>

        <section className="card-open">
          <h2>Backup</h2>
          <div className="field">
            <label htmlFor="backup-file-input">Import JSON</label>
            <input id="backup-file-input" type="file" accept=".json,application/json" className="input" onChange={onFileImport} />
          </div>
          <div>
            <button type="button" className="btn btn-primary" onClick={exportBackup}>Export JSON</button>
          </div>
        </section>
      </div>

      <Modal
        open={deleteTarget !== null}
        title="Delete device?"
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
