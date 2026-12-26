import { useState } from 'react';
import { useApp } from '../AppContext';
import { StateNotice } from '../components/Controls';

const SWATCHES = ['#F59E0B', '#EF4444', '#EC4899', '#8B5CF6', '#2563EB', '#06B6D4', '#10B981', '#F8FAFC'];

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const num = Number.parseInt(clean.length === 6 ? clean : '3B82F6', 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function rgbToHex(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('')}`;
}

export function EffectsPage() {
  const { dataMode, setDataMode, serverInfo, activeColor, activeEffect, controlMode, setSolidColor, playEffect, returnToAutoSource } = useApp();
  const [hex, setHex] = useState(rgbToHex(activeColor.r, activeColor.g, activeColor.b));
  const [duration, setDuration] = useState(0);
  const [search, setSearch] = useState('');

  if (dataMode === 'loading') return (<><div className="page-header"><h1>Color</h1></div><StateNotice tone="loading" title="Loading..." detail="Getting effects list." /></>);
  if (dataMode === 'error') return (<><div className="page-header"><h1>Color</h1></div><StateNotice tone="error" title="Could not load effects" detail="Try again." actionLabel="Retry" onAction={() => setDataMode('populated')} /></>);

  const effects = (serverInfo?.effects ?? []).filter((e) => e.name.toLowerCase().includes(search.trim().toLowerCase()));
  const rgb = hexToRgb(hex);

  return (
    <>
      <div className="page-header">
        <h1>Color</h1>
        <button type="button" className="btn btn-ghost" onClick={returnToAutoSource}>Back to Sync</button>
      </div>

      <div className="grid-2">
        <section className="card-open" aria-labelledby="solid-color-heading">
          <h2 id="solid-color-heading">Solid</h2>
          <div style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <div className="field">
              <label htmlFor="color-picker-native">Color</label>
              <input id="color-picker-native" type="color" className="input-color" value={hex} onChange={(e) => setHex(e.target.value)} />
            </div>
            <div className="field" style={{ flex: '1 1 120px' }}>
              <label htmlFor="color-hex-input">Hex</label>
              <input id="color-hex-input" type="text" className="input mono-num" value={hex} onChange={(e) => setHex(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="override-duration">Timer (s)</label>
              <div className="stepper">
                <button type="button" className="btn btn-icon" aria-label="Decrease timer" onClick={() => setDuration((d) => Math.max(0, d - 5))}>-</button>
                <input id="override-duration" type="number" min={0} step={5} className="input mono-num" value={duration} onChange={(e) => setDuration(Math.max(0, Number(e.target.value) || 0))} />
                <button type="button" className="btn btn-icon" aria-label="Increase timer" onClick={() => setDuration((d) => d + 5)}>+</button>
              </div>
            </div>
          </div>

          <div className="swatch-grid" role="group" aria-label="Presets">
            {SWATCHES.map((s) => (
              <button
                key={s}
                type="button"
                className="swatch-btn"
                aria-label={`Color ${s}`}
                style={{ backgroundColor: s }}
                onClick={() => {
                  setHex(s);
                  setSolidColor(hexToRgb(s), duration);
                }}
              />
            ))}
          </div>

          <div className="btn-row">
            <button type="button" className="btn btn-primary" onClick={() => setSolidColor(rgb, duration)}>Apply</button>
          </div>
        </section>

        <section className="card-open" aria-labelledby="effects-list-heading">
          <h2 id="effects-list-heading">Effects</h2>
          <div className="field">
            <label htmlFor="effect-search" className="sr-only">Search effects</label>
            <input id="effect-search" type="search" className="input" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>

          {dataMode === 'empty' || effects.length === 0 ? (
            <StateNotice title="No effects" detail={search ? `Nothing matches "${search}".` : 'No effects installed.'} actionLabel={search ? 'Clear' : undefined} onAction={search ? () => setSearch('') : undefined} />
          ) : (
            <div className="effect-grid">
              {effects.map((eff) => {
                const isRunning = controlMode === 'effect' && activeEffect === eff.name;
                return (
                  <div key={eff.name} className={`effect-card ${isRunning ? 'is-active' : ''}`}>
                    <span style={{ fontWeight: isRunning ? 600 : 500, overflow: 'hidden', textOverflow: 'ellipsis' }}>{eff.name}</span>
                    <button type="button" className={`btn ${isRunning ? 'btn-danger' : 'btn-primary'}`} onClick={() => (isRunning ? returnToAutoSource() : playEffect(eff.name, duration))}>
                      {isRunning ? 'Stop' : 'Play'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
