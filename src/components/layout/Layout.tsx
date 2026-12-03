import { useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Header } from './Header';
import { Footer } from './Footer';
import { CartDrawer } from './CartDrawer';
import { WishlistDrawer } from './WishlistDrawer';
import { NotificationsDrawer } from './NotificationsDrawer';
import { QuickView } from '../QuickView';
import { WaitlistModal } from '../WaitlistModal';
import { AiConcierge } from '../AiConcierge';
import { ToastViewport } from '../ui';
import { useStore } from '../../store/store';
import { BokataaLogo } from '../Brand';
import { Icon } from '../Icon';
import { CountryTeaser } from '../CountryTeaser';

const TITLES: Record<string, string> = {
  '/': 'Bokataa — Shop the world, one country at a time',
  '/shop': 'Origin market · Bokataa',
  '/search': 'Search the world market · Bokataa',
  '/vendors': 'Verified makers · Bokataa',
  '/profile': 'My profile · Bokataa',
  '/checkout': 'Secure checkout · Bokataa',
  '/orders': 'Your orders · Bokataa',
  '/track': 'Track a shipment · Bokataa',
  '/sell': 'Sell on Bokataa',
  '/login': 'Sign in · Bokataa',
  '/signup': 'Create your account · Bokataa',
  '/staff-access': 'Internal access · Bokataa',
  '/account': 'Account settings · Bokataa',
  '/vendor': 'Vendor workspace · Bokataa',
  '/admin': 'Control Tower · Bokataa',
};

function VendorWorkspaceBar({ brand }: { brand?: string }) {
  const signOut = useStore((s) => s.signOut);
  return (
    <div className="sticky top-0 z-50 border-b border-towerLine bg-tower text-slate-100">
      <div className="mx-auto flex h-12 max-w-7xl items-center gap-2.5 px-4">
        <BokataaLogo className="h-5" />
        <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.14em] text-jade">
          Vendor workspace
        </span>
        {brand && <span className="hidden truncate text-[11px] text-slate-400 sm:block">{brand}</span>}
        <div className="ml-auto flex items-center gap-0.5">
          {[
            { to: '/', label: 'Storefront', icon: 'store' as const },
            { to: '/orders', label: 'Orders', icon: 'package' as const },
          ].map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-[11px] font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <Icon name={l.icon} className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{l.label}</span>
            </Link>
          ))}
          <button
            onClick={() => signOut()}
            className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-[11px] font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <Icon name="logout" className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function Layout() {
  const { pathname } = useLocation();
  const products = useStore((s) => s.products);
  const countries = useStore((s) => s.countries);
  const vendors = useStore((s) => s.vendors);
  const activeVendorId = useStore((s) => s.activeVendorId);
  const activeCountry = useStore((s) => s.activeCountry);
  const vendor = vendors.find((v) => v.id === activeVendorId) ?? vendors[0];

  const isAdmin = pathname.startsWith('/admin');
  const isVendor = pathname.startsWith('/vendor');
  const country = countries.find((c) => c.code === activeCountry);
  const storefrontRoute =
    pathname === '/' || pathname.startsWith('/product/') || pathname.startsWith('/checkout');
  const gated = !isAdmin && !isVendor && Boolean(country && country.status !== 'LIVE') && storefrontRoute;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);

  /* Keep private surfaces out of search indexes even on hard navigation. */
  useEffect(() => {
    const privateRoute = pathname.startsWith('/admin') || pathname.startsWith('/staff-access') || pathname === '/vendor';
    let tag = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!tag) {
      tag = document.createElement('meta');
      tag.name = 'robots';
      document.head.appendChild(tag);
    }
    tag.content = privateRoute ? 'noindex, nofollow' : 'index, follow';
  }, [pathname]);

  useEffect(() => {
    let title = TITLES[pathname] ?? 'Bokataa — World Market';
    if (pathname.startsWith('/product/')) {
      const product = products.find((p) => p.id === pathname.split('/')[2]);
      title = product ? `${product.title} — ${product.region} · Bokataa` : 'Listing · Bokataa';
    } else if (pathname.startsWith('/store/')) {
      const vendor = vendors.find((v) => v.id === pathname.split('/')[2]);
      title = vendor ? `${vendor.brand} — verified maker · Bokataa` : 'Maker storefront · Bokataa';
    } else if (pathname.startsWith('/country/')) {
      const code = pathname.split('/')[2] ?? '';
      const country = countries.find((c) => c.code.toLowerCase() === code.toLowerCase());
      title = country ? `${country.name} — ${country.status.replace('_', ' ')} · Bokataa` : 'Country roadmap · Bokataa';
    }
    document.title = title;
  }, [pathname, products, countries]);

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      {!isAdmin && !isVendor && <Header />}
      {isVendor && <VendorWorkspaceBar brand={vendor?.brand} />}
      <main className="flex-1">
        <div key={pathname} className="animate-fade-in">
          {gated && country ? <CountryTeaser country={country} /> : <Outlet />}
        </div>
      </main>
      {!isAdmin && !isVendor && <Footer />}
      <CartDrawer />
      <WishlistDrawer />
      <NotificationsDrawer />
      <QuickView />
      <WaitlistModal />
      <AiConcierge />
      <ToastViewport />
    </div>
  );
}
