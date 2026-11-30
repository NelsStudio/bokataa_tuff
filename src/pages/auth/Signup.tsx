import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useStore } from '../../store/store';
import { readOAuthIdentity } from '../../lib/supabase';
import { cn } from '../../lib/format';
import {
  AuthError,
  AuthShell,
  Field,
  GoogleButton,
  PasswordNotice,
  destinationFor,
  nextPath,
} from '../../components/auth/AuthShell';

export function Signup() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const signUp = useStore((s) => s.signUp);
  const signInWithProvider = useStore((s) => s.signInWithProvider);
  const notify = useStore((s) => s.notify);

  const next = nextPath(params.toString());
  const [kind, setKind] = useState<'customer' | 'vendor'>('customer');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const identity = readOAuthIdentity();
    if (!identity) return;
    const result = signInWithProvider(identity.email, identity.name);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    notify(result.message);
    window.history.replaceState(null, '', window.location.pathname);
    navigate(destinationFor(result.role, next), { replace: true });
  }, [signInWithProvider, navigate, next, notify]);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const result = signUp({ name, email, password, role: kind });
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setError(null);
    notify(result.message);
    if (kind === 'vendor') {
      navigate('/sell#apply', { replace: true });
      return;
    }
    navigate(destinationFor(result.role, next), { replace: true });
  }

  return (
    <AuthShell
      eyebrow={kind === 'vendor' ? 'Seller registration' : 'Create account'}
      title={kind === 'vendor' ? 'Open your seller account.' : 'Start your Bokataa account.'}
      subtitle={
        kind === 'vendor'
          ? 'Create your seller login, then submit your origin KYC dossier in the same flow. Nothing goes live until governance verifies you.'
          : 'One account for orders, tracking, wishlists and origin alerts across every Bokataa market.'
      }
      footer={
        <>
          Already have an account?{' '}
          <Link to={`/login${next !== '/' ? `?next=${encodeURIComponent(next)}` : ''}`} className="link">
            Sign in
          </Link>
        </>
      }
    >
      <div className="mb-4 grid grid-cols-2 gap-1 rounded-lg border border-line bg-canvas p-1">
        {[
          { id: 'customer' as const, label: 'Shop as a customer' },
          { id: 'vendor' as const, label: 'Sell on Bokataa' },
        ].map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => setKind(option.id)}
            className={cn(
              'rounded-md px-2 py-1.5 text-[11.5px] font-bold transition',
              kind === option.id ? 'bg-white text-forest shadow-sm ring-1 ring-line' : 'text-body hover:text-ink',
            )}
          >
            {option.label}
          </button>
        ))}
      </div>

      <GoogleButton next={next} />
      <PasswordNotice context="signup" />

      <div className="my-4 flex items-center gap-3">
        <span className="h-px flex-1 bg-line" />
        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">or with email</span>
        <span className="h-px flex-1 bg-line" />
      </div>

      <form onSubmit={submit} className="space-y-3">
        <Field label={kind === 'vendor' ? 'Owner / founder name' : 'Full name'}>
          <input
            required
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ayesha Khan"
            className="input"
          />
        </Field>
        <Field label={kind === 'vendor' ? 'Business email' : 'Email address'}>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={kind === 'vendor' ? 'you@yourbrand.pk' : 'you@example.com'}
            className="input"
          />
        </Field>
        <Field label="Password" hint="At least 8 characters.">
          <input
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Create a password"
            className="input"
          />
        </Field>

        <AuthError message={error} />

        <button type="submit" className="btn-primary h-11 w-full">
          {kind === 'vendor' ? 'Create seller account' : 'Create account'}
        </button>
      </form>

      <p className="mt-3 text-[10.5px] leading-relaxed text-slate-500">
        By continuing you agree to Bokataa&apos;s marketplace terms, origin-verification policy and privacy notice.
        Seller accounts also accept the commission schedule shown on{' '}
        <Link to="/sell" className="font-semibold text-forest hover:underline">
          Sell on Bokataa
        </Link>
        .
      </p>
    </AuthShell>
  );
}
