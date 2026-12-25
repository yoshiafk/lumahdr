import { useState, type FormEvent } from 'react';
import { BrandIcon, LockIcon } from './Icons';

export function LoginView({ onSubmit, onCancel }: { onSubmit: (password: string) => void; onCancel?: () => void }) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState(false);
  const isValid = password.length >= 8;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (isValid) onSubmit(password);
  };

  return (
    <main id="main-content" className="main-area" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100dvh' }}>
      <div className="card" style={{ width: '100%', maxWidth: '420px' }}>
        <div className="card-title-row">
          <BrandIcon className="brand-icon" />
          <h1>Sign in to LumaHDR</h1>
        </div>
        <p className="text-muted">Enter your administrator password to unlock hardware and network controls.</p>
        <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <div className="field">
            <label htmlFor="lumahdr-password">Administrator password</label>
            <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
              <input
                id="lumahdr-password"
                name="password"
                className="input"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                aria-invalid={touched && !isValid}
                aria-describedby="lumahdr-password-hint"
                onChange={(e) => {
                  setPassword(e.target.value);
                  setTouched(true);
                }}
              />
              <button type="button" className="btn" aria-pressed={showPassword} onClick={() => setShowPassword((v) => !v)}>
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
            <span id="lumahdr-password-hint" className={touched && !isValid ? 'field-error' : 'field-hint'}>
              {touched && !isValid
                ? `Password must be at least 8 characters (${password.length}/8 entered).`
                : 'Minimum 8 characters required by LumaHDR.'}
            </span>
          </div>
          <div className="btn-row" style={{ justifyContent: 'flex-end' }}>
            {onCancel ? (
              <button type="button" className="btn" onClick={onCancel}>Back to preview</button>
            ) : null}
            <button type="submit" className="btn btn-primary" disabled={!isValid}>
              <LockIcon />
              <span>Unlock controls</span>
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
