import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useStore } from '../store/store';
import type { Product } from '../types';
import { cn, formatMoney } from '../lib/format';
import { Icon } from '../components/Icon';
import { ProductImage } from '../components/ProductImage';
import { ProductCard } from '../components/ProductCard';
import { Breadcrumbs, EmptyState } from '../components/ui';
import { CountryTeaser } from '../components/CountryTeaser';
import { CountryFlag } from '../components/CountryFlag';

const SORTS = [
  { id: 'featured', label: 'Featured first' },
  { id: 'price-asc', label: 'Price: low to high' },
  { id: 'price-desc', label: 'Price: high to low' },
  { id: 'rating', label: 'Highest rated' },
  { id: 'newest', label: 'Newest origins' },
] as const;

export function Shop() {
  const [params, setParams] = useSearchParams();
  const products = useStore((s) => s.products);
  const vendors = useStore((s) => s.vendors);
  const currency = useStore((s) => s.currency);
  const countries = useStore((s) => s.countries);
  const activeCountry = useStore((s) => s.activeCountry);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const country = countries.find((c) => c.code === activeCountry) ?? countries[0];

  const q = params.get('q') ?? '';
  const category = params.get('category') ?? '';
  const region = params.get('region') ?? '';
  const vendorId = params.get('vendor') ?? '';
  const pill = params.get('pill') ?? '';
  const sort = (params.get('sort') ?? 'featured') as (typeof SORTS)[number]['id'];
  const maxPrice = Number(params.get('max') ?? 8000);
  const minRating = Number(params.get('rating') ?? 0);
  const express = params.get('express') === '1';
  const inStock = params.get('stock') === '1';

  function setParam(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (!value) next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  }

  function clearAll() {
    setParams(new URLSearchParams(), { replace: true });
  }

  const activeVendors = vendors.filter((v) => v.status === 'ACTIVE');
  const activeIds = new Set(activeVendors.map((v) => v.id));

  const base = products.filter(
    (p) => p.published && p.country === country.code && activeIds.has(p.vendorId),
  );

  const results = useMemo(() => {
    let list = base.filter((p) => p.price <= maxPrice);
    if (q) {
      const t = q.toLowerCase();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(t) ||
          p.region.toLowerCase().includes(t) ||
          p.city.toLowerCase().includes(t) ||
          p.category.toLowerCase().includes(t) ||
          p.description.toLowerCase().includes(t) ||
          p.tags.some((tag) => tag.toLowerCase().includes(t)) ||
          (vendors.find((v) => v.id === p.vendorId)?.brand.toLowerCase().includes(t) ?? false),
      );
    }
    if (category) list = list.filter((p) => p.category === category);
    if (region) list = list.filter((p) => p.region === region);
    if (vendorId) list = list.filter((p) => p.vendorId === vendorId);
    if (pill === 'flash') list = list.filter((p) => p.flashDrop);
    if (minRating) list = list.filter((p) => p.rating >= minRating);
    if (express) list = list.filter((p) => p.express);
    if (inStock) list = list.filter((p) => p.stock > 0);
    switch (sort) {
      case 'price-asc':
        list = [...list].sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        list = [...list].sort((a, b) => b.price - a.price);
        break;
      case 'rating':
        list = [...list].sort((a, b) => b.rating - a.rating);
        break;
      case 'newest':
        list = [...list].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
        break;
      default:
        list = [...list].sort((a, b) => Number(b.featured) - Number(a.featured) || b.rating - a.rating);
    }
    return list;
  }, [base, q, category, region, vendorId, pill, sort, maxPrice, minRating, express, inStock, vendors]);

  const categories = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of base) map.set(p.category, (map.get(p.category) ?? 0) + 1);
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [base]);

  const selectedVendor = vendors.find((v) => v.id === vendorId);
  const title = q
    ? `Results for “${q}”`
    : pill === 'flash'
      ? 'Flash country drops'
      : pill === 'vendors'
        ? 'Verified origin vendors'
        : selectedVendor
          ? selectedVendor.brand
          : region
            ? `${region} origin catalog`
            : category || `All ${country.name} origins`;

  const activeFilters = [
    category && { key: 'category', label: category },
    region && { key: 'region', label: region },
    selectedVendor && { key: 'vendor', label: selectedVendor.brand },
    pill === 'flash' && { key: 'pill', label: 'Flash drops' },
    q && { key: 'q', label: `“${q}”` },
    maxPrice < 8000 && { key: 'max', label: `Under ${formatMoney(maxPrice, currency)}` },
    minRating > 0 && { key: 'rating', label: `${minRating}★ & up` },
    express && { key: 'express', label: 'Express' },
    inStock && { key: 'stock', label: 'In stock' },
  ].filter(Boolean) as Array<{ key: string; label: string }>;

  if (country.status !== 'LIVE') {
    return <CountryTeaser country={country} />;
  }

  return (
    <div className="container-page py-5">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Market', to: '/shop' }, { label: title }]} />

      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[30px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[34px]">{title}</h1>
          <p className="mt-1 text-sm text-body">
            {results.length} origin {results.length === 1 ? 'listing' : 'listings'} · traceable batch, verified vendor, shipped from the source hub
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-2.5 py-1 text-[10.5px] font-bold text-ink">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" /> {country.name} store · {currency}
          </span>
          <button onClick={() => setFiltersOpen((v) => !v)} className="btn-outline btn-sm lg:hidden">
            <Icon name="filter" className="h-3.5 w-3.5" /> Filters
          </button>
          <label className="inline-flex items-center gap-2 text-[11px] font-semibold text-body">
            Sort
            <select
              value={sort}
              onChange={(e) => setParam('sort', e.target.value)}
              className="rounded-lg border border-line bg-white px-2 py-1.5 text-xs font-semibold text-ink focus:border-forest focus:outline-none"
            >
              {SORTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {pill === 'vendors' && (
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {activeVendors.map((v) => (
            <div key={v.id} className="rounded-xl border border-line bg-white p-4">
              <div className="flex items-start justify-between">
                <span className="grid h-10 w-10 place-items-center rounded-lg bg-mint text-forest">
                  <Icon name="store" className="h-5 w-5" />
                </span>
                <span className="inline-flex items-center gap-1 rounded bg-mint px-1.5 py-0.5 text-[9px] font-bold text-forest">
                  <Icon name="shield" className="h-2.5 w-2.5" /> KYC VERIFIED
                </span>
              </div>
              <div className="mt-2 text-sm font-bold text-ink">{v.brand}</div>
              <div className="text-[10.5px] text-slate-500">
                {v.city}, {v.region} · {v.certifications.length} certifications
              </div>
              <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-body">{v.story}</p>
              <div className="mt-2 flex items-center justify-between text-[10.5px]">
                <span className="font-semibold text-amber-500">★ {v.rating.toFixed(1)}</span>
                <span className="text-slate-500">{base.filter((p) => p.vendorId === v.id).length} SKUs</span>
              </div>
              <button onClick={() => setParam('vendor', v.id)} className="btn-outline btn-sm mt-2.5 w-full">
                Shop this vendor
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-1.5">
        {activeFilters.map((f) => (
          <button key={f.key} onClick={() => setParam(f.key, '')} className="pill pill-active">
            {f.label} <Icon name="close" className="h-3 w-3" />
          </button>
        ))}
        {activeFilters.length > 0 && (
          <button onClick={clearAll} className="ml-1 text-[11px] font-semibold text-rose-600 hover:underline">
            Clear all
          </button>
        )}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[236px_1fr]">
        {/* Filters */}
        <aside className={cn('space-y-4', filtersOpen ? 'block' : 'hidden lg:block')}>
          <div className="rounded-xl border border-line bg-white">
            <div className="flex items-center justify-between border-b border-line px-3.5 py-2.5">
              <span className="text-xs font-bold uppercase tracking-wide text-ink">Refine origin</span>
              <button onClick={clearAll} className="text-[10px] font-semibold text-forest hover:underline">
                Reset
              </button>
            </div>

            <div className="space-y-4 p-3.5">
              <div>
                <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-500">Category</div>
                <div className="space-y-1">
                  {categories.map(([c, n]) => (
                    <button
                      key={c}
                      onClick={() => setParam('category', category === c ? '' : c)}
                      className={cn(
                        'flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-[11.5px]',
                        category === c ? 'bg-mint font-semibold text-forest' : 'text-body hover:bg-alabaster',
                      )}
                    >
                      <span className="truncate">{c}</span>
                      <span className="ml-2 shrink-0 text-[10px] text-slate-400">{n}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-line pt-3">
                <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-500">Country of origin</div>
                <div className="flex items-center justify-between rounded bg-mint px-2 py-1.5 text-[11.5px] font-semibold text-forest">
                  <span className="flex items-center gap-1.5">
                    <CountryFlag code={country.code} /> {country.name}
                  </span>
                  <span className="text-[10px] text-forest/70">{products.filter((p) => p.published && p.country === country.code).length} SKUs</span>
                </div>
              </div>

              <div className="border-t border-line pt-3">
                <div className="mb-1.5 flex items-center justify-between text-[10px] font-bold uppercase tracking-wide text-slate-500">
                  <span>Max price</span>
                  <span className="normal-case text-forest">{formatMoney(maxPrice, currency)}</span>
                </div>
                <input
                  type="range"
                  min={500}
                  max={8000}
                  step={100}
                  value={maxPrice}
                  onChange={(e) => setParam('max', e.target.value)}
                  className="w-full accent-emerald-700"
                />
                <div className="flex justify-between text-[9.5px] text-slate-400">
                  <span>{formatMoney(500, currency)}</span>
                  <span>{formatMoney(8000, currency)}</span>
                </div>
              </div>

              <div className="border-t border-line pt-3">
                <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-500">Rating</div>
                <div className="flex gap-1">
                  {[0, 4, 4.5, 4.8].map((r) => (
                    <button
                      key={r}
                      onClick={() => setParam('rating', r === 0 ? '' : String(r))}
                      className={cn(
                        'flex-1 rounded border px-1 py-1 text-[10px] font-semibold',
                        minRating === r ? 'border-forest bg-mint text-forest' : 'border-line text-body hover:border-emerald-200',
                      )}
                    >
                      {r === 0 ? 'Any' : `${r}★+`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 border-t border-line pt-3">
                <label className="flex items-center gap-2 text-[11.5px] text-body">
                  <input type="checkbox" checked={express} onChange={(e) => setParam('express', e.target.checked ? '1' : '')} className="accent-emerald-700" />
                  Express next-day eligible
                </label>
                <label className="flex items-center gap-2 text-[11.5px] text-body">
                  <input type="checkbox" checked={inStock} onChange={(e) => setParam('stock', e.target.checked ? '1' : '')} className="accent-emerald-700" />
                  In stock only
                </label>
              </div>

              {vendorId && (
                <div className="rounded-lg bg-mint/70 p-2 text-[10.5px] text-forest">
                  Vendor filter: <span className="font-semibold">{selectedVendor?.brand}</span>
                  <button onClick={() => setParam('vendor', '')} className="ml-1 underline">
                    clear
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-line bg-alabaster p-3.5">
            <div className="flex items-center gap-2 text-[11px] font-bold text-forest">
              <Icon name="sparkles" className="h-4 w-4" /> Ask the Origin Concierge
            </div>
            <p className="mt-1 text-[10.5px] leading-relaxed text-body">
              Tell it a budget, region or craft and it will build a shortlist from the live catalog.
            </p>
          </div>
        </aside>

        {/* Results */}
        <div>
          {selectedVendor && (
            <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-line bg-white p-3.5">
              <span className="grid h-10 w-10 place-items-center rounded-lg bg-mint text-forest">
                <Icon name="store" className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-sm font-bold text-ink">
                  {selectedVendor.brand}
                  <Icon name="shield" className="h-4 w-4 text-forest" />
                </div>
                <div className="text-[11px] text-slate-500">
                  {selectedVendor.city}, {selectedVendor.region} · since {selectedVendor.since} · {selectedVendor.certifications.join(' · ')}
                </div>
              </div>
              <span className="badge">{selectedVendor.commissionRate}% platform commission</span>
            </div>
          )}

          {results.length === 0 ? (
            <EmptyState
              title="No listings match these filters"
              body="Try widening the budget, removing a region, or ask the concierge for the closest origin match."
              action={<button onClick={clearAll} className="btn-primary btn-sm">Reset all filters</button>}
            />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
                {results.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
              <div className="mt-6 rounded-xl border border-line bg-alabaster p-4 text-center">
                <div className="text-[11px] font-semibold text-ink">Showing all {results.length} live origin listings</div>
                <p className="mt-1 text-[10.5px] text-slate-500">
                  Data is stored in your browser and survives reloads. Vendor approvals and country launch states update this page instantly.
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function RelatedStrip({ products }: { products: Product[] }) {
  const currency = useStore((s) => s.currency);
  if (!products.length) return null;
  return (
    <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none">
      {products.map((p) => (
        <Link
          key={p.id}
          to={`/product/${p.id}`}
          className="group w-[168px] shrink-0 overflow-hidden rounded-xl border border-line bg-white transition hover:border-emerald-200"
        >
          <div className="aspect-square">
            <ProductImage product={p} />
          </div>
          <div className="p-2.5">
            <div className="line-clamp-2 text-[11.5px] font-semibold leading-snug text-ink group-hover:text-forest">{p.title}</div>
            <div className="mt-1 flex items-center justify-between">
              <span className="text-[11px] font-bold text-forest">{formatMoney(p.price, currency)}</span>
              <span className="text-[10px] text-amber-500">★ {p.rating.toFixed(1)}</span>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
