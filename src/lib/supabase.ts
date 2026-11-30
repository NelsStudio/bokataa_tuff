/**
 * Supabase data layer for Bokataa.
 *
 * Deliberately dependency-free: the marketplace only needs PostgREST reads and
 * upserts, so this talks to Supabase over `fetch` instead of shipping the
 * ~120 kB @supabase/supabase-js bundle. Add the two Vite env vars and the
 * marketplace persists products, vendors, orders, tracking events, waitlist
 * leads, vendor applications, accounts and audit log to PostgreSQL.
 *
 *   VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
 *   VITE_SUPABASE_ANON_KEY=eyJ...
 *
 * Without them everything still works against localStorage and the Super Admin
 * Control Tower shows "Local Demo Mode — Ready for DB Keys".
 *
 * Run `supabase/schema.sql` once in the Supabase SQL editor to create tables.
 * See `supabase/README.md` for the 5-minute setup and the RLS notes.
 */
import type {
  AuditEntry,
  Order,
  Product,
  UserAccount,
  Vendor,
  WaitlistEntry,
} from '../types';

const env = import.meta.env;

export const supabaseConfig = {
  url: String(env.VITE_SUPABASE_URL ?? '').trim().replace(/\/+$/, ''),
  anonKey: String(env.VITE_SUPABASE_ANON_KEY ?? '').trim(),
};

export function isSupabaseConfigured(): boolean {
  return /^https?:\/\//.test(supabaseConfig.url) && supabaseConfig.anonKey.length > 20;
}

export type DbProbe = {
  ok: boolean;
  configured: boolean;
  latencyMs: number | null;
  message: string;
  tables?: number;
  code?: number;
};

export class SupabaseError extends Error {
  status: number;
  details: string;
  constructor(message: string, status: number, details = '') {
    super(message);
    this.name = 'SupabaseError';
    this.status = status;
    this.details = details;
  }
}

type QueryValue = string | number | boolean;

async function request<T>(
  path: string,
  init: RequestInit & { query?: Record<string, QueryValue> } = {},
): Promise<T> {
  if (!isSupabaseConfigured()) {
    throw new SupabaseError('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.', 0);
  }
  const url = new URL(`${supabaseConfig.url}/rest/v1/${path}`);
  for (const [key, value] of Object.entries(init.query ?? {})) url.searchParams.set(key, String(value));

  let response: Response;
  try {
    response = await fetch(url.toString(), {
      ...init,
      headers: {
        apikey: supabaseConfig.anonKey,
        Authorization: `Bearer ${supabaseConfig.anonKey}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
        ...(init.headers ?? {}),
      },
    });
  } catch (error) {
    throw new SupabaseError(
      'Could not reach Supabase. Check the project URL, network and CORS settings.',
      0,
      error instanceof Error ? error.message : String(error),
    );
  }

  if (!response.ok) {
    let details = '';
    try {
      details = await response.text();
    } catch {
      /* body already consumed */
    }
    throw new SupabaseError(
      response.status === 404
        ? `Table or endpoint not found (${path}). Run supabase/schema.sql in the SQL editor.`
        : `Supabase request failed (${response.status}).`,
      response.status,
      details.slice(0, 500),
    );
  }

  if (response.status === 204) return undefined as T;
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

/** Probe the database and report whether the Bokataa tables exist. */
export async function testConnection(): Promise<DbProbe> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      configured: false,
      latencyMs: null,
      message: 'Local Demo Mode — add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to persist to PostgreSQL.',
    };
  }
  const started = performance.now();
  try {
    const rows = await request<Array<{ id: string }>>('bokataa_products', {
      method: 'GET',
      query: { select: 'id', limit: 1 },
    });
    const latencyMs = Math.round(performance.now() - started);
    return {
      ok: true,
      configured: true,
      latencyMs,
      tables: Array.isArray(rows) ? rows.length : 0,
      message: latencyMs < 900 ? `Connected to Supabase · ${latencyMs} ms` : `Connected (slow link · ${latencyMs} ms)`,
    };
  } catch (error) {
    const latencyMs = Math.round(performance.now() - started);
    const message = error instanceof SupabaseError ? error.message : 'Connection failed.';
    return { ok: false, configured: true, latencyMs, message };
  }
}

/* ------------------------------------------------------------------ mapping */

export interface ProductRow {
  id: string;
  vendor_id: string;
  title: string;
  category: string;
  country: string;
  region: string;
  city: string;
  price: number;
  compare_at: number | null;
  stock: number;
  unit: string;
  tags: string[] | null;
  rating: number;
  reviews_count: number;
  batch: string;
  harvest: string;
  shelf_life: string;
  storage: string;
  certifications: string[] | null;
  featured: boolean;
  published: boolean;
  express: boolean;
  flash_drop: boolean;
  description: string;
  bullets: string[] | null;
  motifs: string[] | null;
  palette: string;
  image: string | null;
  created_at: string;
}

export function productToRow(p: Product): ProductRow {
  return {
    id: p.id,
    vendor_id: p.vendorId,
    title: p.title,
    category: p.category,
    country: p.country,
    region: p.region,
    city: p.city,
    price: p.price,
    compare_at: p.compareAt ?? null,
    stock: p.stock,
    unit: p.unit,
    tags: p.tags,
    rating: p.rating,
    reviews_count: p.reviewsCount,
    batch: p.batch,
    harvest: p.harvest,
    shelf_life: p.shelfLife,
    storage: p.storage,
    certifications: p.certifications,
    featured: p.featured,
    published: p.published,
    express: p.express,
    flash_drop: p.flashDrop,
    description: p.description,
    bullets: p.bullets,
    motifs: p.motifs,
    palette: p.palette,
    image: p.image ?? null,
    created_at: p.createdAt,
  };
}

export function rowToProduct(r: ProductRow): Product {
  return {
    id: r.id,
    vendorId: r.vendor_id,
    title: r.title,
    category: r.category,
    country: r.country,
    region: r.region,
    city: r.city,
    price: Number(r.price),
    compareAt: r.compare_at ?? undefined,
    stock: Number(r.stock),
    unit: r.unit,
    tags: r.tags ?? [],
    rating: Number(r.rating),
    reviewsCount: Number(r.reviews_count),
    batch: r.batch,
    harvest: r.harvest,
    shelfLife: r.shelf_life,
    storage: r.storage,
    certifications: r.certifications ?? [],
    featured: r.featured,
    published: r.published,
    express: r.express,
    flashDrop: r.flash_drop,
    description: r.description,
    bullets: r.bullets ?? [],
    motifs: r.motifs ?? [],
    palette: r.palette,
    image: r.image ?? undefined,
    createdAt: r.created_at,
  };
}

export function vendorToRow(v: Vendor) {
  return {
    id: v.id,
    brand: v.brand,
    owner_name: v.ownerName,
    email: v.email,
    phone: v.phone,
    country: v.country,
    region: v.region,
    city: v.city,
    status: v.status,
    commission_rate: v.commissionRate,
    ntn: v.ntn,
    iban: v.iban,
    certifications: v.certifications,
    story: v.story,
    since: v.since,
    rating: v.rating,
    palette: v.palette,
    admin_note: v.adminNote ?? null,
    applied_at: v.appliedAt,
  };
}

export function rowToVendor(r: ReturnType<typeof vendorToRow> & { admin_note?: string | null }): Vendor {
  return {
    id: r.id,
    brand: r.brand,
    ownerName: r.owner_name,
    email: r.email,
    phone: r.phone,
    country: r.country,
    region: r.region,
    city: r.city,
    status: r.status as Vendor['status'],
    commissionRate: Number(r.commission_rate),
    ntn: r.ntn,
    iban: r.iban,
    certifications: r.certifications ?? [],
    story: r.story,
    since: Number(r.since),
    rating: Number(r.rating),
    palette: r.palette,
    adminNote: r.admin_note ?? undefined,
    appliedAt: r.applied_at,
  };
}

export function orderToRow(o: Order) {
  return {
    id: o.id,
    tracking_id: o.trackingId,
    customer_name: o.customerName,
    email: o.email,
    phone: o.phone,
    address: o.address,
    city: o.city,
    district: o.district,
    country: o.country,
    items: o.items,
    tier: o.tier,
    payment: o.payment,
    subtotal: o.subtotal,
    shipping: o.shipping,
    tax: o.tax,
    discount: o.discount,
    total: o.total,
    promo_code: o.promoCode ?? null,
    status: o.status,
    timeline: o.timeline,
    courier: o.courier,
    rider: o.rider,
    created_at: o.createdAt,
    refunded: o.refunded,
    exception: o.exception ?? null,
  };
}

export function rowToOrder(r: ReturnType<typeof orderToRow> & { promo_code?: string | null; exception?: string | null }): Order {
  return {
    id: r.id,
    trackingId: r.tracking_id,
    customerName: r.customer_name,
    email: r.email,
    phone: r.phone,
    address: r.address,
    city: r.city,
    district: r.district,
    country: r.country,
    items: (r.items ?? []) as Order['items'],
    tier: r.tier as Order['tier'],
    payment: r.payment as Order['payment'],
    subtotal: Number(r.subtotal),
    shipping: Number(r.shipping),
    tax: Number(r.tax),
    discount: Number(r.discount),
    total: Number(r.total),
    promoCode: r.promo_code ?? undefined,
    status: r.status as Order['status'],
    timeline: (r.timeline ?? []) as Order['timeline'],
    courier: r.courier,
    rider: r.rider,
    createdAt: r.created_at,
    refunded: Number(r.refunded),
    exception: r.exception ?? undefined,
  };
}

export function waitlistToRow(w: WaitlistEntry) {
  return {
    id: w.id,
    type: w.type,
    name: w.name,
    email: w.email,
    country: w.country,
    city: w.city,
    note: w.note,
    created_at: w.createdAt,
  };
}

export function rowToWaitlist(r: ReturnType<typeof waitlistToRow>): WaitlistEntry {
  return {
    id: r.id,
    type: r.type as WaitlistEntry['type'],
    name: r.name,
    email: r.email,
    country: r.country,
    city: r.city,
    note: r.note,
    createdAt: r.created_at,
  };
}

/** Passwords are never sent to the database — auth belongs to Supabase Auth. */
export function accountToRow(a: UserAccount) {
  return {
    id: a.id,
    name: a.name,
    email: a.email,
    role: a.role,
    status: a.status,
    vendor_id: a.vendorId ?? null,
    title: a.title ?? null,
    joined: a.joined,
  };
}

export function rowToAccount(r: ReturnType<typeof accountToRow>): UserAccount {
  return {
    id: r.id,
    name: r.name,
    email: r.email,
    role: r.role as UserAccount['role'],
    status: r.status as UserAccount['status'],
    vendorId: r.vendor_id ?? undefined,
    title: r.title ?? undefined,
    joined: r.joined,
  };
}

export function auditToRow(a: AuditEntry) {
  return { id: a.id, at: a.at, actor: a.actor, action: a.action, detail: a.detail };
}

export function rowToAudit(r: ReturnType<typeof auditToRow>): AuditEntry {
  return { id: r.id, at: r.at, actor: r.actor, action: r.action, detail: r.detail };
}

/* -------------------------------------------------------------------- reads */

export async function fetchProducts(): Promise<Product[]> {
  const rows = await request<ProductRow[]>('bokataa_products', {
    method: 'GET',
    query: { select: '*', order: 'created_at.desc' },
  });
  return (rows ?? []).map(rowToProduct);
}

export async function fetchVendors(): Promise<Vendor[]> {
  const rows = await request<Array<ReturnType<typeof vendorToRow>>>('bokataa_vendors', {
    method: 'GET',
    query: { select: '*' },
  });
  return (rows ?? []).map(rowToVendor);
}

export async function fetchOrders(): Promise<Order[]> {
  const rows = await request<Array<ReturnType<typeof orderToRow>>>('bokataa_orders', {
    method: 'GET',
    query: { select: '*', order: 'created_at.desc' },
  });
  return (rows ?? []).map(rowToOrder);
}

export async function fetchWaitlist(): Promise<WaitlistEntry[]> {
  const rows = await request<Array<ReturnType<typeof waitlistToRow>>>('bokataa_waitlist', {
    method: 'GET',
    query: { select: '*', order: 'created_at.desc' },
  });
  return (rows ?? []).map(rowToWaitlist);
}

/* -------------------------------------------------------------------- writes */

async function upsert(table: string, rows: unknown[]): Promise<void> {
  if (!rows.length) return;
  await request<void>(table, {
    method: 'POST',
    query: { on_conflict: 'id' },
    body: JSON.stringify(rows),
  });
}

export type CloudPayload = {
  products: Product[];
  vendors: Vendor[];
  orders: Order[];
  waitlist: WaitlistEntry[];
  accounts: UserAccount[];
  audit: AuditEntry[];
  /** Admin-only slices are stored in the snapshot blob, not normalised tables. */
  countries?: unknown[];
  promos?: unknown[];
  payouts?: unknown[];
  templates?: unknown[];
  savedAt: string;
};

/** Persist a full working copy plus normalised tables, in one sync pass. */
export async function pushPayload(payload: CloudPayload): Promise<void> {
  const writes: Array<Promise<void>> = [
    upsert('bokataa_products', payload.products.map(productToRow)),
    upsert('bokataa_vendors', payload.vendors.map(vendorToRow)),
    upsert('bokataa_orders', payload.orders.map(orderToRow)),
    upsert('bokataa_waitlist', payload.waitlist.map(waitlistToRow)),
    upsert('bokataa_accounts', payload.accounts.map(accountToRow)),
    upsert('bokataa_audit', payload.audit.slice(0, 200).map(auditToRow)),
    upsert('bokataa_snapshots', [
      {
        id: 'primary',
        payload: {
          products: payload.products,
          vendors: payload.vendors,
          orders: payload.orders,
          waitlist: payload.waitlist,
          accounts: payload.accounts,
          audit: payload.audit,
          countries: payload.countries,
          promos: payload.promos,
          payouts: payload.payouts,
          templates: payload.templates,
        },
        saved_at: payload.savedAt,
      },
    ]),
  ];
  await Promise.all(writes);
}

/** Restore the newest durable working copy, if one exists. */
export async function pullPayload(): Promise<{ payload: CloudPayload; savedAt: string } | null> {
  const rows = await request<
    Array<{
      payload: Omit<CloudPayload, 'savedAt'>;
      saved_at: string;
    }>
  >('bokataa_snapshots', {
    method: 'GET',
    query: { select: 'payload,saved_at', id: 'eq.primary', limit: 1 },
  });
  const row = rows?.[0];
  if (!row?.payload) return null;
  return { payload: { ...row.payload, savedAt: row.saved_at }, savedAt: row.saved_at };
}

/* ------------------------------------------------------------ auth helpers */

export type AuthSession = {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  user: { id: string; email: string };
};

type GoTrueResponse = {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  user?: { id: string; email?: string };
  error_description?: string;
  msg?: string;
};

async function gotrue(path: string, body: unknown): Promise<AuthSession> {
  if (!isSupabaseConfigured()) {
    throw new SupabaseError('Supabase Auth needs VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.', 0);
  }
  const response = await fetch(`${supabaseConfig.url}/auth/v1/${path}`, {
    method: 'POST',
    headers: { apikey: supabaseConfig.anonKey, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = (await response.json().catch(() => ({}))) as GoTrueResponse;
  if (!response.ok || !data.access_token) {
    throw new SupabaseError(data.error_description || data.msg || 'Authentication failed.', response.status);
  }
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token ?? '',
    expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000,
    user: { id: data.user?.id ?? '', email: data.user?.email ?? '' },
  };
}

/**
 * Optional hosted auth. Demo accounts in this build sign in locally so the
 * marketplace is fully testable without keys; enable Supabase Auth users and
 * route sign-in here for a real multi-tenant deployment.
 */
export function signInWithPassword(email: string, password: string): Promise<AuthSession> {
  return gotrue('token?grant_type=password', { email, password });
}

export function signUpWithPassword(email: string, password: string): Promise<AuthSession> {
  return gotrue('signup', { email, password });
}

/**
 * Google OAuth via Supabase GoTrue. Equivalent to
 * `supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } })`
 * without pulling the full SDK into the bundle.
 * Returns null when the project has no Supabase keys yet.
 */
export function googleOAuthUrl(redirectTo: string): string | null {
  if (!isSupabaseConfigured()) return null;
  const url = new URL(`${supabaseConfig.url}/auth/v1/authorize`);
  url.searchParams.set('provider', 'google');
  url.searchParams.set('redirect_to', redirectTo);
  return url.toString();
}

function decodeJwtPayload(token: string): { email?: string; user_metadata?: { full_name?: string; name?: string } } | null {
  try {
    const part = token.split('.')[1];
    if (!part) return null;
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    return JSON.parse(decodeURIComponent(escape(atob(padded)))) as { email?: string };
  } catch {
    return null;
  }
}

/** Read the identity Supabase returned in the OAuth redirect hash or query. */
export function readOAuthIdentity(): { email: string; name?: string } | null {
  if (typeof window === 'undefined') return null;
  const sources = [window.location.hash.replace(/^#/, ''), window.location.search.replace(/^\?/, '')];
  for (const raw of sources) {
    const params = new URLSearchParams(raw);
    const token = params.get('access_token');
    if (!token) continue;
    const payload = decodeJwtPayload(token);
    if (!payload?.email) continue;
    return { email: payload.email, name: payload.user_metadata?.full_name ?? payload.user_metadata?.name };
  }
  return null;
}

export async function signOutHosted(accessToken: string): Promise<void> {
  if (!isSupabaseConfigured()) return;
  await fetch(`${supabaseConfig.url}/auth/v1/logout`, {
    method: 'POST',
    headers: { apikey: supabaseConfig.anonKey, Authorization: `Bearer ${accessToken}` },
  });
}
