import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Product } from '../types';
import { useStore } from '../store/store';
import { useUiStore } from '../store/ui';
import { cn, formatMoney } from '../lib/format';
import { Icon } from './Icon';
import { ProductImage } from './ProductImage';
import { CountryFlag } from './CountryFlag';
import { flyToCart } from '../lib/motion';
import { packDiscount } from '../lib/pricing';

export function StockBadge({ stock }: { stock: number }) {
  if (stock <= 0) {
    return <span className="text-[11px] font-semibold text-rose-600">Restocking</span>;
  }
  if (stock <= 20) {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
        Only {stock} left
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
      <span className="h-1.5 w-1.5 rounded-full bg-jade" />
      In stock
    </span>
  );
}

export function ProductCard({ product }: { product: Product; compact?: boolean }) {
  const currency = useStore((s) => s.currency);
  const vendors = useStore((s) => s.vendors);
  const countries = useStore((s) => s.countries);
  const cart = useStore((s) => s.cart);
  const addToCart = useStore((s) => s.addToCart);
  const setCartQty = useStore((s) => s.setCartQty);
  const removeFromCart = useStore((s) => s.removeFromCart);
  const wishlist = useUiStore((s) => s.wishlist);
  const toggleWishlist = useUiStore((s) => s.toggleWishlist);
  const restockAlerts = useUiStore((s) => s.restockAlerts);
  const toggleRestockAlert = useUiStore((s) => s.toggleRestockAlert);
  const mediaRef = useRef<HTMLDivElement>(null);
  const [burst, setBurst] = useState(0);

  const vendor = vendors.find((v) => v.id === product.vendorId);
  const countryName = countries.find((c) => c.code === product.country)?.name ?? product.country;
  const qty = cart.find((l) => l.productId === product.id)?.qty ?? 0;
  const wished = wishlist.includes(product.id);
  const watchingRestock = restockAlerts.includes(product.id);
  const discount =
    product.compareAt && product.compareAt > product.price
      ? Math.round(((product.compareAt - product.price) / product.compareAt) * 100)
      : 0;
  const soldOut = product.stock <= 0;

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl border border-line bg-white transition-[transform,box-shadow,border-color] duration-300 ease-out hover:-translate-y-1 hover:border-forest/25 hover:shadow-lift">
      <div className="relative overflow-hidden bg-ivory">
        <Link to={`/product/${product.id}`} className="block" aria-label={product.title}>
          <div ref={mediaRef} className="aspect-square">
            <ProductImage
              product={product}
              priority={product.featured}
              imgClassName="transition-transform duration-[500ms] ease-out group-hover:scale-105"
            />
          </div>
        </Link>

        <div className="pointer-events-none absolute left-2 top-2 flex flex-col items-start gap-1">
          <span className="inline-flex items-center gap-1 rounded-md bg-white/95 px-1.5 py-0.5 text-[9.5px] font-bold text-ink shadow-sm ring-1 ring-black/5 backdrop-blur">
            <CountryFlag code={product.country} className="h-2.5 w-4" />
            <span className="max-w-[92px] truncate">{countryName}</span>
          </span>
          {product.flashDrop && (
            <span className="inline-flex items-center gap-0.5 rounded bg-rose-600 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white shadow-sm">
              <Icon name="clock" className="h-2.5 w-2.5" /> Flash
            </span>
          )}
        </div>

        <button
          onClick={() => {
            const saving = !wished;
            toggleWishlist(product.id);
            if (saving) setBurst((b) => b + 1);
          }}
          className={cn(
            'absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-white/95 shadow-sm ring-1 ring-black/5 backdrop-blur transition duration-200 hover:scale-105 active:scale-95',
            wished ? 'text-rose-600' : 'text-slate-500 hover:text-forest',
          )}
          aria-label={wished ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`}
          aria-pressed={wished}
        >
          {burst > 0 && (
            <span key={`ring-${burst}`} className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-rose-400 animate-heart-burst" />
          )}
          <Icon key={burst} name="heart" className={cn('h-4 w-4', wished && 'fill-current', burst > 0 && 'animate-heart-pop')} />
        </button>

        <div className="absolute inset-x-2 bottom-2 flex items-end justify-between gap-1">
          {discount > 0 ? (
            <span className="offer-flag shadow-sm">-{discount}%</span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded bg-white/90 px-1.5 py-0.5 text-[9px] font-bold text-forest ring-1 ring-forest/15 backdrop-blur">
              <Icon name="shield" className="h-2.5 w-2.5" /> Origin
            </span>
          )}
          {product.express && (
            <span className="inline-flex items-center gap-0.5 rounded bg-forest px-1.5 py-0.5 text-[9px] font-bold text-white shadow-sm">
              <Icon name="truck" className="h-2.5 w-2.5" /> Express
            </span>
          )}
        </div>

        {/* Secondary metadata lives behind hover: batch, unit and passport detail
            belong on the product page, not in the default grid. */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 hidden translate-y-2 bg-gradient-to-t from-forestDark/95 via-forestDark/85 to-transparent px-3 pb-2.5 pt-8 text-white opacity-0 transition duration-300 ease-out group-hover:translate-y-0 group-hover:opacity-100 md:block">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[9.5px] font-medium text-emerald-50/90">
            <span className="inline-flex items-center gap-1">
              <Icon name="layers" className="h-2.5 w-2.5" /> Batch {product.batch}
            </span>
            <span className="text-white/30">·</span>
            <span className="inline-flex items-center gap-1">
              <Icon name="shield" className="h-2.5 w-2.5" /> Origin passport
            </span>
          </div>
          <div className="mt-0.5 truncate text-[9.5px] text-emerald-100/70">
            {product.unit} · {vendor?.city ?? product.city}
          </div>
        </div>

        <div className="pointer-events-none absolute inset-x-0 top-1/2 z-10 hidden -translate-y-1/2 justify-center md:flex">
          <button
            data-card-action
            onClick={() => useUiStore.getState().setQuickView(product.id)}
            className="pointer-events-auto inline-flex translate-y-2 items-center gap-1 rounded-full bg-white/95 px-2.5 py-1.5 text-[10.5px] font-bold text-forest opacity-0 shadow-lg ring-1 ring-black/10 backdrop-blur transition duration-300 ease-out group-hover:translate-y-0 group-hover:opacity-100 hover:bg-white"
            aria-label={`Quick view ${product.title}`}
          >
            <Icon name="eye" className="h-3 w-3" /> Quick view
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col px-3.5 pb-3.5 pt-3">
        <Link
          to={`/product/${product.id}`}
          className="line-clamp-2 min-h-[36px] text-[13px] font-medium leading-[1.38] tracking-[-0.005em] text-ink hover:text-forest"
        >
          {product.title}
        </Link>

        <div className="mt-1.5 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-amber-700">
            <svg viewBox="0 0 24 24" className="h-2.5 w-2.5 fill-current" aria-hidden>
              <path d="m12 3 2.7 5.9 6.3.7-4.7 4.3 1.3 6.4-5.6-3.2-5.6 3.2 1.3-6.4L3 9.6l6.3-.7L12 3Z" />
            </svg>
            {product.rating.toFixed(1)}
            <span className="font-normal text-slate-500">({product.reviewsCount})</span>
          </span>
          {product.stock > 0 && product.stock <= 20 && (
            <span className="shrink-0 text-[9.5px] font-semibold text-amber-700">Only {product.stock} left</span>
          )}
        </div>

        <div className="mt-auto pt-2.5">
          <div className="flex flex-wrap items-baseline gap-x-1.5">
            <span className="font-display text-[17px] font-semibold leading-none tracking-[-0.02em] text-forest">
              {formatMoney(product.price, currency)}
            </span>
            {discount > 0 && (
              <span className="text-[10.5px] text-slate-400 line-through">{formatMoney(product.compareAt!, currency)}</span>
            )}
          </div>
          <Link
            to={`/store/${product.vendorId}`}
            className="mt-1 block truncate text-[10px] text-slate-500 transition hover:text-forest hover:underline"
          >
            by {vendor?.brand ?? 'verified maker'}
          </Link>

          <div key={qty > 0 ? 'stepper' : 'add'} className="mt-2 animate-pop-in">
            {soldOut ? (
              <button
                data-card-action
                onClick={() => toggleRestockAlert(product.id)}
                className={cn(
                  'flex h-8 w-full items-center justify-center gap-1 rounded-md border text-[11px] font-bold transition',
                  watchingRestock
                    ? 'border-emerald-300 bg-mint text-forest'
                    : 'border-line bg-canvas text-slate-500 hover:border-forest/30 hover:text-forest',
                )}
                aria-pressed={watchingRestock}
                aria-label={`${watchingRestock ? 'Cancel' : 'Set'} restock alert for ${product.title}`}
              >
                <Icon name={watchingRestock ? 'check' : 'bell'} className="h-3.5 w-3.5" />
                {watchingRestock ? 'Restock alert on' : 'Notify me when back'}
              </button>
            ) : qty > 0 ? (
              <div className="flex h-8 items-center justify-between overflow-hidden rounded-md bg-forest text-white">
                <button
                  data-card-action
                  onClick={() => (qty <= 1 ? removeFromCart(product.id) : setCartQty(product.id, qty - 1))}
                  className="grid h-8 w-8 place-items-center transition hover:bg-forestDark"
                  aria-label={`Decrease ${product.title} quantity`}
                >
                  <Icon name="minus" className="h-3 w-3" />
                </button>
                <span className="text-[11px] font-bold tabular-nums">
                  {qty} in cart{packDiscount(qty) > 0 ? ` · −${packDiscount(qty)}%` : ''}
                </span>
                <button
                  data-card-action
                  onClick={() => setCartQty(product.id, Math.min(product.stock, qty + 1))}
                  className="grid h-8 w-8 place-items-center transition hover:bg-forestDark disabled:opacity-50"
                  disabled={qty >= product.stock}
                  aria-label={`Increase ${product.title} quantity`}
                >
                  <Icon name="plus" className="h-3 w-3" />
                </button>
              </div>
            ) : (
              <button
                data-card-action
                onClick={() => {
                  flyToCart(mediaRef.current);
                  addToCart(product.id);
                }}
                className="press flex h-8 w-full items-center justify-center gap-1 rounded-md border border-forest/30 bg-mint/40 text-[11.5px] font-bold text-forest transition hover:bg-forest hover:text-white"
              >
                <Icon name="plus" className="h-3.5 w-3.5" /> Add to cart
              </button>
            )}
          </div>
        </div>
      </div>

    </article>
  );
}

export function VendorMiniCard({ vendorId }: { vendorId: string }) {
  const vendors = useStore((s) => s.vendors);
  const products = useStore((s) => s.products);
  const vendor = vendors.find((v) => v.id === vendorId);
  if (!vendor) return null;
  const count = products.filter((p) => p.vendorId === vendorId && p.published).length;
  return (
    <Link
      to={`/store/${vendor.id}`}
      className="flex items-center gap-3 rounded-lg border border-line bg-white p-3 transition hover:border-forest/30 hover:bg-mint/40"
    >
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-mint text-forest ring-1 ring-line">
        <Icon name="store" className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-[13px] font-semibold text-ink">{vendor.brand}</span>
          <Icon name="shield" className="h-3.5 w-3.5 shrink-0 text-forest" />
        </div>
        <div className="truncate text-[10.5px] text-body">
          {vendor.city}, {vendor.region} · {count} origin SKUs · since {vendor.since}
        </div>
      </div>
      <Icon name="chevronRight" className="h-4 w-4 text-slate-400" />
    </Link>
  );
}
