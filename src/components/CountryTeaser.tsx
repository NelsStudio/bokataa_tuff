import { Link } from 'react-router-dom';
import type { Country } from '../types';
import { useStore } from '../store/store';
import { useUiStore } from '../store/ui';
import { cn } from '../lib/format';
import { Icon } from './Icon';
import { CountryFlag } from './CountryFlag';
import { Breadcrumbs } from './ui';

/**
 * Single teaser surface for a country whose storefront is not live yet.
 * Used by the storefront router and the market so a non-live country never
 * shows another country's catalog.
 */
export function CountryTeaser({ country }: { country: Country }) {
  const countries = useStore((s) => s.countries);
  const setActiveCountry = useStore((s) => s.setActiveCountry);
  const openWaitlistCountry = useUiStore((s) => s.openWaitlistCountry);
  const waitlist = useStore((s) => s.waitlist);

  const maintenance = country.status === 'MAINTENANCE';
  const signups = waitlist.filter((w) => w.country === country.code).length;

  return (
    <div className="container-page py-5">
      <Breadcrumbs
        items={[{ label: 'Home', to: '/' }, { label: maintenance ? 'Service update' : 'World market', to: '/shop' }, { label: country.name }]}
      />

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
          <div className="border-b border-line bg-gradient-to-br from-alabaster via-white to-amber-50 px-5 py-6">
            <div className="flex flex-wrap items-center gap-2">
              <CountryFlag code={country.code} className="h-5 w-8" />
              <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-amber-800">
                {maintenance ? 'Maintenance window' : 'Coming soon'}
              </span>
              <span className="rounded-full border border-line bg-white px-2.5 py-1 text-[10px] font-semibold text-slate-500">
                {signups} on the launch list
              </span>
            </div>
            <h1 className="mt-2.5 font-display text-2xl font-extrabold leading-tight tracking-tight text-ink sm:text-3xl">
              {maintenance
                ? `${country.name} fulfilment is being upgraded`
                : `The ${country.name} shelves are not open yet`}
            </h1>
            <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-body">
              {maintenance
                ? `Shopping, cart and checkout are paused for ${country.name} while our local hub is upgraded. Your cart is saved and the Pakistan store stays open.`
                : `Bokataa launches one country at a time. Until the ${country.name} hub opens you can browse the Pakistan store or join the launch list for first access.`}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button onClick={() => setActiveCountry('PK')} className="btn-primary btn-sm">
                <Icon name="arrowLeft" className="h-3.5 w-3.5" /> Browse Pakistan store
              </button>
              <button onClick={() => openWaitlistCountry(country.code)} className="btn-outline btn-sm">
                <Icon name="bell" className="h-3.5 w-3.5" /> {maintenance ? 'Notify me at reopening' : `Join the ${country.name} waitlist`}
              </button>
              <Link to={`/country/${country.code}`} className="btn-ghost btn-sm">
                Launch roadmap <Icon name="arrowRight" className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="p-4">
            <div className="mb-2 text-[10px] font-bold uppercase tracking-wide text-slate-500">
              {maintenance ? 'Hubs under upgrade' : 'Planned sourcing regions'}
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(country.regions.length ? country.regions : ['Launch hub']).slice(0, 4).map((region) => (
                <div
                  key={region}
                  className="rounded-lg border border-dashed border-line bg-canvas px-3 py-6 text-center text-[11px] font-semibold text-slate-500"
                >
                  <Icon name="mapPin" className="mx-auto mb-1 h-4 w-4 text-slate-400" />
                  {region}
                </div>
              ))}
            </div>
            {country.comingSoonCategories.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {country.comingSoonCategories.map((c) => (
                  <span key={c} className="rounded-full border border-line bg-white px-2 py-0.5 text-[10px] text-body">
                    {c}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <aside className="space-y-3">
          <div className="rounded-xl border border-line bg-white p-4">
            <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Switch country store</div>
            <div className="mt-2 space-y-1">
              {countries.map((c) => (
                <button
                  key={c.code}
                  onClick={() => setActiveCountry(c.code)}
                  className={cn(
                    'flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-[11.5px] transition',
                    c.code === country.code ? 'bg-mint font-semibold text-forest' : 'text-body hover:bg-alabaster',
                  )}
                >
                  <span className="flex items-center gap-2">
                    <CountryFlag code={c.code} className="h-3 w-4" /> {c.name}
                  </span>
                  <span className="text-[9px] font-bold uppercase tracking-wide text-slate-400">
                    {c.status === 'LIVE' ? 'LIVE' : c.status === 'MAINTENANCE' ? 'MAINT.' : 'SOON'}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-line bg-mint/40 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-forest">
              <Icon name="shield" className="h-4 w-4" /> Origin-first launch
            </div>
            <p className="mt-1 text-[10.5px] leading-relaxed text-body">
              Every new country opens with verified vendors, batch passports and local currency before a single listing goes live.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
