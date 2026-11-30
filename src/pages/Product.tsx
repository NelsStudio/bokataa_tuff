import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../store/store';
import { useUiStore } from '../store/ui';
import { cn, formatDate, formatMoney } from '../lib/format';
import { PACK_TIERS, lineTotal as orderLineTotal, packDiscount as packDiscountFor, packUnitPrice } from '../lib/pricing';
import { Icon } from '../components/Icon';
import { ProductImage } from '../components/ProductImage';
import { Breadcrumbs, EmptyState, QtyStepper, Stars } from '../components/ui';
import { RelatedStrip } from './Shop';
import { VendorMiniCard } from '../components/ProductCard';
import { CountryFlag } from '../components/CountryFlag';

export function ProductPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const products = useStore((s) => s.products);
  const vendors = useStore((s) => s.vendors);
  const reviews = useStore((s) => s.reviews);
  const currency = useStore((s) => s.currency);
  const countries = useStore((s) => s.countries);
  const activeCountry = useStore((s) => s.activeCountry);
  const setActiveCountry = useStore((s) => s.setActiveCountry);
  const addToCart = useStore((s) => s.addToCart);
  const notify = useStore((s) => s.notify);
  const setConciergeOpen = useUiStore((s) => s.setConciergeOpen);
  const wishlist = useUiStore((s) => s.wishlist);
  const toggleWishlist = useUiStore((s) => s.toggleWishlist);
  const addReview = useStore((s) => s.addReview);
  const accounts = useStore((s) => s.accounts);
  const sessionUserId = useStore((s) => s.sessionUserId);
  const restockAlerts = useUiStore((s) => s.restockAlerts);
  const toggleRestockAlert = useUiStore((s) => s.toggleRestockAlert);
  const [variant, setVariant] = useState(0);
  const [qty, setQty] = useState(1);
  const [pack, setPack] = useState(1);
  const [showAllReviews, setShowAllReviews] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [reviewName, setReviewName] = useState('');
  const [reviewError, setReviewError] = useState('');

  const product = products.find((p) => p.id === id);
  const vendor = vendors.find((v) => v.id === product?.vendorId);

  const related = useMemo(
    () => products.filter((p) => p.published && p.region === product?.region && p.id !== product?.id).slice(0, 8),
    [products, product],
  );
  const productReviews = reviews.filter((r) => r.productId === id);
  const browsing = countries.find((c) => c.code === activeCountry) ?? countries[0];

  if (!product) {
    return (
      <div className="container-page py-12">
        <EmptyState
          title="This listing is no longer available"
          body="The vendor may have unpublished it or the catalog was restored from a backup without this SKU."
          action={
            <Link to="/shop" className="btn-primary btn-sm">
              Back to the market
            </Link>
          }
        />
      </div>
    );
  }

  const totalUnits = pack * qty;
  const packDiscount = packDiscountFor(totalUnits);
  const unitAfterPack = packUnitPrice(product.price, totalUnits);
  const lineTotal = orderLineTotal(product.price, totalUnits);
  const eta = new Date(Date.now() + (product.express ? 1 : 4) * 86400000);
  const wished = wishlist.includes(product.id);
  const watchingRestock = restockAlerts.includes(product.id);
  const sessionAccount = accounts.find((a) => a.id === sessionUserId);
  const discount =
    product.compareAt && product.compareAt > product.price
      ? Math.round(((product.compareAt - product.price) / product.compareAt) * 100)
      : 0;
  const maxQty = Math.max(1, Math.floor(product.stock / pack) || 1);

  const ratingBuckets = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: productReviews.filter((r) => Math.round(r.rating) === star).length,
  }));
  const reviewTotal = Math.max(1, productReviews.length);
  const visibleReviews = showAllReviews ? productReviews : productReviews.slice(0, 3);

  function add(goToCheckout = false) {
    addToCart(product!.id, totalUnits);
    if (goToCheckout) navigate('/checkout');
  }

  function submitReview() {
    const result = addReview(product!.id, reviewRating, reviewText, reviewName || sessionAccount?.name);
    if (!result.ok) {
      setReviewError(result.message);
      return;
    }
    setReviewError('');
    setReviewText('');
    setReviewName('');
  }

  function copyLink() {
    if (navigator.clipboard) {
      navigator.clipboard
        .writeText(`${window.location.origin}/product/${product!.id}`)
        .then(() => notify('Product link copied'))
        .catch(() => notify('Clipboard unavailable in this browser', 'error'));
    } else {
      notify('Clipboard unavailable in this browser', 'error');
    }
  }

  const passportRows: Array<[string, string]> = [
    ['Country of origin', product.country === 'PK' ? 'Pakistan' : countries.find((c) => c.code === product.country)?.name ?? product.country],
    ['Sourcing region', `${product.region} · ${product.city}`],
    ['Sourcing hub', `${vendor?.city ?? product.city}, ${vendor?.region ?? product.region}`],
    ['Artisan / producer', `${vendor?.ownerName ?? 'Verified producer'} · ${vendor?.brand ?? 'Bokataa vendor'}`],
    ['Batch / lot', product.batch],
    ['Harvest / craft date', product.harvest],
    ['Shelf life / handling', product.shelfLife],
    ['Storage', product.storage],
    ['Certifications', product.certifications.join(' · ')],
  ];

  return (
    <div className="container-page py-4 pb-24 lg:pb-8">
      <Breadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Market', to: '/shop' },
          { label: product.category, to: `/shop?category=${encodeURIComponent(product.category)}` },
          { label: product.title },
        ]}
      />

      {product.country !== browsing.code && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
          <Icon name="globe" className="h-3.5 w-3.5" />
          <span className="flex-1">
            You are browsing the <strong>{browsing.name}</strong> store — this listing ships from the{' '}
            {countries.find((c) => c.code === product.country)?.name ?? product.country} hub.
          </span>
          <button
            onClick={() => setActiveCountry(product.country)}
            className="rounded border border-amber-300 bg-white px-2 py-0.5 text-[10.5px] font-bold text-amber-900 hover:bg-amber-100"
          >
            Switch to that store
          </button>
        </div>
      )}

      {/* Title block */}
      <div className="mt-2.5 flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <Link to="/shop" className="badge hover:bg-mint">
              <CountryFlag code={product.country} className="h-2.5 w-4" />
              {countries.find((c) => c.code === product.country)?.name ?? product.country}
            </Link>
            <Link to={`/shop?region=${encodeURIComponent(product.region)}`} className="badge bg-canvas text-body hover:text-forest">
              <Icon name="mapPin" className="h-2.5 w-2.5" /> {product.region}
            </Link>
            <Link to={`/shop?category=${encodeURIComponent(product.category)}`} className="badge bg-canvas text-body hover:text-forest">
              {product.category}
            </Link>
            {product.flashDrop && <span className="badge-danger"><Icon name="clock" className="h-2.5 w-2.5" /> Flash drop</span>}
            {product.express && (
              <span className="inline-flex items-center gap-1 rounded bg-forest px-1.5 py-0.5 text-[10px] font-bold text-white">
                <Icon name="truck" className="h-2.5 w-2.5" /> Express
              </span>
            )}
          </div>
          <h1 className="mt-1.5 max-w-3xl font-display text-[21px] font-extrabold leading-tight tracking-tight text-ink sm:text-[26px]">
            {product.title}
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-2.5 text-[11px]">
            <Stars rating={product.rating} count={product.reviewsCount} />
            <span className="text-slate-300">|</span>
            <Link to={`/shop?vendor=${product.vendorId}`} className="inline-flex items-center gap-1 font-semibold text-forest hover:underline">
              <Icon name="shield" className="h-3.5 w-3.5" /> {vendor?.brand}
            </Link>
            <span className="text-slate-400">· sold &amp; dispatched by the origin vendor</span>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            onClick={() => toggleWishlist(product.id)}
            className={cn('btn-outline btn-sm', wished && 'border-rose-200 text-rose-600')}
            aria-pressed={wished}
          >
            <Icon name="heart" className={cn('h-3.5 w-3.5', wished && 'fill-current')} />
            {wished ? 'Saved' : 'Wishlist'}
          </button>
          <button onClick={copyLink} className="btn-outline btn-sm" aria-label="Copy product link">
            <Icon name="copy" className="h-3.5 w-3.5" /> Share
          </button>
        </div>
      </div>

      <div className="mt-3 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_340px]">
        {/* Gallery */}
        <div className="order-1 min-w-0">
          <div className="flex gap-2">
            <div className="hidden w-14 shrink-0 flex-col gap-1.5 sm:flex">
              {product.motifs.map((m, i) => (
                <button
                  key={`${m}-${i}`}
                  onClick={() => setVariant(i)}
                  className={cn(
                    'thumb-rail-btn aspect-square',
                    i === variant ? 'border-forest ring-2 ring-forest/20' : 'border-line hover:border-forest/40',
                  )}
                  aria-label={`View angle ${i + 1}`}
                >
                  <ProductImage product={product} variant={i % 4} />
                </button>
              ))}
            </div>
            <div className="min-w-0 flex-1">
              <div className="overflow-hidden rounded-lg border border-line bg-white">
                <div className="relative aspect-square">
                  <ProductImage product={product} variant={variant} priority />
                  <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded bg-white/95 px-1.5 py-0.5 text-[9.5px] font-bold text-ink shadow-sm ring-1 ring-black/5">
                    <CountryFlag code={product.country} /> Studio photo · origin batch
                  </span>
                  {discount > 0 && (
                    <span className="absolute bottom-2 left-2 offer-flag text-[10px]">Save {discount}%</span>
                  )}
                </div>
              </div>
              <div className="mt-1.5 flex gap-1.5 sm:hidden">
                {product.motifs.map((m, i) => (
                  <button
                    key={`m-${m}-${i}`}
                    onClick={() => setVariant(i)}
                    className={cn(
                      'aspect-square w-14 overflow-hidden rounded-md border bg-white',
                      i === variant ? 'border-forest ring-2 ring-forest/20' : 'border-line',
                    )}
                    aria-label={`View angle ${i + 1}`}
                  >
                    <ProductImage product={product} variant={i % 4} />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-2 grid grid-cols-2 gap-1.5">
            {[
              { icon: 'shield' as const, title: 'Origin verified', body: 'Batch card in every parcel' },
              { icon: 'truck' as const, title: product.express ? 'Express next-day' : 'Ships in 24h', body: `From ${product.city}` },
              { icon: 'refresh' as const, title: '7-day returns', body: 'Sealed-item policy' },
              { icon: 'lock' as const, title: 'Secure payment', body: 'COD · Card · Raast' },
            ].map((t) => (
              <div key={t.title} className="rounded-md border border-line bg-white px-2 py-1.5">
                <div className="flex items-center gap-1 text-[10.5px] font-bold text-ink">
                  <Icon name={t.icon} className="h-3.5 w-3.5 text-forest" /> {t.title}
                </div>
                <div className="pl-[18px] text-[9.5px] text-slate-500">{t.body}</div>
              </div>
            ))}
          </div>

          <div className="mt-2 rounded-lg border border-line bg-white p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-ink">
              <Icon name="sparkles" className="h-4 w-4 text-forest" /> Ask the Origin Concierge
            </div>
            <p className="mt-1 text-[10.5px] leading-relaxed text-body">
              Ask about sourcing, batch integrity or a gift build around {product.region} — it answers from the live catalog.
            </p>
            <button
              onClick={() => setConciergeOpen(true)}
              className="mt-2 inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-md border border-forest/25 bg-mint/50 text-[11px] font-semibold text-forest hover:bg-mint"
            >
              <Icon name="sparkles" className="h-3.5 w-3.5" /> Chat with the concierge
            </button>
          </div>
        </div>

        {/* Passport + variants + reviews */}
        <div className="order-3 min-w-0 lg:order-2">
          <div className="overflow-hidden rounded-lg border border-line bg-white">
            <div className="flex items-center justify-between border-b border-line bg-ivory px-3 py-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-ink">
                <Icon name="mapPin" className="h-3.5 w-3.5 text-forest" /> Origin Traceability Passport
              </span>
              <span className="inline-flex items-center gap-1 rounded bg-white px-1.5 py-0.5 text-[9px] font-bold text-forest ring-1 ring-forest/15">
                <Icon name="shield" className="h-2.5 w-2.5" /> VERIFIED
              </span>
            </div>
            <dl className="divide-y divide-line/70 px-3">
              {passportRows.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[104px_1fr] gap-2 py-1.5">
                  <dt className="text-[9.5px] font-bold uppercase tracking-wide text-slate-500">{k}</dt>
                  <dd className="text-[11px] leading-relaxed text-ink">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="mt-2.5 rounded-lg border border-line bg-white p-3">
            <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-500">Choose a pack</div>
            <div className="grid grid-cols-3 gap-1.5">
              {PACK_TIERS.map((p) => (
                <button
                  key={p.size}
                  onClick={() => setPack(p.size)}
                  className={cn(
                    'rounded-md border px-2 py-1.5 text-left transition',
                    pack === p.size ? 'border-forest bg-mint/50 ring-1 ring-forest/20' : 'border-line hover:border-forest/30',
                  )}
                >
                  <div className="text-[11px] font-bold text-ink">{p.label}</div>
                  <div className="text-[9px] text-slate-500">{p.discount > 0 ? `Save ${p.discount}%` : 'Standard price'}</div>
                </button>
              ))}
            </div>
            <p className="mt-2 text-[10.5px] leading-relaxed text-body">{product.description}</p>
            <ul className="mt-2 space-y-1">
              {product.bullets.map((b) => (
                <li key={b} className="flex items-start gap-1.5 text-[10.5px] leading-relaxed text-body">
                  <Icon name="check" className="mt-0.5 h-3 w-3 shrink-0 text-forest" /> {b}
                </li>
              ))}
            </ul>
            <div className="mt-2 flex flex-wrap gap-1">
              {product.tags.map((t) => (
                <Link key={t} to={`/shop?q=${encodeURIComponent(t)}`} className="rounded-full bg-canvas px-1.5 py-0.5 text-[9.5px] text-body ring-1 ring-line hover:text-forest">
                  #{t.replace(/\s+/g, '')}
                </Link>
              ))}
            </div>
          </div>

          <div className="mt-2.5 rounded-lg border border-line bg-white">
            <div className="flex items-center justify-between border-b border-line px-3 py-2">
              <span className="text-[11px] font-bold text-ink">Verified customer reviews</span>
              <span className="inline-flex items-center gap-1 text-[10px] text-slate-500">
                <Stars rating={product.rating} /> · {product.reviewsCount}
              </span>
            </div>
            <div className="px-3 py-2">
              <div className="space-y-1">
                {ratingBuckets.map((b) => (
                  <div key={b.star} className="flex items-center gap-2 text-[9.5px]">
                    <span className="w-6 text-slate-500">{b.star}★</span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-canvas">
                      <div className="h-full rounded-full bg-amber-400" style={{ width: `${(b.count / reviewTotal) * 100}%` }} />
                    </div>
                    <span className="w-4 text-right text-slate-500">{b.count}</span>
                  </div>
                ))}
              </div>
              <ul className="mt-2 divide-y divide-line/70">
                {visibleReviews.length === 0 && <li className="py-2 text-[11px] text-body">No written reviews on this batch yet.</li>}
                {visibleReviews.map((r) => (
                  <li key={r.id} className="py-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-semibold text-ink">{r.author}</span>
                      {r.verified && <span className="badge text-[9px]">Verified buyer</span>}
                      <span className="ml-auto text-[9.5px] text-slate-400">{formatDate(r.date)}</span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-1">
                      <Stars rating={r.rating} />
                    </div>
                    <p className="mt-0.5 text-[10.5px] leading-relaxed text-body">{r.text}</p>
                  </li>
                ))}
              </ul>
              {productReviews.length > 3 && (
                <button onClick={() => setShowAllReviews((v) => !v)} className="mt-1 text-[10.5px] font-semibold text-forest hover:underline">
                  {showAllReviews ? 'Show fewer reviews' : `Read all ${productReviews.length} reviews`}
                </button>
              )}

              <div className="mt-3 rounded-lg border border-line bg-canvas p-2.5">
                <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Write a review</div>
                <div className="mt-1.5 flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      onClick={() => setReviewRating(n)}
                      className="p-0.5 transition hover:scale-110"
                      aria-label={`Rate ${n} star${n > 1 ? 's' : ''}`}
                      aria-pressed={reviewRating === n}
                    >
                      <svg viewBox="0 0 24 24" className={cn('h-4 w-4', n <= reviewRating ? 'text-amber-400' : 'text-slate-300')} fill="currentColor">
                        <path d="m12 3 2.7 5.9 6.3.7-4.7 4.3 1.3 6.4-5.6-3.2-5.6 3.2 1.3-6.4L3 9.6l6.3-.7L12 3Z" />
                      </svg>
                    </button>
                  ))}
                  <span className="ml-1 text-[10px] font-semibold text-body">{reviewRating}.0</span>
                </div>
                <input
                  value={reviewName}
                  onChange={(e) => setReviewName(e.target.value)}
                  placeholder={sessionAccount?.name ?? 'Your name (optional)'}
                  className="input mt-1.5 h-8 py-0 text-[11px]"
                />
                <textarea
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  placeholder="How was the batch, packing and origin passport?"
                  className="input mt-1.5 min-h-[62px] py-1.5 text-[11px]"
                />
                {reviewError && <p className="mt-1 text-[10px] font-semibold text-rose-600">{reviewError}</p>}
                <button onClick={submitReview} className="btn-primary mt-1.5 h-8 w-full text-[11px]">
                  <Icon name="star" className="h-3 w-3" /> Publish review
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Buy box */}
        <div className="order-2 lg:order-3">
          <div className="lg:sticky lg:top-[104px]">
            <div className="rounded-lg border border-line bg-white p-3.5 shadow-card">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-forest">
                  <span className="h-1.5 w-1.5 rounded-full bg-jade" /> Authentic origin stock
                </span>
                <span className="ml-auto text-[10px] text-slate-500">Batch {product.batch}</span>
              </div>

              <div className="mt-2 flex items-end gap-2">
                <span className="font-display text-[28px] font-extrabold leading-none tracking-tight text-forest">
                  {formatMoney(unitAfterPack, currency)}
                </span>
                {product.compareAt && product.compareAt > product.price && (
                  <span className="pb-0.5 text-[12px] text-slate-400 line-through">{formatMoney(product.compareAt, currency)}</span>
                )}
                {discount > 0 && <span className="pb-0.5 offer-flag">-{discount}%</span>}
              </div>
              <div className="mt-1 text-[10.5px] text-slate-500">
                per {product.unit} · {totalUnits} unit{totalUnits > 1 ? 's' : ''} selected
              </div>

              <div className="mt-2 flex items-center gap-1.5 text-[11px]">
                <span
                  className={cn(
                    'inline-flex items-center gap-1 font-semibold',
                    product.stock > 20 ? 'text-emerald-700' : product.stock > 0 ? 'text-amber-600' : 'text-rose-600',
                  )}
                >
                  <span className={cn('h-1.5 w-1.5 rounded-full', product.stock > 20 ? 'bg-jade' : product.stock > 0 ? 'bg-amber-500' : 'bg-rose-500')} />
                  {product.stock > 0 ? `In stock · ${product.stock} units` : 'Restocking soon'}
                </span>
              </div>

              <div className="mt-2.5 rounded-md border border-line bg-canvas p-2.5 text-[10.5px] leading-relaxed text-body">
                <div className="flex items-start gap-1.5">
                  <Icon name="truck" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-forest" />
                  <span>
                    {product.express ? 'Express next-day' : 'Standard 2–4 days'} delivery · arrives{' '}
                    <span className="font-semibold text-ink">{formatDate(eta.toISOString())}</span>
                    <span className="block text-[10px] text-slate-500">Dispatched from {product.city} · tracked door to door</span>
                  </span>
                </div>
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-2">
                <QtyStepper value={qty} onChange={(v) => setQty(Math.min(maxQty, v))} max={maxQty} small />
                <div className="text-right">
                  <div className="text-[9.5px] text-slate-500">Line total</div>
                  <div className="font-display text-[17px] font-extrabold text-ink">{formatMoney(lineTotal, currency)}</div>
                </div>
              </div>
              {packDiscount > 0 && (
                <div className="mt-1.5 flex items-center gap-1 rounded bg-mint px-2 py-1 text-[10px] font-semibold text-forest">
                  <Icon name="tag" className="h-3 w-3" /> {packDiscount}% origin pack saving applied in cart, checkout & invoice
                </div>
              )}

              <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                <button onClick={() => add(false)} disabled={product.stock <= 0} className="btn-primary h-10">
                  <Icon name="cart" className="h-4 w-4" /> Add to cart
                </button>
                <button onClick={() => add(true)} disabled={product.stock <= 0} className="btn-jade h-10">
                  Buy now
                </button>
              </div>

              {product.stock <= 0 && (
                <button
                  onClick={() => toggleRestockAlert(product.id)}
                  className={cn(
                    'mt-2 flex h-8 w-full items-center justify-center gap-1.5 rounded-md border text-[11px] font-bold transition',
                    watchingRestock
                      ? 'border-emerald-300 bg-mint text-forest'
                      : 'border-line bg-canvas text-body hover:border-forest/30 hover:text-forest',
                  )}
                  aria-pressed={watchingRestock}
                >
                  <Icon name={watchingRestock ? 'check' : 'bell'} className="h-3.5 w-3.5" />
                  {watchingRestock ? 'Restock alert on' : 'Set a restock alert'}
                </button>
              )}

              <div className="mt-2 flex items-center justify-center gap-1 text-[9.5px] text-slate-500">
                <Icon name="lock" className="h-3 w-3" /> Secure booking · COD, card or Raast at checkout
              </div>

              <div className="mt-2.5 border-t border-line pt-2.5">
                <div className="flex items-center gap-1.5 text-[10.5px] font-bold text-ink">
                  <Icon name="shield" className="h-3.5 w-3.5 text-forest" /> Sold by a verified origin vendor
                </div>
                <div className="mt-1 space-y-0.5 text-[10px] leading-relaxed text-slate-500">
                  <div>{vendor?.brand} · KYC verified · since {vendor?.since}</div>
                  <div>NTN {vendor?.ntn} · IBAN ending {vendor?.iban.slice(-4)}</div>
                  <div>Origin sealed with a printed batch card inside the parcel.</div>
                </div>
                <Link to={`/shop?vendor=${product.vendorId}`} className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-forest hover:underline">
                  Visit vendor storefront <Icon name="arrowRight" className="h-3 w-3" />
                </Link>
              </div>
            </div>

            <div className="mt-2 rounded-lg border border-forest/15 bg-mint/40 p-2.5">
              <div className="flex items-center gap-1.5 text-[10.5px] font-bold text-forest">
                <Icon name="refresh" className="h-3.5 w-3.5" /> Origin Guarantee
              </div>
              <p className="mt-0.5 text-[10px] leading-relaxed text-body">
                If the batch, seal or craft does not match the passport, Bokataa refunds the item and audits the vendor within 48 hours.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-3 lg:grid-cols-[1fr_320px]">
        <VendorMiniCard vendorId={product.vendorId} />
        <Link to="/track" className="flex items-center gap-2 rounded-lg border border-line bg-white p-3 text-[11px] font-semibold text-ink transition hover:border-forest/30">
          <Icon name="truck" className="h-4 w-4 text-forest" /> Already ordered? Track this parcel
          <Icon name="arrowRight" className="ml-auto h-3.5 w-3.5 text-slate-400" />
        </Link>
      </div>

      <div className="mt-6">
        <div className="mb-2.5 flex items-end justify-between">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-forest">Same soil, same hands</div>
            <h2 className="section-title">More from {product.region}</h2>
          </div>
          <Link to={`/shop?region=${encodeURIComponent(product.region)}`} className="btn-outline btn-sm">
            View region <Icon name="arrowRight" className="h-3.5 w-3.5" />
          </Link>
        </div>
        {related.length ? (
          <RelatedStrip products={related} />
        ) : (
          <p className="text-sm text-body">No other listings from this region yet.</p>
        )}
      </div>

      {/* Sticky mobile buy bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 px-3 py-2 backdrop-blur lg:hidden">
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <div className="text-[9.5px] text-slate-500">{totalUnits} unit{totalUnits > 1 ? 's' : ''} · {product.express ? 'Express' : 'Standard'}</div>
            <div className="font-display text-[17px] font-extrabold leading-none text-forest">{formatMoney(lineTotal, currency)}</div>
          </div>
          <button onClick={() => add(false)} disabled={product.stock <= 0} className="btn-primary h-10 flex-1 text-xs">
            <Icon name="cart" className="h-4 w-4" /> Add to cart
          </button>
          <button onClick={() => add(true)} disabled={product.stock <= 0} className="btn-jade h-10 flex-1 text-xs">
            Buy now
          </button>
        </div>
      </div>
    </div>
  );
}
