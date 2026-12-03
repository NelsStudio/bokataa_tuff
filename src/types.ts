export type Currency = 'PKR' | 'SAR' | 'USD';
export type Role = 'customer' | 'vendor' | 'admin';
export type CountryStatus = 'LIVE' | 'COMING_SOON' | 'MAINTENANCE';
export type VendorStatus = 'ACTIVE' | 'PENDING_KYC' | 'INFO_REQUESTED' | 'SUSPENDED';

/** Listing review state. `undefined` on legacy/seeded rows means approved. */
export type ProductModeration = 'DRAFT' | 'PENDING' | 'APPROVED' | 'REJECTED';

export interface Country {
  code: string;
  name: string;
  flag: string;
  status: CountryStatus;
  currency: Currency;
  shippingFlat: number;
  freeShippingThreshold: number;
  expressFee: number;
  taxRate: number;
  heroTitle: string;
  heroSubtitle: string;
  regions: string[];
  launchNote: string;
  comingSoonCategories: string[];
  order: number;
}

export interface Vendor {
  id: string;
  brand: string;
  ownerName: string;
  email: string;
  phone: string;
  country: string;
  region: string;
  city: string;
  status: VendorStatus;
  commissionRate: number;
  ntn: string;
  iban: string;
  certifications: string[];
  story: string;
  since: number;
  rating: number;
  palette: string;
  adminNote?: string;
  appliedAt: string;
}

export interface Product {
  id: string;
  vendorId: string;
  title: string;
  category: string;
  country: string;
  region: string;
  city: string;
  price: number; // canonical PKR base price
  compareAt?: number;
  stock: number;
  unit: string;
  tags: string[];
  rating: number;
  reviewsCount: number;
  batch: string;
  harvest: string;
  shelfLife: string;
  storage: string;
  certifications: string[];
  featured: boolean;
  published: boolean;
  /** Admin moderation state. Vendors can only ever create PENDING listings. */
  moderation?: ProductModeration;
  moderationNote?: string;
  express: boolean;
  flashDrop: boolean;
  createdAt: string;
  description: string;
  bullets: string[];
  motifs: string[];
  palette: string;
  /** Local product photograph in /products. Falls back to the illustrated motif set. */
  image?: string;
}

export interface Review {
  id: string;
  productId: string;
  author: string;
  rating: number;
  text: string;
  verified: boolean;
  date: string;
}

export interface CartLine {
  productId: string;
  qty: number;
}

export type OrderStage =
  | 'PLACED'
  | 'CONFIRMED'
  | 'PACKED'
  | 'DISPATCHED'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED';

export const ORDER_STAGES: OrderStage[] = [
  'PLACED',
  'CONFIRMED',
  'PACKED',
  'DISPATCHED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
];

export const STAGE_LABEL: Record<string, string> = {
  PLACED: 'Order Placed',
  CONFIRMED: 'Vendor Confirmed',
  PACKED: 'Origin Verified & Packed',
  DISPATCHED: 'Dispatched via Courier',
  OUT_FOR_DELIVERY: 'Out for Delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};

export interface TimelineEvent {
  stage: string;
  at: string;
  note: string;
  actor: string;
}

export interface OrderItem {
  productId: string;
  vendorId: string;
  title: string;
  qty: number;
  unitPrice: number;
  region: string;
  motif: string;
}

export interface Order {
  id: string;
  trackingId: string;
  customerName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  district: string;
  country: string;
  items: OrderItem[];
  tier: 'standard' | 'express';
  payment: 'cod' | 'card' | 'raast';
  /** Never `PAID` until a payment provider confirms settlement. */
  paymentStatus?: 'COLLECT_ON_DELIVERY' | 'AWAITING_PROVIDER' | 'PAID';
  subtotal: number;
  shipping: number;
  tax: number;
  discount: number;
  total: number;
  promoCode?: string;
  status: OrderStage | 'CANCELLED';
  timeline: TimelineEvent[];
  courier: string;
  rider: string;
  createdAt: string;
  refunded: number;
  exception?: string;
  /** Units saved by the 1/2/3-pack ladder, in PKR base. */
  packSavings?: number;
  /** Per-vendor fulfilment state for multi-vendor orders. */
  fulfillment?: VendorFulfillment[];
  returnRequest?: {
    at: string;
    reason: string;
    status: 'REQUESTED' | 'APPROVED' | 'REJECTED';
  };
}

export interface VendorFulfillment {
  vendorId: string;
  stage: OrderStage;
  updatedAt: string;
  note?: string;
}

export type TemplateKey =
  | 'order_confirmed'
  | 'shipment_dispatched'
  | 'order_delivered'
  | 'vendor_submitted'
  | 'vendor_approved'
  | 'vendor_rejected'
  | 'sa_waitlist'
  | 'payout_released';

export interface EmailTemplate {
  key: TemplateKey;
  name: string;
  subject: string;
  heading: string;
  body: string;
  ctaLabel: string;
}

export interface EmailRecord {
  id: string;
  to: string;
  subject: string;
  html: string;
  template: TemplateKey;
  category: 'order' | 'vendor' | 'waitlist' | 'finance';
  createdAt: string;
  read: boolean;
}

export interface WaitlistEntry {
  id: string;
  type: 'customer' | 'vendor';
  name: string;
  email: string;
  country: string;
  city: string;
  note: string;
  createdAt: string;
}

export interface Promo {
  code: string;
  percent: number;
  minSpend: number;
  active: boolean;
  uses: number;
  createdAt: string;
}

export interface Address {
  id: string;
  label: string;
  name: string;
  phone: string;
  line1: string;
  city: string;
  district: string;
  isDefault: boolean;
}

export interface PaymentMethod {
  id: string;
  label: string;
  brand: 'Visa' | 'Mastercard' | 'Raast' | 'Cash on delivery';
  /** Last four digits only — full card numbers are never stored. */
  last4: string;
  expiry: string;
  isDefault: boolean;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: 'Super Admin' | 'Ops Manager' | 'Vendor' | 'Customer';
  status: 'ACTIVE' | 'SUSPENDED';
  joined: string;
  /** Demo-only plaintext password for seeded vendor/customer test identities. */
  password?: string;
  /** Salted SHA-256 digest for the single Super Admin local credential. */
  passwordSalt?: string;
  passwordHash?: string;
  vendorId?: string;
  title?: string;
  demo?: boolean;
  phone?: string;
  addresses?: Address[];
  paymentMethods?: PaymentMethod[];
}

export interface AuditEntry {
  id: string;
  at: string;
  actor: string;
  action: string;
  detail: string;
}

export interface PayoutRequest {
  id: string;
  vendorId: string;
  amount: number;
  status: 'REQUESTED' | 'PAID';
  at: string;
  paidAt?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  productIds?: string[];
  orderId?: string;
  showWaitlist?: boolean;
  suggestions?: string[];
}

export interface StoreState {
  version: number;
  currency: Currency;
  activeCountry: string;
  role: Role;
  countries: Country[];
  vendors: Vendor[];
  products: Product[];
  reviews: Review[];
  cart: CartLine[];
  orders: Order[];
  emails: EmailRecord[];
  templates: EmailTemplate[];
  waitlist: WaitlistEntry[];
  promos: Promo[];
  accounts: UserAccount[];
  audit: AuditEntry[];
  payouts: PayoutRequest[];
  cartOpen: boolean;
  notifOpen: boolean;
  activeVendorId: string;
  /** Launch switches: provider-backed payments stay off until integrated. */
  paymentProviders: { card: boolean; raast: boolean };
  sessionUserId: string | null;
  aiKey: string;
  aiProvider: 'local' | 'openai' | 'gemini';
  emailHookUrl: string;
}
