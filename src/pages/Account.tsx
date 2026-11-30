import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../store/store';
import { useUiStore } from '../store/ui';
import { cn, formatMoney } from '../lib/format';
import { Icon } from '../components/Icon';
import { Breadcrumbs } from '../components/ui';

const CITIES = ['Lahore', 'Karachi', 'Islamabad', 'Faisalabad', 'Multan', 'Peshawar'];

export function Account() {
  const navigate = useNavigate();
  const accounts = useStore((s) => s.accounts);
  const sessionUserId = useStore((s) => s.sessionUserId);
  const signOut = useStore((s) => s.signOut);
  const notify = useStore((s) => s.notify);
  const currency = useStore((s) => s.currency);
  const setCurrency = useStore((s) => s.setCurrency);
  const orders = useStore((s) => s.orders);
  const wishlist = useUiStore((s) => s.wishlist);
  const deliverCity = useUiStore((s) => s.deliverCity);
  const setDeliverCity = useUiStore((s) => s.setDeliverCity);
  const setWishlistOpen = useUiStore((s) => s.setWishlistOpen);
  const setNotifOpen = useStore((s) => s.setNotifOpen);

  const account = accounts.find((a) => a.id === sessionUserId);

  if (!account) {
    return (
      <div className="container-page py-14">
        <div className="mx-auto max-w-md rounded-xl border border-line bg-white p-6 text-center">
          <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-mint text-forest">
            <Icon name="user" className="h-6 w-6" />
          </div>
          <h1 className="font-display text-xl font-extrabold text-ink">Sign in to see your account</h1>
          <p className="mt-1 text-sm text-body">Orders, wishlists and delivery preferences live behind your Bokataa login.</p>
          <div className="mt-4 flex justify-center gap-2">
            <Link to="/login?next=%2Faccount" className="btn-primary">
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

  const myOrders = orders.filter((o) => o.email.toLowerCase() === account.email.toLowerCase());

  return (
    <div className="container-page py-6">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Account settings' }]} />
      <div className="mt-3 grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="rounded-xl border border-line bg-white p-5">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-forest text-sm font-bold text-white">
              {account.name
                .split(' ')
                .map((n) => n[0])
                .slice(0, 2)
                .join('')}
            </span>
            <div className="min-w-0">
              <h1 className="truncate font-display text-xl font-extrabold text-ink">{account.name}</h1>
              <p className="truncate text-[12px] text-body">
                {account.email} · {account.role}
                {account.vendorId ? ` · ${account.vendorId}` : ''}
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-line bg-alabaster/60 p-3">
              <div className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-slate-500">Delivery city</div>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {CITIES.map((city) => (
                  <button
                    key={city}
                    onClick={() => {
                      setDeliverCity(city);
                      notify(`Delivering to ${city}`);
                    }}
                    className={cn(
                      'rounded-md border px-2 py-1 text-[11px] font-semibold transition',
                      deliverCity === city ? 'border-forest bg-mint text-forest' : 'border-line text-body hover:border-forest/30',
                    )}
                  >
                    {city}
                  </button>
                ))}
              </div>
            </div>
            <div className="rounded-lg border border-line bg-alabaster/60 p-3">
              <div className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-slate-500">Display currency</div>
              <div className="mt-1.5 flex gap-1">
                {(['PKR', 'SAR', 'USD'] as const).map((code) => (
                  <button
                    key={code}
                    onClick={() => setCurrency(code)}
                    className={cn(
                      'flex-1 rounded-md border px-2 py-1 text-[11px] font-bold transition',
                      currency === code ? 'border-forest bg-mint text-forest' : 'border-line text-body hover:border-forest/30',
                    )}
                  >
                    {code}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <dl className="mt-4 grid gap-2 text-[12px] sm:grid-cols-2">
            {[
              ['Member since', new Date(account.joined).toLocaleDateString('en-PK', { month: 'short', year: 'numeric' })],
              ['Account status', account.status],
              ['Orders on this email', String(myOrders.length)],
              ['Origin wishlist', `${wishlist.length} saved`],
            ].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between rounded-lg border border-line px-3 py-2">
                <dt className="text-slate-500">{k}</dt>
                <dd className="font-semibold text-ink">{v}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-5 flex flex-wrap gap-2">
            <Link to="/orders" className="btn-outline">
              <Icon name="package" className="h-4 w-4" /> My orders
            </Link>
            <Link to="/track" className="btn-outline">
              <Icon name="truck" className="h-4 w-4" /> Track a shipment
            </Link>
            <button
              onClick={() => {
                signOut();
                navigate('/');
              }}
              className="btn-ghost text-rose-600 hover:bg-rose-50 hover:text-rose-700"
            >
              <Icon name="logout" className="h-4 w-4" /> Sign out
            </button>
          </div>
        </div>

        <aside className="space-y-3">
          <div className="rounded-xl border border-line bg-white p-4">
            <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">Shortcuts</div>
            <div className="mt-2 space-y-1">
              <button onClick={() => setWishlistOpen(true)} className="mega-link w-full">
                <span className="flex items-center gap-2">
                  <Icon name="heart" className="h-3.5 w-3.5 text-slate-400" /> Wishlist
                </span>
                <span className="text-[10px] text-slate-400">{wishlist.length}</span>
              </button>
              <button onClick={() => setNotifOpen(true)} className="mega-link w-full">
                <span className="flex items-center gap-2">
                  <Icon name="bell" className="h-3.5 w-3.5 text-slate-400" /> Notifications
                </span>
                <Icon name="chevronRight" className="h-3 w-3 text-slate-300" />
              </button>
              <Link to="/sell" className="mega-link">
                <span className="flex items-center gap-2">
                  <Icon name="store" className="h-3.5 w-3.5 text-slate-400" /> Sell on Bokataa
                </span>
                <Icon name="arrowRight" className="h-3 w-3 text-slate-300" />
              </Link>
            </div>
          </div>

          {myOrders.length > 0 && (
            <div className="rounded-xl border border-line bg-alabaster p-4">
              <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">Latest order</div>
              <div className="mt-1.5 text-[12px] font-bold text-ink">{myOrders[0].id}</div>
              <div className="text-[11px] text-body">
                {myOrders[0].status.replace(/_/g, ' ').toLowerCase()} · {formatMoney(myOrders[0].total, currency)}
              </div>
              <Link to={`/track/${myOrders[0].trackingId || myOrders[0].id}`} className="btn-outline btn-sm mt-2 w-full">
                Track shipment
              </Link>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
