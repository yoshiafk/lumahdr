import { useApp } from '../AppContext';

export function ConnectionLostBanner() {
  const { connectionStatus, reconnectAttempt, retryConnection } = useApp();
  if (connectionStatus === 'connected' || connectionStatus === 'connecting') return null;

  return (
    <div className="banner banner-danger" role="alert" aria-live="polite">
      <span>
        {connectionStatus === 'reconnecting'
          ? `Reconnecting (attempt ${reconnectAttempt})...`
          : 'Disconnected. Start LumaHDR and retry.'}
      </span>
      <button type="button" className="btn btn-danger" onClick={retryConnection}>Retry</button>
    </div>
  );
}
