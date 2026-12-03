import { lazy, Suspense, useEffect } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import { Layout } from './components/layout/Layout';
import { RequireRole } from './components/auth/RequireRole';
import { Home } from './pages/Home';
import { Icon } from './components/Icon';
import { startCloudSync } from './store/cloud';

/* Non-critical routes are split out so the storefront shell (home, header,
 * search) ships without the admin tower, vendor portal and checkout bundles. */
const Shop = lazy(() => import('./pages/Shop').then((m) => ({ default: m.Shop })));
const Search = lazy(() => import('./pages/Search').then((m) => ({ default: m.Search })));
const Product = lazy(() => import('./pages/Product').then((m) => ({ default: m.ProductPage })));
const Checkout = lazy(() => import('./pages/Checkout').then((m) => ({ default: m.Checkout })));
const Orders = lazy(() => import('./pages/Orders').then((m) => ({ default: m.Orders })));
const Track = lazy(() => import('./pages/Track').then((m) => ({ default: m.Track })));
const CountryPage = lazy(() => import('./pages/CountryPage').then((m) => ({ default: m.CountryPage })));
const Sell = lazy(() => import('./pages/Sell').then((m) => ({ default: m.Sell })));
const Account = lazy(() => import('./pages/Account').then((m) => ({ default: m.Account })));
const Profile = lazy(() => import('./pages/Profile').then((m) => ({ default: m.Profile })));
const Storefront = lazy(() => import('./pages/Storefront').then((m) => ({ default: m.Storefront })));
const Vendors = lazy(() => import('./pages/Vendors').then((m) => ({ default: m.Vendors })));
const Category = lazy(() => import('./pages/Category').then((m) => ({ default: m.Category })));
const Region = lazy(() => import('./pages/Region').then((m) => ({ default: m.Region })));
const Login = lazy(() => import('./pages/auth/Login').then((m) => ({ default: m.Login })));
const Signup = lazy(() => import('./pages/auth/Signup').then((m) => ({ default: m.Signup })));
const StaffAccess = lazy(() => import('./pages/auth/StaffAccess').then((m) => ({ default: m.StaffAccess })));
const VendorPortal = lazy(() => import('./pages/vendor/VendorPortal'));
const AdminTower = lazy(() => import('./pages/admin/AdminTower'));

function PageFallback() {
  return (
    <div className="container-page py-20">
      <div className="mx-auto flex max-w-sm flex-col items-center gap-3" role="status" aria-live="polite">
        <span className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-forest" />
        <span className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-slate-500">Loading</span>
      </div>
    </div>
  );
}

function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <div className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-full bg-mint text-forest">
        <Icon name="globe" className="h-7 w-7" />
      </div>
      <h1 className="font-display text-3xl font-semibold tracking-[-0.02em] text-ink">This origin page has moved</h1>
      <p className="mt-2 text-sm leading-relaxed text-body">
        The page you followed does not exist. Head back to the storefront or search the catalog by country.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link to="/" className="btn-primary">
          Back to storefront
        </Link>
        <Link to="/search" className="btn-outline">
          Search the catalog
        </Link>
        <Link to="/track" className="btn-ghost">
          Track an order
        </Link>
      </div>
    </div>
  );
}

export default function App() {
  useEffect(() => startCloudSync(), []);

  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/search" element={<Search />} />
          <Route path="/product/:id" element={<Product />} />
          <Route path="/country/:code" element={<CountryPage />} />
          <Route path="/store/:vendorId" element={<Storefront />} />
          <Route path="/vendors" element={<Vendors />} />
          <Route path="/category/:slug" element={<Category />} />
          <Route path="/region/:slug" element={<Region />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/track" element={<Track />} />
          <Route path="/track/:orderId" element={<Track />} />
          <Route path="/sell" element={<Sell />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/staff-access" element={<StaffAccess />} />
          <Route path="/account" element={<Account />} />
          <Route path="/profile" element={<Profile />} />
          <Route
            path="/vendor"
            element={
              <RequireRole allow={['vendor', 'admin']} requireVendor>
                <VendorPortal />
              </RequireRole>
            }
          />
          <Route
            path="/admin"
            element={
              <RequireRole allow={['admin']}>
                <AdminTower />
              </RequireRole>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
