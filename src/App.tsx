import { useEffect } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import { Layout } from './components/layout/Layout';
import { RequireRole } from './components/auth/RequireRole';
import { Home } from './pages/Home';
import { Shop } from './pages/Shop';
import { ProductPage as Product } from './pages/Product';
import { Checkout } from './pages/Checkout';
import { Orders } from './pages/Orders';
import { Track } from './pages/Track';
import { CountryPage } from './pages/CountryPage';
import { Sell } from './pages/Sell';
import { Account } from './pages/Account';
import { Login } from './pages/auth/Login';
import { Signup } from './pages/auth/Signup';
import { StaffAccess } from './pages/auth/StaffAccess';
import VendorPortal from './pages/vendor/VendorPortal';
import AdminTower from './pages/admin/AdminTower';
import { Icon } from './components/Icon';
import { startCloudSync } from './store/cloud';

function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <div className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-full bg-mint text-forest">
        <Icon name="globe" className="h-7 w-7" />
      </div>
      <h1 className="font-display text-2xl font-extrabold text-ink">This origin page has moved</h1>
      <p className="mt-2 text-sm text-body">
        The page you followed does not exist. Head back to the storefront or search the catalog by country.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link to="/" className="btn-primary">
          Back to storefront
        </Link>
        <Link to="/shop" className="btn-outline">
          Browse the catalog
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
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/product/:id" element={<Product />} />
        <Route path="/country/:code" element={<CountryPage />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/orders" element={<Orders />} />
        <Route path="/track" element={<Track />} />
        <Route path="/track/:orderId" element={<Track />} />
        <Route path="/sell" element={<Sell />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/staff-access" element={<StaffAccess />} />
        <Route path="/account" element={<Account />} />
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
  );
}
