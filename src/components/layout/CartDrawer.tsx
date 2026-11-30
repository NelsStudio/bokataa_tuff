import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { cartTotals, useCartLines, useStore } from '../../store/store';
import { useUiStore } from '../../store/ui';
import { cn, formatMoney } from '../../lib/format';
import { lineTotal, packDiscount, packUnitPrice } from '../../lib/pricing';
import { Drawer, QtyStepper } from '../ui';
import { Icon } from '../Icon';
import { ProductImage } from '../ProductImage';

export function CartDrawer() {
  const open = useStore((s) => s.cartOpen);
  const setOpen = useStore((s) => s.setCartOpen);
  const currency = useStore((s) => s.currency);
  const countries = useStore((s) => s.countries);
  const activeCountry = useStore((s) => s.activeCountry);
  const setQty = useStore((s) => s.setCartQty);
  const remove = useStore((s) => s.removeFromCart);
  const addToCart = useStore((s) => s.addToCart);
  const promos = useStore((s) => s.promos);
  const products = useStore((s) => s.products);
  const lines = useCartLines();
  const navigate = useNavigate();
  const cartPromo = useUiStore((s) => s.cartPromo);
  const setCartPromo = useUiStore((s) => s.setCartPromo);

  const [code, setCode] = useState(cartPromo ?? '');
  const [promoError, setPromoError] = useState('');

  const country = countries.find((c) => c.code === activeCountry) ?? countries[0];
  const { subtotal, items, freeRemaining, packSavings } = cartTotals(lines, country);
  const progress = Math.min(100, (subtotal / country.freeShippingThreshold) * 100);

  const promo = promos.find((p) => p.code === cartPromo && p.active);
  const discount = promo ? Math.round((subtotal * promo.percent) / 100) : 0;
  const shipping = promo && subtotal - discount >= country.freeShippingThreshold ? 0 : subtotal >= country.freeShippingThreshold ? 0 : country.shippingFlat;
  const estimatedTotal = Math.max(0, subtotal - discount) + shipping;

  const crossSell = useMemo(() => {
    const inCart = new Set(lines.map((l) => l.product.id));
    const anchor = lines[0]?.product;
    const pool = products.filter((p) => p.published && p.stock > 0 && !inCart.has(p.id));
    const sameLane = anchor ? pool.filter((p) => p.category === anchor.category) : pool;
    return (sameLane.length >= 3 ? sameLane : [...sameLane, ...pool.filter((p) => !sameLane.includes(p))]).slice(0, 3);
  }, [products, lines]);

  function applyPromo() {
    const found = promos.find((p) => p.code.toUpperCase() === code.trim().toUpperCase() && p.active);
    if (!found) {
      setPromoError('That code is not active on this market.');
      return;
    }
    if (subtotal < found.minSpend) {
      setPromoError(`Minimum spend for ${found.code} is ${formatMoney(found.minSpend, currency)}.`);
      return;
    }
    setPromoError('');
    setCartPromo(found.code);
  }

  return (
    <Drawer
      open={open}
      onClose={() => setOpen(false)}
      width="max-w-[430px]"
      title={
        <span className="flex items-center gap-2">
          Your cart
          <span className="rounded bg-mint px-1.5 py-0.5 text-[10px] font-bold text-forest">
            {items} item{items === 1 ? '' : 's'}
          </span>
        </span>
      }
      footer={
        lines.length > 0 ? (
          <div>
            <div className="mb-1.5 flex items-center justify-between text-[12px]">
              <span className="text-body">Subtotal</span>
              <span className="font-semibold text-ink">{formatMoney(subtotal + packSavings, currency)}</span>
            </div>
            {packSavings > 0 && (
              <div className="mb-1.5 flex items-center justify-between text-[12px] text-forest">
                <span>Origin pack saving</span>
                <span className="font-semibold">− {formatMoney(packSavings, currency)}</span>
              </div>
            )}
            {discount > 0 && (
              <div className="mb-1.5 flex items-center justify-between text-[12px] text-forest">
                <span>Promo {promo?.code}</span>
                <span className="font-semibold">− {formatMoney(discount, currency)}</span>
              </div>
            )}
            <div className="mb-1.5 flex items-center justify-between text-[12px]">
              <span className="text-body">Delivery estimate</span>
              <span className="font-semibold text-ink">{shipping === 0 ? 'Free' : formatMoney(shipping, currency)}</span>
            </div>
            <div className="mb-2 flex items-end justify-between border-t border-line pt-2">
              <span className="text-sm font-bold text-ink">Estimated total</span>
              <span className="font-display text-lg font-extrabold text-forest">{formatMoney(estimatedTotal, currency)}</span>
            </div>
            <button
              onClick={() => {
                setOpen(false);
                navigate('/checkout');
              }}
              className="btn-primary h-11 w-full"
            >
              <Icon name="lock" className="h-4 w-4" /> Complete your order
            </button>
            <p className="mt-1.5 text-center text-[10px] text-slate-500">
              Taxes and final shipping are confirmed at checkout · {country.taxRate > 0 ? `${country.taxRate}% VAT applies` : 'No sales tax in Pakistan'}
            </p>
          </div>
        ) : undefined
      }
    >
      <div className="border-b border-line bg-ivory px-4 py-3">
        <div className="flex items-center justify-between text-[11px] font-semibold">
          <span className={freeRemaining > 0 ? 'text-ink' : 'text-forest'}>
            {freeRemaining > 0 ? (
              <>
                Add <span className="font-bold text-forest">{formatMoney(freeRemaining, currency)}</span> more for free delivery
              </>
            ) : (
              <>
                <Icon name="check" className="mr-1 inline h-3.5 w-3.5" /> Free delivery unlocked
              </>
            )}
          </span>
          <span className="text-slate-500">{Math.round(progress)}%</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white ring-1 ring-line">
          <div className="h-full rounded-full bg-forest transition-all duration-500" style={{ width: `${progress}%` }} />
        </div>
        <div className="mt-2 flex items-center gap-1.5 text-[10px] text-slate-500">
          <Icon name="mapPin" className="h-3 w-3" />
          Dispatching to <span className="font-semibold text-ink">{country.name}</span> · ships in 24h
        </div>
      </div>

      {lines.length === 0 ? (
        <div className="grid place-items-center px-6 py-16 text-center">
          <div className="grid h-14 w-14 place-items-center rounded-full bg-mint text-forest">
            <Icon name="cart" className="h-6 w-6" />
          </div>
          <h3 className="mt-3 font-display text-base font-bold text-ink">Your cart is empty</h3>
          <p className="mt-1 text-xs text-body">Start with an origin — Hunza apricots, Multani pottery, Sialkot leather.</p>
          <Link to="/shop" onClick={() => setOpen(false)} className="btn-primary mt-4">
            Browse the Pakistan store
          </Link>
        </div>
      ) : (
        <>
          <ul className="divide-y divide-line">
            {lines.map(({ product, qty }) => (
              <li key={product.id} className="flex gap-3 p-3.5">
                <Link
                  to={`/product/${product.id}`}
                  onClick={() => setOpen(false)}
                  className="h-[76px] w-[76px] shrink-0 overflow-hidden rounded-md border border-line bg-ivory"
                >
                  <ProductImage product={product} />
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[9.5px] font-semibold uppercase tracking-wide text-slate-500">{product.region}</div>
                      <Link
                        to={`/product/${product.id}`}
                        onClick={() => setOpen(false)}
                        className="line-clamp-2 text-[12.5px] font-medium leading-snug text-ink hover:text-forest"
                      >
                        {product.title}
                      </Link>
                    </div>
                    <button
                      onClick={() => remove(product.id)}
                      className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      aria-label={`Remove ${product.title}`}
                    >
                      <Icon name="trash" className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-slate-500">
                    <span>{product.unit}</span>
                    {product.express && (
                      <span className="inline-flex items-center gap-0.5 font-bold text-forest">
                        <Icon name="truck" className="h-2.5 w-2.5" /> Express
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <QtyStepper small value={qty} onChange={(v) => setQty(product.id, v)} max={product.stock} />
                    <div className="text-right">
                      <div className="text-[12.5px] font-bold text-ink">{formatMoney(lineTotal(product.price, qty), currency)}</div>
                      {qty > 1 && (
                        <div className="text-[9.5px] text-emerald-700">
                          {formatMoney(packUnitPrice(product.price, qty), currency)} each · save {packDiscount(qty)}%
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          {/* Promo */}
          <div className="border-t border-line px-3.5 py-3">
            <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-ink">
              <Icon name="tag" className="h-3.5 w-3.5 text-forest" /> Promo code
            </div>
            {promo ? (
              <div className="flex items-center justify-between rounded-md border border-forest/20 bg-mint px-2.5 py-2 text-[11px]">
                <span className="font-bold text-forest">
                  {promo.code} · {promo.percent}% off
                </span>
                <button
                  onClick={() => {
                    setCartPromo(null);
                    setCode('');
                  }}
                  className="text-[10px] font-semibold text-forest underline"
                >
                  Remove
                </button>
              </div>
            ) : (
              <div className="flex gap-1.5">
                <input
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value.toUpperCase());
                    setPromoError('');
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && applyPromo()}
                  placeholder="e.g. BOKATAA10"
                  className="input h-9 flex-1 py-0 text-xs uppercase"
                  aria-label="Promo code"
                />
                <button onClick={applyPromo} className="btn-outline btn-sm shrink-0">
                  Apply
                </button>
              </div>
            )}
            {promoError && <p className="mt-1 text-[10px] font-semibold text-rose-600">{promoError}</p>}
          </div>

          {/* Cross-sell */}
          {crossSell.length > 0 && (
            <div className="border-t border-line px-3.5 py-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wide text-ink">Complete your order</span>
                <span className="text-[9.5px] text-slate-500">Pairs with your origin</span>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
                {crossSell.map((p) => (
                  <div key={p.id} className="w-[104px] shrink-0 overflow-hidden rounded-md border border-line bg-white">
                    <Link to={`/product/${p.id}`} onClick={() => setOpen(false)} className="block aspect-square bg-ivory">
                      <ProductImage product={p} />
                    </Link>
                    <div className="p-1.5">
                      <div className="line-clamp-2 min-h-[26px] text-[10px] font-medium leading-snug text-ink">{p.title}</div>
                      <div className="mt-0.5 text-[10px] font-bold text-forest">{formatMoney(p.price, currency)}</div>
                      <button
                        onClick={() => addToCart(p.id)}
                        className="mt-1 flex h-6 w-full items-center justify-center gap-0.5 rounded border border-forest/25 text-[9.5px] font-bold text-forest hover:bg-forest hover:text-white"
                      >
                        <Icon name="plus" className="h-2.5 w-2.5" /> Add
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="m-3.5 rounded-md border border-line bg-canvas p-3">
            <div className="flex items-center gap-2 text-[11px] font-semibold text-forest">
              <Icon name="shield" className="h-4 w-4" /> Origin Guarantee
            </div>
            <p className="mt-1 text-[10.5px] leading-relaxed text-body">
              Quality checked and origin sealed before dispatch. Batch cards travel inside the box.
            </p>
          </div>
        </>
      )}
    </Drawer>
  );
}
