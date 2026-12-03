import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useStore } from '../store/store';
import { cn, formatMoney } from '../lib/format';
import { Icon } from '../components/Icon';
import { Breadcrumbs, EmptyState } from '../components/ui';
import { ProductCard } from '../components/ProductCard';
import { CountryFlag } from '../components/CountryFlag';
import { regionPath } from '../lib/catalog';

export function Storefront() {
  const { vendorId = '' } = useParams();
  const vendors = useStore((s) => s.vendors);
  const products = useStore((s) => s.products);
  const currency = useStore((s) => s.currency);
  const [category, setCategory] = useState('');

  const vendor = vendors.find((v) => v.id === vendorId);

  const listings = useMemo(
    () => products.filter((p) => p.vendorId === vendorId && p.published),
    [products, vendorId],
  );
  const categories = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of listings) map.set(p.category, (map.get(p.category) ?? 0) + 1);
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [listings]);

  const shown = category ? listings.filter((p) => p.category === category) : listings;

  const siblings = useMemo(
    () => vendors.filter((v) => v.status === 'ACTIVE' && v.id !== vendorId).slice(0, 3),
    [vendors, vendorId],
  );

  if (!vendor || vendor.status !== 'ACTIVE') {
    return (
      <div className="container-page py-10">
        <EmptyState
          title="This storefront is not open yet"
          body="The maker is still in verification, or the brand moved. Browse the verified directory for open storefronts."
          action={<Link to="/vendors" className="btn-primary btn-sm">Open the maker directory</Link>}
        />
      </div>
    );
  }

  const priceFrom = listings.length ? Math.min(...listings.map((p) => p.price)) : 0;

  return (
    <div>
      <div className="border-b border-line bg-alabaster">
        <div className="container-page py-4">
          <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Verified makers', to: '/vendors' }, { label: vendor.brand }]} />
        </div>
      </div>

      {/* Brand banner */}
      <div className="relative overflow-hidden bg-forest text-white">
        <div className="pointer-events-none absolute inset-0 opacity-[0.15] [background-image:radial-gradient(circle_at_20%_20%,#a7f3d0_0,transparent_45%),radial-gradient(circle_at_80%_0%,#fcd34d_0,transparent_40%)]" />
        <div className="container-page relative py-6 sm:py-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-4">
              <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-white/15 font-display text-2xl font-semibold tracking-tight ring-1 ring-white/25 backdrop-blur">
                {vendor.brand.slice(0, 2).toUpperCase()}
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-[30px] font-semibold leading-tight tracking-[-0.02em] sm:text-[34px]">{vendor.brand}</h1>
                  <span className="inline-flex items-center gap-1 rounded bg-jade/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-100 ring-1 ring-jade/40">
                    <Icon name="shield" className="h-3 w-3" /> KYC verified
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11.5px] text-emerald-50/85">
                  <span className="inline-flex items-center gap-1">
                    <Icon name="mapPin" className="h-3.5 w-3.5" /> {vendor.city}, <Link to={regionPath(vendor.region)} className="underline decoration-white/30 hover:decoration-white">{vendor.region}</Link>
                  </span>
                  <span className="text-white/30">·</span>
                  <span>Founded {vendor.since}</span>
                  <span className="text-white/30">·</span>
                  <span className="inline-flex items-center gap-1"><Icon name="star" className="h-3.5 w-3.5 text-amber-300" /> {vendor.rating.toFixed(1)}</span>
                  <span className="text-white/30">·</span>
                  <span>Owner: {vendor.ownerName}</span>
                </div>
                <p className="mt-2.5 max-w-2xl text-[12.5px] leading-relaxed text-emerald-50/85">{vendor.story}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {vendor.certifications.map((c) => (
                    <span key={c} className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-50 ring-1 ring-white/15">{c}</span>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid shrink-0 grid-cols-3 gap-2 sm:w-[260px]">
              {[
                { label: 'Live SKUs', value: listings.length },
                { label: 'From', value: priceFrom ? formatMoney(priceFrom, currency) : '—' },
                { label: 'Commission', value: `${vendor.commissionRate}%` },
              ].map((s) => (
                <div key={s.label} className="rounded-lg bg-white/10 px-2 py-2 text-center ring-1 ring-white/10">
                  <div className="truncate font-display text-[13px] font-extrabold">{s.value}</div>
                  <div className="text-[8.5px] uppercase tracking-wide text-emerald-100/70">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="container-page py-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button onClick={() => setCategory('')} className={cn('pill', !category && 'pill-active')}>
              All {listings.length}
            </button>
            {categories.map(([c, n]) => (
              <button
                key={c}
                onClick={() => setCategory(category === c ? '' : c)}
                aria-pressed={category === c}
                className={cn('pill', category === c && 'pill-active')}
              >
                {c} <span className="text-[10px] text-slate-400">{n}</span>
              </button>
            ))}
          </div>
          <span className="inline-flex items-center gap-1 text-[10.5px] text-slate-500">
            <CountryFlag code={vendor.country} /> Ships from {vendor.city}
          </span>
        </div>

        {shown.length === 0 ? (
          <div className="mt-5">
            <EmptyState
              title="No live listings in this lane"
              body="This maker is preparing the next batch. Browse the rest of the storefront or the directory."
              action={<Link to="/vendors" className="btn-primary btn-sm">Other verified makers</Link>}
            />
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
            {shown.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}

        {siblings.length > 0 && (
          <div className="mt-8 border-t border-line pt-5">
            <div className="mb-3 flex items-end justify-between">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-jade">Same standard, other hands</div>
                <h2 className="section-title">More verified makers</h2>
              </div>
              <Link to="/vendors" className="btn-outline btn-sm">Directory</Link>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {siblings.map((v) => (
                <Link key={v.id} to={`/store/${v.id}`} className="flex items-center gap-3 rounded-lg border border-line bg-white p-3 transition hover:border-forest/30 hover:bg-mint/30">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-mint font-display text-[13px] font-extrabold text-forest">
                    {v.brand.slice(0, 2).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1 truncate text-[12.5px] font-bold text-ink">
                      {v.brand} <Icon name="shield" className="h-3 w-3 shrink-0 text-forest" />
                    </div>
                    <div className="truncate text-[10px] text-slate-500">{v.city}, {v.region} · {v.rating.toFixed(1)}★</div>
                  </div>
                  <Icon name="chevronRight" className="h-4 w-4 text-slate-400" />
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
