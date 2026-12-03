import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import type { Role } from '../../types';
import { useStore } from '../../store/store';
import {
  ADMIN_EMAIL,
  ADMIN_LOGIN_PATH,
  CLAIM_ALLOWED,
  CLAIM_KEY_REQUIRED,
  isAdminEmail,
  passwordProblems,
} from '../../lib/admin';
import { isSupabaseConfigured, signInWithPassword, signUpWithPassword } from '../../lib/supabase';
import { Icon } from '../../components/Icon';
import { AuthError, AuthShell, Field } from '../../components/auth/AuthShell';

const ROLE_ROUTE: Record<Role, string> = { customer: '/', vendor: '/vendor', admin: '/admin' };

/**
 * One-time claim + sign-in for the single Super Admin identity. No demo
 * shortcuts: the account is bound to the configured admin email and its
 * credential is stored only as a salted SHA-256 digest (or created through
 * Supabase Auth when the project keys are present).
 */
export function StaffAccess() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const accounts = useStore((s) => s.accounts);
  const sessionUserId = useStore((s) => s.sessionUserId);
  const signIn = useStore((s) => s.signIn);
  const signOut = useStore((s) => s.signOut);
  const claimAdminPassword = useStore((s) => s.claimAdminPassword);
  const notify = useStore((s) => s.notify);

  const next = params.get('next');
  const admin = useMemo(() => accounts.find((a) => isAdminEmail(a.email)), [accounts]);
  const claimed = Boolean(admin?.passwordSalt && admin?.passwordHash);
  const sessionAccount = accounts.find((a) => a.id === sessionUserId);
  const hostedAuth = isSupabaseConfigured();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [claimKey, setClaimKey] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const problems = passwordProblems(password);
  const mismatch = confirm.length > 0 && confirm !== password;

  function finish(result: { ok: boolean; message: string; role?: Role }) {
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setError(null);
    notify(result.message);
    const target = next && next.startsWith('/') ? next : ROLE_ROUTE[result.role ?? 'admin'];
    navigate(target, { replace: true });
  }

  async function submitClaim(event: React.FormEvent) {
    event.preventDefault();
    if (!admin) {
      setError('No Super Admin identity is provisioned in this workspace. Reset demo data and try again.');
      return;
    }
    if (problems.length) {
      setError(`Choose a stronger password: ${problems.join(' · ')}.`);
      return;
    }
    if (password !== confirm) {
      setError('Both password fields must match.');
      return;
    }
    setBusy(true);
    try {
      if (hostedAuth) {
        try {
          await signUpWithPassword(ADMIN_EMAIL, password);
        } catch {
          // Existing hosted identity: prove the same password before claiming.
          await signInWithPassword(ADMIN_EMAIL, password);
        }
      }
      finish(claimAdminPassword(password, claimKey));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Supabase Auth rejected this claim.');
    } finally {
      setBusy(false);
    }
  }

  async function submitSignIn(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      if (hostedAuth) await signInWithPassword(ADMIN_EMAIL, password);
      finish(signIn(ADMIN_EMAIL, password));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Supabase Auth rejected this sign-in.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      eyebrow="Restricted · Super Admin only"
      title={
        claimed
          ? 'Control Tower sign-in.'
          : CLAIM_ALLOWED
            ? 'Claim the admin account.'
            : 'Staff access is locked.'
      }
      subtitle={
        claimed
          ? 'One governance identity, one password. Shoppers and vendors use the normal sign-in page.'
          : CLAIM_ALLOWED
            ? 'Set the password for the single Super Admin account. It is stored as a salted hash — never as plaintext.'
            : 'This deployment does not accept a first claim. Enable a claim key or Supabase Auth before setting the Super Admin password.'
      }
      compact
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
          <Link to="/login" className="inline-flex items-center gap-1 font-semibold text-forest hover:underline">
            <Icon name="arrowLeft" className="h-3 w-3" /> Customer sign-in
          </Link>
          <span className="inline-flex items-center gap-1 text-[10px] text-slate-400">
            <Icon name="lock" className="h-3 w-3" /> Single account · {ADMIN_LOGIN_PATH}
          </span>
        </div>
      }
    >
      <div className="mb-4 space-y-2">
        <div className="flex items-center gap-2.5 rounded-lg border border-line bg-alabaster px-3 py-2.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-mint text-forest ring-1 ring-emerald-100">
            <Icon name="shield" className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <div className="truncate text-[12px] font-bold text-ink">{ADMIN_EMAIL}</div>
            <div className="text-[10px] text-slate-500">
              {claimed ? 'Super Admin · credential claimed' : 'Super Admin · awaiting first password'}
            </div>
          </div>
          <span
            className={
              claimed
                ? 'ml-auto shrink-0 rounded bg-mint px-1.5 py-0.5 text-[8.5px] font-bold uppercase text-forest'
                : 'ml-auto shrink-0 rounded bg-amber-50 px-1.5 py-0.5 text-[8.5px] font-bold uppercase text-amber-800 ring-1 ring-amber-200'
            }
          >
            {claimed ? 'Claimed' : 'Unclaimed'}
          </span>
        </div>

        <p className="flex items-start gap-2 rounded-lg border border-line bg-white px-3 py-2 text-[10.5px] leading-relaxed text-slate-500">
          <Icon name="lock" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-forest" />
          <span>
            {hostedAuth
              ? 'Supabase Auth is connected: this claim also creates the hosted identity, then keeps a salted hash locally for preview.'
              : 'Offline preview: the credential is kept in this browser as a salted SHA-256 digest. Add Supabase keys to authenticate hosted users.'}
          </span>
        </p>
      </div>

      {sessionAccount && sessionAccount.role === 'Super Admin' ? (
        <div className="rounded-lg border border-forest/25 bg-mint/40 p-3.5">
          <div className="text-[12px] font-bold text-forest">Signed in as {sessionAccount.name}</div>
          <p className="mt-0.5 text-[10.5px] text-body">Control Tower access is active for this browser session.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link to="/admin" className="btn-primary btn-sm">
              Open Control Tower <Icon name="arrowRight" className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              className="btn-outline btn-sm"
              onClick={() => {
                signOut();
                setPassword('');
                setConfirm('');
              }}
            >
              Sign out
            </button>
          </div>
        </div>
      ) : !claimed && !CLAIM_ALLOWED ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5">
          <div className="flex items-center gap-2 text-[11.5px] font-bold text-amber-900">
            <Icon name="lock" className="h-4 w-4" /> Claiming is disabled on this deployment
          </div>
          <p className="mt-1 text-[10.5px] leading-relaxed text-amber-900/80">
            A public origin never accepts an anonymous first claim. Rebuild with{' '}
            <span className="font-mono font-semibold">VITE_ADMIN_CLAIM_KEY</span> set, or connect Supabase Auth, then open
            this page again to set the Super Admin password.
          </p>
        </div>
      ) : !claimed ? (
        <form className="space-y-3" onSubmit={submitClaim}>
          <Field label="Account email">
            <input type="email" value={ADMIN_EMAIL} readOnly disabled className="input bg-canvas text-slate-500" />
          </Field>
          {CLAIM_KEY_REQUIRED && (
            <Field label="Deployment claim key">
              <input
                type="password"
                required
                autoComplete="off"
                value={claimKey}
                onChange={(e) => setClaimKey(e.target.value)}
                placeholder="Key configured for this deployment"
                className="input font-mono"
              />
            </Field>
          )}
          <Field label="New password">
            <input
              type="password"
              required
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="12+ characters, mixed case, number, symbol"
              className="input"
            />
          </Field>
          <Field label="Confirm password">
            <input
              type="password"
              required
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Repeat the password"
              className="input"
            />
          </Field>

          <div className="rounded-lg border border-line bg-canvas px-3 py-2 text-[10.5px] leading-relaxed">
            {password.length === 0 ? (
              <span className="text-slate-500">Use at least 12 characters with upper and lower case, a number and a symbol.</span>
            ) : problems.length === 0 ? (
              <span className="inline-flex items-center gap-1.5 font-semibold text-forest">
                <Icon name="check" className="h-3.5 w-3.5" /> Password meets the policy
              </span>
            ) : (
              <span className="text-amber-800">Still needed: {problems.join(' · ')}</span>
            )}
            {mismatch && <span className="mt-1 block text-rose-700">Passwords do not match yet.</span>}
          </div>

          <AuthError message={error} />
          <button
            type="submit"
            className="btn-primary h-11 w-full"
            disabled={busy || problems.length > 0 || password !== confirm || (CLAIM_KEY_REQUIRED && claimKey.trim().length < 6)}
          >
            {busy ? 'Claiming account…' : 'Set password & claim account'}
          </button>
        </form>
      ) : (
        <form className="space-y-3" onSubmit={submitSignIn}>
          <Field label="Super Admin email">
            <input type="email" value={ADMIN_EMAIL} readOnly disabled className="input bg-canvas text-slate-500" />
          </Field>
          <Field label="Password">
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Your admin password"
              className="input"
            />
          </Field>
          <AuthError message={error} />
          <button type="submit" className="btn-primary h-11 w-full" disabled={busy}>
            {busy ? 'Verifying…' : 'Sign in to Control Tower'}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
