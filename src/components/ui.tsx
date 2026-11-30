import { useEffect, useRef, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '../lib/format';
import { useCountUp } from '../lib/motion';
import { Icon } from './Icon';
import { useStore } from '../store/store';

export function CountUp({ value, format, duration }: { value: number; format: (n: number) => string; duration?: number }) {
  const animated = useCountUp(value, duration);
  return <>{format(animated)}</>;
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  width = 'max-w-2xl',
  footer,
  dark = false,
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  width?: string;
  footer?: ReactNode;
  dark?: boolean;
}) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-6" role="dialog" aria-modal="true">
      <button
        aria-label="Close dialog"
        className="absolute inset-0 h-full w-full cursor-default bg-ink/45 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        tabIndex={-1}
        className={cn(
          'relative z-10 flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl border outline-none animate-sheet-in sm:rounded-2xl sm:animate-scale-in',
          width,
          dark ? 'border-towerLine bg-tower text-slate-100' : 'border-line bg-white shadow-2xl',
        )}
      >
        {(title || subtitle) && (
          <div className={cn('flex items-start justify-between gap-4 border-b px-5 py-4', dark ? 'border-towerLine' : 'border-line')}>
            <div>
              {title && <h3 className={cn('font-display text-lg font-bold', dark ? 'text-white' : 'text-ink')}>{title}</h3>}
              {subtitle && <p className={cn('mt-0.5 text-xs', dark ? 'text-slate-400' : 'text-body')}>{subtitle}</p>}
            </div>
            <button
              onClick={onClose}
              className={cn(
                'rounded-lg p-1.5 transition',
                dark ? 'text-slate-400 hover:bg-white/5 hover:text-white' : 'text-slate-400 hover:bg-alabaster hover:text-ink',
              )}
              aria-label="Close"
            >
              <Icon name="close" className="h-5 w-5" />
            </button>
          </div>
        )}
        <div className="flex-1 overflow-y-auto">{children}</div>
        {footer && (
          <div className={cn('border-t px-5 py-3.5', dark ? 'border-towerLine bg-towerRaised' : 'border-line bg-alabaster')}>
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function Drawer({
  open,
  onClose,
  title,
  children,
  footer,
  width = 'max-w-md',
  dark = false,
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  width?: string;
  dark?: boolean;
}) {
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[85]" role="dialog" aria-modal="true">
      <button aria-label="Close drawer" className="absolute inset-0 h-full w-full cursor-default bg-ink/40 backdrop-blur-sm animate-fade-in" onClick={onClose} />
      <aside
        ref={panelRef}
        tabIndex={-1}
        className={cn(
          'absolute right-0 top-0 flex h-full w-full flex-col border-l shadow-2xl outline-none animate-drawer-in',
          width,
          dark ? 'border-towerLine bg-tower text-slate-100' : 'border-line bg-white',
        )}
      >
        <div className={cn('flex items-center justify-between border-b px-5 py-4', dark ? 'border-towerLine' : 'border-line')}>
          <div className={cn('font-display text-base font-bold', dark ? 'text-white' : 'text-ink')}>{title}</div>
          <button
            onClick={onClose}
            className={cn('rounded-lg p-1.5', dark ? 'text-slate-400 hover:bg-white/5' : 'text-slate-400 hover:bg-alabaster')}
            aria-label="Close"
          >
            <Icon name="close" className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">{children}</div>
        {footer && <div className={cn('border-t p-4', dark ? 'border-towerLine bg-towerRaised' : 'border-line bg-alabaster')}>{footer}</div>}
      </aside>
    </div>
  );
}

export function Stars({ rating, count, size = 'sm' }: { rating: number; count?: number; size?: 'sm' | 'md' }) {
  const cls = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';
  return (
    <span className="inline-flex items-center gap-1">
      <span className="inline-flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((i) => (
          <svg key={i} viewBox="0 0 24 24" className={cn(cls, i <= Math.round(rating) ? 'text-amber-400' : 'text-slate-200')} fill="currentColor">
            <path d="m12 3 2.7 5.9 6.3.7-4.7 4.3 1.3 6.4-5.6-3.2-5.6 3.2 1.3-6.4L3 9.6l6.3-.7L12 3Z" />
          </svg>
        ))}
      </span>
      <span className="text-xs font-semibold text-ink">{rating.toFixed(1)}</span>
      {count !== undefined && <span className="text-xs text-slate-500">({count})</span>}
    </span>
  );
}

export function QtyStepper({
  value,
  onChange,
  max = 99,
  small = false,
}: {
  value: number;
  onChange: (v: number) => void;
  max?: number;
  small?: boolean;
}) {
  return (
    <div className={cn('inline-flex items-center rounded-lg border border-line', small ? 'h-8' : 'h-10')}>
      <button
        type="button"
        onClick={() => onChange(Math.max(1, value - 1))}
        className={cn('grid place-items-center text-body hover:text-forest disabled:opacity-40', small ? 'h-8 w-8' : 'h-10 w-10')}
        disabled={value <= 1}
        aria-label="Decrease quantity"
      >
        <Icon name="minus" className="h-3.5 w-3.5" />
      </button>
      <span className={cn('grid place-items-center border-x border-line font-semibold text-ink', small ? 'h-8 w-8 text-xs' : 'h-10 w-10 text-sm')}>
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(Math.min(max, value + 1))}
        className={cn('grid place-items-center text-body hover:text-forest disabled:opacity-40', small ? 'h-8 w-8' : 'h-10 w-10')}
        disabled={value >= max}
        aria-label="Increase quantity"
      >
        <Icon name="plus" className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function SectionHead({
  eyebrow,
  title,
  subtitle,
  action,
  className,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('mb-5 flex flex-wrap items-end justify-between gap-3', className)}>
      <div>
        {eyebrow && <div className="mb-1 text-[11px] font-bold uppercase tracking-[0.16em] text-jade">{eyebrow}</div>}
        <h2 className="section-title">{title}</h2>
        {subtitle && <p className="mt-1 max-w-2xl text-sm text-body">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  dark = false,
  className,
}: {
  tabs: Array<{ id: T; label: string; count?: number; icon?: ReactNode }>;
  value: T;
  onChange: (v: T) => void;
  dark?: boolean;
  className?: string;
}) {
  return (
    <div className={cn('flex gap-1 overflow-x-auto scrollbar-none', dark ? 'border-towerLine' : '', className)}>
      {tabs.map((t) => (
        <button
          key={t.id}
          onClick={() => onChange(t.id)}
          className={cn(
            'inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition',
            value === t.id
              ? dark
                ? 'bg-jade/15 text-jade ring-1 ring-jade/30'
                : 'bg-mint text-forest ring-1 ring-emerald-200'
              : dark
                ? 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                : 'text-body hover:bg-alabaster hover:text-ink',
          )}
        >
          {t.icon}
          {t.label}
          {t.count !== undefined && (
            <span className={cn('rounded px-1.5 py-0.5 text-[10px]', dark ? 'bg-white/10 text-slate-200' : 'bg-white text-forest ring-1 ring-line')}>
              {t.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

export function Stat({
  label,
  value,
  note,
  tone = 'light',
  icon,
  trend,
  pulse = false,
}: {
  label: string;
  value: ReactNode;
  note?: string;
  tone?: 'light' | 'dark';
  icon?: ReactNode;
  trend?: string;
  pulse?: boolean;
}) {
  const dark = tone === 'dark';
  return (
    <div className={cn('relative p-4', dark ? 'hud-panel hud-corners rounded-lg' : 'rounded-xl border border-line bg-white card-hover')}>
      <div className="flex items-start justify-between gap-2">
        <div className={cn('flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em]', dark ? 'text-slate-400' : 'text-slate-500')}>
          {pulse && (
            <span className="relative flex h-1.5 w-1.5 shrink-0">
              <span className={cn('absolute inline-flex h-full w-full rounded-full opacity-60', dark ? 'bg-jade animate-ping' : 'bg-emerald-500 animate-ping')} />
              <span className={cn('relative inline-flex h-1.5 w-1.5 rounded-full', dark ? 'bg-jade' : 'bg-emerald-600')} />
            </span>
          )}
          {label}
        </div>
        {icon && <span className={cn('grid h-8 w-8 place-items-center rounded-lg', dark ? 'bg-jade/10 text-jade' : 'bg-mint text-forest')}>{icon}</span>}
      </div>
      <div
        className={cn(
          'mt-2 text-2xl font-bold tracking-tight',
          dark ? 'font-mono tabular-nums text-white' : 'font-display font-extrabold text-ink',
        )}
      >
        {value}
      </div>
      <div className="mt-1 flex items-center gap-2">
        {trend && (
          <span className={cn('rounded px-1.5 py-0.5 text-[10px] font-bold', dark ? 'bg-jade/15 text-jade' : 'bg-mint text-forest')}>{trend}</span>
        )}
        {note && <span className={cn('text-[11px]', dark ? 'text-slate-500' : 'text-slate-500')}>{note}</span>}
      </div>
    </div>
  );
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="grid place-items-center rounded-xl border border-dashed border-line bg-alabaster/60 px-6 py-12 text-center">
      <div className="mb-3 grid h-11 w-11 place-items-center rounded-full bg-mint text-forest">
        <Icon name="box" />
      </div>
      <div className="font-display text-base font-bold text-ink">{title}</div>
      <p className="mt-1 max-w-sm text-sm text-body">{body}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  dark = false,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label?: string;
  dark?: boolean;
}) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2.5">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative h-5 w-9 rounded-full transition',
          checked ? 'bg-jade' : dark ? 'bg-slate-600' : 'bg-slate-300',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition',
            checked ? 'left-[18px]' : 'left-0.5',
          )}
        />
      </button>
      {label && <span className={cn('text-xs font-medium', dark ? 'text-slate-300' : 'text-body')}>{label}</span>}
    </label>
  );
}

export function ToastViewport() {
  const toast = useStore((s) => s.toast);
  const clearToast = useStore((s) => s.clearToast);
  const setCartOpen = useStore((s) => s.setCartOpen);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => clearToast(), toast.action === 'cart' ? 4600 : 3400);
    return () => clearTimeout(t);
  }, [toast, clearToast]);

  if (!toast) return null;
  return (
    <div
      key={toast.id}
      className="fixed bottom-5 left-1/2 z-[120] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 animate-toast-in sm:left-auto sm:right-6 sm:translate-x-0"
      role="status"
      aria-live="polite"
    >
      <div
        className={cn(
          'relative flex items-center gap-3 overflow-hidden rounded-xl border px-3.5 py-3 shadow-2xl',
          toast.tone === 'error'
            ? 'border-rose-200 bg-rose-50 text-rose-800'
            : toast.tone === 'info'
              ? 'border-towerLine bg-tower text-slate-100'
              : 'border-emerald-200/80 bg-white/95 text-ink backdrop-blur',
        )}
      >
        <span
          className={cn(
            'grid h-8 w-8 shrink-0 place-items-center rounded-full',
            toast.tone === 'error'
              ? 'bg-rose-100 text-rose-600'
              : toast.tone === 'info'
                ? 'bg-white/10 text-jade'
                : 'bg-mint text-forest ring-1 ring-emerald-200',
          )}
        >
          <Icon name={toast.tone === 'error' ? 'alert' : toast.tone === 'info' ? 'info' : 'check'} className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold leading-snug">{toast.message}</p>
          {toast.detail && (
            <p className={cn('mt-0.5 truncate text-[10.5px]', toast.tone === 'info' ? 'text-slate-400' : 'text-slate-500')}>
              {toast.detail}
            </p>
          )}
        </div>
        {toast.action === 'cart' && (
          <button
            onClick={() => {
              clearToast();
              setCartOpen(true);
            }}
            className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md bg-forest px-2 text-[10.5px] font-bold text-white transition hover:bg-forestDark press"
          >
            View cart <Icon name="arrowRight" className="h-3 w-3" />
          </button>
        )}
        <button onClick={clearToast} className="shrink-0 opacity-50 transition hover:opacity-100" aria-label="Dismiss">
          <Icon name="close" className="h-4 w-4" />
        </button>
        <span
          className={cn(
            'absolute bottom-0 left-0 h-[2px] w-full origin-left',
            toast.tone === 'error' ? 'bg-rose-400/60' : toast.tone === 'info' ? 'bg-jade/60' : 'bg-emerald-500/60',
          )}
          style={{ animation: `toastTimer ${toast.action === 'cart' ? 4.6 : 3.4}s linear forwards` }}
        />
      </div>
    </div>
  );
}

export function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const notify = useStore((s) => s.notify);
  return (
    <button
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          notify('Copied to clipboard');
        } catch {
          notify('Clipboard unavailable in this browser', 'error');
        }
      }}
      className="inline-flex items-center gap-1 rounded-md border border-line bg-white px-2 py-1 text-[11px] font-semibold text-body hover:text-forest"
    >
      <Icon name="copy" className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}

export function Breadcrumbs({ items }: { items: Array<{ label: string; to?: string }> }) {
  return (
    <nav className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
      {items.map((item, i) => (
        <span key={`${item.label}-${i}`} className="inline-flex items-center gap-1.5">
          {i > 0 && <Icon name="chevronRight" className="h-3 w-3 text-slate-300" />}
          {item.to ? (
            <Link to={item.to} className="hover:text-forest">
              {item.label}
            </Link>
          ) : (
            <span className="font-semibold text-ink">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
