import { beforeEach, describe, expect, it } from 'vitest';
import { useStore } from '../src/store/store';
import type { CartLine, Product, Role, UserAccount } from '../src/types';
import { lineTotal } from '../src/lib/pricing';

function accountWithRole(role: UserAccount['role']): UserAccount {
  const account = useStore.getState().accounts.find((a) => a.role === role);
  if (!account) throw new Error(`No seeded account with role ${role}`);
  return account;
}

function signInAs(account: UserAccount): void {
  const role: Role =
    account.role === 'Super Admin' || account.role === 'Ops Manager' ? 'admin' : account.role === 'Vendor' ? 'vendor' : 'customer';
  useStore.setState({
    sessionUserId: account.id,
    role,
    activeVendorId: account.vendorId ?? useStore.getState().activeVendorId,
  });
}

function signOut(): void {
  useStore.setState({ sessionUserId: null, role: 'customer' });
}

/** A sellable seed listing (published, in stock, from an active vendor). */
function sellable(): { product: Product; vendorId: string } {
  const state = useStore.getState();
  const product = state.products.find((p) => {
    const vendor = state.vendors.find((v) => v.id === p.vendorId);
    return p.published && p.stock > 2 && vendor?.status === 'ACTIVE' && p.moderation !== 'PENDING' && p.moderation !== 'REJECTED';
  });
  if (!product) throw new Error('Seed catalogue has no sellable listing');
  return { product, vendorId: product.vendorId };
}

function orderInput(overrides: Record<string, unknown> = {}) {
  return {
    customerName: 'Ayesha Khan',
    email: 'ayesha.khan@example.com',
    phone: '+92 300 4455 120',
    address: '12 Gulberg III',
    city: 'Lahore',
    district: 'Lahore',
    tier: 'standard' as const,
    payment: 'cod' as const,
    ...overrides,
  };
}

function putInCart(productId: string, qty: number): void {
  const cart: CartLine[] = [{ productId, qty }];
  useStore.setState({ cart });
}

beforeEach(() => {
  useStore.getState().resetStore();
});

describe('authorization', () => {
  it('blocks customers from vendor approvals', () => {
    const customer = accountWithRole('Customer');
    const pending = useStore.getState().vendors.find((v) => v.status === 'PENDING_KYC');
    if (!pending) return; // seed always ships one; guard for future seeds
    signInAs(customer);
    useStore.getState().approveVendor(pending.id);
    expect(useStore.getState().vendors.find((v) => v.id === pending.id)?.status).toBe('PENDING_KYC');
  });

  it('blocks vendors from approving themselves', () => {
    const vendorAccount = accountWithRole('Vendor');
    useStore.setState({
      vendors: useStore.getState().vendors.map((v) =>
        v.id === vendorAccount.vendorId ? { ...v, status: 'PENDING_KYC' } : v,
      ),
    });
    signInAs(vendorAccount);
    useStore.getState().approveVendor(vendorAccount.vendorId!);
    expect(useStore.getState().vendors.find((v) => v.id === vendorAccount.vendorId)?.status).toBe('PENDING_KYC');
  });

  it('lets the Super Admin approve a vendor application', () => {
    const admin = accountWithRole('Super Admin');
    const pending = useStore.getState().vendors.find((v) => v.status === 'PENDING_KYC');
    if (!pending) return;
    signInAs(admin);
    useStore.getState().approveVendor(pending.id, 12);
    const approved = useStore.getState().vendors.find((v) => v.id === pending.id);
    expect(approved?.status).toBe('ACTIVE');
    expect(approved?.commissionRate).toBe(12);
  });

  it('prevents customers from changing country launch status, roles or suspending accounts', () => {
    const customer = accountWithRole('Customer');
    signInAs(customer);

    useStore.getState().updateCountry('PK', { status: 'COMING_SOON' });
    expect(useStore.getState().countries.find((c) => c.code === 'PK')?.status).not.toBe('COMING_SOON');

    const other = accountWithRole('Vendor');
    useStore.getState().updateAccountRole(other.id, 'Customer');
    expect(useStore.getState().accounts.find((a) => a.id === other.id)?.role).toBe('Vendor');

    useStore.getState().toggleAccountStatus(other.id);
    expect(useStore.getState().accounts.find((a) => a.id === other.id)?.status).toBe('ACTIVE');
  });

  it('stops vendors publishing, featuring or rejecting their own listings', () => {
    const vendorAccount = accountWithRole('Vendor');
    signInAs(vendorAccount);
    const mine = useStore
      .getState()
      .products.find((p) => p.vendorId === vendorAccount.vendorId && p.published);
    if (!mine) throw new Error('Vendor seed has no published listing');

    useStore.getState().toggleProductPublished(mine.id);
    expect(useStore.getState().products.find((p) => p.id === mine.id)?.published).toBe(true);

    useStore.getState().toggleProductFeatured(mine.id);
    expect(useStore.getState().products.find((p) => p.id === mine.id)?.featured).toBe(mine.featured);

    useStore.getState().rejectProduct(mine.id, 'nope');
    expect(useStore.getState().products.find((p) => p.id === mine.id)?.moderation).not.toBe('REJECTED');
  });

  it('blocks vendors from editing another vendor’s listing and from privileged fields', () => {
    const vendorAccount = accountWithRole('Vendor');
    signInAs(vendorAccount);

    const foreign = useStore.getState().products.find((p) => p.vendorId !== vendorAccount.vendorId);
    if (!foreign) throw new Error('Seed needs a second vendor listing');
    useStore.getState().updateProduct(foreign.id, { title: 'Hijacked title' });
    expect(useStore.getState().products.find((p) => p.id === foreign.id)?.title).toBe(foreign.title);

    const own = useStore.getState().products.find((p) => p.vendorId === vendorAccount.vendorId);
    if (!own) throw new Error('Vendor seed has no listing');
    useStore.getState().updateProduct(own.id, {
      price: own.price + 100,
      published: true,
      featured: true,
      moderation: 'APPROVED',
    });
    const updated = useStore.getState().products.find((p) => p.id === own.id)!;
    expect(updated.price).toBe(own.price + 100);
    // Staff-controlled fields survive a vendor edit untouched.
    expect(updated.featured).toBe(own.featured);
    expect(updated.published).toBe(false);
    expect(updated.moderation).toBe('PENDING');
  });

  it('keeps vendor payouts scoped to the owning vendor', () => {
    const vendorAccount = accountWithRole('Vendor');
    signInAs(vendorAccount);
    const other = useStore.getState().vendors.find((v) => v.id !== vendorAccount.vendorId);
    if (!other) return;
    const before = useStore.getState().payouts.length;
    useStore.getState().requestPayout(other.id, 1000);
    expect(useStore.getState().payouts.length).toBe(before);
  });
});

describe('product moderation', () => {
  it('routes vendor submissions into review, unpublished', () => {
    const vendorAccount = accountWithRole('Vendor');
    signInAs(vendorAccount);
    const template = useStore.getState().products[0];

    const created = useStore.getState().createProduct({
      title: 'Test Apricot Batch',
      category: template.category,
      region: 'Hunza',
      city: 'Karimabad',
      price: 1200,
      stock: 5,
      unit: '500 g',
      tags: ['apricot'],
      batch: 'TST-001',
      harvest: '2026',
      shelfLife: '9 months',
      storage: 'Cool and dry',
      certifications: [],
      description: 'Test listing',
      bullets: [],
      motifs: ['jar'],
      palette: 'emerald',
      express: false,
      featured: true,
      published: true,
      vendorId: vendorAccount.vendorId!,
    });

    expect(created).not.toBeNull();
    expect(created?.published).toBe(false);
    expect(created?.featured).toBe(false);
    expect(created?.moderation).toBe('PENDING');
  });

  it('refuses vendor submissions when the storefront is not approved', () => {
    const vendorAccount = accountWithRole('Vendor');
    useStore.setState({
      vendors: useStore.getState().vendors.map((v) =>
        v.id === vendorAccount.vendorId ? { ...v, status: 'PENDING_KYC' } : v,
      ),
    });
    signInAs(vendorAccount);
    const template = useStore.getState().products[0];
    const created = useStore.getState().createProduct({
      title: 'Unapproved listing',
      category: template.category,
      region: 'Hunza',
      city: 'Karimabad',
      price: 900,
      stock: 2,
      unit: '1 unit',
      tags: [],
      batch: 'TST-002',
      harvest: '2026',
      shelfLife: 'n/a',
      storage: 'n/a',
      certifications: [],
      description: 'Should not be created',
      bullets: [],
      motifs: ['jar'],
      palette: 'emerald',
      express: false,
      featured: false,
      published: true,
      vendorId: vendorAccount.vendorId!,
    });
    expect(created).toBeNull();
  });

  it('lets staff approve a pending listing and rejects it with a reason', () => {
    const admin = accountWithRole('Super Admin');
    signInAs(admin);
    const target = useStore.getState().products[0];

    useStore.setState({
      products: useStore.getState().products.map((p) =>
        p.id === target.id ? { ...p, published: false, moderation: 'PENDING' } : p,
      ),
    });
    useStore.getState().toggleProductPublished(target.id);
    const approved = useStore.getState().products.find((p) => p.id === target.id)!;
    expect(approved.published).toBe(true);
    expect(approved.moderation).toBe('APPROVED');

    useStore.getState().rejectProduct(target.id, 'Missing NTN certificate');
    const rejected = useStore.getState().products.find((p) => p.id === target.id)!;
    expect(rejected.published).toBe(false);
    expect(rejected.moderation).toBe('REJECTED');
    expect(rejected.moderationNote).toMatch(/NTN/);
  });
});

describe('checkout integrity', () => {
  it('computes totals from catalogue prices and decrements stock', () => {
    const { product } = sellable();
    const qty = 2;
    putInCart(product.id, qty);
    const order = useStore.getState().placeOrder(orderInput());

    expect(order).not.toBeNull();
    const expectedSubtotal = lineTotal(product.price, qty);
    expect(order?.subtotal).toBe(expectedSubtotal);
    expect(order?.total).toBe(order!.subtotal - order!.discount + order!.shipping + order!.tax);
    expect(order?.paymentStatus).toBe('COLLECT_ON_DELIVERY');
    expect(useStore.getState().products.find((p) => p.id === product.id)?.stock).toBe(product.stock - qty);
    expect(useStore.getState().cart).toHaveLength(0);
  });

  it('rejects quantities above available stock', () => {
    const { product } = sellable();
    putInCart(product.id, product.stock + 1);
    expect(useStore.getState().placeOrder(orderInput())).toBeNull();
    expect(useStore.getState().products.find((p) => p.id === product.id)?.stock).toBe(product.stock);
  });

  it('cannot be double-spent: two orders cannot consume the last unit', () => {
    const { product } = sellable();
    useStore.setState({
      products: useStore.getState().products.map((p) => (p.id === product.id ? { ...p, stock: 1 } : p)),
    });

    putInCart(product.id, 1);
    const first = useStore.getState().placeOrder(orderInput());
    expect(first).not.toBeNull();
    expect(useStore.getState().products.find((p) => p.id === product.id)?.stock).toBe(0);

    const ordersAfterFirst = useStore.getState().orders.length;
    putInCart(product.id, 1);
    expect(useStore.getState().placeOrder(orderInput())).toBeNull();
    expect(useStore.getState().orders).toHaveLength(ordersAfterFirst);
    expect(useStore.getState().products.find((p) => p.id === product.id)?.stock).toBe(0);
  });

  it('refuses provider-backed payments until they are enabled', () => {
    const { product } = sellable();
    putInCart(product.id, 1);
    expect(useStore.getState().paymentProviders.card).toBe(false);
    expect(useStore.getState().placeOrder(orderInput({ payment: 'card' }))).toBeNull();
    expect(useStore.getState().products.find((p) => p.id === product.id)?.stock).toBe(product.stock);
  });

  it('records an enabled card order as awaiting provider, never paid', () => {
    const admin = accountWithRole('Super Admin');
    signInAs(admin);
    useStore.getState().setPaymentProvider('card', true);
    signOut();

    const { product } = sellable();
    putInCart(product.id, 1);
    const order = useStore.getState().placeOrder(orderInput({ payment: 'card' }));
    expect(order).not.toBeNull();
    expect(order?.paymentStatus).toBe('AWAITING_PROVIDER');
    expect(order?.timeline[0].note).toMatch(/awaiting confirmation/i);
    expect(order?.timeline[0].note).not.toMatch(/authorised/i);
  });

  it('only takes orders in launched markets', () => {
    const { product } = sellable();
    putInCart(product.id, 1);
    useStore.getState().setActiveCountry('SA');
    expect(useStore.getState().placeOrder(orderInput())).toBeNull();
    expect(useStore.getState().products.find((p) => p.id === product.id)?.stock).toBe(product.stock);
  });

  it('never sells a listing that is pending review', () => {
    const { product } = sellable();
    useStore.setState({
      products: useStore.getState().products.map((p) =>
        p.id === product.id ? { ...p, moderation: 'PENDING' } : p,
      ),
    });
    putInCart(product.id, 1);
    expect(useStore.getState().placeOrder(orderInput())).toBeNull();
  });

  it('restocks on cancellation exactly once', () => {
    const { product } = sellable();
    putInCart(product.id, 2);
    const order = useStore.getState().placeOrder(orderInput())!;
    expect(useStore.getState().products.find((p) => p.id === product.id)?.stock).toBe(product.stock - 2);

    useStore.getState().cancelOrder(order.id, 'customer');
    expect(useStore.getState().products.find((p) => p.id === product.id)?.stock).toBe(product.stock);

    useStore.getState().cancelOrder(order.id, 'customer');
    expect(useStore.getState().products.find((p) => p.id === product.id)?.stock).toBe(product.stock);
  });

  it('blocks customers from cancelling through the ops desk', () => {
    const { product } = sellable();
    putInCart(product.id, 1);
    const order = useStore.getState().placeOrder(orderInput())!;
    const customer = accountWithRole('Customer');
    signInAs(customer);

    useStore.getState().cancelOrder(order.id, 'ops');
    expect(useStore.getState().orders.find((o) => o.id === order.id)?.status).not.toBe('CANCELLED');
  });

  it('honours promo minimum spend from the store, not the form', () => {
    const { product } = sellable();
    putInCart(product.id, 1);
    const order = useStore.getState().placeOrder(orderInput({ promoCode: 'BOKATAALAB' }));
    if (!order) return;
    const promo = useStore.getState().promos.find((p) => p.code === order.promoCode);
    if (promo) {
      expect(order.subtotal).toBeGreaterThanOrEqual(promo.minSpend);
      expect(order.discount).toBe(Math.round((order.subtotal * promo.percent) / 100));
    }
  });
});
