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
  const [rpcOutput, setRpcOutput] = useState('Run a command to inspect the JSON-RPC reply.');
  const [rpcError, setRpcError] = useState('');

  if (dataMode === 'loading') return (<><div className="page-header"><h1>Network &amp; API</h1></div><StateNotice tone="loading" title="Loading network services" detail="Reading listening ports and authorization tokens." /></>);
  if (dataMode === 'error') return (<><div className="page-header"><h1>Network &amp; API</h1></div><StateNotice tone="error" title="Could not read network settings" detail="Check WebSocket authorization permissions and try again." actionLabel="Retry" onAction={() => setDataMode('populated')} /></>);

  const runRpc = async () => {
    setRpcError('');
    try {
      const reply = await sendRawRpc(rpcCommand, rpcSub, rpcPayload);
      setRpcOutput(reply);
    } catch (err) {
      setRpcError(err instanceof Error ? err.message : 'Invalid JSON payload.');
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <div className="btn-row">
            <h1>Network &amp; API</h1>
            <span className="badge badge-warn">Global</span>
          </div>
          <p className="page-subtitle">Configure service ports, API tokens, and send raw JSON-RPC requests.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => saveNetwork(draft)}>Save Ports</button>
      </div>

      <div className="grid-2">
        <section className="card">
          <h2>Service Ports</h2>
          <div className="grid-2">
            {([
              ['webPort', 'Web UI HTTP port'],
              ['jsonPort', 'JSON-RPC TCP port'],
              ['flatbufPort', 'Flatbuffers port'],
              ['protoPort', 'Protocol buffers port'],
            ] as const).map(([key, label]) => (
              <div key={key} className="field">
                <label htmlFor={`net-${key}`}>{label}</label>
                <input id={`net-${key}`} type="number" className="input mono-num" value={draft[key]} onChange={(e) => setDraft({ ...draft, [key]: Number(e.target.value) || 0 })} />
              </div>
            ))}
          </div>
          <div className="setting-row">
            <div className="setting-meta">
              <strong>Require local admin auth</strong>
              <span className="field-hint">Prompt for password even when connecting from LAN.</span>
            </div>
            <Switch label="Require local admin authentication" checked={draft.localAdminAuth} onChange={(v) => setDraft({ ...draft, localAdminAuth: v })} />
          </div>
        </section>

        <section className="card">
          <h2>API Tokens</h2>
          <div className="btn-row">
            <label htmlFor="token-comment" className="sr-only">Token description</label>
            <input id="token-comment" className="input" style={{ flex: '1 1 180px' }} placeholder="e.g. Home Assistant" value={tokenComment} onChange={(e) => setTokenComment(e.target.value)} />
            <button type="button" className="btn btn-primary" onClick={() => { createToken(tokenComment); setTokenComment(''); }}>Create Token</button>
          </div>
          {dataMode === 'empty' || tokens.length === 0 ? (
            <StateNotice title="No API tokens issued" detail="Create a token above to let external tools control LumaHDR without a session password." />
          ) : (
            <div>
              {tokens.map((t) => (
                <div key={t.id} className="setting-row">
                  <div className="setting-meta">
                    <strong>{t.comment}</strong>
                    <span className="field-hint mono-num">Last used: {t.lastUse}</span>
                  </div>
                  <button type="button" className="btn btn-danger" onClick={() => deleteToken(t.id)}>Revoke</button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="card">
        <h2>JSON-RPC Console</h2>
        <div className="grid-2">
          <div className="field">
            <label htmlFor="rpc-command">Command</label>
            <input id="rpc-command" className="input mono-num" value={rpcCommand} onChange={(e) => setRpcCommand(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="rpc-sub">Subcommand (optional)</label>
            <input id="rpc-sub" className="input mono-num" value={rpcSub} onChange={(e) => setRpcSub(e.target.value)} />
          </div>
        </div>
        <div className="field">
          <label htmlFor="rpc-payload">Extra JSON fields (optional)</label>
          <textarea id="rpc-payload" className="textarea" placeholder='{"priority": 50}' value={rpcPayload} onChange={(e) => setRpcPayload(e.target.value)} />
          {rpcError ? <span className="field-error">{rpcError}</span> : null}
        </div>
        <div className="btn-row">
          <button type="button" className="btn btn-primary" onClick={runRpc}>Send Request</button>
        </div>
        <pre className="log-viewer" aria-live="polite" style={{ maxHeight: '220px', margin: 0 }}>{rpcOutput}</pre>
      </section>
    </>
  );
}
