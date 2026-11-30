import type { ReactNode } from 'react';
import { useStore } from '../../store/store';
import { isSupabaseConfigured, googleOAuthUrl } from '../../lib/supabase';
import { BokataaLogo } from '../Brand';
import { Icon } from '../Icon';
import { cn } from '../../lib/format';

/** Shared editorial frame for /login, /signup and /staff-access. */
export function AuthShell({
  eyebrow,
  title,
  subtitle,
  children,
  footer,
  compact = false,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
  compact?: boolean;
}) {
  const products = useStore((s) => s.products);
  const vendors = useStore((s) => s.vendors);
  const countries = useStore((s) => s.countries);

  const liveSkus = products.filter((p) => p.published).length;
  const activeVendors = vendors.filter((v) => v.status === 'ACTIVE').length;
  const liveCountries = countries.filter((c) => c.status === 'LIVE').length;

  return (
    <div className="mx-auto w-full max-w-6xl px-3 py-8 sm:px-5 sm:py-12">
      <div className="grid overflow-hidden rounded-2xl border border-line bg-white shadow-[0_24px_60px_-48px_rgba(18,49,32,0.45)] lg:grid-cols-[0.95fr_1.05fr]">
        <aside className="relative hidden flex-col overflow-hidden bg-forest p-8 text-white lg:flex">
          <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-emerald-400/20 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-28 -left-20 h-64 w-64 rounded-full bg-cream/10 blur-2xl" />
          <div className="relative">
            <BokataaLogo className="h-8" theme="dark" />
            <div className="mt-8 text-[10px] font-bold uppercase tracking-[0.22em] text-jade">{eyebrow}</div>
            <h2 className="mt-3 font-display text-[30px] font-extrabold leading-[1.08] tracking-tight">
              Shop the world,
              <br />
              one verified origin
              <br />
              at a time.
            </h2>
            <p className="mt-4 max-w-xs text-[12.5px] leading-relaxed text-emerald-50/80">
              Every listing carries its region, batch and maker. Sign in to track orders, keep an origin wishlist and
              follow the batches you have bought before.
            </p>
          </div>

          <div className="relative mt-8 grid grid-cols-3 gap-2">
            {[
              { label: 'Origin SKUs', value: liveSkus },
              { label: 'Verified vendors', value: activeVendors },
              { label: 'Live markets', value: liveCountries },
            ].map((s) => (
              <div key={s.label} className="rounded-lg border border-white/12 bg-white/[0.06] px-2.5 py-2">
                <div className="font-display text-lg font-extrabold tracking-tight">{s.value}</div>
                <div className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-emerald-50/60">{s.label}</div>
              </div>
            ))}
          </div>

          <div className="relative mt-auto space-y-2 pt-8 text-[11px] text-emerald-50/70">
            {['Origin passport on every shipment', 'KYC-verified sellers only', '7-day origin returns'].map((line) => (
              <div key={line} className="flex items-center gap-2">
                <Icon name="check" className="h-3.5 w-3.5 text-jade" /> {line}
              </div>
            ))}
          </div>
        </aside>

        <div className={cn('p-5 sm:p-8', compact && 'sm:p-6')}>
          <div className="mb-5 lg:hidden">
            <BokataaLogo className="h-7" />
          </div>
          <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-jade">{eyebrow}</div>
          <h1 className="mt-1.5 font-display text-[26px] font-extrabold leading-tight tracking-tight text-ink sm:text-[30px]">
            {title}
          </h1>
          <p className="mt-1.5 text-[13px] leading-relaxed text-body">{subtitle}</p>
          <div className="mt-5">{children}</div>
          {footer && <div className="mt-5 border-t border-line pt-4 text-[12px] text-body">{footer}</div>}
        </div>
      </div>
    </div>
  );
}

export function GoogleButton({ next = '/' }: { next?: string }) {
  const notify = useStore((s) => s.notify);
  const configured = isSupabaseConfigured();

  function start() {
    const redirectTo = `${window.location.origin}${next}`;
    const url = googleOAuthUrl(redirectTo);
    if (!url) {
      notify('Google sign-in activates once Supabase keys are configured. Use email and password below.', 'info');
      return;
    }
    window.location.assign(url);
  }

  return (
    <button type="button" onClick={start} className="btn-outline h-11 w-full justify-center text-[13px] font-semibold">
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden>
        <path
          fill="#4285F4"
          d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8Z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.4v3.1A12 12 0 0 0 12 24Z"
        />
        <path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 0 1 0-4.6V6.7H1.4a12 12 0 0 0 0 10.8l4-3.1Z" />
        <path
          fill="#EA4335"
          d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.4 6.7l4 3.1C6.3 6.9 8.9 4.8 12 4.8Z"
        />
      </svg>
      Continue with Google
    </button>
  );
}

export function PasswordNotice({ context }: { context: 'signin' | 'signup' }) {
  if (isSupabaseConfigured()) return null;
  return (
    <div className="mt-3 flex gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-[11px] leading-relaxed text-amber-900">
      <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
      <span>
        <b>Google sign-in is not active yet.</b> Add <code className="font-mono text-[10px]">VITE_SUPABASE_URL</code> and{' '}
        <code className="font-mono text-[10px]">VITE_SUPABASE_ANON_KEY</code> to enable Supabase OAuth.
        {context === 'signin'
          ? ' Email and password sign-in works right now.'
          : ' Email and password registration works right now.'}
      </span>
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[10.5px] text-slate-500">{hint}</span>}
    </label>
  );
}

export function AuthError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="mt-3 flex items-center gap-2 rounded-lg bg-rose-50 px-3 py-2 text-[11.5px] font-semibold text-rose-700">
      <Icon name="alert" className="h-4 w-4 shrink-0" /> {message}
    </div>
  );
}

/** Remembers the page a shopper was sent here from. */
export function nextPath(search: string, fallback = '/'): string {
  const raw = new URLSearchParams(search).get('next');
  if (!raw || !raw.startsWith('/')) return fallback;
  return raw;
}

/** Never bounce a shopper into a staff area their role cannot open. */
export function destinationFor(role: string | undefined, next: string): string {
  if (next.startsWith('/admin') && role !== 'admin') return '/';
  if (next.startsWith('/vendor') && role !== 'vendor' && role !== 'admin') return '/';
  return next;
}
