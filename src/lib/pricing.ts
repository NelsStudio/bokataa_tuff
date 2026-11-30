/**
 * Origin pack ladder — one pricing source for the product page, cart drawer,
 * checkout summary and invoice. Buying 2 units of the same SKU saves 5%,
 * 3 or more saves 8%. Prices are stored in PKR base and rounded once, at the
 * unit level, so every downstream total agrees.
 */
export const PACK_TIERS = [
  { size: 1, label: 'Single', discount: 0 },
  { size: 2, label: 'Pack of 2', discount: 5 },
  { size: 3, label: 'Pack of 3', discount: 8 },
] as const;

export function packDiscount(qty: number): number {
  if (qty >= 3) return 8;
  if (qty >= 2) return 5;
  return 0;
}

export function packUnitPrice(basePrice: number, qty: number): number {
  const discount = packDiscount(qty);
  return discount === 0 ? basePrice : Math.round(basePrice * (1 - discount / 100));
}

export function lineTotal(basePrice: number, qty: number): number {
  return packUnitPrice(basePrice, qty) * qty;
}

export function packSavings(basePrice: number, qty: number): number {
  return basePrice * qty - lineTotal(basePrice, qty);
}
