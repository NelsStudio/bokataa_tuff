import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { cartTotals, useCartLines, useStore } from '../store/store';
import { useUiStore } from '../store/ui';
import { cn, formatMoney } from '../lib/format';
import { lineTotal } from '../lib/pricing';
import { Icon } from '../components/Icon';
import { ProductImage } from '../components/ProductImage';
import { InvoiceModal } from '../components/InvoiceModal';
import { EmptyState } from '../components/ui';

const CITY_DISTRICTS: Record<string, string[]> = {
  Lahore: ['Lahore', 'Kasur', 'Sheikhupura'],
  Karachi: ['Karachi South', 'Karachi East', 'Karachi Central', 'Malir', 'Korangi'],
  Multan: ['Multan', 'Khanewal', 'Vehari', 'Lodhran'],
  Faisalabad: ['Faisalabad', 'Jhang', 'Toba Tek Singh', 'Chiniot'],
  Islamabad: ['Islamabad'],
  Rawalpindi: ['Rawalpindi', 'Attock', 'Jhelum', 'Chakwal'],
  Peshawar: ['Peshawar', 'Charsadda', 'Nowshera', 'Mardan'],
  Quetta: ['Quetta', 'Pishin', 'Killa Abdullah'],
  Sialkot: ['Sialkot', 'Narowal', 'Gujrat'],
  Gujranwala: ['Gujranwala', 'Hafizabad', 'Mandi Bahauddin'],
  Bahawalpur: ['Bahawalpur', 'Rahim Yar Khan', 'Bahawalnagar'],
  Sargodha: ['Sargodha', 'Khushab', 'Bhalwal'],
  Hunza: ['Hunza', 'Gilgit', 'Nagar'],
  Skardu: ['Skardu', 'Shigar', 'Ghanche'],
  Hyderabad: ['Hyderabad', 'Jamshoro', 'Tando Allahyar'],
};

const STEPS = ['Shipping', 'Delivery', 'Payment', 'Review'];

export function Checkout() {
  const navigate = useNavigate();
  const lines = useCartLines();
  const countries = useStore((s) => s.countries);
  const activeCountry = useStore((s) => s.activeCountry);
  const currency = useStore((s) => s.currency);
  const promos = useStore((s) => s.promos);
  const placeOrder = useStore((s) => s.placeOrder);
  const orders = useStore((s) => s.orders);
  const notify = useStore((s) => s.notify);

  const [step, setStep] = useState(0);
  // Signed-in shoppers get their default saved address/payment pre-filled.
  const savedAccount = useStore((s) => s.accounts.find((a) => a.id === s.sessionUserId));
  const defaultAddress = savedAccount?.addresses?.find((a) => a.isDefault) ?? savedAccount?.addresses?.[0];
  const defaultMethod = savedAccount?.paymentMethods?.find((p) => p.isDefault) ?? savedAccount?.paymentMethods?.[0];
  const [form, setForm] = useState({
    customerName: defaultAddress?.name || savedAccount?.name || 'Ayesha Khan',
    email: savedAccount?.email || 'ayesha.khan@example.com',
    phone: defaultAddress?.phone || savedAccount?.phone || '+92 300 4455 120',
    address: defaultAddress?.line1 ?? '',
    city: defaultAddress?.city ?? 'Lahore',
    district: defaultAddress?.district ?? 'Lahore',
  });
  const [tier, setTier] = useState<'standard' | 'express'>('standard');
  const [payment, setPayment] = useState<'cod' | 'card' | 'raast'>(
    defaultMethod?.brand === 'Visa' || defaultMethod?.brand === 'Mastercard'
      ? 'card'
      : defaultMethod?.brand === 'Raast'
        ? 'raast'
        : 'cod',
  );
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<string | null>(() => useUiStore.getState().cartPromo);
  const [promoError, setPromoError] = useState('');
  const [error, setError] = useState('');
  const [placedId, setPlacedId] = useState<string | null>(null);
  const [invoiceOpen, setInvoiceOpen] = useState(false);

  const paymentProviders = useStore((s) => s.paymentProviders);

  // A saved card can never silently preselect a method the marketplace has not
  // enabled — provider-backed options stay off until they are integrated.
  useEffect(() => {
    if (payment !== 'cod' && !paymentProviders[payment]) setPayment('cod');
  }, [payment, paymentProviders]);

  const country = countries.find((c) => c.code === activeCountry) ?? countries[0];
  const { subtotal, items, packSavings } = cartTotals(lines, country);
  const setActiveCountry = useStore((s) => s.setActiveCountry);
  const openWaitlistCountry = useUiStore((s) => s.openWaitlistCountry);
  const checkoutBlocked = country.status !== 'LIVE';
  const promo = promos.find((p) => p.code === appliedPromo && p.active);
  const discount = promo ? Math.round((subtotal * promo.percent) / 100) : 0;
  const shipping =
    tier === 'express' ? country.expressFee : subtotal - discount >= country.freeShippingThreshold ? 0 : country.shippingFlat;
  const tax = Math.round(((subtotal - discount) * country.taxRate) / 100);
  const total = subtotal - discount + shipping + tax;

  const placedOrder = useMemo(() => orders.find((o) => o.id === placedId), [orders, placedId]);

  function validateStep(): boolean {
    setError('');
    if (step === 0) {
      if (!form.customerName.trim() || !form.address.trim() || !form.city.trim()) {
        setError('Name, street address and city are required.');
        return false;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
        setError('Enter a valid email address for the order confirmation.');
        return false;
      }
      if (form.phone.replace(/\D/g, '').length < 10) {
        setError('Enter a valid phone number — the rider will call it.');
        return false;
      }
    }
    return true;
  }

  function next() {
    if (!validateStep()) return;
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  }

  function applyPromo() {
    setPromoError('');
    const found = promos.find((p) => p.code.toUpperCase() === promoInput.trim().toUpperCase());
    if (!found || !found.active) {
      setPromoError('That code is not active.');
      return;
    }
    if (subtotal < found.minSpend) {
      setPromoError(`Minimum spend for ${found.code} is ${formatMoney(found.minSpend, currency)}.`);
      return;
    }
    setAppliedPromo(found.code);
    notify(`${found.code} applied · ${found.percent}% off`);
  }

  function submit() {
    if (!validateStep()) return;
    const order = placeOrder({
      customerName: form.customerName,
      email: form.email,
      phone: form.phone,
      address: form.address,
      city: form.city,
      district: form.district,
      tier,
      payment,
      promoCode: appliedPromo ?? undefined,
    });
    if (order) setPlacedId(order.id);
  }

  if (placedOrder) {
    return (
      <div className="container-page py-8">
        <div className="mx-auto max-w-2xl">
          <div className="rounded-2xl border border-emerald-200 bg-white p-6 text-center shadow-card">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-mint text-forest animate-pop-in">
              <Icon name="check" className="h-7 w-7" />
            </div>
            <div className="mt-3 text-[10px] font-bold uppercase tracking-[0.18em] text-botanical">Order placed</div>
            <h1 className="mt-1 font-display text-[30px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[34px]">
              Origin sealed. We have your parcel.
            </h1>
            <p className="mt-1.5 text-[13px] leading-relaxed text-body">
              Confirmation is on its way to <span className="font-semibold text-ink">{placedOrder.email}</span>, and the vendor
              desk has been notified.
            </p>
            <div className="mx-auto mt-4 max-w-sm rounded-xl border border-line bg-alabaster p-4 text-left">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-500">Tracking ID</span>
                <span className="font-mono text-sm font-extrabold text-ink">{placedOrder.trackingId}</span>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-[11px] text-slate-500">Total paid / payable</span>
                <span className="text-sm font-extrabold text-forest">{formatMoney(placedOrder.total, currency)}</span>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-[11px] text-slate-500">Delivery</span>
                <span className="text-[11px] font-semibold text-ink">
                  {placedOrder.tier === 'express' ? 'Express next-day' : 'Standard 2–4 days'}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-[11px] text-slate-500">Vendors</span>
                <span className="text-[11px] font-semibold text-ink">
                  {new Set(placedOrder.items.map((i) => i.vendorId)).size} origin partner(s)
                </span>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Link to={`/track/${placedOrder.trackingId}`} className="btn-primary">
                <Icon name="truck" className="h-4 w-4" /> Track this order
              </Link>
              <button onClick={() => setInvoiceOpen(true)} className="btn-outline">
                <Icon name="print" className="h-4 w-4" /> Tax invoice
              </button>
              <Link to="/orders" className="btn-ghost">All orders</Link>
            </div>
          </div>
          <div className="mt-4 rounded-xl border border-line bg-white p-4">
            <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">What happens next</div>
            <ol className="mt-2 space-y-2">
              {[
                'Vendor confirms the order and pulls stock from the origin hub.',
                'Bokataa QC verifies the batch card and seals the parcel.',
                'Courier is assigned, a rider is attached and tracking goes live.',
              ].map((t, i) => (
                <li key={t} className="flex items-start gap-2 text-[11.5px] text-body">
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-mint text-[10px] font-bold text-forest">{i + 1}</span>
                  {t}
                </li>
              ))}
            </ol>
          </div>
        </div>
        <InvoiceModal orderId={placedOrder.id} open={invoiceOpen} onClose={() => setInvoiceOpen(false)} />
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="container-page py-12">
        <EmptyState
          title="Your cart is empty"
          body="Add an origin listing before checking out. Hunza oil, Multani pottery and Sialkot leather are a good start."
          action={<Link to="/shop" className="btn-primary btn-sm">Browse the market</Link>}
        />
      </div>
    );
  }

  if (checkoutBlocked) {
    return (
      <div className="container-page py-10">
        <div className="mx-auto max-w-xl overflow-hidden rounded-2xl border border-amber-200 bg-white shadow-card">
          <div className="border-b border-amber-100 bg-amber-50 px-5 py-4">
            <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-amber-800">
              <Icon name="globe" className="h-4 w-4" />
              {country.status === 'MAINTENANCE' ? 'Checkout paused' : 'Storefront not live yet'}
            </div>
            <h1 className="mt-1.5 font-display text-xl font-semibold tracking-tight text-ink">
              {country.name} is{' '}
              {country.status === 'MAINTENANCE' ? 'in maintenance' : 'still on the launch runway'}
            </h1>
          </div>
          <div className="px-5 py-5">
            <p className="text-sm leading-relaxed text-body">
              {country.status === 'MAINTENANCE'
                ? `We are upgrading fulfilment for ${country.name}. New orders and cart checkout are paused until the launch desk reopens the storefront. Your cart is saved.`
                : `${country.name} has not launched on Bokataa yet, so there is no ${country.currency} checkout to complete. Join the waitlist and we will open your account on launch day.`}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button onClick={() => setActiveCountry('PK')} className="btn-primary btn-sm">
                <Icon name="arrowLeft" className="h-3.5 w-3.5" /> Shop Pakistan store
              </button>
              <button onClick={() => openWaitlistCountry(country.code)} className="btn-outline btn-sm">
                <Icon name="bell" className="h-3.5 w-3.5" /> {country.name} waitlist
              </button>
              <Link to={`/country/${country.code}`} className="btn-ghost btn-sm">
                Country roadmap
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container-page py-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-display text-[30px] font-semibold leading-tight tracking-[-0.02em] text-ink">Secure checkout</h1>
          <p className="text-xs text-body">
            {items} items · {country.flag} {country.name} store · prices in {currency}
          </p>
        </div>
        <Link to="/shop" className="btn-ghost btn-sm">
          <Icon name="arrowLeft" className="h-3.5 w-3.5" /> Keep shopping
        </Link>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div>
          {/* Stepper: progress rail + four named stages */}
          <div className="mb-4 rounded-2xl border border-line bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
                Step {step + 1} of {STEPS.length}
              </span>
              <span className="text-[10.5px] font-semibold text-forest">{STEPS[step]}</span>
            </div>
            <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-line" role="progressbar" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={step + 1}>
              <div
                className="h-full rounded-full bg-forest transition-[width] duration-500 ease-out"
                style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
              />
            </div>
            <ol className="mt-3 grid grid-cols-4 gap-1">
              {STEPS.map((s, i) => (
                <li key={s}>
                  <button
                    onClick={() => i < step && setStep(i)}
                    disabled={i > step}
                    aria-current={i === step ? 'step' : undefined}
                    className={cn(
                      'flex w-full items-center gap-1.5 text-left text-[10.5px] font-semibold transition',
                      i === step ? 'text-ink' : i < step ? 'text-forest' : 'text-slate-400',
                    )}
                  >
                    <span
                      className={cn(
                        'grid h-5 w-5 shrink-0 place-items-center rounded-full text-[9.5px] font-bold',
                        i === step
                          ? 'bg-forest text-white'
                          : i < step
                            ? 'bg-mint text-forest ring-1 ring-forest/20'
                            : 'bg-canvas text-slate-400 ring-1 ring-line',
                      )}
                    >
                      {i < step ? '✓' : i + 1}
                    </span>
                    <span className="truncate">{s}</span>
                  </button>
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-xl border border-line bg-white p-5">
            {step === 0 && (
              <div>
                <h2 className="font-display text-base font-bold text-ink">Where should the parcel go?</h2>
                <p className="mt-0.5 text-[11px] text-slate-500">Pakistan city and district selectors drive the courier routing.</p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="label">Full name</label>
                    <input className="input" value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} />
                  </div>
                  <div>
                    <label className="label">Email</label>
                    <input className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                  </div>
                  <div>
                    <label className="label">Phone</label>
                    <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                  </div>
                  <div>
                    <label className="label">City</label>
                    <select
                      className="input"
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value, district: CITY_DISTRICTS[e.target.value][0] })}
                    >
                      {Object.keys(CITY_DISTRICTS).map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label">District</label>
                    <select className="input" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })}>
                      {CITY_DISTRICTS[form.city].map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="label">Street address</label>
                    <textarea
                      className="input min-h-[76px]"
                      placeholder="House / flat, street, block, landmark"
                      value={form.address}
                      onChange={(e) => setForm({ ...form, address: e.target.value })}
                    />
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-2 rounded-lg border border-line bg-alabaster px-3 py-2.5 text-[11px] text-body">
                  <Icon name="truck" className="h-4 w-4 text-forest" />
                  Rider will call {form.phone} before arrival. Origin hub routing starts from the vendor city.
                </div>
              </div>
            )}

            {step === 1 && (
              <div>
                <h2 className="font-display text-base font-bold text-ink">Choose a delivery tier</h2>
                <p className="mt-0.5 text-[11px] text-slate-500">Both tiers include origin sealing, batch card and live tracking.</p>
                <div className="mt-4 space-y-2.5">
                  {([
                    {
                      id: 'standard' as const,
                      title: 'Standard delivery',
                      time: '2–4 business days',
                      fee: subtotal - discount >= country.freeShippingThreshold ? 0 : country.shippingFlat,
                      note: `Free over ${formatMoney(country.freeShippingThreshold, currency)}`,
                      icon: 'box' as const,
                    },
                    {
                      id: 'express' as const,
                      title: 'Express next-day',
                      time: 'Next business day before 6 pm',
                      fee: country.expressFee,
                      note: 'Priority rider assignment · metro cities',
                      icon: 'truck' as const,
                    },
                  ]).map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setTier(t.id)}
                      className={cn(
                        'flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition',
                        tier === t.id ? 'border-forest bg-mint/40 ring-1 ring-forest/20' : 'border-line hover:border-emerald-200',
                      )}
                    >
                      <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-lg', tier === t.id ? 'bg-forest text-white' : 'bg-alabaster text-forest')}>
                        <Icon name={t.icon} className="h-4 w-4" />
                      </span>
                      <span className="flex-1">
                        <span className="flex items-center justify-between">
                          <span className="text-[12.5px] font-bold text-ink">{t.title}</span>
                          <span className="text-[12px] font-extrabold text-forest">{t.fee === 0 ? 'Free' : formatMoney(t.fee, currency)}</span>
                        </span>
                        <span className="block text-[11px] text-body">{t.time}</span>
                        <span className="block text-[10px] text-slate-500">{t.note}</span>
                      </span>
                    </button>
                  ))}
                </div>
                <div className="mt-3 rounded-lg border border-line bg-alabaster p-3 text-[10.5px] leading-relaxed text-body">
                  Express orders placed before 3 pm from Lahore, Karachi, Islamabad, Faisalabad and Peshawar are eligible for
                  next-day. Other hubs ship express after the first courier scan.
                </div>
              </div>
            )}

            {step === 2 && (
              <div>
                <h2 className="font-display text-base font-bold text-ink">How would you like to pay?</h2>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Bokataa never stores card numbers. Cash on delivery is live today; card and Raast go live once a payment
                  provider is connected and enabled by the marketplace team.
                </p>
                <div className="mt-4 space-y-2.5">
                  {([
                    { id: 'cod' as const, title: 'Cash on Delivery', body: 'Pay the rider when the parcel arrives.', icon: 'money' as const, enabled: true },
                    { id: 'card' as const, title: 'Debit / Credit card', body: 'Awaiting payment-provider integration.', icon: 'lock' as const, enabled: paymentProviders.card },
                    { id: 'raast' as const, title: 'Raast / Bank transfer', body: 'Awaiting payment-provider integration.', icon: 'building' as const, enabled: paymentProviders.raast },
                  ]).map((p) => (
                    <button
                      key={p.id}
                      disabled={!p.enabled}
                      onClick={() => p.enabled && setPayment(p.id)}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-xl border p-3.5 text-left transition',
                        payment === p.id ? 'border-forest bg-mint/40 ring-1 ring-forest/20' : 'border-line hover:border-emerald-200',
                        !p.enabled && 'cursor-not-allowed opacity-60 hover:border-line',
                      )}
                    >
                      <span className={cn('grid h-9 w-9 place-items-center rounded-lg', payment === p.id ? 'bg-forest text-white' : 'bg-alabaster text-forest')}>
                        <Icon name={p.icon} className="h-4 w-4" />
                      </span>
                      <span>
                        <span className="block text-[12.5px] font-bold text-ink">{p.title}</span>
                        <span className="block text-[11px] text-body">{p.body}</span>
                      </span>
                      {!p.enabled && (
                        <span className="ml-auto rounded-full bg-canvas px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.08em] text-slate-500 ring-1 ring-line">
                          Not enabled
                        </span>
                      )}
                      <span className={cn('grid h-4 w-4 place-items-center rounded-full border', p.enabled ? 'ml-auto' : '', payment === p.id ? 'border-forest bg-forest text-white' : 'border-slate-300')}>
                        {payment === p.id && <Icon name="check" className="h-2.5 w-2.5" />}
                      </span>
                    </button>
                  ))}
                </div>
                {payment !== 'cod' && !paymentProviders[payment] && (
                  <div className="mt-3 rounded-lg border border-line bg-alabaster p-3 text-[11px] text-body">
                    No card or Raast payments are taken yet. Choose cash on delivery — the order is recorded with a payment
                    status of <span className="font-semibold text-ink">awaiting provider</span> and nothing is charged.
                  </div>
                )}
              </div>
            )}

            {step === 3 && (
              <div>
                <h2 className="font-display text-base font-bold text-ink">Review & place</h2>
                <div className="mt-3 space-y-2 text-[11.5px]">
                  <div className="rounded-lg border border-line bg-alabaster p-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-ink">Ship to</span>
                      <button onClick={() => setStep(0)} className="text-[10px] font-semibold text-forest hover:underline">Edit</button>
                    </div>
                    <div className="mt-1 text-body">
                      {form.customerName} · {form.phone}
                      <br />
                      {form.address}, {form.city}, {form.district}
                      <br />
                      {form.email}
                    </div>
                  </div>
                  <div className="rounded-lg border border-line bg-alabaster p-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-ink">Delivery & payment</span>
                      <button onClick={() => setStep(1)} className="text-[10px] font-semibold text-forest hover:underline">Edit</button>
                    </div>
                    <div className="mt-1 text-body">
                      {tier === 'express' ? 'Express next-day' : 'Standard 2–4 days'} ·{' '}
                      {payment === 'cod' ? 'Cash on Delivery' : payment === 'card' ? 'Card' : 'Raast / bank transfer'}
                    </div>
                  </div>
                </div>
                <ul className="mt-3 divide-y divide-line rounded-lg border border-line">
                  {lines.map(({ product, qty }) => (
                    <li key={product.id} className="flex items-center gap-3 p-2.5">
                      <span className="h-10 w-10 overflow-hidden rounded border border-line">
                        <ProductImage product={product} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[11.5px] font-semibold text-ink">{product.title}</span>
                        <span className="block text-[10px] text-slate-500">{product.region} · qty {qty}</span>
                      </span>
                      <span className="text-[11.5px] font-bold text-ink">{formatMoney(lineTotal(product.price, qty), currency)}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-[10px] leading-relaxed text-slate-500">
                  Placing the order decrements stock, generates a tracking ID, writes the confirmation email to the outbox and
                  notifies the vendor desk. Everything is stored in your browser.
                </p>
              </div>
            )}

            {error && (
              <div className="mt-3 flex items-center gap-2 rounded-lg bg-rose-50 px-3 py-2 text-[11px] font-semibold text-rose-700">
                <Icon name="alert" className="h-4 w-4" /> {error}
              </div>
            )}

            <div className="mt-5 flex items-center justify-between gap-2">
              <button onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0} className="btn-outline">
                <Icon name="arrowLeft" className="h-4 w-4" /> Back
              </button>
              {step < STEPS.length - 1 ? (
                <button onClick={next} className="btn-primary">
                  Continue <Icon name="arrowRight" className="h-4 w-4" />
                </button>
              ) : (
                <button onClick={submit} className="btn-primary">
                  <Icon name="lock" className="h-4 w-4" /> Place order · {formatMoney(total, currency)}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Summary */}
        <aside className="space-y-3 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-xl border border-line bg-white p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wide text-ink">Order summary</span>
              <span className="text-[10px] text-slate-500">{items} items</span>
            </div>
            <ul className="mt-3 space-y-2">
              {lines.map(({ product, qty }) => (
                <li key={product.id} className="flex items-start gap-2">
                  <span className="h-9 w-9 shrink-0 overflow-hidden rounded border border-line">
                    <ProductImage product={product} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[11px] font-semibold text-ink">{product.title}</span>
                    <span className="block text-[9.5px] text-slate-500">Qty {qty} · {product.region}</span>
                  </span>
                  <span className="text-[11px] font-semibold text-ink">{formatMoney(lineTotal(product.price, qty), currency)}</span>
                </li>
              ))}
            </ul>

            <div className="mt-3 border-t border-line pt-3">
              {appliedPromo ? (
                <div className="flex items-center justify-between rounded-lg bg-mint px-2.5 py-2 text-[11px]">
                  <span className="font-bold text-forest">{appliedPromo} · {promo?.percent}% off</span>
                  <button onClick={() => setAppliedPromo(null)} className="text-[10px] font-semibold text-rose-600 hover:underline">
                    Remove
                  </button>
                </div>
              ) : (
                <div>
                  <div className="flex gap-1.5">
                    <input
                      className="input py-1.5 text-xs"
                      placeholder="Promo code"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                    />
                    <button onClick={applyPromo} className="btn-outline btn-sm shrink-0">Apply</button>
                  </div>
                  {promoError ? (
                    <p className="mt-1 text-[10px] font-semibold text-rose-600">{promoError}</p>
                  ) : (
                    <p className="mt-1 text-[10px] text-slate-500">Try BOKATAAPK20 · 20% over {formatMoney(3500, currency)}</p>
                  )}
                </div>
              )}
            </div>

            <div className="mt-3 space-y-1.5 border-t border-line pt-3 text-[11.5px]">
              <div className="flex justify-between"><span className="text-body">Subtotal</span><span className="font-semibold text-ink">{formatMoney(subtotal + packSavings, currency)}</span></div>
              {packSavings > 0 && <div className="flex justify-between text-forest"><span>Origin pack saving</span><span className="font-semibold">− {formatMoney(packSavings, currency)}</span></div>}
              {discount > 0 && <div className="flex justify-between text-forest"><span>Promo discount</span><span className="font-semibold">− {formatMoney(discount, currency)}</span></div>}
              <div className="flex justify-between"><span className="text-body">Shipping ({tier})</span><span className="font-semibold text-ink">{shipping === 0 ? 'Free' : formatMoney(shipping, currency)}</span></div>
              <div className="flex justify-between"><span className="text-body">Tax / VAT ({country.taxRate}%)</span><span className="font-semibold text-ink">{formatMoney(tax, currency)}</span></div>
              <div className="flex justify-between border-t border-line pt-2 text-sm font-extrabold text-ink">
                <span>Total</span>
                <span>{formatMoney(total, currency)}</span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-emerald-100 bg-mint/40 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-forest">
              <Icon name="shield" className="h-4 w-4" /> Origin Guarantee
            </div>
            <p className="mt-1 text-[10.5px] leading-relaxed text-body">
              Batch cards travel with the parcel. If origin or quality does not match, you are refunded and the vendor is audited.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
