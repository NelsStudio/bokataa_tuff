import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useStore } from '../store/store';
import { cn } from '../lib/format';
import { Icon } from '../components/Icon';
import { Breadcrumbs, EmptyState } from '../components/ui';
import { ProductCard } from '../components/ProductCard';
import { ProductArt } from '../components/ProductArt';
import { CATEGORIES, REGIONS, categoryBySlug, regionPath } from '../lib/catalog';

export function Category() {
  const { slug = '' } = useParams();
  const meta = categoryBySlug(slug);
  const products = useStore((s) => s.products);
  const vendors = useStore((s) => s.vendors);
  const countries = useStore((s) => s.countries);
  const activeCountry = useStore((s) => s.activeCountry);
  const [tag, setTag] = useState('');

  const liveCountry = countries.find((c) => c.code === activeCountry)?.status === 'LIVE' ? activeCountry : 'PK';
  const activeVendorIds = useMemo(() => new Set(vendors.filter((v) => v.status === 'ACTIVE').map((v) => v.id)), [vendors]);

  const listings = useMemo(
    () =>
      meta
        ? products.filter(
            (p) => p.published && p.category === meta.label && p.country === liveCountry && activeVendorIds.has(p.vendorId),
          )
        : [],
    [meta, products, liveCountry, activeVendorIds],
  );

  const chips = useMemo(() => {
    const all = Array.from(new Set(listings.flatMap((p) => p.tags.map((t) => t.toLowerCase()))));
    const preferred = (meta?.chips ?? []).filter((c) => all.some((t) => t.includes(c)));
    return (preferred.length ? preferred : all).slice(0, 8);
  }, [listings, meta]);

  if (!meta) {
    return (
      <div className="container-page py-10">
        <EmptyState
          title="That category does not exist"
          body="The catalog is organised by craft and shelf. Pick a category from the directory below."
          action={<Link to="/shop" className="btn-primary btn-sm">Browse all origins</Link>}
        />
      </div>
    );
  }

  const shown = tag
    ? listings.filter((p) => p.tags.some((t) => t.toLowerCase().includes(tag)) || p.title.toLowerCase().includes(tag))
    : listings;

  const makers = vendors.filter((v) => v.status === 'ACTIVE' && listings.some((p) => p.vendorId === v.id)).slice(0, 4);

  return (
    <div>
      <div className="container-page py-4">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Categories', to: '/shop' }, { label: meta.label }]} />
      </div>

      <div className="container-page">
        <div className="relative overflow-hidden rounded-2xl border border-line bg-forest text-white">
          <div className="grid gap-0 md:grid-cols-[1.5fr_1fr]">
            <div className="p-5 sm:p-7">
              <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-jade">{meta.eyebrow}</div>
              <h1 className="mt-1.5 max-w-xl font-display text-2xl font-extrabold leading-tight tracking-tight sm:text-[32px]">
                {meta.headline}
              </h1>
              <p className="mt-2.5 max-w-xl text-[12.5px] leading-relaxed text-emerald-50/85">{meta.blurb}</p>
              <ul className="mt-4 grid gap-1.5">
                {meta.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-2 text-[11.5px] text-emerald-50/90">
                    <Icon name="check" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-jade" /> {h}
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10.5px] font-bold ring-1 ring-white/15">
                  {listings.length} live listings
                </span>
                <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10.5px] font-bold ring-1 ring-white/15">
                  {makers.length} makers
                </span>
              </div>
            </div>
            <div className="relative hidden min-h-[220px] bg-ivory md:block">
              <ProductArt motif={meta.motif} palette={meta.palette} rounded="rounded-none" />
            </div>
          </div>
        </div>
      </div>

      <div className="container-page py-5">
        {chips.length > 0 && (
          <div className="mb-4 flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[10px] font-bold uppercase tracking-wide text-slate-500">Refine</span>
            <button onClick={() => setTag('')} className={cn('pill', !tag && 'pill-active')}>
              Everything
            </button>
            {chips.map((c) => (
              <button
                key={c}
                onClick={() => setTag(tag === c ? '' : c)}
                aria-pressed={tag === c}
                className={cn('pill capitalize', tag === c && 'pill-active')}
              >
                {c}
              </button>
            ))}
          </div>
        )}

        {shown.length === 0 ? (
          <EmptyState
            title="No listings in this lane yet"
            body="This craft is between batches. Explore the full market or another category — new listings publish weekly."
            action={<Link to="/shop" className="btn-primary btn-sm">Browse the market</Link>}
          />
        ) : (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
            {shown.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}

        <div className="mt-8 grid gap-4 border-t border-line pt-5 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-jade">Keep exploring</div>
            <h2 className="section-title">Other categories</h2>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {CATEGORIES.filter((c) => c.slug !== meta.slug).map((c) => (
                <Link
                  key={c.slug}
                  to={`/category/${c.slug}`}
                  className="flex items-center gap-2.5 rounded-lg border border-line bg-white p-3 transition hover:border-forest/30 hover:bg-mint/30"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-mint text-forest">
                    <Icon name="layers" className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[12px] font-bold text-ink">{c.label}</div>
                    <div className="truncate text-[10px] text-slate-500">{c.eyebrow}</div>
                  </div>
                  <Icon name="chevronRight" className="h-4 w-4 text-slate-400" />
                </Link>
              ))}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-jade">Shop by soil</div>
            <h2 className="section-title">Origins</h2>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {REGIONS.map((r) => (
                <Link key={r.slug} to={regionPath(r.label)} className="pill">
                  <Icon name="mapPin" className="h-3 w-3 text-slate-400" /> {r.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
