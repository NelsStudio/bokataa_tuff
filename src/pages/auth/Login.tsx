import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useStore } from '../../store/store';
import type { Role } from '../../types';
import { readOAuthIdentity } from '../../lib/supabase';
import { Icon } from '../../components/Icon';
import {
  AuthError,
  AuthShell,
  Field,
  GoogleButton,
  PasswordNotice,
  destinationFor,
  nextPath,
} from '../../components/auth/AuthShell';

export function Login() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const accounts = useStore((s) => s.accounts);
  const sessionUserId = useStore((s) => s.sessionUserId);
  const signIn = useStore((s) => s.signIn);
  const signInWithProvider = useStore((s) => s.signInWithProvider);
  const notify = useStore((s) => s.notify);

  const next = nextPath(params.toString());
  const denied = params.get('denied') === '1';
  const session = accounts.find((a) => a.id === sessionUserId);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [returning, setReturning] = useState(false);

  function afterSignIn(role: Role | undefined) {
    if (next !== '/') return destinationFor(role, next);
    return role === 'admin' ? '/admin' : role === 'vendor' ? '/vendor' : '/';
  }

  useEffect(() => {
    const identity = readOAuthIdentity();
    if (!identity) return;
    setReturning(true);
    const result = signInWithProvider(identity.email, identity.name);
    if (!result.ok) {
      setError(result.message);
      setReturning(false);
      return;
    }
    notify(result.message);
    window.history.replaceState(null, '', window.location.pathname);
    navigate(afterSignIn(result.role), { replace: true });
  }, [signInWithProvider, navigate, next, notify]);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const result = signIn(email, password);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setError(null);
    notify(result.message);
    navigate(afterSignIn(result.role), { replace: true });
  }

  return (
    <AuthShell
      eyebrow="Account sign in"
      title="Welcome back."
      subtitle="Sign in to see your orders, track couriers and pick up your origin wishlist where you left it."
      footer={
        <>
          New to Bokataa?{' '}
          <Link to={`/signup${next !== '/' ? `?next=${encodeURIComponent(next)}` : ''}`} className="link">
            Create an account
          </Link>
          <p className="mt-2 text-[11px] text-slate-500">
            Buying for a business?{' '}
            <Link to="/sell" className="link">
              Sell on Bokataa
            </Link>
          </p>
        </>
      }
    >
      {denied && (
        <div className="mb-4 flex gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-[11.5px] leading-relaxed text-rose-800">
          <Icon name="lock" className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            <b>Access restricted.</b> That workspace is limited to Bokataa staff and verified vendors. Sign in with an
            authorised account to continue.
          </span>
        </div>
      )}

      {session && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-line bg-mint/50 px-3 py-2.5">
          <div className="min-w-0">
            <div className="truncate text-[12px] font-bold text-ink">Signed in as {session.name}</div>
            <div className="truncate text-[10.5px] text-body">{session.email}</div>
          </div>
          <Link to="/account" className="btn-outline btn-sm shrink-0">
            Account
          </Link>
        </div>
      )}

      <GoogleButton next={next} />
      <PasswordNotice context="signin" />

      <div className="my-4 flex items-center gap-3">
        <span className="h-px flex-1 bg-line" />
        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">or with email</span>
        <span className="h-px flex-1 bg-line" />
      </div>

      <form onSubmit={submit} className="space-y-3">
        <Field label="Email address">
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="input"
          />
        </Field>
        <Field label="Password">
          <input
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Your password"
            className="input"
          />
        </Field>

        <AuthError message={error} />

        <button type="submit" className="btn-primary h-11 w-full" disabled={returning}>
          {returning ? 'Completing Google sign-in…' : 'Sign in'}
        </button>
      </form>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
        <a href="mailto:support@bokataa.com?subject=Password%20help" className="hover:text-forest">
          Trouble signing in? Contact support
        </a>
        <Link to="/staff-access" className="inline-flex items-center gap-1 text-slate-300 transition hover:text-forest">
          <Icon name="shield" className="h-3 w-3" /> Staff access
        </Link>
      </div>
    </AuthShell>
  );
}
