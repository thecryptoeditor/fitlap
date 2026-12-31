import { useEffect, useId, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router';
import { errorMessage } from '../api/client';
import { initials } from '../utils/format';
import { Icon, type IconName } from './Icon';

/* ───────── Button ───────── */

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'ghost' | 'danger' | 'default';
  size?: 'sm' | 'lg';
  block?: boolean;
  icon?: IconName;
  arrow?: boolean;
  loading?: boolean;
};

export function Button({ variant = 'default', size, block, icon, arrow, loading, className, children, disabled, type = 'button', ...rest }: ButtonProps) {
  const cls = ['btn', variant !== 'default' && `btn--${variant}`, size && `btn--${size}`, block && 'btn--block', className].filter(Boolean).join(' ');
  return (
    <button type={type} className={cls} disabled={disabled || loading} {...rest}>
      {loading ? <span className="spin" aria-hidden /> : icon ? <Icon name={icon} size={16} /> : null}
      {children}
      {arrow && <Icon name="arrowRight" size={16} className="arrow" />}
    </button>
  );
}

export function ButtonLink({ to, variant = 'default', size, block, icon, arrow, children }: { to: string; variant?: ButtonProps['variant']; size?: 'sm' | 'lg'; block?: boolean; icon?: IconName; arrow?: boolean; children: ReactNode }) {
  const cls = ['btn', variant !== 'default' && `btn--${variant}`, size && `btn--${size}`, block && 'btn--block'].filter(Boolean).join(' ');
  return (
    <Link to={to} className={cls}>
      {icon && <Icon name={icon} size={16} />}
      {children}
      {arrow && <Icon name="arrowRight" size={16} className="arrow" />}
    </Link>
  );
}

export function IconButton({ icon, label, pressed, ...rest }: { icon: IconName; label: string; pressed?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className="icon-btn" aria-label={label} title={label} aria-pressed={pressed} {...rest}>
      <Icon name={icon} />
    </button>
  );
}

/* ───────── Fields ───────── */

interface FieldShell {
  label?: string;
  error?: string | null;
  hint?: ReactNode;
  suffix?: string;
}

function Shell({ id, label, error, hint, suffix, children }: FieldShell & { id: string; children: ReactNode }) {
  return (
    <div className={`field${error ? ' field--invalid' : ''}`}>
      {label && (
        <label className="label" htmlFor={id}>
          {label}
        </label>
      )}
      <div className="field__control">
        {children}
        {suffix && <span className="field__suffix">{suffix}</span>}
      </div>
      {error ? <span className="field__error">{error}</span> : hint ? <span className="field__hint">{hint}</span> : null}
    </div>
  );
}

export function TextField({ label, error, hint, suffix, id, ...rest }: FieldShell & InputHTMLAttributes<HTMLInputElement>) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <Shell id={fid} label={label} error={error} hint={hint} suffix={suffix}>
      <input id={fid} aria-invalid={!!error} {...rest} />
    </Shell>
  );
}

export function TextArea({ label, error, hint, id, ...rest }: FieldShell & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <Shell id={fid} label={label} error={error} hint={hint}>
      <textarea id={fid} {...rest} />
    </Shell>
  );
}

export function Select({ label, error, hint, id, options, ...rest }: FieldShell & SelectHTMLAttributes<HTMLSelectElement> & { options: { value: string; label: string }[] }) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <Shell id={fid} label={label} error={error} hint={hint}>
      <select id={fid} {...rest}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <Icon name="chevronDown" size={16} className="chev" />
    </Shell>
  );
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ───────── Display ───────── */

export function Kicker({ index, children }: { index?: string; children: ReactNode }) {
  return (
    <span className="label">
      {index && <span className="signal">{index} / </span>}
      {children}
    </span>
  );
}

export function PageHead({ index, kicker, title, actions, back }: { index?: string; kicker: string; title: ReactNode; actions?: ReactNode; back?: { to: string; label: string } }) {
  return (
    <header className="page-head">
      <div className="page-head__text">
        {back && (
          <Link to={back.to} className="back label">
            <Icon name="arrowLeft" size={14} /> {back.label}
          </Link>
        )}
        <Kicker index={index}>{kicker}</Kicker>
        <h1 className="page-title">{title}</h1>
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  );
}

export function Stat({ label, value, unit, sub, xl }: { label: string; value: ReactNode; unit?: string; sub?: ReactNode; xl?: boolean }) {
  return (
    <div className={`stat${xl ? ' stat--xl' : ''}`}>
      <span className="label">{label}</span>
      <span className="stat__value">
        {value}
        {unit && <small>{unit}</small>}
      </span>
      {sub && <span className="stat__sub">{sub}</span>}
    </div>
  );
}

export function Meter({ percent, ok, label }: { percent: number | null | undefined; ok?: boolean; label: string }) {
  const p = Math.max(0, Math.min(100, percent ?? 0));
  return (
    <div className={`meter${ok ? ' meter--ok' : ''}`} role="progressbar" aria-label={label} aria-valuenow={Math.round(p)} aria-valuemin={0} aria-valuemax={100}>
      <span style={{ width: `${p}%` }} />
    </div>
  );
}

export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  return (
    <span className="avatar" style={{ ['--size' as string]: `${size}px` }} aria-hidden>
      {initials(name) || '?'}
    </span>
  );
}

/* ───────── States ───────── */

export function Loading() {
  return (
    <div className="loader" role="status" aria-label="Loading">
      <div className="loader__bar" />
    </div>
  );
}

export function Empty({ title, children, action, center }: { title: string; children?: ReactNode; action?: ReactNode; center?: boolean }) {
  return (
    <div className={`state${center ? ' state--center' : ''}`}>
      <span className="state__title">{title}</span>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div className="state" role="alert">
      <span className="label danger">Error</span>
      <span className="state__title">Couldn't load this</span>
      <p>{errorMessage(error)}</p>
      {onRetry && (
        <Button size="sm" icon="repeat" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

/* ───────── Dialog ───────── */

export function Dialog({ title, onClose, children, footer, wide }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>('input, select, textarea, button:not([aria-label="Close"])')?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      prev?.focus();
    };
  }, []);
  // Rendered into <body> so no animated or transformed parent can clip it.
  return createPortal(
    <div className="dialog-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className={`dialog${wide ? ' dialog--wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="dialog__head">
          <h2 className="dialog__title">{title}</h2>
          <IconButton icon="x" label="Close" onClick={onClose} />
        </div>
        <div className="dialog__body">{children}</div>
        {footer && <div className="dialog__foot">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

export function Confirm({ title, message, confirmLabel, danger, busy, onConfirm, onClose }: { title: string; message: ReactNode; confirmLabel: string; danger?: boolean; busy?: boolean; onConfirm: () => void; onClose: () => void }) {
  return (
    <Dialog
      title={title}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} loading={busy} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="muted">{message}</p>
    </Dialog>
  );
}
