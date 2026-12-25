import { useApp } from '../AppContext';

export function ConnectionLostBanner() {
  const { connectionStatus, reconnectAttempt, retryConnection } = useApp();
  if (connectionStatus === 'connected' || connectionStatus === 'connecting') return null;

  return (
    <div className="banner banner-danger" role="alert" aria-live="polite">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
        <strong>Connection to LumaHDR service lost</strong>
        <span className="mono-num">
          {connectionStatus === 'reconnecting'
            ? `Reconnect attempt ${reconnectAttempt} in progress.`
            : 'Service is unreachable. Check that the LumaHDR daemon is running on this host.'}
        </span>
      </div>
      <button type="button" className="btn btn-danger" onClick={retryConnection}>Retry now</button>
    </div>
  );
}
