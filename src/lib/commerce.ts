/**
 * Checkout integrity rules.
 *
 * Everything the storefront is allowed to trust about an order is derived here,
 * once: which cart lines are actually sellable, and what the order really costs.
 * `placeOrder` calls these functions rather than accepting totals from the
 * checkout screen, so a tampered form cannot change a price, a quantity or a
 * shipping fee. (On a static build this runs in the client; the same module is
 * what a server would import once one exists.)
 */
import type { CartLine, Country, Order, Product, Promo, Vendor } from '../types';
import { lineTotal, packSavings, packUnitPrice } from './pricing';

export type CartIssue = { productId: string; message: string };
export type ResolvedLine = { line: CartLine; product: Product };

/** A listing may be sold only when it is approved and published. */
export function isListable(product: Product): boolean {
  if (!product.published) return false;
  if (product.moderation === 'PENDING' || product.moderation === 'REJECTED' || product.moderation === 'DRAFT') {
    return false;
  }
  return true;
}

/**
 * Validate the cart against live catalogue state: the product must exist, be
 * approved, belong to a vendor that may trade, and have the requested units in
 * stock. Returns every problem so checkout can explain exactly what changed.
 */
export function resolveCart(cart: CartLine[], products: Product[], vendors: Vendor[]): {
  lines: ResolvedLine[];
  issues: CartIssue[];
} {
  const lines: ResolvedLine[] = [];
  const issues: CartIssue[] = [];

  for (const line of cart) {
    const product = products.find((p) => p.id === line.productId);
    if (!product) {
      issues.push({ productId: line.productId, message: 'A listing in your box was removed and has left your cart.' });
      continue;
    }
    if (!isListable(product)) {
      issues.push({ productId: product.id, message: `${product.title} is no longer available for sale.` });
      continue;
    }
    const vendor = vendors.find((v) => v.id === product.vendorId);
    if (!vendor || vendor.status !== 'ACTIVE') {
      issues.push({ productId: product.id, message: `${product.title} is paused while its seller is re-verified.` });
      continue;
    }
    if (!Number.isInteger(line.qty) || line.qty < 1) {
      issues.push({ productId: product.id, message: `Choose a whole quantity for ${product.title}.` });
      continue;
    }
    if (line.qty > product.stock) {
      issues.push({
        productId: product.id,
        message: product.stock === 0
          ? `${product.title} just sold out.`
          : `Only ${product.stock} of ${product.title} remain — reduce the quantity to continue.`,
      });
      continue;
    }
    lines.push({ line, product });
  }

  return { lines, issues };
}

export type OrderQuote = {
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  total: number;
  packSavings: number;
  promo?: Promo;
};

/** Canonical order arithmetic — origin pack ladder, promo, shipping and tax. */
export function quoteOrder({
  lines,
  country,
  tier,
  promo,
}: {
  lines: ResolvedLine[];
  country: Country;
  tier: Order['tier'];
  promo?: Promo;
}): OrderQuote {
  const subtotal = lines.reduce((sum, x) => sum + lineTotal(x.product.price, x.line.qty), 0);
  const savings = lines.reduce((sum, x) => sum + packSavings(x.product.price, x.line.qty), 0);
  const eligible = promo && promo.active && subtotal >= promo.minSpend ? promo : undefined;
  const discount = eligible ? Math.round((subtotal * eligible.percent) / 100) : 0;
  const shipping =
    tier === 'express'
      ? country.expressFee
      : subtotal - discount >= country.freeShippingThreshold
        ? 0
        : country.shippingFlat;
  const tax = Math.round(((subtotal - discount) * country.taxRate) / 100);
  return {
    subtotal,
    discount,
    shipping,
    tax,
    total: subtotal - discount + shipping + tax,
    packSavings: savings,
    promo: eligible,
  };
}

/**
 * Payment state recorded on an order. Nothing is ever marked paid here: cash is
 * collected on delivery, and every provider-backed method stays unconfirmed
 * until a provider webhook says otherwise.
 */
export function paymentStatusFor(payment: Order['payment']): NonNullable<Order['paymentStatus']> {
  return payment === 'cod' ? 'COLLECT_ON_DELIVERY' : 'AWAITING_PROVIDER';
}

/** Fields a vendor may never set on its own listing. */
const VENDOR_LOCKED_FIELDS = [
  'id',
  'vendorId',
  'country',
  'createdAt',
  'rating',
  'reviewsCount',
  'published',
  'featured',
  'flashDrop',
  'moderation',
  'moderationNote',
] as const;

/** Strip staff-controlled fields from a vendor's listing edit. */
export function vendorProductPatch(patch: Partial<Product>): Partial<Product> {
  const next = { ...patch } as Record<string, unknown>;
  for (const field of VENDOR_LOCKED_FIELDS) delete next[field];
  return next as Partial<Product>;
}

/** Unit price shown to a shopper, kept next to the quote for invoices. */
export { packUnitPrice };
