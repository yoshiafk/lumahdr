import { useState } from 'react';
import { useApp } from '../AppContext';
import { StateNotice, Switch } from '../components/Controls';

export function NetworkPage() {
  const { dataMode, setDataMode, network, saveNetwork, tokens, createToken, deleteToken, sendRawRpc } = useApp();
  const [draft, setDraft] = useState(network);
  const [tokenComment, setTokenComment] = useState('');
  const [rpcCommand, setRpcCommand] = useState('sysinfo');
  const [rpcSub, setRpcSub] = useState('');
  const [rpcPayload, setRpcPayload] = useState('');
  const [rpcOutput, setRpcOutput] = useState('');
  const [rpcError, setRpcError] = useState('');

  if (dataMode === 'loading') return (<><div className="page-header"><h1>Network</h1></div><StateNotice tone="loading" title="Loading..." detail="Reading ports and tokens." /></>);
  if (dataMode === 'error') return (<><div className="page-header"><h1>Network</h1></div><StateNotice tone="error" title="Could not load network settings" detail="Try again." actionLabel="Retry" onAction={() => setDataMode('populated')} /></>);

  const runRpc = async () => {
    setRpcError('');
    try {
      setRpcOutput(await sendRawRpc(rpcCommand, rpcSub, rpcPayload));
    } catch (err) {
      setRpcError(err instanceof Error ? err.message : 'Invalid JSON.');
    }
  };

  return (
    <>
      <div className="page-header">
        <h1>Network</h1>
        <button type="button" className="btn btn-primary" onClick={() => saveNetwork(draft)}>Save</button>
      </div>

      <div className="grid-2">
        <section className="card-open">
          <h2>Ports</h2>
          <div className="grid-2">
            {([
              ['webPort', 'Web UI'],
              ['jsonPort', 'JSON API'],
              ['flatbufPort', 'Flatbuffers'],
              ['protoPort', 'Protobuf'],
            ] as const).map(([key, label]) => (
              <div key={key} className="field">
                <label htmlFor={`net-${key}`}>{label}</label>
                <input id={`net-${key}`} type="number" className="input mono-num" value={draft[key]} onChange={(e) => setDraft({ ...draft, [key]: Number(e.target.value) || 0 })} />
              </div>
            ))}
          </div>
          <div className="setting-row">
            <span>Require password on LAN</span>
            <Switch label="Require password on LAN" checked={draft.localAdminAuth} onChange={(v) => setDraft({ ...draft, localAdminAuth: v })} />
          </div>
        </section>

        <section className="card-open">
          <h2>API Keys</h2>
          <div className="btn-row">
            <label htmlFor="token-comment" className="sr-only">Key name</label>
            <input id="token-comment" className="input" style={{ flex: '1 1 180px' }} placeholder="Home Assistant" value={tokenComment} onChange={(e) => setTokenComment(e.target.value)} />
            <button type="button" className="btn btn-primary" onClick={() => { createToken(tokenComment); setTokenComment(''); }}>Create</button>
          </div>
          {dataMode === 'empty' || tokens.length === 0 ? (
            <StateNotice title="No keys" detail="Create a key to connect external apps." />
          ) : (
            <div>
              {tokens.map((t) => (
                <div key={t.id} className="setting-row">
                  <div className="setting-meta">
                    <span>{t.comment}</span>
                    <span className="field-hint mono-num">{t.lastUse}</span>
                  </div>
                  <button type="button" className="btn btn-danger" onClick={() => deleteToken(t.id)}>Revoke</button>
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
            <button type="button" className="btn btn-primary" onClick={runRpc}>Send</button>
          </div>
          {rpcOutput ? <pre className="log-viewer" aria-live="polite" style={{ maxHeight: '220px', margin: 0 }}>{rpcOutput}</pre> : null}
        </div>
      </details>
    </>
  );
}
