import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import type { Role } from '../../types';
import { useStore } from '../../store/store';

/**
 * Route guard for staff surfaces. Guests are sent to the sign-in screen with a
 * return path; signed-in shoppers land on an access-restricted sign-in screen
 * instead of ever seeing the Control Tower or Vendor Portal shell.
 */
export function RequireRole({
  allow,
  requireVendor = false,
  children,
}: {
  allow: Role[];
  requireVendor?: boolean;
  children: ReactNode;
}) {
  const location = useLocation();
  const accounts = useStore((s) => s.accounts);
  const sessionUserId = useStore((s) => s.sessionUserId);
  const account = accounts.find((a) => a.id === sessionUserId);

  const next = encodeURIComponent(location.pathname + location.search);

  if (!account) return <Navigate to={`/login?next=${next}`} replace />;

  // Only the governance identities map to `admin`; anything unrecognised is a shopper.
  const role: Role =
    account.role === 'Super Admin' || account.role === 'Ops Manager'
      ? 'admin'
      : account.role === 'Vendor'
        ? 'vendor'
        : 'customer';
  if (!allow.includes(role)) {
    return <Navigate to={`/login?denied=1&next=${next}`} replace />;
  }
  if (requireVendor && role === 'vendor' && !account.vendorId) {
    return <Navigate to="/sell#apply" replace />;
  }
  return <>{children}</>;
}
