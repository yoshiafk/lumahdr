import { useApp } from '../AppContext';
import { StateNotice, Switch } from '../components/Controls';
import { MonitorBezelStage } from '../components/MonitorBezelStage';
import { formatComponentName, formatSignalSummary } from '../utils/format';
import { PauseIcon, PlayIcon, PowerIcon } from '../components/Icons';

export function ControlCenterPage() {
  const {
    dataMode, setDataMode, serverInfo, perf, leds, hardware, controlMode,
    activeColor, activeEffect, streamPaused, toggleStreamPaused,
    setComponentState, setSolidColor, playEffect,
    returnToAutoSource, setSourcePriority, setHdrMode,
  } = useApp();

  if (dataMode === 'loading') {
    return (
      <>
        <div className="page-header"><h1>Home</h1></div>
        <StateNotice tone="loading" title="Connecting..." detail="Loading lights and status." />
      </>
    );
  }
  if (dataMode === 'error') {
    return (
      <>
        <div className="page-header"><h1>Home</h1></div>
        <StateNotice tone="error" title="Could not load lights" detail="Check that LumaHDR is running." actionLabel="Retry" onAction={() => setDataMode('populated')} />
      </>
    );
  }
  if (dataMode === 'empty' || !serverInfo) {
    return (
      <>
        <div className="page-header"><h1>Home</h1></div>
        <StateNotice title="No lights set up yet" detail="Add an LED strip or connect a capture device to start." actionLabel="Open LED Strip" onAction={() => { window.location.hash = '#/hardware'; }} />
      </>
    );
  }

  const allOn = serverInfo.components.find((c) => c.name === 'ALL')?.enabled ?? true;
  const totalLeds = hardware.layout.top + hardware.layout.right + hardware.layout.bottom + hardware.layout.left;

  const modeLabel = !allOn
    ? 'Off'
    : streamPaused
      ? 'Paused'
      : controlMode === 'color'
        ? 'Color'
        : controlMode === 'effect'
          ? activeEffect
          : 'Sync';

  return (
    <>
      <h1 className="sr-only">Home</h1>

      {perf.undervoltage ? (
        <div className="banner banner-danger" role="alert">
          <span>Low power warning. Check your power supply.</span>
          <a href="#/logs" className="btn">Logs</a>
        </div>
      ) : null}

      <section className="ambient-stage" aria-label="Lighting stage">
        <MonitorBezelStage
          layout={hardware.layout}
          leds={leds}
          poweredOn={allOn && !streamPaused}
          modeLabel={modeLabel}
          signalLabel={formatSignalSummary(serverInfo.videomode, totalLeds)}
          showNumbers
        />

        <div className="console-dock">
          <div className="btn-row">
            <button
              type="button"
              className={`btn ${allOn ? 'btn-ok' : 'btn-primary'}`}
              aria-pressed={allOn}
              onClick={() => setComponentState('ALL', !allOn)}
            >
              <PowerIcon />
              <span>{allOn ? 'On' : 'Turn On'}</span>
            </button>
            <button type="button" className="btn btn-ghost" aria-pressed={streamPaused} onClick={toggleStreamPaused}>
              {streamPaused ? <PlayIcon /> : <PauseIcon />}
              <span>{streamPaused ? 'Resume' : 'Pause'}</span>
            </button>
          </div>

          <div className="mode-rail" role="group" aria-label="Mode">
            <button type="button" className="mode-rail-btn" aria-pressed={allOn && controlMode === 'auto'} onClick={returnToAutoSource}>
              Sync
            </button>
            <button type="button" className="mode-rail-btn" aria-pressed={allOn && controlMode === 'color'} onClick={() => setSolidColor(activeColor)}>
              Color
            </button>
            <button type="button" className="mode-rail-btn" aria-pressed={allOn && controlMode === 'effect'} onClick={() => playEffect(activeEffect)}>
              Effect
            </button>
            <button type="button" className="mode-rail-btn" aria-pressed={!allOn} onClick={() => setComponentState('ALL', false)}>
              Off
            </button>
          </div>
        </div>
      </section>

      <section aria-label="Live stats" className="grid-stats">
        <div className="stat-tile">
          <span className="stat-label">Capture</span>
          <span className="stat-value mono-num">{perf.grabberFps !== undefined ? `${perf.grabberFps.toFixed(0)} fps` : 'N/A'}</span>
        </div>
        <div className="stat-tile">
          <span className="stat-label">Output</span>
          <span className="stat-value mono-num">{perf.ledFps !== undefined ? `${perf.ledFps.toFixed(0)} fps` : 'N/A'}</span>
        </div>
        <div className="stat-tile">
          <span className="stat-label">CPU</span>
          <span className="stat-value mono-num">{perf.cpuUsage !== undefined ? `${perf.cpuUsage.toFixed(1)}%` : 'N/A'}</span>
        </div>
        <div className="stat-tile">
          <span className="stat-label">Temp</span>
          <span className="stat-value mono-num">{perf.temperatureC !== undefined ? `${perf.temperatureC}°C` : 'N/A'}</span>
        </div>
      </section>

      <div className="grid-2">
        <section className="card-open" aria-labelledby="sources-heading">
          <div className="card-header">
            <h2 id="sources-heading">Inputs</h2>
            <button type="button" className="btn btn-chip" aria-pressed={serverInfo.priorities_autoselect} onClick={returnToAutoSource}>
              Auto
            </button>
          </div>
          <div>
            {serverInfo.priorities.length === 0 ? (
              <p className="text-muted">No inputs found.</p>
            ) : (
              serverInfo.priorities.map((src) => (
                <div key={`${src.priority}-${src.owner}`} className="setting-row">
                  <div className="setting-meta">
                    <div className="btn-row">
                      <span>{src.owner}</span>
                      {src.visible ? <span className="badge badge-ok">Active</span> : null}
                    </div>
                  </div>
                  <button type="button" className="btn btn-ghost" aria-pressed={src.visible} onClick={() => setSourcePriority(src.priority)}>
                    {src.visible ? 'Selected' : 'Use'}
                  </button>
                </div>
              ))
            )}
            <div className="setting-row">
              <span>HDR</span>
              <Switch label="HDR" checked={serverInfo.videomodehdr === 1} onChange={setHdrMode} />
            </div>
          </div>
        </section>

        <section className="card-open" aria-labelledby="modules-heading">
          <div className="card-header">
            <h2 id="modules-heading">Controls</h2>
            <a href="#/hardware" className="btn btn-ghost">LED Strip</a>
          </div>
          <div>
            {serverInfo.components.map((comp) => (
              <div key={comp.name} className="setting-row">
                <span>{formatComponentName(comp.name)}</span>
                <Switch label={formatComponentName(comp.name)} checked={comp.enabled} onChange={(next) => setComponentState(comp.name, next)} />
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
