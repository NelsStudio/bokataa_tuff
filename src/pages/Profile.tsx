import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useStore } from '../store/store';
import type { PaymentMethod } from '../types';
import { cn, formatDateTime, formatMoney } from '../lib/format';
import { Icon } from '../components/Icon';
import { Breadcrumbs, EmptyState } from '../components/ui';
import { statusColor } from './Orders';

const TABS = [
  { id: 'profile', label: 'Profile', icon: 'user' as const },
  { id: 'addresses', label: 'Addresses', icon: 'mapPin' as const },
  { id: 'payments', label: 'Payment methods', icon: 'lock' as const },
  { id: 'orders', label: 'Order history', icon: 'package' as const },
] as const;

const CITIES = ['Lahore', 'Karachi', 'Islamabad', 'Faisalabad', 'Multan', 'Peshawar', 'Hunza', 'Sialkot'];

const emptyAddress = {
  label: 'Home',
  name: '',
  phone: '',
  line1: '',
  city: 'Lahore',
  district: 'Lahore',
  isDefault: false,
};

const emptyCard = {
  brand: 'Visa' as PaymentMethod['brand'],
  last4: '',
  expiry: '',
  label: '',
  isDefault: false,
};

export function Profile() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') ?? 'profile') as (typeof TABS)[number]['id'];

  const account = useStore((s) => s.accounts.find((a) => a.id === s.sessionUserId));
  const orders = useStore((s) => s.orders);
  const currency = useStore((s) => s.currency);
  const signOut = useStore((s) => s.signOut);
  const updateProfile = useStore((s) => s.updateProfile);
  const saveAddress = useStore((s) => s.saveAddress);
  const removeAddress = useStore((s) => s.removeAddress);
  const makeDefaultAddress = useStore((s) => s.makeDefaultAddress);
  const savePaymentMethod = useStore((s) => s.savePaymentMethod);
  const removePaymentMethod = useStore((s) => s.removePaymentMethod);
  const makeDefaultPaymentMethod = useStore((s) => s.makeDefaultPaymentMethod);

  const [profile, setProfile] = useState({ name: account?.name ?? '', phone: account?.phone ?? '' });
  const [addressForm, setAddressForm] = useState(emptyAddress);
  const [cardForm, setCardForm] = useState(emptyCard);
  const [formError, setFormError] = useState('');

  const myOrders = useMemo(
    () => (account ? orders.filter((o) => o.email.toLowerCase() === account.email.toLowerCase()) : []),
    [orders, account],
  );

  if (!account) {
    return (
      <div className="container-page py-16">
        <div className="mx-auto max-w-md rounded-2xl border border-line bg-white p-7 text-center">
          <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-mint text-forest">
            <Icon name="user" className="h-6 w-6" />
          </div>
          <h1 className="font-display text-[26px] font-semibold tracking-[-0.02em] text-ink">Sign in to open your profile</h1>
          <p className="mt-2 text-[13px] leading-relaxed text-body">
            Saved addresses, payment methods and order history live behind your Bokataa account.
          </p>
          <div className="mt-5 flex justify-center gap-2">
            <Link to="/login?next=%2Fprofile" className="btn-primary">
              Sign in
            </Link>
            <Link to="/signup" className="btn-outline">
              Create account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const addresses = account.addresses ?? [];
  const methods = account.paymentMethods ?? [];

  return (
    <div className="container-page py-6 lg:py-10">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'My profile' }]} />

      <div className="mt-4 flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-center gap-4">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-forest font-display text-lg font-semibold text-white">
            {account.name
              .split(' ')
              .map((n) => n[0])
              .slice(0, 2)
              .join('')}
          </span>
          <div className="min-w-0">
            <div className="eyebrow">My profile</div>
            <h1 className="truncate font-display text-[28px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[34px]">
              {account.name}
            </h1>
            <p className="truncate text-[12.5px] text-body">
              {account.email} · {account.role} · member since{' '}
              {new Date(account.joined).toLocaleDateString('en-PK', { month: 'short', year: 'numeric' })}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/orders" className="btn-outline btn-sm">
            <Icon name="package" className="h-3.5 w-3.5" /> All orders
          </Link>
          <button
            onClick={() => {
              signOut();
              navigate('/');
            }}
            className="btn-ghost btn-sm text-rose-700 hover:bg-rose-50"
          >
            <Icon name="logout" className="h-3.5 w-3.5" /> Sign out
          </button>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[240px_1fr]">
        <nav aria-label="Profile sections" className="lg:sticky lg:top-24 lg:self-start">
          <div className="flex gap-1 overflow-x-auto rounded-2xl border border-line bg-white p-1.5 scrollbar-none lg:flex-col">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setParams(t.id === 'profile' ? {} : { tab: t.id }, { replace: true })}
                aria-current={tab === t.id ? 'page' : undefined}
                className={cn(
                  'flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-left text-[12.5px] font-semibold transition',
                  tab === t.id ? 'bg-mint text-forest' : 'text-body hover:bg-alabaster hover:text-ink',
                )}
              >
                <Icon name={t.icon} className="h-4 w-4" />
                {t.label}
                {t.id === 'addresses' && addresses.length > 0 && (
                  <span className="ml-auto text-[10px] font-bold text-slate-500">{addresses.length}</span>
                )}
                {t.id === 'payments' && methods.length > 0 && (
                  <span className="ml-auto text-[10px] font-bold text-slate-500">{methods.length}</span>
                )}
                {t.id === 'orders' && myOrders.length > 0 && (
                  <span className="ml-auto text-[10px] font-bold text-slate-500">{myOrders.length}</span>
                )}
              </button>
            ))}
          </div>
        </nav>

        <div className="min-w-0">
          {tab === 'profile' && (
            <div className="space-y-4">
              <section className="rounded-2xl border border-line bg-white p-5">
                <h2 className="font-display text-[21px] font-semibold tracking-[-0.015em] text-ink">Personal details</h2>
                <p className="mt-1 text-[12px] text-body">Used on invoices, courier manifests and delivery calls.</p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="profile-name">Full name</label>
                    <input
                      id="profile-name"
                      className="input"
                      value={profile.name}
                      onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="profile-phone">Phone</label>
                    <input
                      id="profile-phone"
                      className="input"
                      value={profile.phone}
                      onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                      placeholder="+92 300 0000 000"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="label" htmlFor="profile-email">Email</label>
                    <input id="profile-email" className="input bg-canvas text-slate-500" value={account.email} readOnly disabled />
                    <p className="mt-1 text-[10.5px] text-slate-500">Email changes are handled by support to protect order history.</p>
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-2">
                  <button
                    onClick={() => {
                      const result = updateProfile(profile);
                      setFormError(result.ok ? '' : result.message);
                    }}
                    className="btn-primary"
                  >
                    Save changes
                  </button>
                  <Link to="/account" className="btn-ghost">
                    Delivery & currency settings
                  </Link>
                </div>
              </section>

              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  { label: 'Orders placed', value: myOrders.length, icon: 'package' as const },
                  { label: 'Saved addresses', value: addresses.length, icon: 'mapPin' as const },
                  { label: 'Payment methods', value: methods.length, icon: 'lock' as const },
                ].map((s) => (
                  <div key={s.label} className="rounded-2xl border border-line bg-white p-4">
                    <Icon name={s.icon} className="h-4 w-4 text-forest" />
                    <div className="mt-2 font-display text-[24px] font-semibold text-ink">{s.value}</div>
                    <div className="text-[10.5px] uppercase tracking-[0.12em] text-slate-500">{s.label}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'addresses' && (
            <div className="space-y-4">
              <section className="rounded-2xl border border-line bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-[21px] font-semibold tracking-[-0.015em] text-ink">Delivery addresses</h2>
                    <p className="mt-1 text-[12px] text-body">The default address is pre-filled at checkout.</p>
                  </div>
                  <span className="badge">{addresses.length} saved</span>
                </div>

                {addresses.length === 0 ? (
                  <p className="mt-4 rounded-xl bg-alabaster px-4 py-5 text-center text-[12px] text-body">
                    No addresses yet. Add your first one below — it saves to this browser.
                  </p>
                ) : (
                  <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                    {addresses.map((a) => (
                      <li
                        key={a.id}
                        className={cn(
                          'rounded-xl border p-4',
                          a.isDefault ? 'border-forest/40 bg-mint/30' : 'border-line bg-white',
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[12.5px] font-bold text-ink">{a.label}</span>
                          {a.isDefault && <span className="badge">Default</span>}
                        </div>
                        <div className="mt-1.5 text-[11.5px] leading-relaxed text-body">
                          {a.name} · {a.phone}
                          <br />
                          {a.line1}
                          <br />
                          {a.city}, {a.district}
                        </div>
                        <div className="mt-3 flex items-center gap-3 text-[10.5px] font-semibold">
                          {!a.isDefault && (
                            <button onClick={() => makeDefaultAddress(a.id)} className="text-forest hover:underline">
                              Make default
                            </button>
                          )}
                          <button onClick={() => removeAddress(a.id)} className="text-rose-700 hover:underline">
                            Remove
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="rounded-2xl border border-line bg-white p-5">
                <h3 className="font-display text-[18px] font-semibold text-ink">Add an address</h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="label">Label</label>
                    <input className="input" value={addressForm.label} onChange={(e) => setAddressForm({ ...addressForm, label: e.target.value })} placeholder="Home, office, studio" />
                  </div>
                  <div>
                    <label className="label">Recipient</label>
                    <input className="input" value={addressForm.name} onChange={(e) => setAddressForm({ ...addressForm, name: e.target.value })} placeholder={account.name} />
                  </div>
                  <div>
                    <label className="label">Phone</label>
                    <input className="input" value={addressForm.phone} onChange={(e) => setAddressForm({ ...addressForm, phone: e.target.value })} placeholder="+92 300 0000 000" />
                  </div>
                  <div>
                    <label className="label">City</label>
                    <select
                      className="input"
                      value={addressForm.city}
                      onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value, district: e.target.value })}
                    >
                      {CITIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="label">Street address</label>
                    <textarea
                      className="input min-h-[72px]"
                      value={addressForm.line1}
                      onChange={(e) => setAddressForm({ ...addressForm, line1: e.target.value })}
                      placeholder="House / flat, street, block, landmark"
                    />
                  </div>
                </div>
                <button
                  onClick={() => {
                    const result = saveAddress(addressForm);
                    setFormError(result.ok ? '' : result.message);
                    if (result.ok) setAddressForm(emptyAddress);
                  }}
                  className="btn-primary mt-3"
                >
                  Save address
                </button>
              </section>
            </div>
          )}

          {tab === 'payments' && (
            <div className="space-y-4">
              <section className="rounded-2xl border border-line bg-white p-5">
                <h2 className="font-display text-[21px] font-semibold tracking-[-0.015em] text-ink">Saved payment methods</h2>
                <p className="mt-1 text-[12px] leading-relaxed text-body">
                  Only the card brand, last four digits and expiry are stored. Full card numbers never touch Bokataa storage.
                </p>

                {methods.length === 0 ? (
                  <p className="mt-4 rounded-xl bg-alabaster px-4 py-5 text-center text-[12px] text-body">
                    No saved methods. Cash on delivery always works without saving anything.
                  </p>
                ) : (
                  <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                    {methods.map((m) => (
                      <li
                        key={m.id}
                        className={cn(
                          'rounded-xl border p-4',
                          m.isDefault ? 'border-forest/40 bg-mint/30' : 'border-line bg-white',
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[12.5px] font-bold text-ink">{m.label}</span>
                          {m.isDefault && <span className="badge">Default</span>}
                        </div>
                        <div className="mt-1 text-[11.5px] text-body">
                          {m.brand}
                          {m.last4 && ` •••• ${m.last4}`} {m.expiry && `· expires ${m.expiry}`}
                        </div>
                        <div className="mt-3 flex items-center gap-3 text-[10.5px] font-semibold">
                          {!m.isDefault && (
                            <button onClick={() => makeDefaultPaymentMethod(m.id)} className="text-forest hover:underline">
                              Make default
                            </button>
                          )}
                          <button onClick={() => removePaymentMethod(m.id)} className="text-rose-700 hover:underline">
                            Remove
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="rounded-2xl border border-line bg-white p-5">
                <h3 className="font-display text-[18px] font-semibold text-ink">Add a payment method</h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="label">Brand</label>
                    <select
                      className="input"
                      value={cardForm.brand}
                      onChange={(e) => setCardForm({ ...cardForm, brand: e.target.value as PaymentMethod['brand'] })}
                    >
                      {['Visa', 'Mastercard', 'Raast', 'Cash on delivery'].map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label">Last four digits</label>
                    <input
                      className="input"
                      inputMode="numeric"
                      maxLength={4}
                      value={cardForm.last4}
                      onChange={(e) => setCardForm({ ...cardForm, last4: e.target.value.replace(/\D/g, '') })}
                      placeholder="4242"
                      disabled={cardForm.brand === 'Cash on delivery'}
                    />
                  </div>
                  <div>
                    <label className="label">Expiry</label>
                    <input
                      className="input"
                      value={cardForm.expiry}
                      onChange={(e) => setCardForm({ ...cardForm, expiry: e.target.value })}
                      placeholder="MM / YY"
                      disabled={cardForm.brand === 'Cash on delivery'}
                    />
                  </div>
                  <div>
                    <label className="label">Nickname (optional)</label>
                    <input
                      className="input"
                      value={cardForm.label}
                      onChange={(e) => setCardForm({ ...cardForm, label: e.target.value })}
                      placeholder="Personal card"
                    />
                  </div>
                </div>
                <button
                  onClick={() => {
                    const result = savePaymentMethod(cardForm);
                    setFormError(result.ok ? '' : result.message);
                    if (result.ok) setCardForm(emptyCard);
                  }}
                  className="btn-primary mt-3"
                >
                  Save method
                </button>
              </section>
            </div>
          )}

          {tab === 'orders' && (
            <section className="rounded-2xl border border-line bg-white">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-4">
                <div>
                  <h2 className="font-display text-[21px] font-semibold tracking-[-0.015em] text-ink">Order history</h2>
                  <p className="mt-1 text-[12px] text-body">Every order placed with {account.email}.</p>
                </div>
                <Link to="/track" className="btn-outline btn-sm">
                  <Icon name="truck" className="h-3.5 w-3.5" /> Track by ID
                </Link>
              </div>

              {myOrders.length === 0 ? (
                <div className="p-5">
                  <EmptyState
                    title="No orders on this account yet"
                    body="Your first origin parcel will appear here with its tracking timeline."
                    action={
                      <Link to="/shop" className="btn-primary btn-sm">
                        Browse the market
                      </Link>
                    }
                  />
                </div>
              ) : (
                <ul className="divide-y divide-line">
                  {myOrders.map((o) => (
                    <li key={o.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[12px] font-bold text-ink">{o.trackingId}</span>
                          <span className={cn('rounded px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wide', statusColor(o.status))}>
                            {o.status.replace(/_/g, ' ')}
                          </span>
                        </div>
                        <div className="mt-0.5 truncate text-[11px] text-body">
                          {formatDateTime(o.createdAt)} · {o.items.length} line(s) · {o.city}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[12.5px] font-bold text-ink">{formatMoney(o.total, currency)}</div>
                        <div className="text-[10px] text-slate-500">{o.payment.toUpperCase()}</div>
                      </div>
                      <Link to={`/track/${o.trackingId}`} className="btn-outline btn-sm shrink-0">
                        Track
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {formError && (
            <div className="mt-3 flex items-center gap-2 rounded-lg bg-rose-50 px-3 py-2 text-[11.5px] font-semibold text-rose-700">
              <Icon name="alert" className="h-4 w-4" /> {formError}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
