import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useStore } from '../store/store';
import { Icon } from '../components/Icon';
import { Breadcrumbs, EmptyState } from '../components/ui';
import { ProductCard } from '../components/ProductCard';
import { ProductArt } from '../components/ProductArt';
import { REGIONS, categoryPath, regionBySlug } from '../lib/catalog';

export function Region() {
  const { slug = '' } = useParams();
  const meta = regionBySlug(slug);
  const products = useStore((s) => s.products);
  const vendors = useStore((s) => s.vendors);
  const countries = useStore((s) => s.countries);
  const activeCountry = useStore((s) => s.activeCountry);

  const liveCountry = countries.find((c) => c.code === activeCountry)?.status === 'LIVE' ? activeCountry : 'PK';
  const activeVendorIds = useMemo(() => new Set(vendors.filter((v) => v.status === 'ACTIVE').map((v) => v.id)), [vendors]);

  const listings = useMemo(
    () =>
      meta
        ? products.filter(
            (p) => p.published && p.region === meta.label && p.country === liveCountry && activeVendorIds.has(p.vendorId),
          )
        : [],
    [meta, products, liveCountry, activeVendorIds],
  );

  const makers = useMemo(
    () => vendors.filter((v) => v.status === 'ACTIVE' && v.region === meta?.label),
    [vendors, meta],
  );

  const categories = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of listings) map.set(p.category, (map.get(p.category) ?? 0) + 1);
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [listings]);

  if (!meta) {
    return (
      <div className="container-page py-10">
        <EmptyState
          title="That origin is not on the map yet"
          body="Bokataa opens regions as verified hubs come online. Explore the live sourcing regions below."
          action={<Link to="/shop" className="btn-primary btn-sm">Browse the market</Link>}
        />
      </div>
    );
  }

  return (
    <div>
      <div className="container-page py-4">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Origins', to: '/shop' }, { label: meta.label }]} />
      </div>

      <div className="container-page">
        <div className="overflow-hidden rounded-2xl border border-line bg-white">
          <div className="grid md:grid-cols-[1.45fr_1fr]">
            <div className="p-5 sm:p-7">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-mint px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-forest">
                <Icon name="mapPin" className="h-3 w-3" /> Sourcing region · Pakistan
              </div>
              <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">{meta.label}</h1>
              <p className="mt-1.5 font-display text-[15px] font-semibold text-forest">{meta.tagline}</p>
              <p className="mt-2.5 max-w-xl text-[12.5px] leading-relaxed text-body">{meta.heritage}</p>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {meta.hubs.map((h) => (
                  <span key={h} className="rounded-full border border-line bg-canvas px-2.5 py-1 text-[10.5px] font-semibold text-body">
                    {h}
                  </span>
                ))}
              </div>

              <div className="mt-4 grid gap-2 sm:grid-cols-3">
                {[
                  { label: 'Live listings', value: listings.length },
                  { label: 'Verified makers', value: makers.length },
                  { label: 'Craft lanes', value: categories.length },
                ].map((s) => (
                  <div key={s.label} className="rounded-lg border border-line bg-alabaster px-3 py-2">
                    <div className="font-display text-base font-extrabold text-ink">{s.value}</div>
                    <div className="text-[9.5px] uppercase tracking-wide text-slate-500">{s.label}</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="relative hidden min-h-[240px] border-l border-line bg-ivory md:block">
              <ProductArt motif={meta.motif} palette={meta.palette} rounded="rounded-none" />
              <div className="absolute inset-x-3 bottom-3 rounded-lg bg-white/90 p-2.5 ring-1 ring-line backdrop-blur">
                <div className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-500">Signature products</div>
                <ul className="mt-1 space-y-0.5">
                  {meta.signature.map((s) => (
                    <li key={s} className="flex items-center gap-1.5 text-[10.5px] font-semibold text-ink">
                      <Icon name="check" className="h-3 w-3 text-forest" /> {s}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container-page py-5">
        {categories.length > 0 && (
          <div className="mb-4 flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[10px] font-bold uppercase tracking-wide text-slate-500">Craft lanes</span>
            {categories.map(([c, n]) => (
              <Link key={c} to={categoryPath(c)} className="pill">
                {c} <span className="text-[10px] text-slate-400">{n}</span>
              </Link>
            ))}
          </div>
        )}

        <div className="mb-3 flex items-end justify-between">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-jade">Shipped from the hub</div>
            <h2 className="section-title">{meta.label} listings</h2>
          </div>
          <Link to="/shop" className="btn-outline btn-sm">All origins</Link>
        </div>

        {listings.length === 0 ? (
          <EmptyState
            title={`No live ${meta.label} listings yet`}
            body="Makers from this hub are clearing verification. Meanwhile, the rest of the Pakistan store is shipping today."
            action={<Link to="/shop" className="btn-primary btn-sm">Browse live origins</Link>}
          />
        ) : (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
            {listings.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}

        {makers.length > 0 && (
          <div className="mt-8 border-t border-line pt-5">
            <div className="mb-3 flex items-end justify-between">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-jade">Regional makers</div>
                <h2 className="section-title">Hands from {meta.label}</h2>
              </div>
              <Link to="/vendors" className="btn-outline btn-sm">Directory</Link>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {makers.slice(0, 4).map((v) => (
                <Link
                  key={v.id}
                  to={`/store/${v.id}`}
                  className="rounded-lg border border-line bg-white p-3 transition hover:border-forest/30 hover:bg-mint/30"
                >
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-[12.5px] font-bold text-ink">{v.brand}</span>
                    <Icon name="shield" className="h-3.5 w-3.5 shrink-0 text-forest" />
                  </div>
                  <div className="mt-0.5 truncate text-[10px] text-slate-500">
                    {v.city} · since {v.since} · {v.rating.toFixed(1)}★
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-[10.5px] leading-relaxed text-body">{v.story}</p>
                </Link>
              ))}
            </div>
          </div>
        )}

        <div className="mt-8 border-t border-line pt-5">
          <div className="mb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-jade">More of Pakistan</div>
          <h2 className="section-title">Other sourcing regions</h2>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {REGIONS.filter((r) => r.slug !== meta.slug).map((r) => (
              <Link key={r.slug} to={`/region/${r.slug}`} className="pill">
                <Icon name="mapPin" className="h-3 w-3 text-slate-400" /> {r.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
