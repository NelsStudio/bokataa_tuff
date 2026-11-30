import { Link } from 'react-router-dom';
import { useStore } from '../../store/store';
import { BokataaLogo } from '../Brand';
import { Icon } from '../Icon';
import { CountryFlag } from '../CountryFlag';

export function Footer() {
  const countries = useStore((s) => s.countries);
  const products = useStore((s) => s.products);
  const vendors = useStore((s) => s.vendors);

  return (
    <footer className="mt-14 border-t border-line bg-alabaster">
      <div className="container-page grid gap-8 py-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <div className="flex flex-col items-start gap-1">
            <BokataaLogo className="h-8" />
            <div className="text-[9px] font-semibold uppercase tracking-[0.18em] text-forest/70">World Market</div>
          </div>
          <p className="mt-3 max-w-xs text-[12px] leading-relaxed text-body">
            Shop the world, one country at a time. Authentic products discovered by country of origin — not brand.
            Every vendor is KYC verified and every batch traceable to a region.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="badge">🇵🇰 Pakistan LIVE</span>
            <span className="badge bg-amber-50 text-amber-700">🇸🇦 Saudi Arabia next</span>
          </div>
          <div className="mt-4 text-[11px] text-slate-500">
            {products.filter((p) => p.published).length} origin SKUs · {vendors.filter((v) => v.status === 'ACTIVE').length} verified vendors ·{' '}
            {countries.filter((c) => c.status === 'LIVE').length} live country
          </div>
        </div>

        <div>
          <h4 className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink">Shop by origin</h4>
          <ul className="mt-3 space-y-2 text-[12px] text-body">
            {['Punjab', 'Sindh', 'KPK', 'Gilgit-Baltistan', 'Balochistan'].map((r) => (
              <li key={r}>
                <Link to={`/shop?region=${encodeURIComponent(r)}`} className="hover:text-forest">
                  {r}
                </Link>
              </li>
            ))}
            <li>
              <Link to="/shop?pill=flash" className="inline-flex items-center gap-1 font-semibold text-rose-600 hover:underline">
                <span className="h-1.5 w-1.5 rounded-full bg-rose-500" /> Flash country drops
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink">Marketplace</h4>
          <ul className="mt-3 space-y-2 text-[12px] text-body">
            <li><Link to="/sell" className="hover:text-forest">Sell on Bokataa</Link></li>
            <li><Link to="/login?next=%2Fvendor" className="hover:text-forest">Vendor sign in</Link></li>
            <li><Link to="/orders" className="hover:text-forest">My orders</Link></li>
            <li><Link to="/track" className="hover:text-forest">Track a shipment</Link></li>
            <li><Link to="/shop?pill=vendors" className="hover:text-forest">Verified vendors</Link></li>
            <li><Link to="/login" className="hover:text-forest">Sign in / Create account</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink">Country roadmap</h4>
          <ul className="mt-3 space-y-2 text-[12px] text-body">
            {countries.map((c) => (
              <li key={c.code}>
                <Link to={`/country/${c.code}`} className="flex items-center gap-2 hover:text-forest">
                  <CountryFlag code={c.code} />
                  <span className="flex-1">{c.name}</span>
                  <span className={c.status === 'LIVE' ? 'text-[10px] font-bold text-forest' : 'text-[10px] font-semibold text-slate-400'}>
                    {c.status === 'LIVE' ? 'LIVE' : 'SOON'}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 rounded-lg border border-line bg-white p-2.5">
            <div className="flex items-center gap-2 text-[11px] font-semibold text-forest">
              <Icon name="shield" className="h-3.5 w-3.5" /> Origin Guarantee
            </div>
            <p className="mt-1 text-[10px] leading-relaxed text-slate-500">KYC-verified vendors, documented batches, sealed parcels.</p>
          </div>
        </div>
      </div>

      <div className="border-t border-line">
        <div className="container-page flex flex-wrap items-center justify-between gap-3 py-4 text-[11px] text-slate-500">
          <span>© {new Date().getFullYear()} Bokataa World Market · bokataa.com</span>
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1"><Icon name="lock" className="h-3.5 w-3.5" /> Static SPA · no server required</span>
            <span className="hidden h-3 w-px bg-line sm:block" />
            <span className="inline-flex items-center gap-1.5">
              <span className="rounded bg-white px-1.5 py-0.5 ring-1 ring-line">COD</span>
              <span className="rounded bg-white px-1.5 py-0.5 ring-1 ring-line">Card</span>
              <span className="rounded bg-white px-1.5 py-0.5 ring-1 ring-line">Raast</span>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
