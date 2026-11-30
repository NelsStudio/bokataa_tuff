import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../store/store';
import { cn, formatMoney } from '../lib/format';
import { Icon } from '../components/Icon';
import { CountryFlag } from '../components/CountryFlag';
import { Breadcrumbs } from '../components/ui';

const CERT_OPTIONS = [
  'Origin authenticity proof',
  'Business registration / NTN',
  'Hygiene or food-safety certificate',
  'Lab / purity test report',
  'Handloom or craft guild mark',
  'Fair-trade / artisan payout record',
];

const WIZARD_STEPS = [
  { title: 'Account', sub: 'Login credentials' },
  { title: 'Origin', sub: 'Brand & sourcing hub' },
  { title: 'Compliance', sub: 'Tax, proof & payouts' },
  { title: 'Review', sub: 'Submit for KYC' },
];

const TIERS = [
  { name: 'Launch', rate: 8, note: 'First 6 months · under 100 orders / month' },
  { name: 'Growth', rate: 11, note: '100–1,000 orders / month' },
  { name: 'Scale', rate: 14, note: '1,000+ orders / month · dedicated manager' },
];

const FAQS = [
  {
    q: 'What does “origin-first” actually mean for my brand?',
    a: 'Shoppers arrive searching for a place — Hunza apricots, Multan blue pottery, Sindh ajrak. Bokataa routes those searches to the verified maker behind the origin, so a small workshop can win a category without outspending a national label.',
  },
  {
    q: 'How long does origin KYC take?',
    a: 'Most dossiers are reviewed within two business days. We verify the origin story, business registration, payout ownership and at least one authenticity document before a storefront can be published.',
  },
  {
    q: 'When do I get paid?',
    a: 'Payouts settle weekly to your registered IBAN, with a live payout ledger in the Vendor Command Portal. Commission, courier charges and any refunds are itemised per order before settlement.',
  },
  {
    q: 'Do you handle delivery and returns?',
    a: 'Yes. Bokataa books the courier, prints the origin-passport label and runs the 7-day returns flow. You pack the parcel; we handle the last mile and the customer conversation.',
  },
  {
    q: 'Can I sell into Saudi Arabia?',
    a: 'Saudi Arabia opens in Q1 2027. Pakistani vendors who complete KYC before launch get priority placement in the Saudi storefront, with the same listings, pricing and payout account.',
  },
  {
    q: 'What does it cost to list?',
    a: 'Listing is free. You pay commission only on delivered orders, starting at 8% for launch vendors and settling at 11–14% as volume grows. There are no subscription fees or per-listing charges.',
  },
];

export function Sell() {
  const countries = useStore((s) => s.countries);
  const products = useStore((s) => s.products);
  const vendors = useStore((s) => s.vendors);
  const orders = useStore((s) => s.orders);
  const accounts = useStore((s) => s.accounts);
  const sessionUserId = useStore((s) => s.sessionUserId);
  const signUp = useStore((s) => s.signUp);
  const linkVendorToAccount = useStore((s) => s.linkVendorToAccount);
  const submit = useStore((s) => s.submitVendorApplication);
  const currency = useStore((s) => s.currency);
  const emails = useStore((s) => s.emails);
  const notify = useStore((s) => s.notify);

  const sessionAccount = accounts.find((a) => a.id === sessionUserId);

  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [ordersPerMonth, setOrdersPerMonth] = useState(140);
  const [averageOrder, setAverageOrder] = useState(4500);
  const [tier, setTier] = useState(0);

  const [step, setStep] = useState(0);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ vendorId: string | null; waitlisted: boolean } | null>(null);
  const [form, setForm] = useState({
    name: sessionAccount?.name ?? '',
    email: sessionAccount?.email ?? '',
    password: '',
    confirm: '',
    brand: '',
    phone: '',
    story: '',
    country: 'PK',
    region: countries.find((c) => c.code === 'PK')?.regions[0] ?? 'Punjab',
    city: '',
    ntn: '',
    iban: '',
    certs: ['Origin authenticity proof'] as string[],
    terms: false,
  });

  const metrics = useMemo(() => {
    const liveSkus = products.filter((p) => p.published).length;
    const activeVendors = vendors.filter((v) => v.status === 'ACTIVE').length;
    const origins = new Set(products.filter((p) => p.published).map((p) => p.region)).size;
    const gmv = orders.filter((o) => o.status !== 'CANCELLED').reduce((sum, o) => sum + o.total, 0);
    return { liveSkus, activeVendors, origins, gmv };
  }, [products, vendors, orders]);

  const estimate = useMemo(() => {
    const gross = ordersPerMonth * averageOrder;
    const commission = Math.round((gross * TIERS[tier].rate) / 100);
    const logistics = ordersPerMonth * 130;
    const processing = Math.round(gross * 0.025);
    const net = Math.max(0, gross - commission - logistics - processing);
    return { gross, commission, logistics, processing, net, yearly: net * 12 };
  }, [ordersPerMonth, averageOrder, tier]);

  const country = countries.find((c) => c.code === form.country) ?? countries[0];
  const live = country.status === 'LIVE';
  const vendor = result?.vendorId ? vendors.find((v) => v.id === result.vendorId) : undefined;
  const welcomeEmail = vendor ? emails.find((e) => e.to === vendor.email) : undefined;

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function fail(message: string) {
    setError(message);
    return false;
  }

  function validate(target = step): boolean {
    setError('');
    if (target === 0 && !sessionAccount) {
      if (form.name.trim().length < 2) return fail('Enter your full name.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return fail('Enter a valid email — KYC decisions are sent there.');
      if (accounts.some((a) => a.email.toLowerCase() === form.email.trim().toLowerCase()))
        return fail('An account with that email already exists. Sign in first, or use another email.');
      if (form.password.length < 8) return fail('Choose a password of at least 8 characters.');
      if (form.password !== form.confirm) return fail('Passwords do not match.');
    }
    if (target === 1) {
      if (form.brand.trim().length < 2) return fail('Storefront name is required.');
      if (form.phone.replace(/\D/g, '').length < 10) return fail('Enter a reachable phone number.');
      if (!form.city.trim()) return fail('City / sourcing hub is required.');
      if (form.story.trim().length < 30) return fail('Tell us at least 30 characters about your farm, workshop or sourcing model.');
    }
    if (target === 2 && live) {
      if (form.ntn.trim().length < 5) return fail('Business registration / NTN is required for live countries.');
      if (form.iban.replace(/\s/g, '').length < 16) return fail('Enter a valid IBAN so payouts can be routed.');
      if (!form.certs.includes('Origin authenticity proof')) return fail('Origin authenticity proof must be selected.');
    }
    if (target === 3 && !form.terms) return fail('Accept the seller agreement to submit your dossier.');
    return true;
  }

  function next() {
    if (validate()) setStep((s) => Math.min(3, s + 1));
  }

  function submitApplication() {
    if (!validate(3)) return;
    if (!sessionAccount && !validate(0)) {
      setStep(0);
      return;
    }
    const res = submit({
      brand: form.brand.trim(),
      ownerName: (sessionAccount?.name ?? form.name).trim(),
      email: (sessionAccount?.email ?? form.email).trim(),
      phone: form.phone.trim(),
      country: form.country,
      region: form.region,
      city: form.city.trim(),
      ntn: form.ntn.trim() || 'Pending submission',
      iban: form.iban.replace(/\s/g, '') || 'Pending submission',
      certifications: form.certs,
      story: form.story.trim(),
    });

    if (sessionAccount) {
      if (res.vendorId) linkVendorToAccount(res.vendorId);
    } else {
      const account = signUp({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        role: res.vendorId ? 'vendor' : 'customer',
        vendorId: res.vendorId ?? undefined,
      });
      if (!account.ok) {
        setError(account.message);
        return;
      }
    }

    setResult(res);
    notify(res.waitlisted ? 'Early vendor registration received' : 'Seller account created — dossier in KYC review');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  if (result) {
    return (
      <div className="container-page py-8">
        <div className="mx-auto max-w-2xl">
          <div className="rounded-2xl border border-line bg-white p-6">
            <div
              className={cn(
                'mx-auto grid h-14 w-14 place-items-center rounded-full',
                result.waitlisted ? 'bg-amber-100 text-amber-700' : 'bg-mint text-forest',
              )}
            >
              <Icon name={result.waitlisted ? 'clock' : 'check'} className="h-7 w-7" />
            </div>
            <h1 className="mt-3 text-center font-display text-2xl font-extrabold text-ink">
              {result.waitlisted ? `${country.name} early vendor registration received` : 'Seller account created'}
            </h1>
            <p className="mt-1.5 text-center text-sm leading-relaxed text-body">
              {result.waitlisted
                ? 'Your country is not live yet, so this is an expansion lead. Your login is ready, and the governance team will contact you before the launch switch is enabled.'
                : 'Your dossier is in the vendor governance queue. You can sign in to the Vendor Command Portal now — listings stay hidden until an admin approves your origin KYC.'}
            </p>

            <div className="mt-5 rounded-xl border border-line bg-alabaster p-4">
              {[
                ['Application reference', result.vendorId ?? `WL-${country.code}`],
                ['Storefront', vendor?.brand ?? form.brand],
                ['Sign-in email', sessionAccount?.email ?? form.email],
                ['Status', result.waitlisted ? 'WAITLIST' : 'PENDING_KYC'],
                ['Confirmation email', welcomeEmail?.subject ?? 'Queued in outbox'],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-3 border-b border-line/70 py-1.5 text-[11.5px] last:border-0">
                  <span className="text-slate-500">{label}</span>
                  <span className="truncate text-right font-semibold text-ink">{value}</span>
                </div>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {!result.waitlisted && (
                <Link to="/vendor" className="btn-primary">
                  <Icon name="store" className="h-4 w-4" /> Open Vendor Command Portal
                </Link>
              )}
              <Link to="/shop" className="btn-outline">
                Back to the marketplace
              </Link>
            </div>

            <ol className="mt-5 space-y-2 rounded-xl border border-line p-4 text-[11.5px] leading-relaxed text-body">
              {[
                'A formatted confirmation email is in your Bokataa outbox.',
                'Governance checks NTN, origin proof and payout ownership.',
                'Admin sets your commission tier and approves — the storefront unlocks instantly.',
                'You publish listings, or draft origin stories with the AI Listing Generator.',
              ].map((line, i) => (
                <li key={line} className="flex gap-2">
                  <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-mint text-[9px] font-bold text-forest">
                    {i + 1}
                  </span>
                  {line}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* ---------------------------------------------------------------- hero */}
      <section className="relative overflow-hidden border-b border-line bg-forest text-white">
        <div className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-emerald-400/15 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-cream/10 blur-2xl" />
        <div className="container-page relative py-8 sm:py-10">
          <div className="[&_a]:text-emerald-100/70 [&_a:hover]:text-white [&_span]:text-emerald-100/60">
            <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Sell on Bokataa' }]} />
          </div>
          <div className="mt-4 grid gap-7 lg:grid-cols-[1.25fr_0.75fr] lg:items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-50">
                <Icon name="store" className="h-3 w-3" /> Bokataa Seller Central
              </span>
              <h1 className="mt-3 max-w-2xl font-display text-[30px] font-extrabold leading-[1.06] tracking-[-0.02em] sm:text-[40px]">
                Bring your region&apos;s craft to the world — without fighting brand monopolies.
              </h1>
              <p className="mt-3 max-w-xl text-[13.5px] leading-relaxed text-emerald-50/80">
                Bokataa sells the place, not the logo. Shoppers search for Hunza, Multan, Swat and Sindh — and we route
                that demand straight to verified makers with a documented origin.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-2">
                <a
                  href="#apply"
                  className="press inline-flex h-10 items-center gap-1.5 rounded-md bg-cream px-4 text-[13px] font-bold text-forest transition hover:bg-white"
                >
                  Start selling <Icon name="arrowRight" className="h-4 w-4" />
                </a>
                <Link
                  to="/login?next=%2Fvendor"
                  className="press inline-flex h-10 items-center gap-1.5 rounded-md border border-white/25 px-3.5 text-[12.5px] font-semibold text-white transition hover:bg-white/10"
                >
                  <Icon name="lock" className="h-3.5 w-3.5" /> Vendor sign in
                </Link>
                <span className="text-[11px] text-emerald-50/60">No listing fees · commission from 8%</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {[
                { label: 'Live origin SKUs', value: String(metrics.liveSkus) },
                { label: 'Verified vendors', value: String(metrics.activeVendors) },
                { label: 'Regions selling', value: String(metrics.origins) },
                { label: 'Marketplace GMV', value: formatMoney(metrics.gmv, currency) },
              ].map((m) => (
                <div key={m.label} className="rounded-xl border border-white/12 bg-white/[0.06] px-3 py-3">
                  <div className="font-display text-xl font-extrabold tracking-tight">{m.value}</div>
                  <div className="mt-0.5 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-emerald-50/60">
                    {m.label}
                  </div>
                </div>
              ))}
              <div className="col-span-2 flex items-center gap-2 rounded-xl border border-amber-300/30 bg-amber-400/10 px-3 py-2.5">
                <CountryFlag code="SA" className="h-4 w-6" />
                <div className="text-[11px] leading-snug text-amber-50">
                  <b>Saudi Arabia opens Q1 2027.</b> Early Pakistani vendors get priority placement.
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* --------------------------------------------------------- how it works */}
      <section className="container-page py-10">
        <div className="max-w-2xl">
          <div className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-jade">How it works</div>
          <h2 className="mt-1 font-display text-[24px] font-extrabold tracking-tight text-ink sm:text-[28px]">
            Three steps from origin to first payout.
          </h2>
        </div>
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          {[
            {
              title: 'Apply & verify origin KYC',
              body: 'Create your seller login, tell us where you make or grow, and upload proof of origin, registration and payout ownership.',
              icon: 'shield' as const,
            },
            {
              title: 'List authentic regional SKUs',
              body: 'Publish listings with batch, harvest and workshop details. Shoppers find you by the place they trust, not by ad spend.',
              icon: 'box' as const,
            },
            {
              title: 'Fulfil & get fast payouts',
              body: 'We book the courier and run returns. Delivered orders settle weekly to your IBAN with a live payout ledger.',
              icon: 'money' as const,
            },
          ].map((s, i) => (
            <div key={s.title} className="rounded-xl border border-line bg-white p-4">
              <div className="flex items-center justify-between">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-mint text-forest">
                  <Icon name={s.icon} className="h-5 w-5" />
                </span>
                <span className="font-display text-3xl font-extrabold text-line">0{i + 1}</span>
              </div>
              <h3 className="mt-3 font-display text-[15px] font-bold text-ink">{s.title}</h3>
              <p className="mt-1 text-[12px] leading-relaxed text-body">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------------------- features */}
      <section className="border-y border-line bg-alabaster/70 py-10">
        <div className="container-page">
          <div className="max-w-2xl">
            <div className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-jade">Why sell on Bokataa</div>
            <h2 className="mt-1 font-display text-[24px] font-extrabold tracking-tight text-ink sm:text-[28px]">
              A marketplace built to protect the maker.
            </h2>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                title: 'Origin Traceability Passport',
                body: 'Every parcel carries a batch passport: region, workshop, harvest and verification date.',
                icon: 'shield' as const,
              },
              {
                title: 'Transparent commission',
                body: `8% at launch, ${TIERS[1].rate}% as you grow, ${TIERS[2].rate}% at scale. No listing or subscription fees.`,
                icon: 'chart' as const,
              },
              {
                title: 'Express logistics support',
                body: 'Courier booking, pickup windows and exception handling are on us, including COD reconciliation.',
                icon: 'truck' as const,
              },
              {
                title: 'Cross-border in Q1 2027',
                body: 'Saudi Arabia launches next. Early Pakistani vendors get priority placement in the Saudi storefront.',
                icon: 'globe' as const,
              },
            ].map((f) => (
              <div key={f.title} className="rounded-xl border border-line bg-white p-4">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-mint text-forest">
                  <Icon name={f.icon} className="h-5 w-5" />
                </span>
                <h3 className="mt-2.5 text-[13px] font-bold text-ink">{f.title}</h3>
                <p className="mt-1 text-[11.5px] leading-relaxed text-body">{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ estimator */}
      <section className="container-page py-10">
        <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
          <div>
            <div className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-jade">Earnings estimator</div>
            <h2 className="mt-1 font-display text-[24px] font-extrabold tracking-tight text-ink sm:text-[28px]">
              See what a month of origin orders pays out.
            </h2>
            <p className="mt-1.5 max-w-md text-[12.5px] leading-relaxed text-body">
              Move the sliders for expected orders and average order value. Figures are in PKR and exclude tax; courier is
              estimated at {formatMoney(130, currency)} per delivered parcel.
            </p>

            <div className="mt-4 space-y-4 rounded-xl border border-line bg-white p-4">
              <div>
                <div className="flex items-center justify-between text-[11.5px] font-semibold text-ink">
                  <span>Orders per month</span>
                  <span className="font-mono tabular-nums text-forest">{ordersPerMonth}</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={800}
                  step={10}
                  value={ordersPerMonth}
                  onChange={(e) => setOrdersPerMonth(Number(e.target.value))}
                  className="mt-2 w-full accent-forest"
                  aria-label="Expected orders per month"
                />
              </div>
              <div>
                <div className="flex items-center justify-between text-[11.5px] font-semibold text-ink">
                  <span>Average order value</span>
                  <span className="font-mono tabular-nums text-forest">{formatMoney(averageOrder, currency)}</span>
                </div>
                <input
                  type="range"
                  min={1000}
                  max={20000}
                  step={500}
                  value={averageOrder}
                  onChange={(e) => setAverageOrder(Number(e.target.value))}
                  className="mt-2 w-full accent-forest"
                  aria-label="Average order value in PKR"
                />
              </div>
              <div>
                <div className="text-[11.5px] font-semibold text-ink">Commission tier</div>
                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                  {TIERS.map((t, i) => (
                    <button
                      key={t.name}
                      type="button"
                      onClick={() => setTier(i)}
                      className={cn(
                        'rounded-lg border px-2 py-1.5 text-left transition',
                        tier === i ? 'border-forest bg-mint text-forest' : 'border-line text-body hover:border-forest/30',
                      )}
                    >
                      <span className="block text-[11px] font-bold">{t.name}</span>
                      <span className="block text-[10px] opacity-80">{t.rate}% commission</span>
                    </button>
                  ))}
                </div>
                <p className="mt-1 text-[10px] text-slate-500">{TIERS[tier].note}</p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-line bg-forest p-5 text-white">
            <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-jade">Estimated net payout</div>
            <div className="mt-1 font-display text-[32px] font-extrabold leading-none tracking-tight">
              {formatMoney(estimate.net, currency)}
              <span className="ml-1 text-[12px] font-semibold text-emerald-50/60">/ month</span>
            </div>
            <div className="mt-1 text-[11px] text-emerald-50/70">
              ≈ {formatMoney(estimate.yearly, currency)} a year after commission and courier
            </div>

            <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-jade transition-all"
                style={{ width: `${Math.round((estimate.net / Math.max(estimate.gross, 1)) * 100)}%` }}
              />
            </div>

            <dl className="mt-4 space-y-1.5 text-[11.5px]">
              {[
                ['Gross sales', formatMoney(estimate.gross, currency), 'text-white'],
                [`Commission (${TIERS[tier].rate}%)`, `− ${formatMoney(estimate.commission, currency)}`, 'text-emerald-50/70'],
                ['Courier & fulfilment', `− ${formatMoney(estimate.logistics, currency)}`, 'text-emerald-50/70'],
                ['Payment processing (2.5%)', `− ${formatMoney(estimate.processing, currency)}`, 'text-emerald-50/70'],
              ].map(([label, value, tone]) => (
                <div key={label} className="flex items-center justify-between border-b border-white/10 pb-1.5">
                  <dt className="text-emerald-50/60">{label}</dt>
                  <dd className={cn('font-mono tabular-nums', tone)}>{value}</dd>
                </div>
              ))}
            </dl>

            <p className="mt-3 text-[10px] leading-relaxed text-emerald-50/50">
              Illustrative estimate from your inputs — not a guarantee. Commission, courier and processing are itemised per
              order in the Vendor Command Portal before payout.
            </p>
            <a
              href="#apply"
              className="press mt-4 inline-flex h-9 items-center gap-1.5 rounded-md bg-cream px-3.5 text-[12.5px] font-bold text-forest transition hover:bg-white"
            >
              Apply with these numbers <Icon name="arrowRight" className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ faq */}
      <section className="border-y border-line bg-alabaster/70 py-10">
        <div className="container-page grid gap-5 lg:grid-cols-[0.7fr_1.3fr]">
          <div>
            <div className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-jade">Vendor FAQ</div>
            <h2 className="mt-1 font-display text-[24px] font-extrabold tracking-tight text-ink sm:text-[28px]">
              Questions sellers ask before applying.
            </h2>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-body">
              Still unsure? The onboarding team answers origin, compliance and payout questions at{' '}
              <a href="mailto:sellers@bokataa.com" className="font-semibold text-forest hover:underline">
                sellers@bokataa.com
              </a>
              .
            </p>
          </div>
          <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">
            {FAQS.map((faq, i) => (
              <div key={faq.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  aria-expanded={openFaq === i}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left text-[12.5px] font-semibold text-ink hover:bg-canvas"
                >
                  {faq.q}
                  <Icon
                    name="chevronDown"
                    className={cn('ml-auto h-4 w-4 shrink-0 text-slate-400 transition', openFaq === i && 'rotate-180')}
                  />
                </button>
                {openFaq === i && (
                  <p className="px-4 pb-3.5 text-[11.5px] leading-relaxed text-body animate-fade-in">{faq.a}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* --------------------------------------------------------------- wizard */}
      <section id="apply" className="container-page scroll-mt-24 py-10">
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_330px]">
          <div className="min-w-0">
            <div className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-jade">Seller application</div>
            <h2 className="mt-1 font-display text-[24px] font-extrabold tracking-tight text-ink sm:text-[28px]">
              Create your seller login and submit origin KYC.
            </h2>
            <p className="mt-1.5 max-w-2xl text-[12.5px] leading-relaxed text-body">
              One flow: account credentials, sourcing origin, compliance documents, then review. Nothing appears on the
              marketplace until governance approves the dossier.
            </p>

            <div className="mt-4 flex items-center gap-1 overflow-x-auto scrollbar-none">
              {WIZARD_STEPS.map((s, i) => (
                <div key={s.title} className="flex shrink-0 items-center gap-1">
                  <div
                    className={cn(
                      'flex items-center gap-2 rounded-lg border px-2.5 py-1.5',
                      i === step
                        ? 'border-forest bg-forest text-white'
                        : i < step
                          ? 'border-emerald-200 bg-mint text-forest'
                          : 'border-line bg-white text-slate-400',
                    )}
                  >
                    <span
                      className={cn(
                        'grid h-5 w-5 place-items-center rounded-full text-[10px] font-bold',
                        i === step ? 'bg-white/20' : i < step ? 'bg-white' : 'bg-slate-100',
                      )}
                    >
                      {i < step ? '✓' : i + 1}
                    </span>
                    <span>
                      <span className="block text-[11px] font-bold leading-none">{s.title}</span>
                      <span className="block text-[9px] opacity-80">{s.sub}</span>
                    </span>
                  </div>
                  {i < WIZARD_STEPS.length - 1 && <span className={cn('h-px w-4', i < step ? 'bg-jade' : 'bg-line')} />}
                </div>
              ))}
            </div>

            <div className="mt-3 rounded-xl border border-line bg-white p-5">
              {step === 0 && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <h3 className="font-display text-base font-bold text-ink">Seller login</h3>
                    <p className="text-[11px] text-slate-500">
                      {sessionAccount
                        ? `You are signed in as ${sessionAccount.name}. This application will be attached to that account.`
                        : 'These credentials sign you in to the Vendor Command Portal.'}
                    </p>
                  </div>

                  {sessionAccount ? (
                    <div className="sm:col-span-2 flex items-center justify-between gap-3 rounded-lg border border-forest/15 bg-mint/50 px-3 py-2.5">
                      <div className="min-w-0">
                        <div className="truncate text-[12px] font-bold text-ink">{sessionAccount.name}</div>
                        <div className="truncate text-[10.5px] text-body">
                          {sessionAccount.email} · {sessionAccount.role}
                        </div>
                      </div>
                      <Link to="/account" className="btn-outline btn-sm shrink-0">
                        Account
                      </Link>
                    </div>
                  ) : (
                    <>
                      <div>
                        <label className="label">Owner / founder</label>
                        <input
                          className="input"
                          placeholder="Full legal name"
                          value={form.name}
                          onChange={(e) => set('name', e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="label">Business email</label>
                        <input
                          className="input"
                          type="email"
                          placeholder="you@yourbrand.pk"
                          value={form.email}
                          onChange={(e) => set('email', e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="label">Password</label>
                        <input
                          className="input"
                          type="password"
                          placeholder="At least 8 characters"
                          value={form.password}
                          onChange={(e) => set('password', e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="label">Confirm password</label>
                        <input
                          className="input"
                          type="password"
                          placeholder="Repeat password"
                          value={form.confirm}
                          onChange={(e) => set('confirm', e.target.value)}
                        />
                      </div>
                      <p className="sm:col-span-2 text-[10px] text-slate-500">
                        Already registered?{' '}
                        <Link to="/login" className="font-semibold text-forest hover:underline">
                          Sign in
                        </Link>{' '}
                        and the wizard will attach to your account.
                      </p>
                    </>
                  )}
                </div>
              )}

              {step === 1 && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <h3 className="font-display text-base font-bold text-ink">Storefront & origin</h3>
                    <p className="text-[11px] text-slate-500">Live countries create a KYC application; rollout countries create an early vendor lead.</p>
                  </div>
                  <div>
                    <label className="label">Storefront / brand name</label>
                    <input
                      className="input"
                      placeholder="e.g. Bahawalpur Weaves"
                      value={form.brand}
                      onChange={(e) => set('brand', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="label">Phone / WhatsApp</label>
                    <input
                      className="input"
                      placeholder="+92 3xx xxxx xxx"
                      value={form.phone}
                      onChange={(e) => set('phone', e.target.value)}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="label">Origin country</label>
                    <div className="grid gap-2 sm:grid-cols-3">
                      {countries.slice(0, 6).map((c) => (
                        <button
                          key={c.code}
                          type="button"
                          onClick={() => {
                            set('country', c.code);
                            set('region', c.regions[0] ?? '');
                          }}
                          className={cn(
                            'flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left transition',
                            form.country === c.code
                              ? 'border-forest bg-mint/50 ring-1 ring-forest/20'
                              : 'border-line hover:border-emerald-200',
                          )}
                        >
                          <CountryFlag code={c.code} />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[11px] font-bold text-ink">{c.name}</span>
                            <span className="block text-[9px] text-slate-500">{c.status === 'LIVE' ? 'Live — apply now' : 'Waitlist'}</span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="label">Region / province</label>
                    <select className="input" value={form.region} onChange={(e) => set('region', e.target.value)}>
                      {country.regions.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label">City / sourcing hub</label>
                    <input
                      className="input"
                      placeholder="e.g. Bahawalpur"
                      value={form.city}
                      onChange={(e) => set('city', e.target.value)}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="label">Origin story</label>
                    <textarea
                      className="input min-h-[96px]"
                      placeholder="Where do you work, who works with you, and what makes the origin specific? Mention the village, the method, the season."
                      value={form.story}
                      onChange={(e) => set('story', e.target.value)}
                    />
                    <div className="mt-1 text-[10px] text-slate-500">{form.story.length} characters · minimum 30</div>
                  </div>
                  {!live && (
                    <div className="sm:col-span-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-[11px] leading-relaxed text-amber-800">
                      <b>{country.name} is not live yet.</b> Your submission is stored as an expansion lead with a welcome
                      email. Your login is created now; tax documents are requested after the country launches.
                    </div>
                  )}
                </div>
              )}

              {step === 2 && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <h3 className="font-display text-base font-bold text-ink">Compliance & payout setup</h3>
                    <p className="text-[11px] text-slate-500">Documents are reviewed by governance before any storefront is unlocked.</p>
                  </div>
                  {live ? (
                    <>
                      <div>
                        <label className="label">Business registration / NTN</label>
                        <input
                          className="input"
                          placeholder="NTN 1234567-8"
                          value={form.ntn}
                          onChange={(e) => set('ntn', e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="label">Bank IBAN (payout account)</label>
                        <input
                          className="input font-mono"
                          placeholder="PK00XXXX0000000000000000"
                          value={form.iban}
                          onChange={(e) => set('iban', e.target.value)}
                        />
                      </div>
                    </>
                  ) : (
                    <div className="sm:col-span-2 rounded-lg border border-line bg-alabaster p-3 text-[11px] text-body">
                      Tax and payout details are requested after the {country.name} launch switch is enabled. Your early lead
                      only needs identity and origin for now.
                    </div>
                  )}
                  <div className="sm:col-span-2">
                    <label className="label">Certifications & proof</label>
                    <div className="grid gap-1.5 sm:grid-cols-2">
                      {CERT_OPTIONS.map((c) => {
                        const checked = form.certs.includes(c);
                        return (
                          <button
                            key={c}
                            type="button"
                            onClick={() => set('certs', checked ? form.certs.filter((x) => x !== c) : [...form.certs, c])}
                            className={cn(
                              'flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-[11px] transition',
                              checked ? 'border-forest bg-mint/50 font-semibold text-forest' : 'border-line text-body hover:border-emerald-200',
                            )}
                          >
                            <span
                              className={cn(
                                'grid h-4 w-4 place-items-center rounded border',
                                checked ? 'border-forest bg-forest text-white' : 'border-slate-300',
                              )}
                            >
                              {checked && <Icon name="check" className="h-2.5 w-2.5" />}
                            </span>
                            {c}
                          </button>
                        );
                      })}
                    </div>
                    <p className="mt-1.5 text-[10px] text-slate-500">
                      Origin authenticity proof is mandatory for live countries. Other documents can follow during review.
                    </p>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div>
                  <h3 className="font-display text-base font-bold text-ink">Review your dossier</h3>
                  <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                    {[
                      ['Seller login', sessionAccount ? sessionAccount.email : form.email || '—'],
                      ['Owner', sessionAccount?.name ?? form.name ?? '—'],
                      ['Storefront', form.brand || '—'],
                      ['Phone', form.phone || '—'],
                      ['Country', `${country.flag} ${country.name}`],
                      ['Sourcing hub', `${form.city || '—'}, ${form.region}`],
                      ['NTN', live ? form.ntn || '—' : 'At launch'],
                      ['Payout IBAN', live ? form.iban || '—' : 'At launch'],
                    ].map(([k, v]) => (
                      <div key={k} className="rounded-lg border border-line bg-alabaster/60 px-3 py-2">
                        <div className="text-[9px] font-bold uppercase tracking-wider text-slate-500">{k}</div>
                        <div className="truncate text-[11.5px] font-semibold text-ink">{v}</div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 rounded-lg border border-line bg-white p-3">
                    <div className="text-[9px] font-bold uppercase tracking-wider text-slate-500">Certifications</div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {form.certs.length ? (
                        form.certs.map((c) => (
                          <span key={c} className="badge">
                            {c}
                          </span>
                        ))
                      ) : (
                        <span className="text-[11px] text-slate-500">None selected</span>
                      )}
                    </div>
                  </div>
                  <div className="mt-3 rounded-lg border border-line bg-white p-3">
                    <div className="text-[9px] font-bold uppercase tracking-wider text-slate-500">Origin story</div>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-body">{form.story || '—'}</p>
                  </div>
                  <label className="mt-3 flex items-start gap-2 rounded-lg border border-line p-3 text-[11px] leading-relaxed text-body">
                    <input
                      type="checkbox"
                      checked={form.terms}
                      onChange={(e) => set('terms', e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-forest"
                    />
                    <span>
                      I confirm the origin details are accurate and accept the seller agreement, the {TIERS[tier].rate}%
                      launch commission tier and Bokataa&apos;s origin-verification policy.
                    </span>
                  </label>
                </div>
              )}

              {error && (
                <div className="mt-3 flex items-center gap-2 rounded-lg bg-rose-50 px-3 py-2 text-[11px] font-semibold text-rose-700">
                  <Icon name="alert" className="h-4 w-4 shrink-0" /> {error}
                </div>
              )}

              <div className="mt-5 flex items-center justify-between gap-2">
                <button
                  onClick={() => setStep((s) => Math.max(0, s - 1))}
                  disabled={step === 0}
                  className="btn-outline"
                >
                  <Icon name="arrowLeft" className="h-4 w-4" /> Back
                </button>
                {step < 3 ? (
                  <button onClick={next} className="btn-primary">
                    Continue <Icon name="arrowRight" className="h-4 w-4" />
                  </button>
                ) : (
                  <button onClick={submitApplication} className="btn-primary">
                    <Icon name="send" className="h-4 w-4" /> Create account & submit
                  </button>
                )}
              </div>
            </div>
          </div>

          <aside className="min-w-0 space-y-3">
            <div className="rounded-xl border border-line bg-white p-4">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">What happens after submit</div>
              <ol className="mt-2 space-y-2">
                {[
                  'Your seller login is created and a confirmation email lands in the outbox.',
                  'Governance checks NTN, origin proof and payout ownership.',
                  'Admin sets your commission tier and approves — the storefront unlocks.',
                  'You add listings, or use the AI Listing Generator for origin drafts.',
                ].map((t, i) => (
                  <li key={t} className="flex gap-2 text-[11px] leading-relaxed text-body">
                    <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-mint text-[9px] font-bold text-forest">
                      {i + 1}
                    </span>
                    {t}
                  </li>
                ))}
              </ol>
            </div>
            <div className="rounded-xl border border-line bg-alabaster p-4">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-ink">
                <Icon name="info" className="h-4 w-4 text-forest" /> Already a vendor?
              </div>
              <p className="mt-1 text-[10.5px] leading-relaxed text-body">
                Sign in to fulfil orders, answer origin queries and manage payouts.
              </p>
              <Link to="/login?next=%2Fvendor" className="btn-outline btn-sm mt-2 w-full">
                Vendor sign in
              </Link>
            </div>
            <div className="rounded-xl border border-line bg-white p-4">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Launch markets</div>
              <div className="mt-2 space-y-1.5">
                {countries.slice(0, 3).map((c) => (
                  <div key={c.code} className="flex items-center gap-2 rounded-lg border border-line bg-alabaster/60 px-2.5 py-1.5">
                    <CountryFlag code={c.code} />
                    <span className="flex-1 text-[11.5px] font-semibold text-ink">{c.name}</span>
                    <span
                      className={cn(
                        'rounded px-1.5 py-0.5 text-[9px] font-bold',
                        c.status === 'LIVE' ? 'bg-mint text-forest' : 'bg-amber-50 text-amber-700',
                      )}
                    >
                      {c.status === 'LIVE' ? 'APPLY NOW' : 'EARLY WAITLIST'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
