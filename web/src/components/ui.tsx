import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router';
import { errorMessage } from '../api/client';
import { initials } from '../utils/format';
import { Icon, type IconName } from './Icon';

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

/* ───────── Buttons ───────── */

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
type Size = 'sm' | 'md' | 'lg';

interface ButtonLook {
  variant?: Variant;
  size?: Size;
  icon?: IconName;
  block?: boolean;
}

const btnClass = ({ variant = 'primary', size = 'lg', block }: ButtonLook, extra?: string) => cx('button', `button--${variant}`, `button--${size}`, block && 'button--block', extra);

export function Button({ variant, size, icon, block, loading, className, children, disabled, type = 'button', ...rest }: ButtonLook & { loading?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} className={btnClass({ variant, size, block }, className)} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading ? <span className="spinner" aria-hidden /> : icon ? <Icon name={icon} size={size === 'sm' ? 16 : 20} strokeWidth={2} /> : null}
      {children}
    </button>
  );
}

export function ButtonLink({ to, variant, size, icon, block, children, className }: ButtonLook & { to: string; children: ReactNode; className?: string }) {
  return (
    <Link to={to} className={btnClass({ variant, size, block }, className)}>
      {icon && <Icon name={icon} size={size === 'sm' ? 16 : 20} strokeWidth={2} />}
      {children}
    </Link>
  );
}

type IconTone = 'plain' | 'soft' | 'primary';

export function IconButton({ icon, label, tone = 'plain', size = 36, className, ...rest }: { icon: IconName; label: string; tone?: IconTone; size?: number } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className={cx('icon-button', `icon-button--${tone}`, className)} style={{ width: size, height: size }} aria-label={label} title={label} {...rest}>
      <Icon name={icon} size={Math.round(size * 0.55)} strokeWidth={2} />
    </button>
  );
}

/** Round link used in headers, e.g. the big "+" on Workout. */
export function IconLink({ to, icon, label, tone = 'plain', size = 36 }: { to: string; icon: IconName; label: string; tone?: IconTone; size?: number }) {
  return (
    <Link to={to} className={cx('icon-button', `icon-button--${tone}`)} style={{ width: size, height: size }} aria-label={label} title={label}>
      <Icon name={icon} size={Math.round(size * 0.55)} strokeWidth={2} />
    </Link>
  );
}

/* ───────── Surfaces ───────── */

export function Card({ children, className, padded = true, style }: { children: ReactNode; className?: string; padded?: boolean; style?: CSSProperties }) {
  return (
    <div className={cx('card', !padded && 'card--flush', className)} style={style}>
      {children}
    </div>
  );
}

export function CardLink({ to, children, className, label, padded = true }: { to: string; children: ReactNode; className?: string; label?: string; padded?: boolean }) {
  return (
    <Link to={to} className={cx('card card--press', !padded && 'card--flush', className)} aria-label={label}>
      {children}
    </Link>
  );
}

export function CardButton({ onClick, children, className, label }: { onClick: () => void; children: ReactNode; className?: string; label?: string }) {
  return (
    <button type="button" onClick={onClick} className={cx('card card--press', className)} aria-label={label}>
      {children}
    </button>
  );
}

export type Tint = 'primary' | 'accent' | 'success' | 'warning' | 'danger' | 'info';

/** Compact metric card, as on the app's home grid. */
export function StatCard({ icon, label, value, unit, caption, captionTone, tint = 'primary', to }: { icon: IconName; label: string; value: ReactNode; unit?: string; caption?: string; captionTone?: 'success' | 'danger'; tint?: Tint; to?: string }) {
  const body = (
    <>
      <div className="stat-card__head">
        <span className={`icon-chip icon-chip--${tint}`}>
          <Icon name={icon} size={17} strokeWidth={2} />
        </span>
        <span className="t-footnote w6 c2 clip">{label}</span>
      </div>
      <div className="stat-card__value">
        <span className="t-metric-sm clip">{value}</span>
        {unit && <span className="t-footnote w6 c2">{unit}</span>}
      </div>
      {caption && <span className={cx('t-caption clip', captionTone ? `c-${captionTone}` : 'c3')}>{caption}</span>}
    </>
  );
  return to ? (
    <CardLink to={to} className="stat-card">
      {body}
    </CardLink>
  ) : (
    <Card className="stat-card">{body}</Card>
  );
}

/* ───────── Lists (iOS Settings style) ───────── */

export function ListRow({
  icon,
  tint = 'primary',
  title,
  subtitle,
  value,
  to,
  onClick,
  destructive,
  right,
  chevron,
}: {
  icon?: IconName;
  tint?: Tint;
  title: ReactNode;
  subtitle?: ReactNode;
  value?: ReactNode;
  to?: string;
  onClick?: () => void;
  destructive?: boolean;
  right?: ReactNode;
  chevron?: boolean;
}) {
  const showChevron = chevron ?? !!(to || onClick);
  const inner = (
    <>
      {icon && (
        <span className={`icon-chip icon-chip--sm icon-chip--${destructive ? 'danger' : tint}`}>
          <Icon name={icon} size={16} strokeWidth={2} />
        </span>
      )}
      <span className="list-row__body">
        <span className="list-row__text">
          <span className={cx('t-callout', destructive && 'c-danger')}>{title}</span>
          {subtitle && <span className="t-caption c3">{subtitle}</span>}
        </span>
        {value != null && <span className="t-subhead c2 list-row__value clip">{value}</span>}
        {right}
        {showChevron && <Icon name="chevronRight" size={18} className="c3" />}
      </span>
    </>
  );
  if (to)
    return (
      <Link to={to} className="list-row list-row--press">
        {inner}
      </Link>
    );
  if (onClick)
    return (
      <button type="button" onClick={onClick} className="list-row list-row--press">
        {inner}
      </button>
    );
  return <div className="list-row">{inner}</div>;
}

export function ListGroup({ title, children, footer, className }: { title?: string; children: ReactNode; footer?: ReactNode; className?: string }) {
  return (
    <section className={cx('list-group', className)}>
      {title && <h2 className="t-overline list-group__title">{title}</h2>}
      <div className="list-group__box">{children}</div>
      {footer && <p className="t-caption c3 list-group__foot">{footer}</p>}
    </section>
  );
}

/* ───────── Layout helpers ───────── */

export function SectionHeader({ title, action, to, onAction }: { title: string; action?: string; to?: string; onAction?: () => void }) {
  return (
    <div className="section-header">
      <h2 className="t-title3">{title}</h2>
      {action && to && (
        <Link to={to} className="t-subhead w6 c-primary">
          {action}
        </Link>
      )}
      {action && onAction && !to && (
        <button type="button" onClick={onAction} className="t-subhead w6 c-primary">
          {action}
        </button>
      )}
    </div>
  );
}

/** Back link styled like an iOS navigation bar button. Goes back in history when it can. */
export function BackLink({ to, label }: { to: string; label: string }) {
  const navigate = useNavigate();
  return (
    <a
      href={to}
      className="back-link"
      onClick={(e) => {
        e.preventDefault();
        if ((window.history.state?.idx ?? 0) > 0) void navigate(-1);
        else void navigate(to);
      }}
    >
      <Icon name="chevronLeft" size={22} strokeWidth={2.2} />
      {label}
    </a>
  );
}

/**
 * Standard page: optional back link, a large iOS-style title with subtitle and right-hand actions,
 * then the content stacked with even gaps.
 */
export function Screen({ title, subtitle, right, back, children, narrow }: { title?: ReactNode; subtitle?: ReactNode; right?: ReactNode; back?: { to: string; label: string }; children: ReactNode; narrow?: boolean }) {
  return (
    <div className={cx('screen', narrow && 'screen--narrow')}>
      {back && <BackLink {...back} />}
      {(title || right) && (
        <header className="screen__head">
          <div className="screen__title">
            {title && <h1 className="t-large">{title}</h1>}
            {subtitle && <p className="t-subhead c2">{subtitle}</p>}
          </div>
          {right && <div className="screen__right">{right}</div>}
        </header>
      )}
      {children}
    </div>
  );
}

/* ───────── Controls ───────── */

export function SegmentedControl<T extends string>({ options, value, onChange, label }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label: string }) {
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  return (
    <div className="segmented" role="tablist" aria-label={label} style={{ ['--n' as string]: options.length, ['--i' as string]: index }}>
      <span className="segmented__thumb" aria-hidden />
      {options.map((o) => (
        <button key={o.value} type="button" role="tab" aria-selected={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Chip({ label, selected, onClick, icon, size = 'md' }: { label: ReactNode; selected?: boolean; onClick?: () => void; icon?: IconName; size?: 'sm' | 'md' }) {
  return (
    <button type="button" className={cx('chip', `chip--${size}`)} aria-pressed={!!selected} onClick={onClick}>
      {icon && <Icon name={icon} size={14} strokeWidth={2} />}
      {label}
    </button>
  );
}

export function OptionGroup<T extends string>({ label, options, value, onChange }: { label?: string; options: { value: T; label: string }[]; value: T | null; onChange: (v: T) => void }) {
  return (
    <div className="option-group" role="group" aria-label={label}>
      {label && <span className="t-footnote w6 c2 field-label">{label}</span>}
      <div className="chip-wrap">
        {options.map((o) => (
          <Chip key={o.value} label={o.label} selected={value === o.value} onClick={() => onChange(o.value)} />
        ))}
      </div>
    </div>
  );
}

export function MultiOptionGroup<T extends string>({ label, options, value, onChange }: { label?: string; options: { value: T; label: string }[]; value: T[]; onChange: (v: T[]) => void }) {
  return (
    <div className="option-group" role="group" aria-label={label}>
      {label && <span className="t-footnote w6 c2 field-label">{label}</span>}
      <div className="chip-wrap">
        {options.map((o) => (
          <Chip key={o.value} label={o.label} selected={value.includes(o.value)} onClick={() => onChange(value.includes(o.value) ? value.filter((x) => x !== o.value) : [...value, o.value])} />
        ))}
      </div>
    </div>
  );
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button type="button" role="switch" aria-checked={checked} aria-label={label} className="switch" onClick={() => onChange(!checked)} />;
}

/* ───────── Small display pieces ───────── */

export type Tone = 'primary' | 'accent' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export function Badge({ label, tone = 'neutral' }: { label: ReactNode; tone?: Tone }) {
  return <span className={`badge badge--${tone}`}>{label}</span>;
}

export const difficultyTone = (d: string): Tone => (d === 'beginner' ? 'success' : d === 'intermediate' ? 'warning' : 'danger');

export function ProgressBar({ progress, height = 8, tone = 'primary', label }: { progress: number; height?: number; tone?: 'primary' | 'success'; label?: string }) {
  const p = Math.max(0, Math.min(100, progress || 0));
  return (
    <div className="progress-bar" style={{ height }} role="progressbar" aria-label={label} aria-valuenow={Math.round(p)} aria-valuemin={0} aria-valuemax={100}>
      <span className={`progress-bar__fill progress-bar__fill--${tone}`} style={{ width: `${p}%` }} />
    </div>
  );
}

/** Circular progress with content in the middle; fills in on mount like the app's ring. */
export function ProgressRing({ progress, size = 72, stroke = 8, color = 'var(--primary)', children, label }: { progress: number; size?: number; stroke?: number; color?: string; children?: ReactNode; label?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(100, progress || 0));
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const t = requestAnimationFrame(() => setShown(p));
    return () => cancelAnimationFrame(t);
  }, [p]);
  return (
    <div className="ring" style={{ width: size, height: size }} role="progressbar" aria-label={label} aria-valuenow={Math.round(p)} aria-valuemin={0} aria-valuemax={100}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-alt)" strokeWidth={stroke} />
        <circle
          className="ring__value"
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${c} ${c}`}
          strokeDashoffset={c * (1 - shown / 100)}
        />
      </svg>
      <div className="ring__inner">{children}</div>
    </div>
  );
}

export function Avatar({ name, size = 44 }: { name: string; size?: number }) {
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.38 }} aria-hidden>
      {initials(name) || '?'}
    </span>
  );
}

/* ───────── Fields ───────── */

interface FieldShell {
  label?: string;
  error?: string | null;
  hint?: ReactNode;
  icon?: IconName;
  suffix?: ReactNode;
}

function Shell({ id, label, error, hint, icon, suffix, children, area }: FieldShell & { id: string; children: ReactNode; area?: boolean }) {
  return (
    <div className={cx('field', error && 'field--invalid')}>
      {label && (
        <label className="t-footnote w6 c2 field-label" htmlFor={id}>
          {label}
        </label>
      )}
      <div className={cx('field__control', area && 'field__control--area')}>
        {icon && <Icon name={icon} size={18} className="field__icon" />}
        {children}
        {suffix && <span className="t-subhead c2 field__suffix">{suffix}</span>}
      </div>
      {error ? <span className="t-caption c-danger field-help">{error}</span> : hint ? <span className="t-caption c3 field-help">{hint}</span> : null}
    </div>
  );
}

export function TextField({ label, error, hint, icon, suffix, id, secureToggle, type, ...rest }: FieldShell & { secureToggle?: boolean } & InputHTMLAttributes<HTMLInputElement>) {
  const auto = useId();
  const fid = id ?? auto;
  const [hidden, setHidden] = useState(true);
  return (
    <Shell
      id={fid}
      label={label}
      error={error}
      hint={hint}
      icon={icon}
      suffix={
        secureToggle ? (
          <button type="button" className="field__eye" onClick={() => setHidden((h) => !h)} aria-label={hidden ? 'Show password' : 'Hide password'}>
            <Icon name={hidden ? 'eye' : 'eyeOff'} size={20} />
          </button>
        ) : (
          suffix
        )
      }
    >
      <input id={fid} aria-invalid={!!error} type={secureToggle ? (hidden ? 'password' : 'text') : type} {...rest} />
    </Shell>
  );
}

export function TextArea({ label, error, hint, id, ...rest }: FieldShell & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <Shell id={fid} label={label} error={error} hint={hint} area>
      <textarea id={fid} {...rest} />
    </Shell>
  );
}

export function Select({ label, error, hint, id, options, ...rest }: FieldShell & SelectHTMLAttributes<HTMLSelectElement> & { options: { value: string; label: string }[] }) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <Shell id={fid} label={label} error={error} hint={hint} suffix={<Icon name="chevronDown" size={16} className="c3" />}>
      <select id={fid} {...rest}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Shell>
  );
}

/* ───────── States ───────── */

export function EmptyState({ icon = 'sparkles', title, message, action, compact }: { icon?: IconName; title: string; message?: ReactNode; action?: ReactNode; compact?: boolean }) {
  return (
    <div className={cx('state', compact && 'state--compact')}>
      <span className="state__icon">
        <Icon name={icon} size={28} strokeWidth={1.9} />
      </span>
      <h3 className="t-headline">{title}</h3>
      {message && <p className="t-subhead c2 state__msg">{message}</p>}
      {action && <div className="state__action">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry, compact }: { error: unknown; onRetry?: () => void; compact?: boolean }) {
  const offline = (error as { isNetwork?: boolean } | null)?.isNetwork;
  return (
    <div className={cx('state', compact && 'state--compact')} role="alert">
      <span className="state__icon state__icon--danger">
        <Icon name={offline ? 'cloudOff' : 'alert'} size={28} strokeWidth={1.9} />
      </span>
      <h3 className="t-headline">{offline ? "You're offline" : 'Something went wrong'}</h3>
      <p className="t-subhead c2 state__msg">{errorMessage(error)}</p>
      {onRetry && (
        <div className="state__action">
          <Button variant="secondary" size="md" icon="repeat" onClick={onRetry}>
            Try again
          </Button>
        </div>
      )}
    </div>
  );
}

export function LoadingState({ label }: { label?: string }) {
  return (
    <div className="state" role="status" aria-label={label ?? 'Loading'}>
      <span className="spinner spinner--lg" aria-hidden />
      {label && <p className="t-subhead c2 state__msg">{label}</p>}
    </div>
  );
}

export function Skeleton({ height = 16, width = '100%', radius = 8, style }: { height?: number; width?: number | string; radius?: number; style?: CSSProperties }) {
  return <span className="skeleton" style={{ height, width, borderRadius: radius, ...style }} aria-hidden />;
}

/* ───────── Dialog (a bottom sheet on phones) ───────── */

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
    <div className="sheet-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className={cx('sheet', wide && 'sheet--wide')} role="dialog" aria-modal="true" aria-label={title}>
        <span className="sheet__grab" aria-hidden />
        <div className="sheet__head">
          <h2 className="t-headline">{title}</h2>
          <IconButton icon="x" label="Close" tone="soft" size={30} onClick={onClose} />
        </div>
        <div className="sheet__body">{children}</div>
        {footer && <div className="sheet__foot">{footer}</div>}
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
          <Button variant="secondary" size="md" onClick={onClose}>
            Cancel
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} size="md" loading={busy} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="t-subhead c2">{message}</p>
    </Dialog>
  );
}

/** Menu of actions, like the app's iOS action sheet. */
export function ActionSheet({ title, actions, onClose }: { title: string; actions: { label: string; icon?: IconName; danger?: boolean; onSelect: () => void }[]; onClose: () => void }) {
  return (
    <Dialog title={title} onClose={onClose}>
      <div className="list-group__box">
        {actions.map((a) => (
          <ListRow
            key={a.label}
            icon={a.icon}
            destructive={a.danger}
            title={a.label}
            chevron={false}
            onClick={() => {
              onClose();
              a.onSelect();
            }}
          />
        ))}
      </div>
    </Dialog>
  );
}
