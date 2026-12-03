import { useEffect, useMemo, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useStore } from '../../store/store';
import { useUiStore } from '../../store/ui';
import type { Currency } from '../../types';
import { cn, formatMoney } from '../../lib/format';
import { BrandLink, BokataaLogo } from '../Brand';
import { Icon } from '../Icon';
import { CountryFlag } from '../CountryFlag';
import { ProductImage } from '../ProductImage';

const CITIES = ['Lahore', 'Karachi', 'Islamabad', 'Faisalabad', 'Multan', 'Peshawar'];
const CURRENCIES: { code: Currency; label: string }[] = [
  { code: 'PKR', label: '₨ Rupee' },
  { code: 'SAR', label: '﷼ Riyal' },
  { code: 'USD', label: '$ Dollar' },
];

function statusLabel(status: string) {
  return status === 'LIVE' ? 'LIVE' : status === 'MAINTENANCE' ? 'MAINT.' : 'Coming soon';
}

function AccountMenuItem({
  icon,
  label,
  to,
  onClick,
  trailing,
}: {
  icon: ComponentProps<typeof Icon>['name'];
  label: string;
  to?: string;
  onClick: () => void;
  trailing?: ReactNode;
}) {
  const content = (
    <>
      <Icon name={icon} className="h-4 w-4 shrink-0 text-slate-400" />
      <span className="truncate">{label}</span>
      {trailing && <span className="ml-auto shrink-0">{trailing}</span>}
    </>
  );
  const cls =
    'flex w-full items-center gap-2.5 border-t border-line px-4 py-2.5 text-left text-xs font-medium text-body transition hover:bg-canvas hover:text-forest';
  if (to) {
    return (
      <Link to={to} onClick={onClick} className={cls}>
        {content}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} className={cls}>
      {content}
    </button>
  );
}

function ScopeRow({
  active,
  icon,
  flag,
  label,
  meta,
  onSelect,
}: {
  active: boolean;
  icon: ComponentProps<typeof Icon>['name'];
  flag?: string;
  label: string;
  meta: string;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={active}
      onClick={onSelect}
      className={cn(
        'flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left transition duration-150',
        active ? 'bg-mint text-forest' : 'text-body hover:bg-emerald-50/80 hover:text-forest',
      )}
    >
      <span
        className={cn(
          'grid h-9 w-9 shrink-0 place-items-center rounded-lg transition',
          active ? 'bg-white text-forest ring-1 ring-forest/15' : 'bg-canvas text-slate-500',
        )}
      >
        {flag ? <CountryFlag code={flag} className="h-4 w-6" /> : <Icon name={icon} className="h-4 w-4" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-bold leading-tight">{label}</span>
        <span className="mt-0.5 block truncate text-[10.5px] font-medium text-slate-500">{meta}</span>
      </span>
      {active && <Icon name="check" className="h-4 w-4 shrink-0 text-forest" />}
    </button>
  );
}

export function Header() {
  const navigate = useNavigate();
  const location = useLocation();
  const currency = useStore((s) => s.currency);
  const setCurrency = useStore((s) => s.setCurrency);
  const countries = useStore((s) => s.countries);
  const activeCountry = useStore((s) => s.activeCountry);
  const setActiveCountry = useStore((s) => s.setActiveCountry);
  const cart = useStore((s) => s.cart);
  const emails = useStore((s) => s.emails);
  const setCartOpen = useStore((s) => s.setCartOpen);
  const setNotifOpen = useStore((s) => s.setNotifOpen);
  const accounts = useStore((s) => s.accounts);
  const sessionUserId = useStore((s) => s.sessionUserId);
  const signOut = useStore((s) => s.signOut);
  const products = useStore((s) => s.products);
  const vendors = useStore((s) => s.vendors);
  const role = useStore((s) => s.role);

  const wishlist = useUiStore((s) => s.wishlist);
  const setWishlistOpen = useUiStore((s) => s.setWishlistOpen);
  const setConciergeOpen = useUiStore((s) => s.setConciergeOpen);
  const deliverCity = useUiStore((s) => s.deliverCity);
  const setDeliverCity = useUiStore((s) => s.setDeliverCity);
  const notify = useStore((s) => s.notify);

  const [query, setQuery] = useState('');
  const [scope, setScope] = useState('all');
  const [searchFocus, setSearchFocus] = useState(false);
  const [scopeOpen, setScopeOpen] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [deliverOpen, setDeliverOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [cartBump, setCartBump] = useState(0);

  const country = countries.find((c) => c.code === activeCountry) ?? countries[0];
  const cartCount = cart.reduce((s, l) => s + l.qty, 0);
  const previousCart = useRef(cartCount);
  useEffect(() => {
    if (cartCount > previousCart.current) setCartBump((b) => b + 1);
    previousCart.current = cartCount;
  }, [cartCount]);
  const unread = emails.filter((e) => !e.read).length;
  const sessionAccount = accounts.find((a) => a.id === sessionUserId);
  const firstName = sessionAccount?.name.split(' ')[0];
  const categories = useMemo(() => Array.from(new Set(products.map((p) => p.category))).sort(), [products]);
  const regions = useMemo(() => Array.from(new Set(products.filter((p) => p.published).map((p) => p.region))), [products]);
  const liveCountries = countries.filter((c) => c.status === 'LIVE');
  const soonCountries = countries.filter((c) => c.status !== 'LIVE');

  const published = useMemo(() => products.filter((p) => p.published), [products]);
  const scopeCountries = countries.filter((c) => c.code === 'PK' || c.code === 'SA');
  const scopeName =
    scope === 'all'
      ? 'All'
      : scope.startsWith('c:')
        ? scope.slice(2)
        : countries.find((c) => c.code === scope.slice(2))?.name ?? 'All';
  const scopeIcons: Record<string, ComponentProps<typeof Icon>['name']> = {
    'Gourmet & Pantry': 'gift',
    'Natural Wellness & Oils': 'sparkles',
    'Regional Crafts & Heritage': 'layers',
    'Sports & Handcrafted Goods': 'star',
    'Textiles & Leather': 'tag',
  };

  useEffect(() => {
    setMenuOpen(false);
    setPrefsOpen(false);
    setDeliverOpen(false);
    setAccountOpen(false);
    setSearchFocus(false);
    setScopeOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!scopeOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setScopeOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [scopeOpen]);

  const suggestions = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase();
    return products
      .filter((p) => p.published)
      .filter((p) =>
        scope === 'all'
          ? true
          : scope.startsWith('c:')
            ? p.category === scope.slice(2)
            : scope.startsWith('r:')
              ? p.region === scope.slice(2)
              : scope.startsWith('k:')
                ? p.country === scope.slice(2)
                : true,
      )
      .filter((p) => {
        const vendor = vendors.find((v) => v.id === p.vendorId);
        return (
          p.title.toLowerCase().includes(q) ||
          p.region.toLowerCase().includes(q) ||
          p.city.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q)) ||
          (vendor?.brand.toLowerCase().includes(q) ?? false)
        );
      })
      .slice(0, 6);
  }, [query, products, scope, vendors]);

  function runSearch() {
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (scope.startsWith('c:')) params.set('category', scope.slice(2));
    if (scope.startsWith('r:')) params.set('region', scope.slice(2));
    if (scope.startsWith('k:')) setActiveCountry(scope.slice(2));
    const qs = params.toString();
    navigate(qs ? `/search?${qs}` : '/search');
    setSearchFocus(false);
    setScopeOpen(false);
  }

  function pickCountry(code: string) {
    const next = countries.find((c) => c.code === code);
    setActiveCountry(code);
    if (next) setCurrency(next.currency);
    setDeliverOpen(false);
    setPrefsOpen(false);
    if (next) notify(next.status === 'LIVE' ? `${next.name} market is live` : `${next.name} — launching soon`, next.status === 'LIVE' ? 'success' : 'info');
  }

  /* ---------------------------------------------------------------- search */
  const searchfield = () => (
    <div className="relative w-full">
      <div
        className={cn(
          'flex h-[52px] items-stretch overflow-hidden rounded-full border bg-white transition duration-200',
          scopeOpen
            ? 'border-forest/40 shadow-[0_0_0_4px_rgba(16,185,129,0.12)]'
            : searchFocus
              ? 'border-jade/60 shadow-[0_0_0_4px_rgba(16,185,129,0.14)]'
              : 'border-line hover:border-forest/30 hover:shadow-sm',
        )}
      >
        <button
          type="button"
          onClick={() => {
            setScopeOpen((v) => !v);
            setSearchFocus(false);
          }}
          className={cn(
            'flex h-full shrink-0 items-center gap-1.5 rounded-l-full border-r border-line pl-3.5 pr-2.5 text-left text-[11.5px] font-bold text-ink transition hover:bg-mint/60 focus:outline-none focus-visible:bg-mint sm:pl-4 sm:text-[12px]',
            scopeOpen && 'bg-mint text-forest',
          )}
          aria-haspopup="listbox"
          aria-expanded={scopeOpen}
          aria-label={`Search scope: ${scopeName}`}
        >
          <span className="max-w-[88px] truncate sm:max-w-[148px]">{scopeName}</span>
          <Icon name="chevronDown" className={cn('h-3.5 w-3.5 shrink-0 text-slate-400 transition', scopeOpen && 'rotate-180 text-forest')} />
        </button>

        <div className="relative flex min-w-0 flex-1 items-center">
          <Icon name="search" className="pointer-events-none absolute left-3.5 h-[18px] w-[18px] text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => {
              setSearchFocus(true);
              setScopeOpen(false);
            }}
            onBlur={() => window.setTimeout(() => setSearchFocus(false), 140)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') runSearch();
              if (e.key === 'Escape') setSearchFocus(false);
            }}
            placeholder="Search origins, crafts, foods…"
            className="h-full w-full min-w-0 bg-transparent pl-10 pr-2 text-[14px] text-ink placeholder:text-slate-400 focus:outline-none"
            aria-label="Search Bokataa"
          />
          {query && (
            <button onClick={() => setQuery('')} className="mr-1 grid h-6 w-6 place-items-center rounded-full text-slate-400 transition hover:bg-canvas hover:text-ink" aria-label="Clear search">
              <Icon name="close" className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <button
          onClick={runSearch}
          className="my-1.5 mr-1.5 inline-flex shrink-0 items-center gap-2 rounded-full bg-forest px-4 text-white shadow-sm transition hover:bg-forestDark active:scale-[0.98] sm:px-5"
          aria-label="Run search"
        >
          <Icon name="search" className="h-[18px] w-[18px]" />
          <span className="text-[12px] font-bold sm:text-[12.5px]">Search</span>
        </button>
      </div>

      {scopeOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setScopeOpen(false)} />
          <div
            role="listbox"
            aria-label="Choose search scope"
            className="absolute left-0 top-[calc(100%+10px)] z-50 w-[min(420px,calc(100vw-24px))] origin-top-left overflow-hidden rounded-2xl border border-line bg-white shadow-2xl animate-scale-in sm:w-[390px]"
          >
            <div className="max-h-[min(72vh,620px)] overflow-y-auto p-4">
              <div className="flex items-center justify-between pb-1.5">
                <span className="text-[9.5px] font-bold uppercase tracking-[0.18em] text-slate-500">Search in</span>
                <button
                  onClick={() => setScopeOpen(false)}
                  className="rounded-md p-1 text-slate-400 transition hover:bg-canvas hover:text-ink"
                  aria-label="Close search scope"
                >
                  <Icon name="close" className="h-4 w-4" />
                </button>
              </div>

              <ScopeRow
                active={scope === 'all'}
                icon="layers"
                label="All products"
                meta={`${published.length} live listings across every origin`}
                onSelect={() => {
                  setScope('all');
                  setScopeOpen(false);
                }}
              />

              <div className="mt-3 border-t border-line pt-3">
                <div className="mb-1 px-1 text-[9.5px] font-bold uppercase tracking-[0.18em] text-slate-500">Shop by category</div>
                {categories.map((c) => (
                  <ScopeRow
                    key={c}
                    active={scope === `c:${c}`}
                    icon={scopeIcons[c] ?? 'layers'}
                    label={c}
                    meta={`${published.filter((p) => p.category === c).length} listings`}
                    onSelect={() => {
                      setScope(`c:${c}`);
                      setScopeOpen(false);
                    }}
                  />
                ))}
              </div>

              <div className="mt-3 border-t border-line pt-3">
                <div className="mb-1 px-1 text-[9.5px] font-bold uppercase tracking-[0.18em] text-slate-500">Shop by country</div>
                {scopeCountries.map((c) => (
                  <ScopeRow
                    key={c.code}
                    active={scope === `k:${c.code}`}
                    icon="globe"
                    flag={c.code}
                    label={c.name}
                    meta={`${published.filter((p) => p.country === c.code).length} listings · ${c.status === 'LIVE' ? 'Live now' : 'Coming soon'}`}
                    onSelect={() => {
                      setScope(`k:${c.code}`);
                      setScopeOpen(false);
                    }}
                  />
                ))}
              </div>

              <div className="mt-3 flex items-center gap-1.5 rounded-xl bg-canvas px-3 py-2 text-[10px] text-slate-500">
                <Icon name="info" className="h-3.5 w-3.5 shrink-0 text-forest" />
                Choose a scope, or press <kbd className="rounded bg-white px-1 py-0.5 font-sans ring-1 ring-line">Esc</kbd> to close.
              </div>
            </div>
          </div>
        </>
      )}

      {searchFocus && query.trim() && (
        <div className="absolute inset-x-0 top-[calc(100%+8px)] z-50 overflow-hidden rounded-2xl border border-line bg-white shadow-2xl animate-drop-in">
          {suggestions.length === 0 ? (
            <div className="px-4 py-5 text-center text-xs text-body">
              No origin match for <span className="font-semibold text-ink">“{query}”</span>. Try a region like Hunza, Multan or Sindh.
            </div>
          ) : (
            <>
              <div className="border-b border-line bg-canvas px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                {suggestions.length} live origin matches
              </div>
              {suggestions.map((p) => {
                const vendor = vendors.find((v) => v.id === p.vendorId);
                return (
                  <Link
                    key={p.id}
                    to={`/product/${p.id}`}
                    onClick={() => setSearchFocus(false)}
                    className="flex items-center gap-3 px-3 py-2 transition hover:bg-mint/60"
                  >
                    <div className="h-9 w-9 overflow-hidden rounded border border-line bg-ivory">
                      <ProductImage product={p} priority />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-semibold text-ink">{p.title}</div>
                      <div className="truncate text-[10px] text-body">
                        {p.region} · {vendor?.brand}
                      </div>
                    </div>
                    <div className="shrink-0 text-xs font-bold text-forest">{formatMoney(p.price, currency)}</div>
                  </Link>
                );
              })}
              <button
                onClick={runSearch}
                className="flex w-full items-center justify-between border-t border-line bg-canvas px-3 py-2.5 text-xs font-semibold text-forest hover:bg-mint"
              >
                See all results for “{query}” <Icon name="arrowRight" className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );

  /* ------------------------------------------------------------- location */
  const locationPanel = (
    <div className="absolute left-0 top-full z-50 mt-2 w-[min(340px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-line bg-white shadow-2xl animate-drop-in">
      <div className="border-b border-line bg-ivory px-3.5 py-2.5">
        <div className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-slate-500">Delivery country</div>
        <div className="mt-1 grid grid-cols-2 gap-1">
          {[...liveCountries, ...soonCountries].map((c) => (
            <button
              key={c.code}
              onClick={() => pickCountry(c.code)}
              className={cn(
                'flex items-center gap-1.5 rounded-md px-1.5 py-1.5 text-left text-[11px] transition hover:bg-white',
                activeCountry === c.code ? 'bg-white font-bold text-forest ring-1 ring-forest/20' : 'text-body',
              )}
            >
              <CountryFlag code={c.code} className="h-3 w-4" />
              <span className="truncate">{c.name}</span>
              <span
                className={cn(
                  'ml-auto shrink-0 rounded px-1 py-0.5 text-[8px] font-bold uppercase',
                  c.status === 'LIVE' ? 'bg-mint text-forest' : 'bg-amber-50 text-amber-800',
                )}
              >
                {c.status === 'LIVE' ? 'Live' : 'Soon'}
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="px-3.5 py-2.5">
        <div className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-slate-500">Delivery city</div>
        <div className="mt-1 grid grid-cols-2 gap-1">
          {CITIES.map((c) => (
            <button
              key={c}
              onClick={() => {
                setDeliverCity(c);
                setDeliverOpen(false);
                notify(`Delivering to ${c}`);
              }}
              className={cn(
                'flex items-center justify-between rounded-md px-2 py-1.5 text-left text-[11.5px] transition hover:bg-canvas',
                deliverCity === c ? 'font-bold text-forest' : 'text-body',
              )}
            >
              {c}
              {deliverCity === c && <Icon name="check" className="h-3.5 w-3.5" />}
            </button>
          ))}
        </div>
      </div>
      <div className="flex items-center justify-between border-t border-line bg-canvas px-3.5 py-2 text-[10px] text-slate-500">
        <span>
          Dispatch 2–4 days · free over <b className="text-forest">{formatMoney(country.freeShippingThreshold, currency)}</b>
        </span>
        <Link to={`/country/${activeCountry}`} onClick={() => setDeliverOpen(false)} className="inline-flex items-center gap-0.5 font-semibold text-forest">
          Market <Icon name="chevronRight" className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );

  /* -------------------------------------------------------------- prefs */
  const prefsPanel = (
    <div className="absolute right-0 top-full z-50 mt-2 w-[min(300px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-line bg-white shadow-2xl animate-drop-in">
      <div className="px-3.5 py-2.5">
        <div className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-slate-500">Ship to</div>
        <div className="mt-1 space-y-0.5">
          {countries.map((c) => (
            <button
              key={c.code}
              onClick={() => pickCountry(c.code)}
              className={cn(
                'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[12px] transition hover:bg-canvas',
                activeCountry === c.code ? 'font-bold text-forest' : 'text-body',
              )}
            >
              <CountryFlag code={c.code} className="h-3.5 w-5" />
              <span>{c.name}</span>
              <span className="ml-auto text-[10px] font-semibold text-slate-400">{c.currency}</span>
              <span
                className={cn(
                  'shrink-0 rounded px-1.5 py-0.5 text-[8.5px] font-bold uppercase',
                  c.status === 'LIVE'
                    ? 'bg-mint text-forest'
                    : c.status === 'MAINTENANCE'
                      ? 'bg-slate-100 text-slate-500'
                      : 'bg-amber-50 text-amber-800',
                )}
              >
                {statusLabel(c.status)}
              </span>
              {activeCountry === c.code && <Icon name="check" className="h-3.5 w-3.5 shrink-0" />}
            </button>
          ))}
        </div>
      </div>

      <div className="border-t border-line px-3.5 py-2.5">
        <div className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-slate-500">Currency</div>
        <div className="mt-1 flex gap-1">
          {CURRENCIES.map((c) => (
            <button
              key={c.code}
              onClick={() => {
                setCurrency(c.code);
                notify(`Prices now in ${c.code}`, 'info');
              }}
              className={cn(
                'flex-1 rounded-md border px-1.5 py-1.5 text-[11px] font-bold transition',
                currency === c.code ? 'border-forest bg-mint text-forest' : 'border-line text-body hover:border-forest/30',
              )}
            >
              {c.code}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-line px-3.5 py-2.5">
        <span className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-slate-500">Language</span>
        <span className="inline-flex items-center gap-1.5 rounded-md bg-mint px-2 py-1 text-[10.5px] font-bold text-forest">
          EN <span className="font-medium text-forest/60">English</span>
          <Icon name="check" className="h-3 w-3" />
        </span>
      </div>
    </div>
  );

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-white">
      <div className="container-page">
        {/* Single-row marketplace bar */}
        <div className="flex h-14 items-center gap-3 sm:h-16 lg:gap-5">
          <button
            onClick={() => {
              setMenuOpen((v) => !v);
              setPrefsOpen(false);
              setDeliverOpen(false);
              setAccountOpen(false);
            }}
            className="icon-btn shrink-0"
            aria-label="Open all origins menu"
            aria-expanded={menuOpen}
          >
            <Icon name={menuOpen ? 'close' : 'menu'} className="h-5 w-5" />
          </button>

          <BrandLink className="shrink-0" />

          {/* Delivery location */}
          <div className="relative hidden shrink-0 lg:block">
            <button
              onClick={() => {
                setDeliverOpen((v) => !v);
                setPrefsOpen(false);
                setAccountOpen(false);
                setMenuOpen(false);
              }}
              className="group flex h-10 max-w-[184px] shrink-0 flex-col justify-center whitespace-nowrap rounded-md px-2 text-left leading-tight transition hover:ring-1 hover:ring-line"
              aria-expanded={deliverOpen}
              aria-label={`Delivering to ${deliverCity}. Update location`}
            >
              <span className="flex items-center gap-1 text-[10px] font-medium text-slate-500">
                <Icon name="mapPin" className="h-3 w-3 shrink-0 text-forest" />
                <span className="truncate">
                  Delivering to <span className="font-semibold text-ink">{deliverCity}</span>
                </span>
              </span>
              <span className="flex items-center gap-1 pl-4 text-[11.5px] font-bold text-forest group-hover:text-forestDark">
                Update location
                <Icon name="chevronDown" className="h-3 w-3 text-slate-400" />
              </span>
            </button>
            {deliverOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setDeliverOpen(false)} />
                {locationPanel}
              </>
            )}
          </div>

          {/* Unified search */}
          <div className="ml-auto hidden min-w-0 flex-1 md:block md:max-w-[760px] lg:max-w-[860px] 2xl:max-w-[980px]">
            {searchfield()}
          </div>

          {/* Account / orders / cart cluster */}
          <div className="ml-auto flex shrink-0 items-center gap-1 whitespace-nowrap sm:gap-1.5 md:ml-0 lg:gap-2">
            {/* Country · currency · language */}
            <div className="relative hidden lg:block">
              <button
                onClick={() => {
                  setPrefsOpen((v) => !v);
                  setDeliverOpen(false);
                  setAccountOpen(false);
                  setMenuOpen(false);
                }}
                className="flex h-10 shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-1.5 text-[11px] font-bold text-ink transition hover:bg-canvas"
                aria-expanded={prefsOpen}
                aria-label="Country, currency and language"
              >
                <CountryFlag code={activeCountry} className="h-3.5 w-5" />
                <span>{activeCountry}</span>
                <span className="text-slate-300">·</span>
                <span className="text-[11px]">{currency}</span>
                <span className="hidden text-slate-300 xl:inline">·</span>
                <span className="hidden text-[10px] font-semibold text-slate-500 xl:inline">EN</span>
                {country?.status !== 'LIVE' && (
                  <span className="hidden rounded bg-amber-50 px-1 py-0.5 text-[8px] font-bold uppercase text-amber-800 lg:inline">Soon</span>
                )}
                <Icon name="chevronDown" className="h-3 w-3 text-slate-400" />
              </button>
              {prefsOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setPrefsOpen(false)} />
                  {prefsPanel}
                </>
              )}
            </div>

            {/* Account & lists */}
            <div className="relative">
              <button
                onClick={() => {
                  setAccountOpen((v) => !v);
                  setPrefsOpen(false);
                  setDeliverOpen(false);
                  setMenuOpen(false);
                }}
                className="hidden h-10 shrink-0 flex-col justify-center whitespace-nowrap rounded-md px-2 text-left leading-tight transition hover:ring-1 hover:ring-line xl:flex"
                aria-expanded={accountOpen}
                aria-label="Account menu"
              >
                <span className="truncate text-[9.5px] font-medium text-slate-500">
                  {sessionAccount ? `Hello, ${firstName}` : 'Hello, sign in'}
                </span>
                <span className="flex items-center gap-0.5 text-[12.5px] font-bold text-ink">
                  Account & Lists
                  <Icon name="chevronDown" className="h-3 w-3 text-slate-400" />
                </span>
              </button>
              <button
                onClick={() => {
                  setAccountOpen((v) => !v);
                  setPrefsOpen(false);
                  setDeliverOpen(false);
                  setMenuOpen(false);
                }}
                className="icon-btn xl:hidden"
                aria-label="Account menu"
              >
                <Icon name="user" className="h-[18px] w-[18px]" />
              </button>

              {accountOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setAccountOpen(false)} />
                  <div className="absolute right-0 top-full z-50 mt-1 max-h-[calc(100vh-88px)] w-64 origin-top-right overflow-y-auto rounded-2xl border border-line bg-white shadow-2xl animate-drop-in">
                    <div className="border-b border-line bg-ivory px-4 py-3">
                      {sessionAccount ? (
                        <div className="flex items-center gap-2">
                          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-forest text-[10px] font-bold text-white">
                            {sessionAccount.name
                              .split(' ')
                              .map((n) => n[0])
                              .slice(0, 2)
                              .join('')}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate text-xs font-bold text-ink">{sessionAccount.name}</div>
                            <div className="truncate text-[10px] capitalize text-slate-500">
                              {role} · {deliverCity}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="text-[12.5px] font-bold text-ink">Hello, sign in</div>
                          <p className="mt-0.5 text-[10.5px] leading-snug text-slate-500">
                            Orders, tracking and your origin wishlist in one place.
                          </p>
                          <Link
                            to="/login"
                            onClick={() => setAccountOpen(false)}
                            className="btn-primary mt-2.5 w-full text-xs"
                          >
                            Sign in
                          </Link>
                          <p className="mt-1.5 text-center text-[10.5px] text-slate-500">
                            New customer?{' '}
                            <Link
                              to="/signup"
                              onClick={() => setAccountOpen(false)}
                              className="font-semibold text-forest hover:underline"
                            >
                              Start here
                            </Link>
                          </p>
                        </>
                      )}
                    </div>

                    {sessionAccount ? (
                      <>
                        {(role === 'admin' || role === 'vendor') && (
                          <AccountMenuItem
                            to="/vendor"
                            icon="building"
                            label="Vendor Command Portal"
                            onClick={() => setAccountOpen(false)}
                          />
                        )}
                        <AccountMenuItem to="/orders" icon="package" label="My orders" onClick={() => setAccountOpen(false)} />
                        {role === 'customer' && (
                          <>
                            <AccountMenuItem
                              to="/track"
                              icon="truck"
                              label="Track a shipment"
                              onClick={() => setAccountOpen(false)}
                            />
                            <AccountMenuItem
                              icon="heart"
                              label="Wishlist"
                              onClick={() => {
                                setAccountOpen(false);
                                setWishlistOpen(true);
                              }}
                              trailing={<span className="text-[10px] font-bold text-slate-400">{wishlist.length}</span>}
                            />
                            <AccountMenuItem
                              icon="bell"
                              label="Notifications"
                              onClick={() => {
                                setAccountOpen(false);
                                setNotifOpen(true);
                              }}
                              trailing={
                                unread > 0 ? (
                                  <span className="rounded-full bg-rose-500 px-1.5 text-[9.5px] font-bold text-white">{unread}</span>
                                ) : undefined
                              }
                            />
                            <AccountMenuItem
                              to="/profile"
                              icon="user"
                              label="My profile"
                              onClick={() => setAccountOpen(false)}
                            />
                            <AccountMenuItem
                              to="/account"
                              icon="settings"
                              label="Delivery & settings"
                              onClick={() => setAccountOpen(false)}
                            />
                            <AccountMenuItem
                              to="/sell"
                              icon="store"
                              label="Sell on Bokataa"
                              onClick={() => setAccountOpen(false)}
                            />
                          </>
                        )}
                        <AccountMenuItem
                          icon="logout"
                          label="Sign out"
                          onClick={() => {
                            setAccountOpen(false);
                            signOut();
                          }}
                        />
                      </>
                    ) : (
                      <>
                        <AccountMenuItem to="/orders" icon="package" label="My orders" onClick={() => setAccountOpen(false)} />
                        <AccountMenuItem to="/track" icon="truck" label="Track a shipment" onClick={() => setAccountOpen(false)} />
                        <AccountMenuItem
                          icon="heart"
                          label="Wishlist"
                          onClick={() => {
                            setAccountOpen(false);
                            setWishlistOpen(true);
                          }}
                          trailing={<span className="text-[10px] font-bold text-slate-400">{wishlist.length}</span>}
                        />
                        <AccountMenuItem
                          icon="bell"
                          label="Notifications"
                          onClick={() => {
                            setAccountOpen(false);
                            setNotifOpen(true);
                          }}
                          trailing={
                            unread > 0 ? (
                              <span className="rounded-full bg-rose-500 px-1.5 text-[9.5px] font-bold text-white">{unread}</span>
                            ) : undefined
                          }
                        />
                        <AccountMenuItem
                          icon="sparkles"
                          label="Ask Bokataa AI"
                          onClick={() => {
                            setAccountOpen(false);
                            setConciergeOpen(true);
                          }}
                        />
                        <AccountMenuItem
                          to="/sell"
                          icon="store"
                          label="Sell on Bokataa"
                          onClick={() => setAccountOpen(false)}
                          trailing={<Icon name="arrowRight" className="h-3 w-3 text-slate-300" />}
                        />
                      </>
                    )}

                    <div className="border-t border-line bg-canvas px-4 py-2 text-[10px] text-slate-500">
                      {sessionAccount ? `Signed in as ${sessionAccount.email}` : `Browsing as a guest · ${deliverCity}`}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Orders */}
            <Link
              to="/orders"
              className="hidden h-10 shrink-0 flex-col justify-center whitespace-nowrap rounded-md px-2 leading-tight transition hover:ring-1 hover:ring-line xl:flex"
            >
              <span className="text-[9.5px] font-medium text-slate-500">Track</span>
              <span className="flex items-center gap-0.5 text-[12.5px] font-bold text-ink">Orders</span>
            </Link>

            {/* Cart */}
            <button
              onClick={() => setCartOpen(true)}
              data-cart-target
              className="press relative ml-0.5 inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-forest px-2 text-white shadow-sm transition hover:bg-forestDark sm:px-3.5"
              aria-label={`Open cart (${cartCount})`}
            >
              {cartBump > 0 && (
                <span key={`ripple-${cartBump}`} className="pointer-events-none absolute inset-0 rounded-full bg-emerald-300/70 animate-cart-ripple" />
              )}
              <span key={`badge-${cartBump}`} className="relative inline-flex items-center gap-1.5 animate-badge-bounce">
                <Icon name="cart" className="h-5 w-5" />
                <span className="hidden text-xs font-bold sm:block">Cart</span>
                <span
                  key={`count-${cartBump}`}
                  className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-white px-1 text-[10px] font-extrabold tabular-nums text-forest"
                >
                  {cartCount}
                </span>
              </span>
            </button>
          </div>
        </div>

        {/* Mobile search row */}
        <div className="pb-2.5 md:hidden">{searchfield()}</div>

        {/* Mobile delivery + market row */}
        <div className="flex items-center justify-between gap-2 border-t border-line/80 py-1.5 lg:hidden">
          <div className="relative min-w-0">
            <button
              onClick={() => {
                setDeliverOpen((v) => !v);
                setPrefsOpen(false);
                setAccountOpen(false);
                setMenuOpen(false);
              }}
              className="flex min-w-0 items-center gap-1 text-[11px] text-slate-500"
              aria-expanded={deliverOpen}
            >
              <Icon name="mapPin" className="h-3.5 w-3.5 shrink-0 text-forest" />
              <span className="truncate">
                Delivering to <b className="font-bold text-ink">{deliverCity}</b> · Update location
              </span>
            </button>
            {deliverOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setDeliverOpen(false)} />
                {locationPanel}
              </>
            )}
          </div>

          <div className="relative shrink-0">
            <button
              onClick={() => {
                setPrefsOpen((v) => !v);
                setDeliverOpen(false);
                setAccountOpen(false);
                setMenuOpen(false);
              }}
              className="flex items-center gap-1 rounded-full border border-line px-2 py-1 text-[10.5px] font-bold text-ink"
              aria-expanded={prefsOpen}
            >
              <CountryFlag code={activeCountry} className="h-3 w-4" />
              {activeCountry} · {currency}
              <Icon name="chevronDown" className="h-3 w-3 text-slate-400" />
            </button>
            {prefsOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setPrefsOpen(false)} />
                {prefsPanel}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mega menu */}
      {menuOpen && (
        <div className="absolute inset-x-0 top-full z-50 max-h-[calc(100vh-56px)] origin-top overflow-y-auto border-b border-line bg-white shadow-2xl animate-mega-in">
          <div className="container-page grid gap-6 py-5 sm:grid-cols-2 lg:grid-cols-[1.1fr_1.2fr_1fr_1.1fr]">
            <div>
              <div className="mega-title">Country rollouts</div>
              {countries.map((c) => (
                <Link
                  key={c.code}
                  to={`/country/${c.code}`}
                  onClick={() => {
                    setActiveCountry(c.code);
                    setMenuOpen(false);
                  }}
                  className="mega-link"
                >
                  <span className="flex items-center gap-2">
                    <CountryFlag code={c.code} className="h-4 w-6" />
                    <span className={c.status === 'LIVE' ? 'font-semibold text-ink' : ''}>{c.name}</span>
                  </span>
                  <span
                    className={cn(
                      'rounded px-1.5 py-0.5 text-[9px] font-bold',
                      c.status === 'LIVE'
                        ? 'bg-mint text-forest'
                        : c.status === 'MAINTENANCE'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-slate-100 text-slate-500',
                    )}
                  >
                    {c.status === 'LIVE' ? 'LIVE' : c.status === 'MAINTENANCE' ? 'MAINT.' : 'SOON'}
                  </span>
                </Link>
              ))}
            </div>

            <div>
              <div className="mega-title">Shop by category</div>
              {categories.map((c) => (
                <Link key={c} to={`/shop?category=${encodeURIComponent(c)}`} onClick={() => setMenuOpen(false)} className="mega-link">
                  <span className="truncate">{c}</span>
                  <span className="text-[10px] text-slate-400">{products.filter((p) => p.published && p.category === c).length}</span>
                </Link>
              ))}
            </div>

            <div>
              <div className="mega-title">Sourcing regions</div>
              {regions.map((r) => (
                <Link key={r} to={`/shop?region=${encodeURIComponent(r)}`} onClick={() => setMenuOpen(false)} className="mega-link">
                  <span className="flex items-center gap-1.5">
                    <Icon name="mapPin" className="h-3 w-3 text-slate-400" /> {r}
                  </span>
                  <span className="text-[10px] text-slate-400">{products.filter((p) => p.published && p.region === r).length}</span>
                </Link>
              ))}
              <div className="mt-2 border-t border-line pt-2">
                {[
                  { to: '/shop?pill=flash', label: 'Flash country drops', icon: 'clock' as const },
                  { to: '/shop?pill=vendors', label: 'Verified vendors', icon: 'shield' as const },
                  { to: '/track', label: 'Track an order', icon: 'truck' as const },
                  { to: '/sell', label: 'Sell on Bokataa', icon: 'store' as const },
                ].map((l) => (
                  <Link key={l.to} to={l.to} onClick={() => setMenuOpen(false)} className="mega-link">
                    <span className="flex items-center gap-1.5">
                      <Icon name={l.icon} className="h-3.5 w-3.5 text-slate-400" /> {l.label}
                    </span>
                    <Icon name="arrowRight" className="h-3 w-3 text-slate-300" />
                  </Link>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-line bg-ivory p-4">
              <BokataaLogo className="h-6" />
              <p className="mt-2 text-[12px] font-semibold leading-snug text-ink">
                Shop the world, one verified country at a time.
              </p>
              <p className="mt-1 text-[10.5px] leading-relaxed text-body">
                Batches, artisans and hubs are printed on every listing — so origin is the label, not the logo.
              </p>
              <div className="mt-3 space-y-1.5">
                <div className="flex items-center justify-between text-[10.5px] text-body">
                  <span>Free delivery over</span>
                  <span className="font-bold text-forest">{formatMoney(country.freeShippingThreshold, currency)}</span>
                </div>
                <div className="flex items-center justify-between text-[10.5px] text-body">
                  <span>Standard dispatch</span>
                  <span className="font-bold text-ink">2–4 days</span>
                </div>
              </div>
              <Link to="/country/SA" onClick={() => setMenuOpen(false)} className="btn-primary mt-3 w-full text-xs">
                <CountryFlag code="SA" /> Saudi launch waitlist
              </Link>
              <Link to="/shop" onClick={() => setMenuOpen(false)} className="btn-outline mt-1.5 w-full text-xs">
                Browse all {products.filter((p) => p.published).length} origins
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
