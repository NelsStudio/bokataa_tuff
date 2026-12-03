import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useStore } from '../store/store';
import { cn, formatMoney } from '../lib/format';
import { Icon } from '../components/Icon';
import { ProductCard } from '../components/ProductCard';
import { Breadcrumbs, EmptyState } from '../components/ui';
import { CountryFlag } from '../components/CountryFlag';

const SORTS = [
  { id: 'relevance', label: 'Best match' },
  { id: 'price-asc', label: 'Price: low to high' },
  { id: 'price-desc', label: 'Price: high to low' },
  { id: 'rating', label: 'Highest rated' },
  { id: 'newest', label: 'Newest' },
] as const;

const PRICE_STEPS = [1000, 2500, 5000, 10000];

/**
 * Dedicated search results page. Unlike the shop lane it spans every live
 * country/region and combines free-text, category, region, price and rating
 * filters in one pass — all reflected in the URL so results are shareable.
 */
export function Search() {
  const [params, setParams] = useSearchParams();
  const products = useStore((s) => s.products);
  const vendors = useStore((s) => s.vendors);
  const currency = useStore((s) => s.currency);
  const [input, setInput] = useState(params.get('q') ?? '');
  const [railOpen, setRailOpen] = useState(false);

  const q = params.get('q') ?? '';
  const category = params.get('category') ?? '';
  const region = params.get('region') ?? '';
  const sort = (params.get('sort') ?? 'relevance') as (typeof SORTS)[number]['id'];
  const minPrice = Number(params.get('min') ?? 0);
  const maxPrice = Number(params.get('max') ?? 50000);
  const minRating = Number(params.get('rating') ?? 0);
  const express = params.get('express') === '1';
  const inStock = params.get('stock') === '1';

  function setParam(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (!value) next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  }

  function submitSearch(event: React.FormEvent) {
    event.preventDefault();
    setParam('q', input.trim());
  }

  const activeIds = useMemo(
    () => new Set(vendors.filter((v) => v.status === 'ACTIVE').map((v) => v.id)),
    [vendors],
  );

  const pool = useMemo(
    () => products.filter((p) => p.published && activeIds.has(p.vendorId)),
    [products, activeIds],
  );

  const categories = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of pool) map.set(p.category, (map.get(p.category) ?? 0) + 1);
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [pool]);

  const regions = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of pool) map.set(p.region, (map.get(p.region) ?? 0) + 1);
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [pool]);

  const priceCeiling = useMemo(() => Math.max(1000, ...pool.map((p) => p.price)), [pool]);

  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    let list = pool.filter((p) => p.price >= minPrice && p.price <= maxPrice);
    if (term) {
      list = list.filter((p) => {
        const vendor = vendors.find((v) => v.id === p.vendorId);
        return (
          p.title.toLowerCase().includes(term) ||
          p.category.toLowerCase().includes(term) ||
          p.region.toLowerCase().includes(term) ||
          p.city.toLowerCase().includes(term) ||
          p.description.toLowerCase().includes(term) ||
          p.tags.some((tag) => tag.toLowerCase().includes(term)) ||
          (vendor?.brand.toLowerCase().includes(term) ?? false)
        );
      });
    }
    if (category) list = list.filter((p) => p.category === category);
    if (region) list = list.filter((p) => p.region === region);
    if (minRating) list = list.filter((p) => p.rating >= minRating);
    if (express) list = list.filter((p) => p.express);
    if (inStock) list = list.filter((p) => p.stock > 0);

    switch (sort) {
      case 'price-asc':
        return [...list].sort((a, b) => a.price - b.price);
      case 'price-desc':
        return [...list].sort((a, b) => b.price - a.price);
      case 'rating':
        return [...list].sort((a, b) => b.rating - a.rating);
      case 'newest':
        return [...list].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
      default:
        return [...list].sort((a, b) => Number(b.featured) - Number(a.featured) || b.rating - a.rating);
    }
  }, [pool, q, category, region, sort, minPrice, maxPrice, minRating, express, inStock, vendors]);

  const chips = [
    q && { key: 'q', label: `“${q}”`, clear: () => { setInput(''); setParam('q', ''); } },
    category && { key: 'category', label: category, clear: () => setParam('category', '') },
    region && { key: 'region', label: region, clear: () => setParam('region', '') },
    minPrice > 0 && { key: 'min', label: `From ${formatMoney(minPrice, currency)}`, clear: () => setParam('min', '') },
    maxPrice < priceCeiling && { key: 'max', label: `Under ${formatMoney(maxPrice, currency)}`, clear: () => setParam('max', '') },
    minRating > 0 && { key: 'rating', label: `${minRating}★ & up`, clear: () => setParam('rating', '') },
    express && { key: 'express', label: 'Express', clear: () => setParam('express', '') },
    inStock && { key: 'stock', label: 'In stock', clear: () => setParam('stock', '') },
  ].filter(Boolean) as Array<{ key: string; label: string; clear: () => void }>;

  function reset() {
    setInput('');
    setParams(new URLSearchParams(), { replace: true });
  }

  return (
    <div className="container-page py-6 lg:py-10">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Search' }]} />

      <div className="mt-4 grid gap-3 border-b border-line pb-6 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <div className="eyebrow">Marketplace search</div>
          <h1 className="mt-2 font-display text-[32px] font-semibold leading-[1.08] tracking-[-0.02em] text-ink sm:text-[40px]">
            {q ? <>Results for “{q}”</> : 'Search the world market'}
          </h1>
          <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-body">
            Combine a keyword with category, sourcing region and a price band. Every listing is KYC-verified and ships from
            its origin hub.
          </p>
        </div>
        <form onSubmit={submitSearch} className="flex w-full gap-2 lg:w-[420px]">
          <div className="relative flex-1">
            <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ajrak, Hunza apricot, Multani pottery…"
              className="input pl-10"
              aria-label="Search listings"
            />
          </div>
          <button type="submit" className="btn-primary shrink-0">
            Search
          </button>
        </form>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <span className="text-[11.5px] font-semibold text-ink">
          {results.length} {results.length === 1 ? 'listing' : 'listings'}
        </span>
        <span className="text-slate-300">|</span>
        <button onClick={() => setRailOpen((v) => !v)} className="btn-outline btn-sm lg:hidden">
          <Icon name="filter" className="h-3.5 w-3.5" /> Filters {chips.length > 0 && `(${chips.length})`}
        </button>
        {chips.map((c) => (
          <button key={c.key} onClick={c.clear} className="pill pill-active">
            {c.label} <Icon name="close" className="h-3 w-3" />
          </button>
        ))}
        {chips.length > 0 && (
          <button onClick={reset} className="text-[11px] font-semibold text-rose-700 hover:underline">
            Clear all
          </button>
        )}
        <label className="ml-auto inline-flex items-center gap-2 text-[11px] font-semibold text-body">
          Sort
          <select
            value={sort}
            onChange={(e) => setParam('sort', e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-ink focus:border-forest focus:outline-none"
          >
            {SORTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[268px_1fr]">
        <aside className={cn('space-y-4', railOpen ? 'block' : 'hidden lg:block')}>
          <div className="rounded-2xl border border-line bg-white">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink">Filters</span>
              <button onClick={reset} className="text-[10.5px] font-semibold text-forest hover:underline">
                Reset
              </button>
            </div>

            <div className="space-y-5 p-4">
              <section>
                <h2 className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">Category</h2>
                <div className="space-y-0.5">
                  <button
                    onClick={() => setParam('category', '')}
                    className={cn(
                      'flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-[12px]',
                      !category ? 'bg-mint font-semibold text-forest' : 'text-body hover:bg-alabaster',
                    )}
                  >
                    All categories <span className="text-[10px] text-slate-500">{pool.length}</span>
                  </button>
                  {categories.map(([c, n]) => (
                    <button
                      key={c}
                      onClick={() => setParam('category', category === c ? '' : c)}
                      className={cn(
                        'flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-[12px]',
                        category === c ? 'bg-mint font-semibold text-forest' : 'text-body hover:bg-alabaster',
                      )}
                    >
                      <span className="truncate">{c}</span>
                      <span className="ml-2 shrink-0 text-[10px] text-slate-500">{n}</span>
                    </button>
                  ))}
                </div>
              </section>

              <section className="border-t border-line pt-4">
                <h2 className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">Sourcing region</h2>
                <select
                  value={region}
                  onChange={(e) => setParam('region', e.target.value)}
                  className="input py-2 text-[12px]"
                  aria-label="Sourcing region"
                >
                  <option value="">All regions</option>
                  {regions.map(([r, n]) => (
                    <option key={r} value={r}>
                      {r} ({n})
                    </option>
                  ))}
                </select>
              </section>

              <section className="border-t border-line pt-4">
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">Price band</h2>
                  <span className="text-[10.5px] font-semibold text-forest">
                    {formatMoney(minPrice, currency)} – {formatMoney(maxPrice, currency)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    value={minPrice || ''}
                    onChange={(e) => setParam('min', e.target.value)}
                    placeholder="Min"
                    className="input px-2.5 py-1.5 text-[12px]"
                    aria-label="Minimum price"
                  />
                  <span className="text-slate-400">–</span>
                  <input
                    type="number"
                    min={0}
                    value={maxPrice === 50000 ? '' : maxPrice}
                    onChange={(e) => setParam('max', e.target.value)}
                    placeholder="Max"
                    className="input px-2.5 py-1.5 text-[12px]"
                    aria-label="Maximum price"
                  />
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {PRICE_STEPS.map((step) => (
                    <button
                      key={step}
                      onClick={() => setParam('max', String(step))}
                      className={cn(
                        'rounded-md border px-2 py-1 text-[10.5px] font-semibold transition',
                        maxPrice === step
                          ? 'border-forest bg-mint text-forest'
                          : 'border-slate-300 text-body hover:border-forest/40',
                      )}
                    >
                      Under {formatMoney(step, currency)}
                    </button>
                  ))}
                </div>
              </section>

              <section className="border-t border-line pt-4">
                <h2 className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">Rating</h2>
                <div className="flex gap-1">
                  {[0, 4, 4.5, 4.8].map((r) => (
                    <button
                      key={r}
                      onClick={() => setParam('rating', r === 0 ? '' : String(r))}
                      className={cn(
                        'flex-1 rounded-md border px-1 py-1.5 text-[10.5px] font-semibold transition',
                        minRating === r
                          ? 'border-forest bg-mint text-forest'
                          : 'border-slate-300 text-body hover:border-forest/40',
                      )}
                    >
                      {r === 0 ? 'Any' : `${r}★+`}
                    </button>
                  ))}
                </div>
              </section>

              <section className="space-y-2 border-t border-line pt-4">
                <label className="flex items-center gap-2 text-[12px] text-body">
                  <input
                    type="checkbox"
                    checked={express}
                    onChange={(e) => setParam('express', e.target.checked ? '1' : '')}
                    className="accent-emerald-700"
                  />
                  Express eligible
                </label>
                <label className="flex items-center gap-2 text-[12px] text-body">
                  <input
                    type="checkbox"
                    checked={inStock}
                    onChange={(e) => setParam('stock', e.target.checked ? '1' : '')}
                    className="accent-emerald-700"
                  />
                  In stock only
                </label>
              </section>

              <div className="rounded-xl bg-alabaster p-3 text-[10.5px] leading-relaxed text-body">
                Prices convert from the vendor's origin currency at checkout. Free delivery thresholds apply per country.
              </div>
            </div>
          </div>
        </aside>

        <div>
          {results.length === 0 ? (
            <EmptyState
              title="Nothing matched that combination"
              body="Try removing the price band or region, or search for a craft such as “ajrak”, “apricot” or “leather”."
              action={
                <button onClick={reset} className="btn-primary btn-sm">
                  Reset search
                </button>
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                {results.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white px-4 py-3">
                <div className="flex items-center gap-2 text-[11px] text-slate-500">
                  <CountryFlag code="PK" /> Showing {results.length} verified origin listings
                </div>
                <Link to="/vendors" className="text-[11px] font-semibold text-forest hover:underline">
                  Browse the maker directory <Icon name="arrowRight" className="inline h-3 w-3" />
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
