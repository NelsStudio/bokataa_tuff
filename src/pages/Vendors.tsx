import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../store/store';
import { useUiStore } from '../store/ui';
import { cn } from '../lib/format';
import { Icon } from '../components/Icon';
import { Breadcrumbs, EmptyState } from '../components/ui';
import { CountryFlag } from '../components/CountryFlag';
import { regionPath } from '../lib/catalog';

function Specialty({ vendorId }: { vendorId: string }) {
  const products = useStore((s) => s.products);
  const cats = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of products) if (p.vendorId === vendorId && p.published) map.set(p.category, (map.get(p.category) ?? 0) + 1);
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]).slice(0, 2);
  }, [products, vendorId]);
  if (!cats.length) return <span className="text-[10px] text-slate-400">Awaiting first listing</span>;
  return (
    <div className="flex flex-wrap gap-1">
      {cats.map(([c]) => (
        <span key={c} className="rounded bg-canvas px-1.5 py-0.5 text-[9.5px] font-semibold text-body">{c}</span>
      ))}
    </div>
  );
}

export function Vendors() {
  const vendors = useStore((s) => s.vendors);
  const products = useStore((s) => s.products);
  const [region, setRegion] = useState('');
  const [q, setQ] = useState('');

  const active = vendors.filter((v) => v.status === 'ACTIVE');
  const regions = Array.from(new Set(active.map((v) => v.region))).sort();

  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    return active
      .filter((v) => !region || v.region === region)
      .filter(
        (v) =>
          !term ||
          v.brand.toLowerCase().includes(term) ||
          v.city.toLowerCase().includes(term) ||
          v.region.toLowerCase().includes(term) ||
          v.story.toLowerCase().includes(term),
      )
      .sort((a, b) => b.rating - a.rating);
  }, [active, q, region]);

  return (
    <div className="container-page py-5">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Verified makers' }]} />

      <div className="mt-3 overflow-hidden rounded-2xl border border-line bg-forest text-white">
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-end sm:justify-between sm:p-7">
          <div className="max-w-xl">
            <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-jade">Verified origin makers</div>
            <h1 className="mt-1.5 font-display text-[30px] font-semibold leading-tight tracking-[-0.02em] sm:text-[34px]">The people behind the passport</h1>
            <p className="mt-2 text-[12.5px] leading-relaxed text-emerald-50/85">
              Every storefront below is tied to a physical sourcing hub, a tax record and an owner we can name. KYC verified,
              batch documented, shipping from the district it claims.
            </p>
          </div>
          <div className="flex gap-4 rounded-xl bg-white/10 px-4 py-3">
            <div>
              <div className="font-display text-xl font-semibold">{active.length}</div>
              <div className="text-[9.5px] uppercase tracking-wide text-emerald-100/70">Active makers</div>
            </div>
            <div className="w-px bg-white/15" />
            <div>
              <div className="font-display text-xl font-semibold">{products.filter((p) => p.published).length}</div>
              <div className="text-[9.5px] uppercase tracking-wide text-emerald-100/70">Live SKUs</div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="flex flex-1 items-center gap-2 rounded-lg border border-line bg-white px-3 py-2">
          <Icon name="search" className="h-4 w-4 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search a maker, city or craft"
            className="min-w-0 flex-1 bg-transparent text-[12.5px] text-ink placeholder:text-slate-400 focus:outline-none"
            aria-label="Search verified makers"
          />
        </div>
        <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-none">
          <button
            onClick={() => setRegion('')}
            className={cn('pill shrink-0', !region && 'pill-active')}
          >
            All hubs
          </button>
          {regions.map((r) => (
            <button key={r} onClick={() => setRegion(r)} className={cn('pill shrink-0', region === r && 'pill-active')}>
              {r}
            </button>
          ))}
        </div>
      </div>

      {results.length === 0 ? (
        <div className="mt-5">
          <EmptyState
            title="No verified maker matches that"
            body="Try another region or clear the search. New makers clear verification every week."
            action={<button onClick={() => { setQ(''); setRegion(''); }} className="btn-primary btn-sm">Reset filters</button>}
          />
        </div>
      ) : (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((v) => {
            const skus = products.filter((p) => p.vendorId === v.id && p.published).length;
            return (
              <article key={v.id} className="flex flex-col overflow-hidden rounded-xl border border-line bg-white transition hover:-translate-y-0.5 hover:border-forest/30 hover:shadow-card">
                <div className="flex items-start gap-3 p-4">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-mint font-display text-base font-extrabold text-forest">
                    {v.brand.slice(0, 2).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <h2 className="truncate font-display text-[15px] font-bold text-ink">{v.brand}</h2>
                      <Icon name="shield" className="h-3.5 w-3.5 shrink-0 text-forest" />
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[10.5px] text-slate-500">
                      <CountryFlag code={v.country} /> <Link to={regionPath(v.region)} className="hover:text-forest">{v.city}, {v.region}</Link>
                      <span className="text-slate-300">·</span> since {v.since}
                    </div>
                  </div>
                </div>

                <div className="px-4">
                  <Specialty vendorId={v.id} />
                  <p className="mt-2 line-clamp-2 text-[11.5px] leading-relaxed text-body">{v.story}</p>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 border-t border-line px-4 py-2.5 text-center">
                  <div>
                    <div className="text-[12px] font-bold text-ink">{v.rating.toFixed(1)}★</div>
                    <div className="text-[9px] uppercase tracking-wide text-slate-400">Rating</div>
                  </div>
                  <div className="border-x border-line">
                    <div className="text-[12px] font-bold text-ink">{skus}</div>
                    <div className="text-[9px] uppercase tracking-wide text-slate-400">SKUs</div>
                  </div>
                  <div>
                    <div className="text-[12px] font-bold text-ink">{v.certifications.length}</div>
                    <div className="text-[9px] uppercase tracking-wide text-slate-400">Certs</div>
                  </div>
                </div>

                <div className="mt-auto p-3 pt-0">
                  <Link to={`/store/${v.id}`} className="btn-primary btn-sm w-full">
                    Visit storefront <Icon name="arrowRight" className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="mt-6 rounded-xl border border-emerald-100 bg-mint/40 p-4 text-center">
        <div className="text-[12px] font-bold text-ink">Are you a maker from a verified hub?</div>
        <p className="mx-auto mt-1 max-w-lg text-[11px] leading-relaxed text-body">
          Bokataa verifies NTN, IBAN and craft proof before a storefront goes live. Commission is set per category and shown
          before you apply.
        </p>
        <Link to="/sell" className="btn-outline btn-sm mt-3">Start a vendor application</Link>
      </div>
    </div>
  );
}
