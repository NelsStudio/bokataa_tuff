import { useEffect, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useStore } from '../store/store';
import { useUiStore } from '../store/ui';
import { formatMoney } from '../lib/format';
import { Icon } from '../components/Icon';
import { CountryFlag } from '../components/CountryFlag';
import { ProductArt } from '../components/ProductArt';
import { ProductCard } from '../components/ProductCard';
import { Breadcrumbs, EmptyState } from '../components/ui';

const SA_CATEGORY_ART: Array<{ motif: string; palette: string }> = [
  { motif: 'figs', palette: 'sandDeep' },
  { motif: 'giftBox', palette: 'rose' },
  { motif: 'cup', palette: 'emerald' },
  { motif: 'honeycomb', palette: 'goldDeep' },
  { motif: 'shawl', palette: 'plum' },
];

export function CountryPage() {
  const { code = 'PK' } = useParams();
  const countries = useStore((s) => s.countries);
  const products = useStore((s) => s.products);
  const vendors = useStore((s) => s.vendors);
  const waitlist = useStore((s) => s.waitlist);
  const currency = useStore((s) => s.currency);
  const openWaitlist = useUiStore((s) => s.openWaitlist);
  const setActiveCountry = useStore((s) => s.setActiveCountry);

  const country = countries.find((c) => c.code.toUpperCase() === code.toUpperCase());

  // Country selection drives the catalog, currency and checkout status everywhere.
  useEffect(() => {
    if (country) setActiveCountry(country.code);
  }, [country?.code, setActiveCountry]);

  const countryProducts = useMemo(
    () => products.filter((p) => p.published && p.country === country?.code && vendors.find((v) => v.id === p.vendorId)?.status === 'ACTIVE'),
    [products, vendors, country],
  );

  if (!country) {
    return (
      <div className="container-page py-12">
        <EmptyState
          title="Country not configured"
          body="This country is not on the Bokataa roadmap yet. An admin can add it from the Country Master Control."
          action={<Link to="/" className="btn-primary btn-sm">Back to the market</Link>}
        />
      </div>
    );
  }

  const signups = waitlist.filter((w) => w.country === country.code);

  if (country.status !== 'LIVE') {
    return (
      <div>
        <div className="border-b border-line bg-gradient-to-br from-alabaster via-white to-amber-50">
          <div className="container-page py-6">
            <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'World market', to: '/shop' }, { label: country.name }]} />
            <div className="mt-4 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <CountryFlag code={country.code} className="h-6 w-9" />
                  <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-amber-800">
                    {country.status === 'MAINTENANCE' ? 'Temporarily in maintenance' : 'Coming Soon — Next Launch'}
                  </span>
                  <span className="rounded-full border border-line bg-white px-2.5 py-1 text-[10px] font-semibold text-slate-500">
                    {country.regions.length} sourcing regions planned
                  </span>
                </div>
                <h1 className="mt-3 font-display text-[32px] font-extrabold leading-tight tracking-tight text-ink sm:text-[38px]">
                  {country.heroTitle}
                </h1>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-body">{country.heroSubtitle}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button onClick={openWaitlist} className="btn-primary">
                    <Icon name="bell" className="h-4 w-4" /> Notify me & early vendor pre-registration
                  </button>
                  <Link to="/shop" className="btn-outline">Shop Pakistan while you wait</Link>
                </div>
                <div className="mt-5 grid grid-cols-3 gap-3 border-t border-line pt-4">
                  <div>
                    <div className="font-display text-xl font-extrabold text-ink">{signups.length}</div>
                    <div className="text-[10px] text-slate-500">waitlist signups</div>
                  </div>
                  <div>
                    <div className="font-display text-xl font-extrabold text-ink">{signups.filter((s) => s.type === 'vendor').length}</div>
                    <div className="text-[10px] text-slate-500">early vendors</div>
                  </div>
                  <div>
                    <div className="font-display text-xl font-extrabold text-ink">{country.comingSoonCategories.length || 5}</div>
                    <div className="text-[10px] text-slate-500">launch categories</div>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2 overflow-hidden rounded-2xl border border-line bg-white">
                  <div className="aspect-[16/8]">
                    <ProductArt motif={SA_CATEGORY_ART[0].motif} palette={SA_CATEGORY_ART[0].palette} rounded="rounded-none" />
                  </div>
                  <div className="p-3">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-amber-700">Launch spotlight</div>
                    <div className="font-display text-base font-bold text-ink">Al-Ahsa Khalas dates</div>
                  </div>
                </div>
                {SA_CATEGORY_ART.slice(1, 3).map((a, i) => (
                  <div key={i} className="overflow-hidden rounded-2xl border border-line bg-white">
                    <div className="aspect-square">
                      <ProductArt motif={a.motif} palette={a.palette} variant={i + 1} rounded="rounded-none" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="container-page py-7">
          <div className="mb-4">
            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-jade">What we are onboarding</div>
            <h2 className="section-title">Saudi origin categories</h2>
            <p className="mt-1 text-sm text-body">
              These are the verified origin lanes planned for the {country.name} storefront. Countdown runs from the admin
              launch switch, not from marketing copy.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {country.comingSoonCategories.map((c, i) => (
              <div key={c} className="overflow-hidden rounded-xl border border-line bg-white">
                <div className="aspect-[4/3]">
                  <ProductArt motif={SA_CATEGORY_ART[i % SA_CATEGORY_ART.length].motif} palette={SA_CATEGORY_ART[i % SA_CATEGORY_ART.length].palette} variant={i} rounded="rounded-none" />
                </div>
                <div className="p-3">
                  <div className="text-[12px] font-bold leading-snug text-ink">{c}</div>
                  <div className="mt-1 inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[9px] font-bold text-amber-700">
                    <span className="h-1 w-1 rounded-full bg-amber-500" /> SOURCING
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-[1.3fr_1fr]">
            <div className="rounded-xl border border-line bg-white p-5">
              <h3 className="font-display text-base font-bold text-ink">How the launch works</h3>
              <ol className="mt-3 space-y-3">
                {[
                  'Vendors submit origin proof, tax registration and payout details through the 4-step onboarding wizard.',
                  'Bokataa governance verifies the dossier and sets a country commission rate.',
                  'The admin flips the country status to LIVE in the Country Master Control — storefront, currency and shipping rules activate instantly.',
                  'Waitlist customers and early vendors are notified with launch-day pricing.',
                ].map((t, i) => (
                  <li key={t} className="flex gap-2.5 text-[11.5px] leading-relaxed text-body">
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-mint text-[10px] font-bold text-forest">{i + 1}</span>
                    {t}
                  </li>
                ))}
              </ol>
            </div>
            <div className="rounded-xl border border-line bg-white p-5">
              <h3 className="font-display text-base font-bold text-ink">Early access list</h3>
              <p className="mt-1 text-[11px] text-body">Live from the Admin expansion waitlist database.</p>
              <div className="mt-3 space-y-2">
                {signups.length === 0 ? (
                  <p className="text-[11px] text-slate-500">No signups yet — be the first.</p>
                ) : (
                  signups.slice(0, 4).map((w) => (
                    <div key={w.id} className="flex items-center gap-2 rounded-lg border border-line bg-alabaster px-2.5 py-2">
                      <span className="grid h-7 w-7 place-items-center rounded-full bg-white text-forest ring-1 ring-line">
                        <Icon name={w.type === 'vendor' ? 'store' : 'user'} className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[11px] font-semibold text-ink">{w.name}</div>
                        <div className="truncate text-[9.5px] text-slate-500">{w.city} · {w.type === 'vendor' ? 'Early vendor' : 'Customer'}</div>
                      </div>
                    </div>
                  ))
                )}
              </div>
              <button onClick={openWaitlist} className="btn-primary btn-sm mt-3 w-full">
                Join the {country.name} list
              </button>
              <Link to="/sell" className="btn-outline btn-sm mt-1.5 w-full">Apply as a vendor</Link>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-line bg-white p-4">
            <div className="flex items-center gap-2 text-[11px] font-bold text-ink">
              <Icon name="shield" className="h-4 w-4 text-forest" /> Origin guarantee
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-body">
              Every {country.name} vendor is KYC verified and every batch is documented before it can be published on
              Bokataa. You will be notified the day this market opens.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="border-b border-line bg-alabaster">
        <div className="container-page py-6">
          <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'World market', to: '/shop' }, { label: country.name }]} />
          <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <CountryFlag code={country.code} className="h-6 w-9" />
                <span className="rounded-full bg-mint px-2 py-1 text-[10px] font-extrabold uppercase tracking-wide text-forest">Store LIVE</span>
              </div>
              <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink">{country.heroTitle}</h1>
              <p className="mt-1 max-w-2xl text-sm text-body">{country.heroSubtitle}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <span className="pill pill-active">{countryProducts.length} origin SKUs</span>
              <span className="pill">{country.regions.join(' · ')}</span>
              <Link to="/shop" className="btn-primary btn-sm">
                Enter the market <Icon name="arrowRight" className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {country.regions.map((r) => {
              const count = countryProducts.filter((p) => p.region === r).length;
              return (
                <Link
                  key={r}
                  to={`/shop?region=${encodeURIComponent(r)}`}
                  className="rounded-xl border border-line bg-white p-3 transition hover:border-emerald-200 hover:shadow-card"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-bold text-ink">{r}</span>
                    <span className="text-[10px] font-bold text-forest">{count}</span>
                  </div>
                  <div className="mt-1 text-[9.5px] text-slate-500">Sourcing hub active</div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      <div className="container-page py-6">
        <div className="mb-4 flex items-end justify-between">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-jade">Live catalog</div>
            <h2 className="section-title">Shipping from {country.name}</h2>
            <p className="text-xs text-body">Free delivery over {formatMoney(country.freeShippingThreshold, currency)} · VAT {country.taxRate}%</p>
          </div>
          <Link to="/shop" className="btn-outline btn-sm">All listings</Link>
        </div>
        {countryProducts.length === 0 ? (
          <EmptyState
            title={`No live ${country.name} listings yet`}
            body={`New ${country.name} origins land here as makers clear verification. Meanwhile, the Pakistan store is open and shipping today.`}
            action={<Link to="/shop" className="btn-primary btn-sm">Explore live origins</Link>}
          />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
            {countryProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
