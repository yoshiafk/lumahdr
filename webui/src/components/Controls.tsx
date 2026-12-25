import { useEffect, useRef, type ReactNode } from 'react';
import { CloseIcon } from './Icons';

export interface SwitchProps {
  id?: string;
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
}

export function Switch({ id, label, checked, onChange, disabled }: SwitchProps) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      className="switch-btn"
      onClick={() => onChange(!checked)}
    >
      <span>{checked ? 'ON' : 'OFF'}</span>
      <span className="switch-track" aria-hidden="true">
        <span className="switch-thumb" />
      </span>
    </button>
  );
}

export interface ModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}

export function Modal({ open, title, onClose, children, footer }: ModalProps) {
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    triggerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      triggerRef.current?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="modal-overlay"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel" role="dialog" aria-modal="true" aria-labelledby="lumahdr-modal-title">
        <div className="card-header">
          <h2 id="lumahdr-modal-title">{title}</h2>
          <button
            ref={closeRef}
            type="button"
            className="btn btn-ghost btn-icon"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <CloseIcon />
          </button>
        </div>
        <div>{children}</div>
        {footer ? <div className="btn-row" style={{ justifyContent: 'flex-end' }}>{footer}</div> : null}
      </div>
    </div>
  );
}

export function StateNotice({
  title,
  detail,
  actionLabel,
  onAction,
  tone = 'neutral',
}: {
  title: string;
  detail: string;
  actionLabel?: string;
  onAction?: () => void;
  tone?: 'neutral' | 'error' | 'loading';
}) {
  const role = tone === 'error' ? 'alert' : 'status';
  return (
    <div className="state-box" role={role}>
      <span
        className={
          tone === 'error' ? 'badge badge-danger' : tone === 'loading' ? 'badge badge-info' : 'badge badge-neutral'
        }
      >
        {tone === 'error' ? 'Error' : tone === 'loading' ? 'Loading' : 'Empty'}
      </span>
      <h2>{title}</h2>
      <p className="text-muted" style={{ maxWidth: '48ch' }}>{detail}</p>
      {actionLabel && onAction ? (
        <button type="button" className="btn btn-primary" onClick={onAction}>
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}
