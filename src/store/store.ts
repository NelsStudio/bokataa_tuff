import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type {
  Address,
  CartLine,
  Country,
  Currency,
  EmailRecord,
  EmailTemplate,
  Order,
  OrderStage,
  PaymentMethod,
  Product,
  Promo,
  Review,
  Role,
  StoreState,
  TemplateKey,
  UserAccount,
  Vendor,
  WaitlistEntry,
} from '../types';
import { ORDER_STAGES } from '../types';
import {
  ADMIN_EMAIL,
  CLAIM_ALLOWED,
  CLAIM_KEY_REQUIRED,
  claimKeyMatches,
  createSalt,
  hashPassword,
  passwordProblems,
  verifyPassword,
} from '../lib/admin';
import {
  seedAccounts,
  seedAudit,
  seedCountries,
  seedEmails,
  seedOrders,
  seedProducts,
  seedPromos,
  seedReviews,
  seedTemplates,
  seedVendors,
  seedWaitlist,
} from '../data/seed';
import { buildEmail, deliverEmail, TEMPLATE_CATEGORY } from '../lib/emailService';
import { formatMoney, generateTrackingId, maskIban, uid } from '../lib/format';
import { lineTotal, packSavings, packUnitPrice } from '../lib/pricing';
import { paymentStatusFor, quoteOrder, resolveCart, vendorProductPatch } from '../lib/commerce';

interface PlaceOrderInput {
  customerName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  district: string;
  tier: 'standard' | 'express';
  payment: 'cod' | 'card' | 'raast';
  promoCode?: string;
}

interface VendorApplicationInput {
  brand: string;
  ownerName: string;
  email: string;
  phone: string;
  country: string;
  region: string;
  city: string;
  ntn: string;
  iban: string;
  certifications: string[];
  story: string;
}

interface ProductInput {
  title: string;
  category: string;
  region: string;
  city: string;
  price: number;
  stock: number;
  unit: string;
  tags: string[];
  batch: string;
  harvest: string;
  shelfLife: string;
  storage: string;
  certifications: string[];
  description: string;
  bullets: string[];
  motifs: string[];
  palette: string;
  express: boolean;
  featured: boolean;
  published: boolean;
  vendorId: string;
}

interface ToastState {
  toast: {
    id: number;
    message: string;
    tone: 'success' | 'error' | 'info';
    detail?: string;
    action?: 'cart';
  } | null;
}

interface Actions {
  setCurrency: (c: Currency) => void;
  setActiveCountry: (code: string) => void;
  setRole: (r: Role) => void;
  setActiveVendorId: (id: string) => void;
  signIn: (email: string, password: string) => { ok: boolean; message: string; role?: Role };
  /** One-time claim of the single Super Admin credential (salted hash only). */
  claimAdminPassword: (password: string, claimKey?: string) => { ok: boolean; message: string; role?: Role };
  signUp: (input: {
    name: string;
    email: string;
    password: string;
    role: 'customer' | 'vendor';
    vendorId?: string;
  }) => { ok: boolean; message: string; role?: Role };
  signInWithProvider: (email: string, name?: string) => { ok: boolean; message: string; role?: Role };
  linkVendorToAccount: (vendorId: string) => void;
  signOut: () => void;
  setCartOpen: (v: boolean) => void;
  setNotifOpen: (v: boolean) => void;
  notify: (
    message: string,
    tone?: 'success' | 'error' | 'info',
    options?: { detail?: string; action?: 'cart' },
  ) => void;
  clearToast: () => void;

  addToCart: (productId: string, qty?: number) => void;
  addBundleToCart: (productIds: string[], title: string) => void;
  setCartQty: (productId: string, qty: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;

  placeOrder: (input: PlaceOrderInput) => Order | null;
  advanceOrder: (
    orderId: string,
    stage: OrderStage,
    note?: string,
    extra?: { courier?: string; rider?: string; vendorId?: string },
  ) => void;
  cancelOrder: (orderId: string, by?: 'customer' | 'ops') => void;
  requestReturn: (orderId: string, reason: string) => void;
  logOrderException: (orderId: string, note: string) => void;
  refundOrder: (orderId: string, amount: number, restock: boolean) => void;
  addReview: (productId: string, rating: number, text: string, author?: string) => { ok: boolean; message: string };

  updateCountry: (code: string, patch: Partial<Country>) => void;
  addCountry: (input: Pick<Country, 'code' | 'name' | 'flag' | 'status' | 'currency' | 'regions'>) => void;

  createProduct: (input: ProductInput) => Product | null;
  updateProduct: (id: string, patch: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  toggleProductPublished: (id: string) => void;
  toggleProductFeatured: (id: string) => void;
  /** Staff-only moderation rejection with a reason for the vendor. */
  rejectProduct: (id: string, note: string) => void;
  /** Launch switches for provider-backed payments. */
  setPaymentProvider: (kind: 'card' | 'raast', enabled: boolean) => void;

  submitVendorApplication: (input: VendorApplicationInput) => { vendorId: string | null; waitlisted: boolean };
  approveVendor: (id: string, commission?: number) => void;
  requestVendorInfo: (id: string, note: string) => void;
  suspendVendor: (id: string) => void;
  reactivateVendor: (id: string) => void;
  setVendorCommission: (id: string, rate: number) => void;

  requestPayout: (vendorId: string, amount: number) => void;
  approvePayout: (payoutId: string) => void;

  joinWaitlist: (entry: Omit<WaitlistEntry, 'id' | 'createdAt' | 'country'> & { country?: string }) => void;

  markEmailRead: (id: string) => void;
  markAllEmailsRead: () => void;
  deleteEmail: (id: string) => void;
  updateTemplate: (key: TemplateKey, patch: Partial<EmailTemplate>) => void;

  addPromo: (code: string, percent: number, minSpend: number) => void;
  togglePromo: (code: string) => void;
  deletePromo: (code: string) => void;

  updateAccountRole: (id: string, role: UserAccount['role']) => void;
  toggleAccountStatus: (id: string) => void;

  updateProfile: (patch: { name?: string; phone?: string }) => { ok: boolean; message: string };
  saveAddress: (input: Omit<Address, 'id' | 'isDefault'> & { isDefault?: boolean }) => { ok: boolean; message: string };
  removeAddress: (id: string) => void;
  makeDefaultAddress: (id: string) => void;
  savePaymentMethod: (input: Omit<PaymentMethod, 'id' | 'isDefault'> & { isDefault?: boolean }) => { ok: boolean; message: string };
  removePaymentMethod: (id: string) => void;
  makeDefaultPaymentMethod: (id: string) => void;

  setAiConfig: (provider: 'local' | 'openai' | 'gemini', key: string) => void;
  setEmailHook: (url: string) => void;
  logAudit: (action: string, detail: string) => void;

  exportStore: () => string;
  importStore: (json: string) => { ok: boolean; message: string };
  resetStore: () => void;
}

export type Store = StoreState & ToastState & Actions;

/* ---------------------------------------------------------------- authority */

function sessionAccount(state: StoreState): UserAccount | undefined {
  return state.sessionUserId ? state.accounts.find((a) => a.id === state.sessionUserId) : undefined;
}

function isStaffAccount(account?: UserAccount): boolean {
  return account?.role === 'Super Admin' || account?.role === 'Ops Manager';
}

/**
 * Store-level guard for every governance mutation. Route guards protect the UI;
 * this protects the data, so a feature outside `/admin` (or a console call)
 * cannot approve vendors, publish listings, move money or change roles.
 */
function guardStaff(state: Store, action: string): boolean {
  if (isStaffAccount(sessionAccount(state))) return true;
  state.notify(`Only Bokataa staff can ${action}.`, 'error');
  return false;
}

const seedState: StoreState = {
  version: 5,
  currency: 'PKR',
  activeCountry: 'PK',
  role: 'customer',
  countries: seedCountries,
  vendors: seedVendors,
  products: seedProducts,
  reviews: seedReviews,
  cart: [],
  orders: seedOrders,
  emails: seedEmails,
  templates: seedTemplates,
  waitlist: seedWaitlist,
  promos: seedPromos,
  accounts: seedAccounts,
  audit: seedAudit,
  payouts: [
    {
      id: 'PO-2026-0031',
      vendorId: 'v-hunza',
      amount: 6000,
      status: 'REQUESTED',
      at: new Date(Date.now() - 2 * 86400000).toISOString(),
    },
    {
      id: 'PO-2026-0024',
      vendorId: 'v-hunza',
      amount: 12000,
      status: 'PAID',
      at: new Date(Date.now() - 18 * 86400000).toISOString(),
      paidAt: new Date(Date.now() - 17 * 86400000).toISOString(),
    },
    {
      id: 'PO-2026-0032',
      vendorId: 'v-multan',
      amount: 4000,
      status: 'REQUESTED',
      at: new Date(Date.now() - 1 * 86400000).toISOString(),
    },
    {
      id: 'PO-2026-0026',
      vendorId: 'v-multan',
      amount: 9500,
      status: 'PAID',
      at: new Date(Date.now() - 14 * 86400000).toISOString(),
      paidAt: new Date(Date.now() - 13 * 86400000).toISOString(),
    },
  ],
  cartOpen: false,
  notifOpen: false,
  activeVendorId: 'v-hunza',
  sessionUserId: null,
  aiKey: '',
  aiProvider: 'local',
  emailHookUrl: '',
  paymentProviders: { card: false, raast: false },
};

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      ...seedState,
      toast: null,

      setCurrency: (currency) => set({ currency }),
      setActiveCountry: (code) => {
        const country = get().countries.find((c) => c.code.toUpperCase() === code.toUpperCase());
        if (!country) return;
        set({ activeCountry: country.code, currency: country.currency });
      },
      setRole: (role) => set({ role }),
      setActiveVendorId: (activeVendorId) => set({ activeVendorId }),

      signIn: (email, password) => {
        const account = get().accounts.find((a) => a.email.toLowerCase() === email.trim().toLowerCase());
        if (!account) return { ok: false, message: 'Incorrect email or password.' };
        if (account.status !== 'ACTIVE') return { ok: false, message: 'This account is suspended. Use the Control Tower to reactivate it.' };
        const isStaff = account.role === 'Super Admin' || account.role === 'Ops Manager';
        let upgraded: UserAccount | undefined;
        if (account.passwordSalt && account.passwordHash) {
          if (!verifyPassword(password, account.passwordSalt, account.passwordHash)) {
            return { ok: false, message: 'Incorrect email or password.' };
          }
        } else if (isStaff) {
          return { ok: false, message: 'This admin account has not been claimed yet — set its password on /staff-access.' };
        } else if (account.password) {
          // Seeded demo rows predate password hashing: verify once, then replace
          // the plaintext value with a salted digest so it never persists again.
          if (account.password !== password) return { ok: false, message: 'Incorrect email or password.' };
          const salt = createSalt();
          upgraded = { ...account, password: undefined, passwordSalt: salt, passwordHash: hashPassword(password, salt) };
        } else {
          return { ok: false, message: 'This account has no local password — use Supabase Auth or create an account.' };
        }
        const role: Role = account.role === 'Vendor' ? 'vendor' : account.role === 'Customer' ? 'customer' : 'admin';
        set({
          sessionUserId: account.id,
          role,
          activeVendorId: account.vendorId ?? get().activeVendorId,
          ...(upgraded
            ? { accounts: get().accounts.map((a) => (a.id === upgraded!.id ? upgraded! : a)) }
            : {}),
          audit: [
            {
              id: uid('a'),
              at: new Date().toISOString(),
              actor: account.email,
              action: 'SESSION_START',
              detail: `${account.name} signed in as ${account.role}${account.vendorId ? ` (${account.vendorId})` : ''}.`,
            },
            ...get().audit,
          ],
        });
        return { ok: true, message: `Signed in as ${account.name} · ${account.role}`, role };
      },

      claimAdminPassword: (password, claimKey) => {
        const state = get();
        const account = state.accounts.find((a) => a.email.toLowerCase() === ADMIN_EMAIL);
        if (!account) return { ok: false, message: 'No Super Admin account is provisioned in this workspace.' };
        if (!CLAIM_ALLOWED) {
          return {
            ok: false,
            message: 'Claiming is disabled on this deployment. Set VITE_ADMIN_CLAIM_KEY or connect Supabase Auth to enable it.',
          };
        }
        if (CLAIM_KEY_REQUIRED && !claimKeyMatches(claimKey ?? '')) {
          return { ok: false, message: 'That claim key is not valid for this deployment.' };
        }
        if (account.passwordHash && account.passwordSalt) {
          return { ok: false, message: 'The Super Admin account is already claimed — sign in with your password.' };
        }
        const problems = passwordProblems(password);
        if (problems.length) {
          return { ok: false, message: `Password needs ${problems.join(' · ')}.` };
        }
        const salt = createSalt();
        const hash = hashPassword(password, salt);
        set({
          accounts: state.accounts.map((a) =>
            a.id === account.id
              ? { ...a, password: undefined, passwordSalt: salt, passwordHash: hash }
              : a,
          ),
          audit: [
            {
              id: uid('a'),
              at: new Date().toISOString(),
              actor: account.email,
              action: 'ADMIN_CLAIMED',
              detail: 'Super Admin credential claimed and stored as a salted SHA-256 digest.',
            },
            ...state.audit,
          ],
        });
        return get().signIn(account.email, password);
      },

      signUp: ({ name, email, password, role, vendorId }) => {
        const state = get();
        const trimmedName = name.trim();
        const normalized = email.trim().toLowerCase();
        if (trimmedName.length < 2) return { ok: false, message: 'Enter your full name.' };
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) return { ok: false, message: 'Enter a valid email address.' };
        if (password && password.length < 8) return { ok: false, message: 'Use a password of at least 8 characters.' };
        if (state.accounts.some((a) => a.email.toLowerCase() === normalized)) {
          return { ok: false, message: 'An account with that email already exists — sign in instead.' };
        }
        const accountRole: UserAccount['role'] = role === 'vendor' ? 'Vendor' : 'Customer';
        const appRole: Role = role === 'vendor' ? 'vendor' : 'customer';
        const salt = password ? createSalt() : undefined;
        const account: UserAccount = {
          id: uid('u'),
          name: trimmedName,
          email: normalized,
          role: accountRole,
          status: 'ACTIVE',
          joined: new Date().toISOString(),
          // Only a salted digest is persisted — never the plaintext password.
          password: undefined,
          passwordSalt: salt,
          passwordHash: password && salt ? hashPassword(password, salt) : undefined,
          vendorId,
          title: role === 'vendor' ? 'Marketplace vendor' : 'Customer',
        };
        set({
          accounts: [account, ...state.accounts],
          sessionUserId: account.id,
          role: appRole,
          activeVendorId: vendorId ?? state.activeVendorId,
          audit: [
            {
              id: uid('a'),
              at: new Date().toISOString(),
              actor: account.email,
              action: 'ACCOUNT_CREATED',
              detail: `${account.name} created a ${accountRole.toLowerCase()} account.`,
            },
            ...state.audit,
          ],
        });
        return { ok: true, message: `Welcome to Bokataa, ${trimmedName.split(' ')[0]}`, role: appRole };
      },

      signInWithProvider: (email, name) => {
        const normalized = email.trim().toLowerCase();
        if (!normalized) return { ok: false, message: 'Google did not return an email address.' };
        const existing = get().accounts.find((a) => a.email.toLowerCase() === normalized);
        if (existing) {
          if (existing.status !== 'ACTIVE') return { ok: false, message: 'This account is suspended. Contact support@bokataa.com.' };
          if (existing.role !== 'Vendor' && existing.role !== 'Customer') {
            return { ok: false, message: 'Staff accounts sign in with a password at /staff-access.' };
          }
          const role: Role = existing.role === 'Vendor' ? 'vendor' : 'customer';
          set({
            sessionUserId: existing.id,
            role,
            activeVendorId: existing.vendorId ?? get().activeVendorId,
          });
          return { ok: true, message: `Signed in as ${existing.name}`, role };
        }
        return get().signUp({
          name: name?.trim() || normalized.split('@')[0].replace(/[._-]+/g, ' '),
          email: normalized,
          password: '',
          role: 'customer',
        });
      },

      linkVendorToAccount: (vendorId) => {
        const state = get();
        if (!state.sessionUserId) return;
        set({
          accounts: state.accounts.map((a) =>
            a.id === state.sessionUserId ? { ...a, role: 'Vendor', vendorId, title: 'Marketplace vendor' } : a,
          ),
          role: 'vendor',
          activeVendorId: vendorId,
        });
      },

      signOut: () => {
        set({ sessionUserId: null, role: 'customer' });
        get().notify('Signed out — browsing as a guest', 'info');
      },
      setCartOpen: (cartOpen) => set({ cartOpen }),
      setNotifOpen: (notifOpen) => set({ notifOpen }),
      notify: (message, tone = 'success', options) =>
        set({ toast: { id: Date.now(), message, tone, detail: options?.detail, action: options?.action } }),
      clearToast: () => set({ toast: null }),

      addToCart: (productId, qty = 1) => {
        const product = get().products.find((p) => p.id === productId);
        if (!product || !product.published) {
          get().notify('This listing is not available right now.', 'error');
          return;
        }
        const existing = get().cart.find((l) => l.productId === productId);
        const nextQty = Math.min((existing?.qty ?? 0) + qty, Math.max(product.stock, 1));
        if (product.stock <= 0) {
          get().notify('Out of stock — join the restock alert from the product page.', 'error');
          return;
        }
        set({
          cart: existing
            ? get().cart.map((l) => (l.productId === productId ? { ...l, qty: nextQty } : l))
            : [...get().cart, { productId, qty: nextQty }],
        });
        get().notify('Added to your Bokataa box', 'success', {
          detail: `${qty > 1 ? `${qty} × ` : ''}${product.title}`,
          action: 'cart',
        });
      },
      addBundleToCart: (productIds, title) => {
        const state = get();
        const picks = productIds
          .map((id) => state.products.find((p) => p.id === id))
          .filter((p): p is Product => Boolean(p && p.published && p.stock > 0));
        if (picks.length === 0) {
          state.notify('This bundle is fully restocking — try again shortly.', 'error');
          return;
        }
        let cart = [...state.cart];
        for (const product of picks) {
          const existing = cart.find((l) => l.productId === product.id);
          const nextQty = Math.min((existing?.qty ?? 0) + 1, Math.max(product.stock, 1));
          cart = existing
            ? cart.map((l) => (l.productId === product.id ? { ...l, qty: nextQty } : l))
            : [...cart, { productId: product.id, qty: nextQty }];
        }
        set({ cart });
        state.notify('Curated origin box added', 'success', {
          detail: `${picks.length} ${picks.length === 1 ? 'piece' : 'pieces'} · ${title}`,
          action: 'cart',
        });
      },
      setCartQty: (productId, qty) => {
        const product = get().products.find((p) => p.id === productId);
        const capped = Math.max(0, Math.min(qty, product?.stock ?? 99));
        if (capped === 0) {
          get().removeFromCart(productId);
          return;
        }
        set({ cart: get().cart.map((l) => (l.productId === productId ? { ...l, qty: capped } : l)) });
      },
      removeFromCart: (productId) => set({ cart: get().cart.filter((l) => l.productId !== productId) }),
      clearCart: () => set({ cart: [] }),

      placeOrder: (input) => {
        const state = get();
        // Catalogue state is re-validated here: availability, seller status and
        // stock all come from the store, never from the checkout form.
        const { lines, issues } = resolveCart(state.cart, state.products, state.vendors);
        if (issues.length) {
          state.notify(issues[0].message, 'error', {
            detail: issues.length > 1 ? `${issues.length - 1} more line(s) need attention.` : undefined,
          });
          return null;
        }
        if (lines.length === 0) {
          state.notify('Your cart is empty.', 'error');
          return null;
        }
        if (input.payment !== 'cod' && !state.paymentProviders[input.payment]) {
          state.notify('Card and Raast payments are not enabled yet — choose Cash on Delivery.', 'error');
          return null;
        }
        const country = state.countries.find((c) => c.code === state.activeCountry) ?? state.countries[0];
        if (country.status === 'MAINTENANCE') {
          state.notify(`${country.name} is in maintenance — checkout is paused.`, 'error');
          return null;
        }
        if (country.status !== 'LIVE') {
          state.notify(`${country.name} has not launched yet — join the waitlist for early access.`, 'error');
          return null;
        }
        const requestedPromo = input.promoCode
          ? state.promos.find((p) => p.code.toUpperCase() === input.promoCode!.toUpperCase() && p.active)
          : undefined;
        // One canonical money calculation for cart, checkout and the order row.
        const quote = quoteOrder({ lines, country, tier: input.tier, promo: requestedPromo });
        const { subtotal, discount, shipping, tax, total, packSavings: packDiscountTotal } = quote;
        const promo = quote.promo;
        const nowIso = new Date().toISOString();
        const trackingId = generateTrackingId(country.code);
        const order: Order = {
          id: `o-${trackingId.slice(-5)}`,
          trackingId,
          customerName: input.customerName,
          email: input.email,
          phone: input.phone,
          address: input.address,
          city: input.city,
          district: input.district,
          country: country.code,
          items: lines.map((x) => ({
            productId: x.product.id,
            vendorId: x.product.vendorId,
            title: x.product.title,
            qty: x.line.qty,
            unitPrice: packUnitPrice(x.product.price, x.line.qty),
            region: x.product.region,
            motif: x.product.motifs[0] ?? 'salt',
          })),
          tier: input.tier,
          payment: input.payment,
          paymentStatus: paymentStatusFor(input.payment),
          subtotal,
          shipping,
          tax,
          discount,
          total,
          packSavings: packDiscountTotal,
          promoCode: promo?.code,
          status: 'PLACED',
          timeline: [
            {
              stage: 'PLACED',
              at: nowIso,
              note:
                input.payment === 'cod'
                  ? 'Order placed. Cash on delivery — the rider collects payment on arrival.'
                  : 'Order placed. Payment is awaiting confirmation from the payment provider — no charge has been taken.',
              actor: input.customerName,
            },
          ],
          courier: 'Awaiting vendor confirmation',
          rider: 'Not assigned',
          createdAt: nowIso,
          refunded: 0,
        };

        const vendorNames = Array.from(
          new Set(
            lines
              .map((x) => state.vendors.find((v) => v.id === x.product.vendorId)?.brand)
              .filter(Boolean) as string[],
          ),
        );
        const regions = Array.from(new Set(lines.map((x) => x.product.region)));

        const template = state.templates.find((t) => t.key === 'order_confirmed')!;
        const rendered = buildEmail(template, {
          customerName: order.customerName,
          orderId: order.trackingId,
          vendorNames: vendorNames.join(' + ') || 'Bokataa vendors',
          regionList: regions.join(', '),
          total: formatMoney(order.total, state.currency),
          tier: order.tier === 'express' ? 'Express Next-Day' : 'Standard 2–4 Days',
          city: order.city,
          trackingId: order.trackingId,
        });
        const email: EmailRecord = {
          id: uid('em'),
          to: order.email,
          subject: rendered.subject,
          html: rendered.html,
          template: 'order_confirmed',
          category: 'order',
          createdAt: nowIso,
          read: false,
        };
        void deliverEmail({ to: email.to, subject: email.subject, html: email.html }, state.emailHookUrl);

        set({
          orders: [order, ...state.orders],
          products: state.products.map((p) => {
            const line = order.items.find((i) => i.productId === p.id);
            return line ? { ...p, stock: Math.max(0, p.stock - line.qty) } : p;
          }),
          promos: promo
            ? state.promos.map((p) => (p.code === promo.code ? { ...p, uses: p.uses + 1 } : p))
            : state.promos,
          emails: [email, ...state.emails],
          cart: [],
          cartOpen: false,
          audit: [
            {
              id: uid('a'),
              at: nowIso,
              actor: `Customer · ${order.customerName}`,
              action: 'ORDER_PLACED',
              detail: `${order.trackingId} placed for ${formatMoney(order.total, state.currency)} (${order.items.length} line items).`,
            },
            ...state.audit,
          ],
        });
        return order;
      },

      advanceOrder: (orderId, stage, note, extra) => {
        const state = get();
        const order = state.orders.find((o) => o.id === orderId);
        if (!order) return;
        const actorAccount = sessionAccount(state);
        const ownsLane =
          actorAccount?.role === 'Vendor' && Boolean(actorAccount.vendorId) && extra?.vendorId === actorAccount.vendorId;
        if (!isStaffAccount(actorAccount) && !ownsLane) {
          state.notify('Only the vendor handling this parcel, or Bokataa staff, can move it forward.', 'error');
          return;
        }
        const nowIso = new Date().toISOString();
        const vendorId = extra?.vendorId;
        const vendor = vendorId ? state.vendors.find((v) => v.id === vendorId) : undefined;
        const vendorIds = Array.from(new Set(order.items.map((i) => i.vendorId)));
        const startStage: OrderStage = order.status === 'CANCELLED' ? 'PLACED' : order.status;
        const baseFulfillment =
          order.fulfillment ??
          vendorIds.map((id) => ({ vendorId: id, stage: startStage, updatedAt: order.createdAt }));

        // Vendor-scoped lanes: a partner can only move its own parcels, and the order
        // status is the slowest lane so no vendor can deliver another's shipment.
        const fulfillment = vendorId
          ? baseFulfillment.map((f) =>
              f.vendorId === vendorId ? { ...f, vendorId, stage, updatedAt: nowIso, note } : f,
            )
          : baseFulfillment.map((f) => ({ ...f, stage, updatedAt: nowIso, note }));
        const laneIndex = (value: OrderStage) => Math.max(0, ORDER_STAGES.indexOf(value));
        const slowest = fulfillment.reduce((min, f) => Math.min(min, laneIndex(f.stage)), ORDER_STAGES.length - 1);
        const orderStatus: OrderStage = vendorId ? ORDER_STAGES[slowest] : stage;
        const fullyDispatched = fulfillment.every((f) => laneIndex(f.stage) >= laneIndex('DISPATCHED'));

        const updated: Order = {
          ...order,
          status: orderStatus,
          courier: extra?.courier ?? order.courier,
          rider: extra?.rider ?? order.rider,
          fulfillment,
          timeline: [
            ...order.timeline,
            {
              stage,
              at: nowIso,
              note:
                note ??
                `${vendor ? `${vendor.brand}: ` : ''}${
                  ORDER_STAGES.indexOf(stage) >= 0 ? stage.replace(/_/g, ' ') : stage
                } milestone logged.`,
              actor: vendor ? `${vendor.brand} · vendor desk` : state.role === 'vendor' ? 'Vendor desk' : 'Ops control tower',
            },
          ],
        };

        const templateKey: TemplateKey | null =
          stage === 'DISPATCHED' && fullyDispatched
            ? 'shipment_dispatched'
            : stage === 'DELIVERED' && fullyDispatched
              ? 'order_delivered'
              : null;
        let emails = state.emails;
        if (templateKey) {
          const template = state.templates.find((t) => t.key === templateKey)!;
          const rendered = buildEmail(template, {
            customerName: order.customerName,
            trackingId: order.trackingId,
            courier: updated.courier,
            city: updated.city,
            rider: updated.rider,
            itemCount: String(order.items.reduce((s, i) => s + i.qty, 0)),
            vendorCount: String(new Set(order.items.map((i) => i.vendorId)).size),
            eta: stage === 'DISPATCHED' ? 'Next business day' : 'Delivered',
          });
          emails = [
            {
              id: uid('em'),
              to: order.email,
              subject: rendered.subject,
              html: rendered.html,
              template: templateKey,
              category: 'order',
              createdAt: nowIso,
              read: false,
            },
            ...emails,
          ];
          void deliverEmail(
            { to: order.email, subject: rendered.subject, html: rendered.html },
            state.emailHookUrl,
          );
        }

        set({
          orders: state.orders.map((o) => (o.id === orderId ? updated : o)),
          emails,
          audit: [
            {
              id: uid('a'),
              at: nowIso,
              actor: vendor ? `${vendor.brand} · vendor desk` : 'Super Admin · Control Tower',
              action: 'SHIPMENT_ADVANCED',
              detail: `${order.trackingId}${vendor ? ` (${vendor.brand} lane)` : ''} advanced to ${stage.replace(/_/g, ' ')}${
                extra?.courier ? ` via ${extra.courier}` : ''
              }.`,
            },
            ...state.audit,
          ],
        });
        get().notify(
          `${order.trackingId} → ${stage.replace(/_/g, ' ')}${vendor ? ` · ${vendor.brand}` : ''}`,
        );
      },

      cancelOrder: (orderId, by = 'ops') => {
        const state = get();
        if (by === 'ops' && !guardStaff(state, 'cancel orders from the ops desk')) return;
        const order = state.orders.find((o) => o.id === orderId);
        if (!order) return;
        if (order.status === 'CANCELLED') {
          state.notify('This order is already cancelled.', 'info');
          return;
        }
        if (by === 'customer' && !['PLACED', 'CONFIRMED'].includes(order.status)) {
          state.notify('This parcel is already packed — request a return once it arrives.', 'error');
          return;
        }
        const nowIso = new Date().toISOString();
        const actor = by === 'customer' ? `Customer · ${order.customerName}` : 'Ops control tower';
        set({
          orders: state.orders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  status: 'CANCELLED',
                  timeline: [
                    ...o.timeline,
                    { stage: 'CANCELLED', at: nowIso, note: 'Order cancelled and inventory released.', actor },
                  ],
                }
              : o,
          ),
          products: state.products.map((p) => {
            const item = order.items.find((i) => i.productId === p.id);
            return item ? { ...p, stock: p.stock + item.qty } : p;
          }),
          audit: [
            {
              id: uid('a'),
              at: nowIso,
              actor,
              action: 'ORDER_CANCELLED',
              detail: `${order.trackingId} cancelled; stock restocked.`,
            },
            ...state.audit,
          ],
        });
        get().notify(`${order.trackingId} cancelled and restocked`, 'info');
      },

      requestReturn: (orderId, reason) => {
        const state = get();
        const order = state.orders.find((o) => o.id === orderId);
        if (!order) return;
        if (order.status !== 'DELIVERED') {
          state.notify('Returns open once the parcel is delivered.', 'error');
          return;
        }
        if (order.returnRequest) {
          state.notify('A return is already open for this order.', 'info');
          return;
        }
        const nowIso = new Date().toISOString();
        const trimmed = reason.trim() || 'Origin or quality did not match the passport.';
        set({
          orders: state.orders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  returnRequest: { at: nowIso, reason: trimmed, status: 'REQUESTED' },
                  timeline: [
                    ...o.timeline,
                    {
                      stage: 'RETURN_REQUESTED',
                      at: nowIso,
                      note: `Return requested: ${trimmed}`,
                      actor: `Customer · ${o.customerName}`,
                    },
                  ],
                }
              : o,
          ),
          audit: [
            {
              id: uid('a'),
              at: nowIso,
              actor: `Customer · ${order.customerName}`,
              action: 'RETURN_REQUESTED',
              detail: `${order.trackingId}: ${trimmed}`,
            },
            ...state.audit,
          ],
        });
        get().notify('Return requested — the origin desk replies within 48h', 'info');
      },

      addReview: (productId, rating, text, author) => {
        const state = get();
        const product = state.products.find((p) => p.id === productId);
        const body = text.trim();
        if (!product) return { ok: false, message: 'Listing no longer available.' };
        if (rating < 1 || rating > 5) return { ok: false, message: 'Pick a rating from 1 to 5 stars.' };
        if (body.length < 12) return { ok: false, message: 'Add at least a sentence about the batch.' };

        const nowIso = new Date().toISOString();
        const name = author?.trim() || 'Verified shopper';
        const review: Review = {
          id: uid('r'),
          productId,
          author: name,
          rating,
          text: body,
          verified: Boolean(state.sessionUserId),
          date: nowIso,
        };
        const productReviews = [...state.reviews.filter((r) => r.productId === productId), review];
        const average =
          productReviews.reduce((sum, r) => sum + r.rating, 0) / Math.max(1, productReviews.length);

        set({
          reviews: [review, ...state.reviews],
          products: state.products.map((p) =>
            p.id === productId
              ? { ...p, rating: Math.round(average * 10) / 10, reviewsCount: productReviews.length }
              : p,
          ),
          audit: [
            {
              id: uid('a'),
              at: nowIso,
              actor: `Customer · ${name}`,
              action: 'REVIEW_SUBMITTED',
              detail: `${product.title} rated ${rating}★.`,
            },
            ...state.audit,
          ],
        });
        get().notify('Review published', 'success', { detail: `${rating}★ · ${product.title}` });
        return { ok: true, message: 'Review published.' };
      },

      logOrderException: (orderId, note) => {
        const state = get();
        if (!guardStaff(state, 'log delivery exceptions')) return;
        const nowIso = new Date().toISOString();
        set({
          orders: state.orders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  exception: note,
                  timeline: [
                    ...o.timeline,
                    { stage: 'EXCEPTION', at: nowIso, note, actor: 'Logistics override desk' },
                  ],
                }
              : o,
          ),
          audit: [
            {
              id: uid('a'),
              at: nowIso,
              actor: 'Super Admin · Control Tower',
              action: 'DELIVERY_EXCEPTION',
              detail: `${note} on order ${orderId}.`,
            },
            ...state.audit,
          ],
        });
        get().notify('Delivery exception logged', 'info');
      },

      refundOrder: (orderId, amount, restock) => {
        const state = get();
        if (!guardStaff(state, 'issue refunds')) return;
        const order = state.orders.find((o) => o.id === orderId);
        if (!order) return;
        const nowIso = new Date().toISOString();
        const capped = Math.min(amount, order.total);
        set({
          orders: state.orders.map((o) =>
            o.id === orderId ? { ...o, refunded: Math.min(o.total, o.refunded + capped) } : o,
          ),
          products: restock
            ? state.products.map((p) => {
                const item = order.items.find((i) => i.productId === p.id);
                return item ? { ...p, stock: p.stock + item.qty } : p;
              })
            : state.products,
          audit: [
            {
              id: uid('a'),
              at: nowIso,
              actor: 'Super Admin · Finance desk',
              action: 'REFUND_ISSUED',
              detail: `${formatMoney(capped, state.currency)} refunded on ${order.trackingId}${
                restock ? ' with inventory restocked' : ''
              }.`,
            },
            ...state.audit,
          ],
        });
        get().notify(`${formatMoney(capped, state.currency)} refunded`);
      },

      updateCountry: (code, patch) => {
        const state = get();
        if (!guardStaff(state, 'change country launch status')) return;
        set({
          countries: state.countries.map((c) => (c.code === code ? { ...c, ...patch } : c)),
          audit: [
            {
              id: uid('a'),
              at: new Date().toISOString(),
              actor: 'Super Admin · Control Tower',
              action: 'COUNTRY_UPDATED',
              detail: `${code} updated${patch.status ? ` → status ${patch.status}` : ''}.`,
            },
            ...state.audit,
          ],
        });
        if (patch.status) get().notify(`${code} storefront set to ${patch.status.replace('_', ' ')}`);
      },

      addCountry: (input) => {
        const state = get();
        if (!guardStaff(state, 'add markets')) return;
        if (state.countries.some((c) => c.code.toUpperCase() === input.code.toUpperCase())) {
          state.notify('That country code is already configured.', 'error');
          return;
        }
        const country: Country = {
          code: input.code.toUpperCase(),
          name: input.name,
          flag: input.flag,
          status: input.status,
          currency: input.currency,
          shippingFlat: 20,
          freeShippingThreshold: 350,
          expressFee: 40,
          taxRate: 0,
          heroTitle: `${input.name} — origin first`,
          heroSubtitle: `Discover verified producers and makers from ${input.name}.`,
          regions: input.regions,
          launchNote: 'Added from the Control Tower.',
          comingSoonCategories: [],
          order: state.countries.length + 1,
        };
        set({
          countries: [...state.countries, country],
          audit: [
            {
              id: uid('a'),
              at: new Date().toISOString(),
              actor: 'Super Admin · Control Tower',
              action: 'COUNTRY_ADDED',
              detail: `${input.name} (${country.code}) added with status ${input.status}.`,
            },
            ...state.audit,
          ],
        });
        get().notify(`${input.name} added to the expansion roadmap`);
      },

      createProduct: (input) => {
        const state = get();
        const actor = sessionAccount(state);
        const staff = isStaffAccount(actor);
        const vendor = state.vendors.find((v) => v.id === input.vendorId);
        if (!staff) {
          if (!actor || actor.role !== 'Vendor' || actor.vendorId !== input.vendorId) {
            state.notify('You can only add listings to your own storefront.', 'error');
            return null;
          }
          // Approval has to happen before a vendor can sell.
          if (!vendor || vendor.status !== 'ACTIVE') {
            state.notify('Your storefront must be approved by Bokataa before listings go live.', 'error');
            return null;
          }
        }
        const nowIso = new Date().toISOString();
        const product: Product = {
          ...input,
          id: uid('p'),
          country: vendor?.country ?? state.activeCountry,
          rating: 0,
          reviewsCount: 0,
          createdAt: nowIso,
          flashDrop: false,
          // Vendors enter the moderation queue unpublished; staff can publish.
          published: staff ? input.published : false,
          featured: staff ? input.featured : false,
          moderation: staff ? 'APPROVED' : 'PENDING',
        };
        set({
          products: [product, ...get().products],
          audit: [
            {
              id: uid('a'),
              at: nowIso,
              actor: 'Vendor desk',
              action: 'PRODUCT_CREATED',
              detail: `${product.title} added to the ${product.region} origin catalog at ${formatMoney(product.price, get().currency)}.`,
            },
            ...get().audit,
          ],
        });
        get().notify(
          staff ? `${product.title} published to the origin catalog` : `${product.title} submitted for Bokataa review`,
          staff ? 'success' : 'info',
        );
        return product;
      },

      updateProduct: (id, patch) => {
        const state = get();
        const product = state.products.find((p) => p.id === id);
        if (!product) return;
        const actor = sessionAccount(state);
        if (isStaffAccount(actor)) {
          set({ products: state.products.map((p) => (p.id === id ? { ...p, ...patch } : p)) });
          get().notify('Listing updated');
          return;
        }
        if (!actor || actor.role !== 'Vendor' || actor.vendorId !== product.vendorId) {
          state.notify('You can only edit listings in your own storefront.', 'error');
          return;
        }
        // Vendors cannot publish, feature, re-price reviews or move a listing to
        // another seller; any edit returns the listing to the review queue.
        const safePatch = vendorProductPatch(patch);
        set({
          products: state.products.map((p) =>
            p.id === id
              ? { ...p, ...safePatch, published: false, moderation: 'PENDING', moderationNote: undefined }
              : p,
          ),
        });
        get().notify('Listing updated — re-submitted for review');
      },

      deleteProduct: (id) => {
        const state = get();
        const product = state.products.find((p) => p.id === id);
        if (!product) return;
        const actor = sessionAccount(state);
        if (!isStaffAccount(actor) && (!actor || actor.vendorId !== product.vendorId)) {
          state.notify('You can only remove listings in your own storefront.', 'error');
          return;
        }
        set({
          products: state.products.filter((p) => p.id !== id),
          cart: state.cart.filter((l) => l.productId !== id),
          audit: [
            {
              id: uid('a'),
              at: new Date().toISOString(),
              actor: 'Super Admin · Catalog moderation',
              action: 'PRODUCT_DELETED',
              detail: `${product?.title ?? id} removed from the master catalog.`,
            },
            ...state.audit,
          ],
        });
        get().notify('Listing removed', 'info');
      },

      toggleProductPublished: (id) => {
        const state = get();
        if (!guardStaff(state, 'approve or publish listings')) return;
        const product = state.products.find((p) => p.id === id);
        if (!product) return;
        set({
          products: state.products.map((p) =>
            p.id === id
              ? { ...p, published: !p.published, moderation: p.published ? p.moderation : 'APPROVED', moderationNote: undefined }
              : p,
          ),
          audit: [
            {
              id: uid('a'),
              at: new Date().toISOString(),
              actor: 'Super Admin · Catalog moderation',
              action: product.published ? 'PRODUCT_UNPUBLISHED' : 'PRODUCT_PUBLISHED',
              detail: `${product.title} ${product.published ? 'unpublished from' : 'republished to'} the storefront.`,
            },
            ...state.audit,
          ],
        });
        get().notify(product.published ? 'Listing unpublished' : 'Listing republished');
      },

      toggleProductFeatured: (id) => {
        const state = get();
        if (!guardStaff(state, 'feature listings')) return;
        const product = state.products.find((p) => p.id === id);
        if (!product) return;
        set({ products: get().products.map((p) => (p.id === id ? { ...p, featured: !p.featured } : p)) });
        get().notify(product.featured ? 'Removed from homepage features' : 'Featured on homepage');
      },

      submitVendorApplication: (input) => {
        const state = get();
        const nowIso = new Date().toISOString();
        const country = state.countries.find((c) => c.code === input.country);
        const countryLive = country?.status === 'LIVE';

        if (!countryLive) {
          const entry: WaitlistEntry = {
            id: uid('w'),
            type: 'vendor',
            name: input.ownerName,
            email: input.email,
            country: input.country,
            city: input.city,
            note: `${input.brand} · ${input.region}. Early vendor pre-registration from onboarding wizard.`,
            createdAt: nowIso,
          };
          const template = state.templates.find((t) => t.key === 'sa_waitlist')!;
          const rendered = buildEmail(template, {
            name: input.ownerName,
            type: 'Early vendor',
            city: input.city,
          });
          set({
            waitlist: [entry, ...state.waitlist],
            emails: [
              {
                id: uid('em'),
                to: input.email,
                subject: `${country?.name ?? input.country} early vendor registration received`,
                html: rendered.html,
                template: 'sa_waitlist',
                category: 'waitlist',
                createdAt: nowIso,
                read: false,
              },
              ...state.emails,
            ],
            audit: [
              {
                id: uid('a'),
                at: nowIso,
                actor: 'System',
                action: 'EXPANSION_VENDOR_LEAD',
                detail: `${input.brand} pre-registered as an early ${country?.name ?? input.country} vendor (${input.city}).`,
              },
              ...state.audit,
            ],
          });
          return { vendorId: null, waitlisted: true };
        }

        const vendor: Vendor = {
          id: uid('v'),
          brand: input.brand,
          ownerName: input.ownerName,
          email: input.email,
          phone: input.phone,
          country: input.country,
          region: input.region,
          city: input.city,
          status: 'PENDING_KYC',
          commissionRate: 10,
          ntn: input.ntn,
          iban: input.iban,
          certifications: input.certifications,
          story: input.story,
          since: new Date().getFullYear(),
          rating: 0,
          palette: 'emerald',
          appliedAt: nowIso,
        };
        const template = state.templates.find((t) => t.key === 'vendor_submitted')!;
        const rendered = buildEmail(template, {
          ownerName: vendor.ownerName,
          brand: vendor.brand,
          city: vendor.city,
          countryName: country?.name ?? 'Pakistan',
          vendorId: vendor.id,
          commission: vendor.commissionRate,
        });
        set({
          vendors: [vendor, ...state.vendors],
          emails: [
            {
              id: uid('em'),
              to: vendor.email,
              subject: rendered.subject,
              html: rendered.html,
              template: 'vendor_submitted',
              category: 'vendor',
              createdAt: nowIso,
              read: false,
            },
            ...state.emails,
          ],
          audit: [
            {
              id: uid('a'),
              at: nowIso,
              actor: 'System',
              action: 'VENDOR_APPLICATION',
              detail: `${vendor.brand} submitted KYC dossier from ${vendor.city}, ${vendor.region} (PENDING_KYC).`,
            },
            ...state.audit,
          ],
        });
        return { vendorId: vendor.id, waitlisted: false };
      },

      approveVendor: (id, commission) => {
        const state = get();
        if (!guardStaff(state, 'approve vendor applications')) return;
        const vendor = state.vendors.find((v) => v.id === id);
        if (!vendor) return;
        if (vendor.status === 'SUSPENDED') {
          state.notify('Reactivate this vendor before approving it again.', 'error');
          return;
        }
        const nowIso = new Date().toISOString();
        const rate = commission ?? vendor.commissionRate;
        const country = state.countries.find((c) => c.code === vendor.country);
        const template = state.templates.find((t) => t.key === 'vendor_approved')!;
        const rendered = buildEmail(template, {
          ownerName: vendor.ownerName,
          brand: vendor.brand,
          countryName: country?.name ?? 'Pakistan',
          commission: rate,
          city: vendor.city,
          region: vendor.region,
          ibanMasked: maskIban(vendor.iban),
        });
        set({
          vendors: state.vendors.map((v) =>
            v.id === id ? { ...v, status: 'ACTIVE', commissionRate: rate, adminNote: undefined } : v,
          ),
          emails: [
            {
              id: uid('em'),
              to: vendor.email,
              subject: rendered.subject,
              html: rendered.html,
              template: 'vendor_approved',
              category: 'vendor',
              createdAt: nowIso,
              read: false,
            },
            ...state.emails,
          ],
          audit: [
            {
              id: uid('a'),
              at: nowIso,
              actor: 'Super Admin · Vendor governance',
              action: 'VENDOR_APPROVED',
              detail: `${vendor.brand} approved at ${rate}% commission. Storefront unlocked.`,
            },
            ...state.audit,
          ],
          activeVendorId: id,
        });
        get().notify(`${vendor.brand} approved — storefront is live`);
      },

      requestVendorInfo: (id, note) => {
        const state = get();
        if (!guardStaff(state, 'request vendor information')) return;
        const vendor = state.vendors.find((v) => v.id === id);
        if (!vendor) return;
        const nowIso = new Date().toISOString();
        const template = state.templates.find((t) => t.key === 'vendor_rejected')!;
        const rendered = buildEmail(template, {
          ownerName: vendor.ownerName,
          brand: vendor.brand,
          status: 'INFO_REQUESTED',
          note,
        });
        set({
          vendors: state.vendors.map((v) =>
            v.id === id ? { ...v, status: 'INFO_REQUESTED', adminNote: note } : v,
          ),
          emails: [
            {
              id: uid('em'),
              to: vendor.email,
              subject: rendered.subject,
              html: rendered.html,
              template: 'vendor_rejected',
              category: 'vendor',
              createdAt: nowIso,
              read: false,
            },
            ...state.emails,
          ],
          audit: [
            {
              id: uid('a'),
              at: nowIso,
              actor: 'Super Admin · Vendor governance',
              action: 'VENDOR_INFO_REQUESTED',
              detail: `Information requested from ${vendor.brand}: ${note}`,
            },
            ...state.audit,
          ],
        });
        get().notify('Information request sent to vendor', 'info');
      },

      suspendVendor: (id) => {
        const state = get();
        if (!guardStaff(state, 'suspend vendors')) return;
        const vendor = state.vendors.find((v) => v.id === id);
        if (!vendor) return;
        const nowIso = new Date().toISOString();
        const template = state.templates.find((t) => t.key === 'vendor_rejected')!;
        const rendered = buildEmail(template, {
          ownerName: vendor.ownerName,
          brand: vendor.brand,
          status: 'SUSPENDED',
          note: 'Storefront suspended pending a compliance review. Listings are hidden from shoppers.',
        });
        set({
          vendors: state.vendors.map((v) => (v.id === id ? { ...v, status: 'SUSPENDED' } : v)),
          products: state.products.map((p) => (p.vendorId === id ? { ...p, published: false } : p)),
          emails: [
            {
              id: uid('em'),
              to: vendor.email,
              subject: rendered.subject,
              html: rendered.html,
              template: 'vendor_rejected',
              category: 'vendor',
              createdAt: nowIso,
              read: false,
            },
            ...state.emails,
          ],
          audit: [
            {
              id: uid('a'),
              at: nowIso,
              actor: 'Super Admin · Vendor governance',
              action: 'VENDOR_SUSPENDED',
              detail: `${vendor.brand} suspended; all listings hidden from the storefront.`,
            },
            ...state.audit,
          ],
        });
        get().notify(`${vendor.brand} suspended`, 'error');
      },

      reactivateVendor: (id) => {
        const state = get();
        if (!guardStaff(state, 'reactivate vendors')) return;
        const vendor = state.vendors.find((v) => v.id === id);
        if (!vendor) return;
        set({
          vendors: state.vendors.map((v) => (v.id === id ? { ...v, status: 'ACTIVE' } : v)),
          products: state.products.map((p) => (p.vendorId === id ? { ...p, published: true } : p)),
          audit: [
            {
              id: uid('a'),
              at: new Date().toISOString(),
              actor: 'Super Admin · Vendor governance',
              action: 'VENDOR_REACTIVATED',
              detail: `${vendor.brand} reactivated and relisted.`,
            },
            ...state.audit,
          ],
        });
        get().notify(`${vendor.brand} reactivated`);
      },

      setVendorCommission: (id, rate) => {
        const state = get();
        if (!guardStaff(state, 'set vendor commission')) return;
        const vendor = state.vendors.find((v) => v.id === id);
        if (!vendor) return;
        set({
          vendors: state.vendors.map((v) => (v.id === id ? { ...v, commissionRate: rate } : v)),
          audit: [
            {
              id: uid('a'),
              at: new Date().toISOString(),
              actor: 'Super Admin · Vendor governance',
              action: 'COMMISSION_UPDATED',
              detail: `${vendor.brand} commission set to ${rate}%.`,
            },
            ...state.audit,
          ],
        });
        get().notify(`${vendor.brand} commission set to ${rate}%`);
      },

      requestPayout: (vendorId, amount) => {
        const state = get();
        const actor = sessionAccount(state);
        // A partner may only draw down its own balance.
        if (!isStaffAccount(actor) && (!actor || actor.vendorId !== vendorId)) {
          state.notify('You can only request a payout for your own storefront.', 'error');
          return;
        }
        const vendor = state.vendors.find((v) => v.id === vendorId);
        if (!vendor) return;
        set({
          payouts: [
            {
              id: `PO-2026-${Math.floor(1000 + Math.random() * 8999)}`,
              vendorId,
              amount,
              status: 'REQUESTED',
              at: new Date().toISOString(),
            },
            ...state.payouts,
          ],
          audit: [
            {
              id: uid('a'),
              at: new Date().toISOString(),
              actor: 'Vendor desk',
              action: 'PAYOUT_REQUESTED',
              detail: `${vendor.brand} requested a payout of ${formatMoney(amount, state.currency)}.`,
            },
            ...state.audit,
          ],
        });
        get().notify('Payout request submitted to finance');
      },

      approvePayout: (payoutId) => {
        const state = get();
        if (!guardStaff(state, 'release vendor payouts')) return;
        const payout = state.payouts.find((p) => p.id === payoutId);
        if (!payout) return;
        const vendor = state.vendors.find((v) => v.id === payout.vendorId);
        const nowIso = new Date().toISOString();
        const template = state.templates.find((t) => t.key === 'payout_released')!;
        const gross = Math.round(payout.amount / (1 - (vendor?.commissionRate ?? 10) / 100));
        const rendered = buildEmail(template, {
          ownerName: vendor?.ownerName ?? 'Vendor',
          payoutId: payout.id,
          amount: formatMoney(payout.amount, state.currency),
          ibanMasked: maskIban(vendor?.iban ?? 'PK00'),
          brand: vendor?.brand ?? 'Vendor',
          gross: formatMoney(gross, state.currency),
          commissionAmount: formatMoney(gross - payout.amount, state.currency),
        });
        set({
          payouts: state.payouts.map((p) =>
            p.id === payoutId ? { ...p, status: 'PAID', paidAt: nowIso } : p,
          ),
          emails: vendor
            ? [
                {
                  id: uid('em'),
                  to: vendor.email,
                  subject: rendered.subject,
                  html: rendered.html,
                  template: 'payout_released',
                  category: 'finance',
                  createdAt: nowIso,
                  read: false,
                },
                ...state.emails,
              ]
            : state.emails,
          audit: [
            {
              id: uid('a'),
              at: nowIso,
              actor: 'Super Admin · Finance desk',
              action: 'PAYOUT_RELEASED',
              detail: `${formatMoney(payout.amount, state.currency)} released to ${vendor?.brand ?? payout.vendorId} (${payout.id}).`,
            },
            ...state.audit,
          ],
        });
        get().notify(`Payout ${payout.id} released`);
      },

      joinWaitlist: (entry) => {
        const state = get();
        const nowIso = new Date().toISOString();
        const exists = state.waitlist.some(
          (w) => w.email.toLowerCase() === entry.email.toLowerCase() && w.country === (entry.country ?? 'SA'),
        );
        if (exists) {
          get().notify('You are already on this launch list.', 'info');
          return;
        }
        const record: WaitlistEntry = {
          ...entry,
          id: uid('w'),
          country: entry.country ?? 'SA',
          createdAt: nowIso,
        };
        const country = state.countries.find((c) => c.code === record.country);
        const template = state.templates.find((t) => t.key === 'sa_waitlist')!;
        const rendered = buildEmail(template, {
          name: entry.name,
          type: entry.type === 'vendor' ? 'Early vendor' : 'Customer',
          city: entry.city,
        });
        set({
          waitlist: [record, ...state.waitlist],
          emails: [
            {
              id: uid('em'),
              to: entry.email,
              subject: rendered.subject,
              html: rendered.html,
              template: 'sa_waitlist',
              category: 'waitlist',
              createdAt: nowIso,
              read: false,
            },
            ...state.emails,
          ],
          audit: [
            {
              id: uid('a'),
              at: nowIso,
              actor: 'System',
              action: 'WAITLIST_SIGNUP',
              detail: `${entry.name} joined the ${country?.name ?? record.country} ${
                entry.type === 'vendor' ? 'early vendor' : 'customer'
              } waitlist (${entry.city}).`,
            },
            ...state.audit,
          ],
        });
        get().notify(`You are on the ${country?.name ?? record.country} list`);
      },

      markEmailRead: (id) =>
        set({ emails: get().emails.map((e) => (e.id === id ? { ...e, read: true } : e)) }),
      markAllEmailsRead: () => set({ emails: get().emails.map((e) => ({ ...e, read: true })) }),
      deleteEmail: (id) => set({ emails: get().emails.filter((e) => e.id !== id) }),

      updateTemplate: (key, patch) => {
        set({ templates: get().templates.map((t) => (t.key === key ? { ...t, ...patch } : t)) });
        get().notify('Email template saved');
      },

      addPromo: (code, percent, minSpend) => {
        const state = get();
        const normalized = code.toUpperCase().replace(/\s+/g, '');
        if (!normalized) {
          state.notify('Enter a promo code.', 'error');
          return;
        }
        if (state.promos.some((p) => p.code === normalized)) {
          state.notify('That promo code already exists.', 'error');
          return;
        }
        const promo: Promo = {
          code: normalized,
          percent,
          minSpend,
          active: true,
          uses: 0,
          createdAt: new Date().toISOString(),
        };
        set({
          promos: [promo, ...state.promos],
          audit: [
            {
              id: uid('a'),
              at: new Date().toISOString(),
              actor: 'Super Admin · Promo engine',
              action: 'PROMO_CREATED',
              detail: `${normalized} created at ${percent}% off (min spend ${formatMoney(minSpend, state.currency)}).`,
            },
            ...state.audit,
          ],
        });
        get().notify(`${normalized} is live`);
      },

      togglePromo: (code) => {
        const promo = get().promos.find((p) => p.code === code);
        set({ promos: get().promos.map((p) => (p.code === code ? { ...p, active: !p.active } : p)) });
        get().notify(`${code} ${promo?.active ? 'paused' : 'activated'}`, 'info');
      },
      deletePromo: (code) => {
        set({ promos: get().promos.filter((p) => p.code !== code) });
        get().notify(`${code} deleted`, 'info');
      },

      updateAccountRole: (id, role) => {
        const state = get();
        if (!guardStaff(state, 'change account roles')) return;
        const account = get().accounts.find((a) => a.id === id);
        if (!account) return;
        if (account.role === 'Super Admin' || account.role === 'Ops Manager') {
          get().notify('The Super Admin role is fixed to the single governance account.', 'error');
          return;
        }
        if (role !== 'Vendor' && role !== 'Customer') {
          get().notify('Only one Super Admin exists — accounts can be vendors or customers.', 'error');
          return;
        }
        set({
          accounts: get().accounts.map((a) => (a.id === id ? { ...a, role } : a)),
          audit: [
            {
              id: uid('a'),
              at: new Date().toISOString(),
              actor: 'Super Admin · RBAC',
              action: 'ROLE_UPDATED',
              detail: `${account?.name ?? id} role changed to ${role}.`,
            },
            ...get().audit,
          ],
        });
        get().notify(`${account?.name ?? 'Account'} is now ${role}`);
      },

      toggleAccountStatus: (id) => {
        const state = get();
        if (!guardStaff(state, 'suspend accounts')) return;
        const account = get().accounts.find((a) => a.id === id);
        if (!account) return;
        const next = account.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
        set({
          accounts: get().accounts.map((a) => (a.id === id ? { ...a, status: next } : a)),
          audit: [
            {
              id: uid('a'),
              at: new Date().toISOString(),
              actor: 'Super Admin · RBAC',
              action: 'ACCOUNT_STATUS',
              detail: `${account.name} set to ${next}.`,
            },
            ...get().audit,
          ],
        });
        get().notify(`${account.name} ${next.toLowerCase()}`, next === 'ACTIVE' ? 'success' : 'info');
      },

      updateProfile: ({ name, phone }) => {
        const account = get().accounts.find((a) => a.id === get().sessionUserId);
        if (!account) return { ok: false, message: 'Sign in to edit your profile.' };
        const trimmed = name?.trim();
        if (name !== undefined && (!trimmed || trimmed.length < 2)) {
          return { ok: false, message: 'Enter your full name.' };
        }
        set({
          accounts: get().accounts.map((a) =>
            a.id === account.id
              ? { ...a, name: trimmed ?? a.name, phone: phone !== undefined ? phone.trim() : a.phone }
              : a,
          ),
        });
        get().notify('Profile updated');
        return { ok: true, message: 'Profile saved.' };
      },

      saveAddress: (input) => {
        const account = get().accounts.find((a) => a.id === get().sessionUserId);
        if (!account) return { ok: false, message: 'Sign in to save an address.' };
        if (!input.name.trim() || !input.line1.trim() || !input.city.trim()) {
          return { ok: false, message: 'Name, street address and city are required.' };
        }
        const list = account.addresses ?? [];
        const makeDefault = input.isDefault === true || list.length === 0;
        const address: Address = {
          id: uid('adr'),
          label: input.label.trim() || (list.length === 0 ? 'Home' : `Address ${list.length + 1}`),
          name: input.name.trim(),
          phone: input.phone.trim(),
          line1: input.line1.trim(),
          city: input.city.trim(),
          district: input.district.trim() || input.city.trim(),
          isDefault: makeDefault,
        };
        set({
          accounts: get().accounts.map((a) =>
            a.id === account.id
              ? {
                  ...a,
                  addresses: [
                    ...list.map((item) => ({ ...item, isDefault: makeDefault ? false : item.isDefault })),
                    address,
                  ],
                }
              : a,
          ),
        });
        get().notify(`${address.label} address saved`);
        return { ok: true, message: 'Address saved.' };
      },

      removeAddress: (id) => {
        const account = get().accounts.find((a) => a.id === get().sessionUserId);
        if (!account) return;
        const list = (account.addresses ?? []).filter((a) => a.id !== id);
        if (list.length && !list.some((a) => a.isDefault)) list[0].isDefault = true;
        set({
          accounts: get().accounts.map((a) => (a.id === account.id ? { ...a, addresses: list } : a)),
        });
        get().notify('Address removed', 'info');
      },

      makeDefaultAddress: (id) => {
        const account = get().accounts.find((a) => a.id === get().sessionUserId);
        if (!account) return;
        set({
          accounts: get().accounts.map((a) =>
            a.id === account.id
              ? { ...a, addresses: (a.addresses ?? []).map((item) => ({ ...item, isDefault: item.id === id })) }
              : a,
          ),
        });
        get().notify('Default delivery address updated');
      },

      savePaymentMethod: (input) => {
        const account = get().accounts.find((a) => a.id === get().sessionUserId);
        if (!account) return { ok: false, message: 'Sign in to save a payment method.' };
        const digits = input.last4.replace(/\D/g, '').slice(-4);
        if (input.brand !== 'Cash on delivery' && digits.length !== 4) {
          return { ok: false, message: 'Enter the last four digits of the card.' };
        }
        const list = account.paymentMethods ?? [];
        const makeDefault = input.isDefault === true || list.length === 0;
        const method: PaymentMethod = {
          id: uid('pm'),
          label: input.label.trim() || `${input.brand} •••• ${digits}`,
          brand: input.brand,
          last4: digits,
          expiry: input.expiry.trim(),
          isDefault: makeDefault,
        };
        set({
          accounts: get().accounts.map((a) =>
            a.id === account.id
              ? {
                  ...a,
                  paymentMethods: [
                    ...list.map((item) => ({ ...item, isDefault: makeDefault ? false : item.isDefault })),
                    method,
                  ],
                }
              : a,
          ),
        });
        get().notify('Payment method saved');
        return { ok: true, message: 'Payment method saved.' };
      },

      removePaymentMethod: (id) => {
        const account = get().accounts.find((a) => a.id === get().sessionUserId);
        if (!account) return;
        const list = (account.paymentMethods ?? []).filter((p) => p.id !== id);
        if (list.length && !list.some((p) => p.isDefault)) list[0].isDefault = true;
        set({
          accounts: get().accounts.map((a) => (a.id === account.id ? { ...a, paymentMethods: list } : a)),
        });
        get().notify('Payment method removed', 'info');
      },

      makeDefaultPaymentMethod: (id) => {
        const account = get().accounts.find((a) => a.id === get().sessionUserId);
        if (!account) return;
        set({
          accounts: get().accounts.map((a) =>
            a.id === account.id
              ? { ...a, paymentMethods: (a.paymentMethods ?? []).map((item) => ({ ...item, isDefault: item.id === id })) }
              : a,
          ),
        });
        get().notify('Default payment method updated');
      },

      rejectProduct: (id, note) => {
        const state = get();
        if (!guardStaff(state, 'reject listings')) return;
        const product = state.products.find((p) => p.id === id);
        if (!product) return;
        set({
          products: state.products.map((p) =>
            p.id === id
              ? { ...p, published: false, moderation: 'REJECTED', moderationNote: note.trim() || 'Does not meet origin documentation requirements.' }
              : p,
          ),
          audit: [
            {
              id: uid('a'),
              at: new Date().toISOString(),
              actor: 'Super Admin · Catalog moderation',
              action: 'PRODUCT_REJECTED',
              detail: `${product.title} rejected: ${note.trim() || 'origin documentation incomplete'}.`,
            },
            ...state.audit,
          ],
        });
        get().notify(`${product.title} rejected — the vendor has been notified`);
      },

      setPaymentProvider: (kind, enabled) => {
        const state = get();
        if (!guardStaff(state, 'configure payment providers')) return;
        set({
          paymentProviders: { ...state.paymentProviders, [kind]: enabled },
          audit: [
            {
              id: uid('a'),
              at: new Date().toISOString(),
              actor: 'Super Admin · Launch configuration',
              action: 'PAYMENT_PROVIDER',
              detail: `${kind === 'card' ? 'Card' : 'Raast'} payments ${enabled ? 'enabled' : 'disabled'} at checkout.`,
            },
            ...state.audit,
          ],
        });
        get().notify(`${kind === 'card' ? 'Card' : 'Raast'} payments ${enabled ? 'enabled' : 'disabled'}`, 'info');
      },

      setAiConfig: (aiProvider, aiKey) => {
        set({ aiProvider, aiKey });
        get().notify(
          aiProvider === 'local' ? 'Concierge set to local engine' : `Concierge using ${aiProvider} adapter`,
          'info',
        );
      },
      setEmailHook: (emailHookUrl) => {
        set({ emailHookUrl });
        get().notify(emailHookUrl ? 'Email provider hook saved' : 'Provider hook cleared', 'info');
      },

      logAudit: (action, detail) =>
        set({
          audit: [
            { id: uid('a'), at: new Date().toISOString(), actor: 'Super Admin · Control Tower', action, detail },
            ...get().audit,
          ],
        }),

      exportStore: () => {
        const s = get();
        const payload = {
          exportedAt: new Date().toISOString(),
          app: 'Bokataa',
          version: s.version,
          countries: s.countries,
          vendors: s.vendors,
          products: s.products,
          reviews: s.reviews,
          orders: s.orders,
          emails: s.emails,
          templates: s.templates,
          waitlist: s.waitlist,
          promos: s.promos,
          accounts: s.accounts,
          audit: s.audit,
          payouts: s.payouts,
          settings: {
            currency: s.currency,
            activeCountry: s.activeCountry,
            role: s.role,
            activeVendorId: s.activeVendorId,
            aiProvider: s.aiProvider,
            aiKey: s.aiKey,
            emailHookUrl: s.emailHookUrl,
          },
        };
        return JSON.stringify(payload, null, 2);
      },

      importStore: (json) => {
        try {
          const data = JSON.parse(json);
          if (!data || typeof data !== 'object' || !Array.isArray(data.products) || !Array.isArray(data.orders)) {
            return { ok: false, message: 'Backup must include products and orders arrays.' };
          }
          set({
            countries: data.countries ?? get().countries,
            vendors: data.vendors ?? get().vendors,
            products: data.products,
            reviews: data.reviews ?? get().reviews,
            orders: data.orders,
            emails: data.emails ?? get().emails,
            templates: data.templates ?? get().templates,
            waitlist: data.waitlist ?? get().waitlist,
            promos: data.promos ?? get().promos,
            accounts: data.accounts ?? get().accounts,
            audit: data.audit ?? get().audit,
            payouts: data.payouts ?? get().payouts,
            ...(data.settings ?? {}),
            cart: [],
          });
          get().logAudit('STORE_IMPORTED', `Store restored from backup exported at ${data.exportedAt ?? 'unknown date'}.`);
          get().notify('Store data imported successfully');
          return { ok: true, message: 'Backup imported successfully.' };
        } catch (err) {
          return { ok: false, message: `Import failed: ${(err as Error).message}` };
        }
      },

      resetStore: () => {
        set({
          ...seedState,
          toast: null,
          cart: [],
          cartOpen: false,
          notifOpen: false,
        });
        get().notify('Demo store reset to seed data', 'info');
      },
    }),
    {
      name: 'bokataa-store-v1',
      version: 5,
      /** v3 collapses governance to one unclaimed Super Admin identity: legacy
       *  plaintext admin credentials are dropped and every session is revoked.
       *  v4 adds saved addresses and payment methods to accounts. */
      migrate: (persisted, version) => {
        const saved = (persisted ?? {}) as Partial<Store>;
        const withProviders = (next: Partial<Store>) =>
          ({
            ...next,
            version: 5,
            paymentProviders: next.paymentProviders ?? { card: false, raast: false },
          }) as Store;
        if (version >= 5) return saved as Store;
        if (version === 4) return withProviders(saved);
        if (version === 3) {
          const accounts = (saved.accounts ?? []).map((a) => ({
            ...a,
            addresses: Array.isArray(a.addresses) ? a.addresses : [],
            paymentMethods: Array.isArray(a.paymentMethods) ? a.paymentMethods : [],
          }));
          return withProviders({ ...saved, accounts });
        }
        const previousAccounts = Array.isArray(saved.accounts) ? saved.accounts : [];
        const claimedAdmin = previousAccounts.find(
          (a) => a.email.toLowerCase() === ADMIN_EMAIL && Boolean(a.passwordHash && a.passwordSalt),
        );
        const adminAccount = claimedAdmin
          ? { ...claimedAdmin, role: 'Super Admin' as const, password: undefined }
          : { ...seedAccounts[0] };
        const keptAccounts = previousAccounts.filter(
          (a) => a.role === 'Vendor' || a.role === 'Customer',
        );
                  return {
            ...seedState,
            version: 5,
            currency: saved.currency ?? seedState.currency,
          activeCountry: saved.activeCountry ?? seedState.activeCountry,
          cart: Array.isArray(saved.cart) ? saved.cart : [],
          accounts: [adminAccount, ...keptAccounts],
          sessionUserId: null,
          role: 'customer',
        } as Store;
      },
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => {
        const { cartOpen, notifOpen, toast, ...rest } = state;
        return rest as unknown as Store;
      },
    },
  ),
);

// ---------- derived selectors ----------

export function useCartLines() {
  const cart = useStore((s) => s.cart);
  const products = useStore((s) => s.products);
  return cart
    .map((line) => ({ ...line, product: products.find((p) => p.id === line.productId) }))
    .filter((l): l is CartLine & { product: Product } => Boolean(l.product));
}

export function cartTotals(lines: Array<{ qty: number; product: Product }>, country: Country) {
  const subtotal = lines.reduce((s, l) => s + lineTotal(l.product.price, l.qty), 0);
  const items = lines.reduce((s, l) => s + l.qty, 0);
  const savings = lines.reduce((s, l) => s + packSavings(l.product.price, l.qty), 0);
  const freeRemaining = Math.max(0, country.freeShippingThreshold - subtotal);
  return { subtotal, items, freeRemaining, packSavings: savings };
}

export function vendorRevenue(orders: Order[], vendorId: string) {
  let gross = 0;
  let units = 0;
  let orderCount = 0;
  for (const o of orders) {
    if (o.status === 'CANCELLED') continue;
    const vendorItems = o.items.filter((i) => i.vendorId === vendorId);
    if (!vendorItems.length) continue;
    orderCount += 1;
    for (const i of vendorItems) {
      gross += i.unitPrice * i.qty;
      units += i.qty;
    }
  }
  return { gross, units, orderCount };
}

export function vendorPayoutSummary(
  orders: Order[],
  payouts: { vendorId: string; amount: number; status: string }[],
  vendor: Vendor,
) {
  const gross = vendorRevenue(orders, vendor.id).gross;
  const commission = Math.round((gross * vendor.commissionRate) / 100);
  const net = gross - commission;
  const paid = payouts
    .filter((p) => p.vendorId === vendor.id && p.status === 'PAID')
    .reduce((s, p) => s + p.amount, 0);
  const pending = payouts
    .filter((p) => p.vendorId === vendor.id && p.status === 'REQUESTED')
    .reduce((s, p) => s + p.amount, 0);
  const available = Math.max(0, net - paid - pending);
  return { gross, commission, net, paid, pending, available };
}
