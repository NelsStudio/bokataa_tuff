import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../store/store';
import { useUiStore } from '../store/ui';
import { formatMoney } from '../lib/format';
import { Icon } from './Icon';
import { Modal, QtyStepper, Stars } from './ui';
import { ProductImage } from './ProductImage';
import { VendorMiniCard } from './ProductCard';

export function QuickView() {
  const quickViewId = useUiStore((s) => s.quickViewId);
  const setQuickView = useUiStore((s) => s.setQuickView);
  const products = useStore((s) => s.products);
  const countries = useStore((s) => s.countries);
  const currency = useStore((s) => s.currency);
  const addToCart = useStore((s) => s.addToCart);
  const [qty, setQty] = useState(1);
  const [variant, setVariant] = useState(0);

  const product = useMemo(() => products.find((p) => p.id === quickViewId), [products, quickViewId]);
  if (!product) return null;
  const countryName = countries.find((c) => c.code === product.country)?.name ?? product.country;

  return (
    <Modal
      open={Boolean(quickViewId)}
      onClose={() => {
        setQuickView(null);
        setQty(1);
      }}
      title="Quick view"
      subtitle={`Country of origin · ${countryName}`}
      width="max-w-3xl"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-body">
            {product.stock > 0 ? `${product.stock} units in stock` : 'Restocking soon'}
          </div>
          <div className="flex items-center gap-2">
            <QtyStepper value={qty} onChange={setQty} max={Math.max(product.stock, 1)} />
            <button
              className="btn-primary"
              disabled={product.stock <= 0}
              onClick={() => {
                addToCart(product.id, qty);
                setQuickView(null);
                setQty(1);
              }}
            >
              <Icon name="cart" className="h-4 w-4" /> Add {qty} to cart
            </button>
          </div>
        </div>
      }
    >
      <div className="grid gap-5 p-5 sm:grid-cols-[240px_1fr]">
        <div>
          <div className="overflow-hidden rounded-xl border border-line">
            <ProductImage product={product} variant={variant} />
          </div>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {product.motifs.map((m, i) => (
              <button
                key={`${m}-${i}`}
                onClick={() => setVariant(i)}
                className={`overflow-hidden rounded-md border ${i === variant ? 'border-forest ring-1 ring-forest/30' : 'border-line'}`}
              >
                <ProductImage product={product} variant={i % 4} />
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="badge">🇵🇰 {countryName}</span>
            <span className="badge">{product.category}</span>
            {product.express && <span className="badge bg-amber-50 text-amber-700">Express next-day</span>}
          </div>
          <h2 className="mt-2 font-display text-xl font-extrabold leading-snug text-ink">{product.title}</h2>
          <div className="mt-1.5">
            <Stars rating={product.rating} count={product.reviewsCount} size="md" />
          </div>
          <div className="mt-3 flex items-end gap-2">
            <span className="font-display text-2xl font-extrabold text-forest">{formatMoney(product.price, currency)}</span>
            {product.compareAt && product.compareAt > product.price && (
              <span className="pb-1 text-sm text-slate-400 line-through">{formatMoney(product.compareAt, currency)}</span>
            )}
            <span className="pb-1 text-xs text-body">/ {product.unit}</span>
          </div>
          <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-body">{product.description}</p>
          <ul className="mt-3 space-y-1.5">
            {product.bullets.slice(0, 3).map((b) => (
              <li key={b} className="flex items-start gap-2 text-xs text-body">
                <Icon name="check" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-jade" />
                {b}
              </li>
            ))}
          </ul>
          <div className="mt-4">
            <VendorMiniCard vendorId={product.vendorId} />
          </div>
          <Link
            to={`/product/${product.id}`}
            onClick={() => setQuickView(null)}
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-forest hover:underline"
          >
            Open full origin passport <Icon name="arrowRight" className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </Modal>
  );
}
