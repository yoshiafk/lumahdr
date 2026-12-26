import { useApp } from '../AppContext';
import { StateNotice } from '../components/Controls';

export function CalibrationPage() {
  const { dataMode, setDataMode, luts, installLut, runCalibration } = useApp();

  if (dataMode === 'loading') return (<><div className="page-header"><h1>HDR / LUT</h1></div><StateNotice tone="loading" title="Loading..." detail="Checking installed color tables." /></>);
  if (dataMode === 'error') return (<><div className="page-header"><h1>HDR / LUT</h1></div><StateNotice tone="error" title="Could not load LUTs" detail="Try again." actionLabel="Retry" onAction={() => setDataMode('populated')} /></>);

  return (
    <>
      <div className="page-header">
        <h1>HDR / LUT</h1>
        <button type="button" className="btn btn-primary" onClick={runCalibration}>Calibrate</button>
      </div>

      {dataMode === 'empty' || luts.length === 0 ? (
        <StateNotice title="No LUT files" detail="Download a color table for HDR inputs." />
      ) : (
        <div className="grid-3">
          {luts.map((lut) => (
            <article key={lut.id} className="card">
              <div className="card-header">
                <h2>{lut.name}</h2>
                {lut.installed ? <span className="badge badge-ok">Active</span> : null}
              </div>
              <p className="text-muted" style={{ fontSize: '0.875rem' }}>{lut.description}</p>
              <div className="card-header">
                <span className="field-hint mono-num">{lut.sizeLabel}</span>
                <button type="button" className={`btn ${lut.installed ? 'btn-ghost' : 'btn-primary'}`} disabled={lut.installed} onClick={() => installLut(lut.id)}>
                  {lut.installed ? 'Installed' : 'Install'}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <section className="card-open">
        <h2>Test Pattern</h2>
        <img
          src="./img/lut/sample.png"
          alt="HDR calibration pattern"
          width={640}
          height={360}
          style={{ width: '100%', maxWidth: '460px', height: 'auto', borderRadius: 'var(--radius-control)' }}
        />
      </section>
    </>
  );
}
