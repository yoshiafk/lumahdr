import { useApp } from '../AppContext';
import { StateNotice } from '../components/Controls';

export function CalibrationPage() {
  const { dataMode, setDataMode, luts, installLut, runCalibration } = useApp();

  if (dataMode === 'loading') return (<><div className="page-header"><h1>Color &amp; LUT</h1></div><StateNotice tone="loading" title="Loading LUT catalog" detail="Checking installed HDR tone-mapping tables on disk." /></>);
  if (dataMode === 'error') return (<><div className="page-header"><h1>Color &amp; LUT</h1></div><StateNotice tone="error" title="Could not check LUT status" detail="Failed to inspect the local LUT directory." actionLabel="Retry" onAction={() => setDataMode('populated')} /></>);

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Color &amp; LUT</h1>
          <p className="page-subtitle">Manage HDR-to-SDR lookup tables and verify reference test patterns.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={runCalibration}>Run Calibration Check</button>
      </div>

      {dataMode === 'empty' || luts.length === 0 ? (
        <StateNotice title="No LUT packages found" detail="Download an HDR tone-mapping LUT package to improve dark-room color accuracy on HDR10 inputs." />
      ) : (
        <div className="grid-3">
          {luts.map((lut) => (
            <article key={lut.id} className="card">
              <div className="card-header">
                <h2>{lut.name}</h2>
                <span className={`badge ${lut.installed ? 'badge-ok' : 'badge-neutral'}`}>{lut.installed ? 'Installed' : 'Available'}</span>
              </div>
              <p className="text-muted">{lut.description}</p>
              <div className="card-header">
                <span className="field-hint mono-num">{lut.sizeLabel}</span>
                <button type="button" className={`btn ${lut.installed ? '' : 'btn-primary'}`} disabled={lut.installed} onClick={() => installLut(lut.id)}>
                  {lut.installed ? 'Active' : 'Install LUT'}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <section className="card">
        <h2>Reference Pattern</h2>
        <p className="field-hint">Display this reference target on the captured HDMI input when calibrating white balance and gamma.</p>
        <img
          src="./img/lut/sample.png"
          alt="HDR LUT reference calibration color pattern"
          width={640}
          height={360}
          style={{ width: '100%', maxWidth: '480px', height: 'auto', borderRadius: 'var(--radius-control)', border: '1px solid var(--border-subtle)' }}
        />
      </section>
    </>
  );
}
