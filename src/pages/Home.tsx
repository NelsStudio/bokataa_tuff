import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../store/store';
import { useUiStore } from '../store/ui';
import { cn, formatMoney } from '../lib/format';
import { flyToCart, prefersReducedMotion } from '../lib/motion';
import { Icon } from '../components/Icon';
import { CountryFlag } from '../components/CountryFlag';
import { ProductArt } from '../components/ProductArt';
import { ProductImage } from '../components/ProductImage';
import { ProductCard } from '../components/ProductCard';
import { SectionHead, Stars } from '../components/ui';

const REGIONS = ['Punjab', 'Sindh', 'KPK', 'Gilgit-Baltistan', 'Balochistan'];

const REGION_META: Record<
  string,
  { blurb: string; hubs: string; motif: string; palette: string; signature: string[] }
> = {
  Punjab: {
    blurb: 'Aged basmati, Multani blue pottery, Sargodha citrus and Khewra salt.',
    hubs: 'Lahore · Multan · Sialkot · Sargodha · Khewra',
    motif: 'pottery',
    palette: 'cobalt',
    signature: ['Multani blue pottery', 'Chaunsa mango preserve'],
  },
  Sindh: {
    blurb: 'Indigo ajrak, Kunri chilli masalas and Karachi spice houses.',
    hubs: 'Karachi · Bhit Shah · Hyderabad',
    motif: 'ajrak',
    palette: 'indigoDeep',
    signature: ['Hand-blocked ajrak', 'Kunri chilli masala'],
  },
  KPK: {
    blurb: 'Sidr honey, Kashmiri chai, hand-stitched chappals and Chitrali wool.',
    hubs: 'Peshawar · Chitral · Swat',
    motif: 'chappal',
    palette: 'clay',
    signature: ['Sidr honey', 'Kashmiri pink chai'],
  },
  'Gilgit-Baltistan': {
    blurb: 'Hunza apricot oil, sun-dried fruit, walnuts and Skardu saffron.',
    hubs: 'Hunza · Skardu · Gilgit',
    motif: 'apricot',
    palette: 'gold',
    signature: ['Cold-pressed apricot oil', 'Hand-cracked walnuts'],
  },
  Balochistan: {
    blurb: 'Zhob figs, Panjgur almonds and hand-graded dry fruit boxes.',
    hubs: 'Quetta · Zhob · Panjgur',
    motif: 'figs',
    palette: 'sand',
    signature: ['Zhob fig selection', 'Quetta dry fruit box'],
  },
};

const SLIDES = [
  {
    kicker: 'Pakistan is live',
    title: 'Shop the world, one country at a time',
    body: 'Discover products by the soil, workshop and artisan behind them — batch traced, vendor verified, delivered from the source hub.',
    cta: 'Explore the Pakistan store',
    to: '/shop',
    art: [
      { motif: 'mango', palette: 'amber', label: 'Multan Chaunsa preserve', productId: 'p-mango-preserve' },
      { motif: 'apricot', palette: 'goldDeep', label: 'Hunza apricots', productId: 'p-dried-apricots' },
      { motif: 'pottery', palette: 'cobalt', label: 'Multani blue pottery', productId: 'p-blue-pottery' },
    ],
  },
  {
    kicker: 'Harvest window open',
    title: 'Hunza, packed at 2,400 metres',
    body: 'Apricot kernels, walnuts and emerald terraces. Cold-pressed in a village mill, sealed with a batch card and harvest date.',
    cta: 'Shop Gilgit-Baltistan',
    to: '/shop?region=Gilgit-Baltistan',
    art: [
      { motif: 'oil', palette: 'gold', label: 'Cold-pressed apricot oil', productId: 'p-apricot-oil' },
      { motif: 'walnut', palette: 'clayLight', label: 'Hand-cracked walnuts', productId: 'p-walnuts' },
      { motif: 'apricot', palette: 'goldDeep', label: 'Sun-dried apricots', productId: 'p-dried-apricots' },
    ],
  },
  {
    kicker: 'Next launch country',
    title: 'Saudi Arabia is coming to Bokataa',
    body: 'Al-Ahsa Khalas dates, Taif rosewater, Khawlani coffee and Najdi Sadu crafts. Join the early access list before the doors open.',
    cta: 'Join the Saudi waitlist',
    to: '/country/SA',
    art: [
      { motif: 'honeycomb', palette: 'goldDeep', label: 'Saudi Sidr honey', productId: undefined },
      { motif: 'cup', palette: 'emerald', label: 'Khawlani coffee', productId: undefined },
      { motif: 'giftBox', palette: 'rose', label: 'Taif rose perfumery', productId: undefined },
    ],
  },
];

const BUNDLES = [
  {
    id: 'box-hunza',
    title: 'The Hunza Mountain Wellness Box',
    tagline: 'Mountain harvest, cold-pressed in a village mill',
    productIds: ['p-apricot-oil', 'p-walnuts', 'p-dried-apricots', 'p-walnut-oil'],
    discount: 0.12,
    accent: 'from-emerald-900 via-forest to-emerald-800',
  },
  {
    id: 'box-multan',
    title: 'Royal Multan Pantry & Craft Set',
    tagline: 'Blue pottery, Chaunsa preserve and a serving piece',
    productIds: ['p-blue-pottery', 'p-blue-serving-bowl', 'p-mango-preserve'],
    discount: 0.1,
    accent: 'from-sky-950 via-[#123c56] to-forest',
  },
  {
    id: 'box-lahore',
    title: 'Lahore Heritage Gift Hamper',
    tagline: 'Ajrak, hand-loomed shawl and citrus marmalade',
    productIds: ['p-ajrak', 'p-shawl', 'p-kinnow-marmalade'],
    discount: 0.08,
    accent: 'from-[#3c1f14] via-[#6b3423] to-forest',
  },
];

const TICKER = [
  'Hunza apricot oil restocked — 58 units',
  'New KYC applicant: Bahawalpur Weaves',
  'Saudi waitlist +3 this week',
  'BKT-PK-84920 dispatched via TCS Express',
  'Multan blue pottery batch 24 fired this morning',
  'Skardu saffron harvest sealed and graded',
];

const REVIEWS = [
  {
    name: 'Ayesha K.',
    city: 'Lahore',
    productId: 'p-apricot-oil',
    quote:
      'The apricot oil arrived with its batch card and harvest date. You can taste the difference — it is now a kitchen staple.',
  },
  {
    name: 'Hamza R.',
    city: 'Karachi',
    productId: 'p-blue-pottery',
    quote:
      'Three vases, wrapped like they were museum pieces. The cobalt is deeper than the photos and the potter signed the base.',
  },
  {
    name: 'Fatima S.',
    city: 'Islamabad',
    productId: 'p-ajrak',
    quote:
      'Ordered the ajrak on a Thursday, wore it to a wedding on Sunday. Express dispatch and the block print is flawless.',
  },
];

function useCountdown() {
  const [left, setLeft] = useState({ h: 0, m: 0, s: 0 });
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const end = new Date(now);
      end.setHours(23, 59, 59, 999);
      const diff = Math.max(0, end.getTime() - now.getTime());
      setLeft({
        h: Math.floor(diff / 3600000),
        m: Math.floor((diff % 3600000) / 60000),
        s: Math.floor((diff % 60000) / 1000),
      });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return left;
}

function Countdown({ left, dark = false }: { left: { h: number; m: number; s: number }; dark?: boolean }) {
  const units = [left.h, left.m, left.s];
  const labels = ['HRS', 'MIN', 'SEC'];
  return (
    <span className="inline-flex items-center gap-1" aria-label="Time remaining today">
      {units.map((unit, i) => (
        <span key={labels[i]} className="inline-flex items-center gap-1">
          <span
            className={cn(
              'rounded px-1 py-0.5 font-mono text-[10.5px] font-bold tabular-nums',
              dark ? 'bg-white/12 text-white' : 'bg-ink text-white',
            )}
          >
            {String(unit).padStart(2, '0')}
          </span>
          {i < 2 && <span className={cn('text-[9px] font-bold', dark ? 'text-white/40' : 'text-slate-400')}>:</span>}
          <span className={cn('hidden text-[7.5px] font-bold tracking-wider sm:inline', dark ? 'text-white/45' : 'text-slate-400')}>
            {labels[i]}
          </span>
        </span>
      ))}
    </span>
  );
}

function SkeletonCard() {
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-white">
      <div className="skeleton aspect-square w-full" />
      <div className="space-y-2 p-3">
        <div className="skeleton h-2.5 w-4/5 rounded" />
        <div className="skeleton h-2.5 w-3/5 rounded" />
        <div className="skeleton h-3.5 w-1/2 rounded" />
        <div className="skeleton mt-1 h-8 w-full rounded-md" />
      </div>
    </div>
  );
}

function BundleCard({ bundle }: { bundle: (typeof BUNDLES)[number] }) {
  const products = useStore((s) => s.products);
  const currency = useStore((s) => s.currency);
  const addBundleToCart = useStore((s) => s.addBundleToCart);
  const coverRef = useRef<HTMLDivElement>(null);
  const items = bundle.productIds
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));
  if (items.length === 0) return null;

  const full = items.reduce((sum, p) => sum + p.price, 0);
  const price = Math.round((full * (1 - bundle.discount)) / 10) * 10;
  const saving = full - price;

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-white transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-lift">
      <div ref={coverRef} className="relative h-44 overflow-hidden bg-ivory">
        <div className="grid h-full grid-cols-[2fr_1fr] grid-rows-2 gap-0.5">
          <div className="row-span-2 overflow-hidden">
            <ProductImage product={items[0]} imgClassName="transition-transform duration-500 group-hover:scale-105" />
          </div>
          {items.slice(1, 3).map((p) => (
            <div key={p.id} className="overflow-hidden">
              <ProductImage product={p} variant={1} imgClassName="transition-transform duration-500 group-hover:scale-105" />
            </div>
          ))}
        </div>
        <div className={cn('absolute inset-0 bg-gradient-to-t opacity-30', bundle.accent)} />
        <div className="absolute left-3 top-3 flex items-center gap-1 rounded-full bg-white/95 px-2 py-1 text-[9.5px] font-extrabold text-forest shadow-sm backdrop-blur">
          <Icon name="gift" className="h-3 w-3" /> {items.length} PIECE BOX
        </div>
        <div className="absolute right-3 top-3 rounded-full bg-rose-600 px-2 py-1 text-[9.5px] font-extrabold text-white shadow-sm">
          Save {formatMoney(saving, currency)}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-display text-[15px] font-extrabold leading-snug tracking-tight text-ink">{bundle.title}</h3>
        <p className="mt-1 text-[10.5px] leading-relaxed text-body">{bundle.tagline}</p>
        <ul className="mt-2.5 space-y-1">
          {items.slice(0, 3).map((p) => (
            <li key={p.id} className="flex items-center gap-1.5 truncate text-[10px] text-body">
              <span className="h-1 w-1 shrink-0 rounded-full bg-jade" /> {p.title}
            </li>
          ))}
          {items.length > 3 && <li className="pl-2.5 text-[9.5px] text-slate-400">+ {items.length - 3} more pieces</li>}
        </ul>
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="font-display text-[17px] font-extrabold text-forest">{formatMoney(price, currency)}</span>
              <span className="text-[10px] text-slate-400 line-through">{formatMoney(full, currency)}</span>
            </div>
            <div className="text-[9px] font-semibold uppercase tracking-wide text-emerald-600">
              {Math.round(bundle.discount * 100)}% bundle saving
            </div>
          </div>
          <button
            onClick={() => {
              flyToCart(coverRef.current);
              addBundleToCart(bundle.productIds, bundle.title);
            }}
            className="press inline-flex h-9 shrink-0 items-center gap-1 rounded-lg bg-forest px-3 text-[11px] font-bold text-white transition hover:bg-forestDark"
          >
            <Icon name="plus" className="h-3.5 w-3.5" /> Add box
          </button>
        </div>
      </div>
    </article>
  );
}

export function Home() {
  const products = useStore((s) => s.products);
  const vendors = useStore((s) => s.vendors);
  const countries = useStore((s) => s.countries);
  const currency = useStore((s) => s.currency);
  const waitlist = useStore((s) => s.waitlist);
  const openWaitlist = useUiStore((s) => s.openWaitlist);
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const [region, setRegion] = useState<string | null>(null);
  const [homeTab, setHomeTab] = useState<'featured' | 'flash' | 'top'>('featured');
  const [filtering, setFiltering] = useState(true);
  const countdown = useCountdown();

  useEffect(() => {
    if (paused || prefersReducedMotion()) return;
    const id = window.setTimeout(() => setSlide((s) => (s + 1) % SLIDES.length), 7500);
    return () => window.clearTimeout(id);
  }, [slide, paused]);

  useEffect(() => {
    setFiltering(true);
    const id = window.setTimeout(() => setFiltering(false), prefersReducedMotion() ? 0 : 280);
    return () => window.clearTimeout(id);
  }, [region, homeTab]);

  const live = products.filter(
    (p) => p.published && p.country === 'PK' && vendors.find((v) => v.id === p.vendorId)?.status === 'ACTIVE',
  );
  const sa = countries.find((c) => c.code === 'SA');
  const saWaitlist = waitlist.filter((w) => w.country === 'SA').length;

  const regionCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of live) map[p.region] = (map[p.region] ?? 0) + 1;
    return map;
  }, [live]);

  const gridProducts = useMemo(() => {
    let list = region ? live.filter((p) => p.region === region) : live;
    if (homeTab === 'flash') list = list.filter((p) => p.flashDrop);
    if (homeTab === 'top') list = [...list].sort((a, b) => b.rating - a.rating);
    if (homeTab === 'featured') list = [...list].sort((a, b) => Number(b.featured) - Number(a.featured) || b.rating - a.rating);
    return list.slice(0, 10);
  }, [live, region, homeTab]);

  const deal = live.find((p) => p.flashDrop) ?? live[0];
  const flash = useMemo(() => {
    const marked = live.filter((p) => p.flashDrop);
    return (marked.length >= 3 ? marked : [...marked, ...live.filter((p) => !marked.includes(p))]).slice(0, 4);
  }, [live]);
  const topVendors = vendors.filter((v) => v.status === 'ACTIVE').sort((a, b) => b.rating - a.rating);
  const slideData = SLIDES[slide];
  const styleCount = live.filter((p) => p.category === 'Regional Crafts & Heritage').length;
  const expressCount = live.filter((p) => p.express).length;
  const budgetCount = live.filter((p) => p.price < 2000).length;

  const reviewStats = useMemo(() => {
    if (live.length === 0) return { avg: 0, total: 0 };
    const avg = live.reduce((s, p) => s + p.rating, 0) / live.length;
    const total = live.reduce((s, p) => s + p.reviewsCount, 0);
    return { avg, total };
  }, [live]);
  const distribution = [76, 15, 5, 3, 1];

  function chooseRegion(next: string) {
    setRegion((current) => (current === next ? null : next));
    window.setTimeout(() => {
      document.getElementById('origin-catalog')?.scrollIntoView({
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        block: 'start',
      });
    }, 60);
  }

  return (
    <div>
      {/* LIVE MARKET TICKER */}
      <div className="ticker border-b border-forestDark/40 bg-forestDark text-white">
        <div className="flex items-stretch">
          <span className="hidden shrink-0 items-center gap-1.5 border-r border-white/10 px-3 text-[9.5px] font-extrabold uppercase tracking-[0.14em] text-jade sm:inline-flex">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-jade opacity-70" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-jade" />
            </span>
            Live
          </span>
          <div className="min-w-0 flex-1 overflow-hidden">
            <div className="ticker-track flex w-max items-center py-1.5">
              {[0, 1].map((copy) => (
                <div key={copy} className="flex shrink-0 items-center" aria-hidden={copy === 1}>
                  {TICKER.map((item) => (
                    <span key={`${copy}-${item}`} className="inline-flex items-center gap-2 px-4 text-[10.5px] text-emerald-50/80">
                      <span className="h-1 w-1 rounded-full bg-jade/70" />
                      {item}
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* BENTO HERO — 70 / 30 */}
      <section
        className="border-b border-line bg-canvas"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocusCapture={() => setPaused(true)}
        onBlurCapture={() => setPaused(false)}
      >
        <div className="container-page grid gap-3 py-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)]">
          <div className="relative overflow-hidden rounded-xl bg-forest text-white">
            <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-white/[0.06]" />
            <div className="pointer-events-none absolute -bottom-32 left-1/4 h-64 w-64 rounded-full bg-white/[0.04]" />
            <div className="relative grid min-h-[330px] gap-4 p-5 sm:p-6 md:grid-cols-[1.1fr_0.9fr] md:items-center lg:p-7">
              <div key={`copy-${slide}`} className="animate-hero-copy">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-50">
                    <span className="h-1.5 w-1.5 rounded-full bg-jade animate-pulse-soft" /> {slideData.kicker}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/15 px-2.5 py-1 text-[10px] font-semibold text-white/80">
                    <Icon name="shield" className="h-3 w-3" /> Origin verified
                  </span>
                </div>
                <h1 className="mt-3 max-w-lg font-display text-[28px] font-extrabold leading-[1.08] tracking-[-0.03em] sm:text-[36px] lg:text-[40px]">
                  {slideData.title}
                </h1>
                <p className="mt-2.5 max-w-md text-[13px] leading-relaxed text-emerald-50/80">{slideData.body}</p>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Link
                    to={slideData.to}
                    className="press inline-flex h-9 items-center gap-1.5 rounded-md bg-cream px-3.5 text-[12.5px] font-bold text-forest transition hover:bg-white"
                  >
                    {slideData.cta} <Icon name="arrowRight" className="h-3.5 w-3.5" />
                  </Link>
                  {slide === 2 ? (
                    <button
                      onClick={openWaitlist}
                      className="press inline-flex h-9 items-center gap-1.5 rounded-md border border-white/25 px-3 text-[12px] font-semibold text-white transition hover:bg-white/10"
                    >
                      <Icon name="bell" className="h-3.5 w-3.5" /> Notify me
                    </button>
                  ) : (
                    <Link
                      to="/track"
                      className="press inline-flex h-9 items-center gap-1.5 rounded-md border border-white/25 px-3 text-[12px] font-semibold text-white transition hover:bg-white/10"
                    >
                      <Icon name="truck" className="h-3.5 w-3.5" /> Track an order
                    </Link>
                  )}
                </div>
                <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-white/15 pt-3 text-[10.5px] text-emerald-50/75">
                  <span className="inline-flex items-center gap-1">
                    <Icon name="truck" className="h-3.5 w-3.5" /> Free over {formatMoney(5000, currency)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Icon name="refresh" className="h-3.5 w-3.5" /> 7-day origin returns
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Icon name="lock" className="h-3.5 w-3.5" /> COD · Card · Raast
                  </span>
                </div>

                {/* Animated slide progress + controls */}
                <div className="mt-4 flex items-center gap-2">
                  <div className="flex flex-1 items-center gap-1.5">
                    {SLIDES.map((s, i) => (
                      <button
                        key={s.title}
                        onClick={() => setSlide(i)}
                        className={cn(
                          'relative h-1.5 flex-1 overflow-hidden rounded-full transition-colors',
                          i === slide ? 'bg-white/25' : 'bg-white/15 hover:bg-white/35',
                        )}
                        aria-label={`Show slide ${i + 1}: ${s.kicker}`}
                        aria-current={i === slide}
                      >
                        {i === slide && (
                          <span
                            key={`progress-${slide}-${paused}`}
                            className="absolute inset-0 origin-left rounded-full bg-cream animate-hero-progress"
                            style={{ animationPlayState: paused ? 'paused' : 'running' }}
                          />
                        )}
                        {i < slide && <span className="absolute inset-0 rounded-full bg-white/40" />}
                      </button>
                    ))}
                  </div>
                  <span className="font-mono text-[9.5px] font-bold tabular-nums text-white/70">
                    {String(slide + 1).padStart(2, '0')}/{String(SLIDES.length).padStart(2, '0')}
                  </span>
                  <div className="flex gap-1">
                    <button
                      onClick={() => setSlide((s) => (s - 1 + SLIDES.length) % SLIDES.length)}
                      className="grid h-6 w-6 place-items-center rounded border border-white/20 text-white/80 transition hover:bg-white/10 active:scale-95"
                      aria-label="Previous slide"
                    >
                      <Icon name="chevronLeft" className="h-3 w-3" />
                    </button>
                    <button
                      onClick={() => setSlide((s) => (s + 1) % SLIDES.length)}
                      className="grid h-6 w-6 place-items-center rounded border border-white/20 text-white/80 transition hover:bg-white/10 active:scale-95"
                      aria-label="Next slide"
                    >
                      <Icon name="chevronRight" className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>

              <div key={`art-${slide}`} className="relative hidden h-[260px] animate-hero-art md:block">
                {(() => {
                  const a = slideData.art[0];
                  const photo = a?.productId ? products.find((p) => p.id === a.productId) : undefined;
                  return (
                    <Link
                      to={slideData.to}
                      className="absolute inset-0 overflow-hidden rounded-xl border border-white/20 bg-white shadow-lift transition duration-300 hover:-translate-y-0.5"
                    >
                      {photo ? (
                        <ProductImage product={photo} variant={0} priority />
                      ) : (
                        <ProductArt motif={a?.motif} palette={a?.palette} variant={0} rounded="rounded-none" />
                      )}
                      <span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-ink/85 to-transparent px-3 pb-2 pt-8 text-[10.5px] font-bold text-white">
                        {a?.label}
                      </span>
                    </Link>
                  );
                })()}
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 lg:grid-rows-2">
            {deal && (
              <div className="group flex flex-col overflow-hidden rounded-xl border border-line bg-white transition-shadow duration-300 hover:shadow-card">
                <div className="flex items-center justify-between gap-2 border-b border-line bg-canvas px-3 py-2">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-amber-700">
                    <span className="relative flex h-1.5 w-1.5">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-500 opacity-70" />
                      <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-amber-600" />
                    </span>
                    Live · Deal of the day
                  </span>
                  <Countdown left={countdown} />
                </div>
                <Link to={`/product/${deal.id}`} className="flex flex-1 items-center gap-3 p-3">
                  <span className="h-[74px] w-[74px] shrink-0 overflow-hidden rounded-md border border-line bg-ivory">
                    <ProductImage product={deal} priority imgClassName="transition-transform duration-500 group-hover:scale-105" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[9.5px] font-semibold uppercase tracking-wide text-slate-500">{deal.region} origin</span>
                    <span className="line-clamp-2 text-[12.5px] font-semibold leading-snug text-ink">{deal.title}</span>
                    <span className="mt-1 flex items-baseline gap-1.5">
                      <span className="text-[14px] font-extrabold text-forest">{formatMoney(deal.price, currency)}</span>
                      {deal.compareAt && <span className="text-[10px] text-slate-400 line-through">{formatMoney(deal.compareAt, currency)}</span>}
                    </span>
                  </span>
                  <Icon name="chevronRight" className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-forest" />
                </Link>
                <Link
                  to={`/product/${deal.id}`}
                  className="press mx-3 mb-3 inline-flex h-8 items-center justify-center gap-1 rounded-md bg-forest text-[11.5px] font-bold text-white transition hover:bg-forestDark"
                >
                  Shop the drop <Icon name="arrowRight" className="h-3 w-3" />
                </Link>
              </div>
            )}

            <div className="relative flex flex-col overflow-hidden rounded-xl border border-amber-200 bg-ivory">
              <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-cream" />
              <div className="relative flex flex-1 flex-col p-3.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded bg-white px-1.5 py-0.5 text-[9.5px] font-bold text-amber-800 ring-1 ring-amber-200">
                    <CountryFlag code="SA" /> NEXT LAUNCH
                  </span>
                  <span className="text-[9.5px] font-semibold text-amber-800">Q1 2027</span>
                </div>
                <div className="mt-2 font-display text-[17px] font-extrabold leading-tight text-ink">Saudi Arabia</div>
                <p className="mt-0.5 text-[10.5px] leading-relaxed text-body">
                  Al-Ahsa dates, Taif rose, Khawlani coffee and Najdi Sadu craft — {saWaitlist} people already waiting.
                </p>
                <div className="mt-auto flex flex-wrap gap-1.5 pt-2.5">
                  <button
                    onClick={openWaitlist}
                    className="press inline-flex h-8 items-center gap-1 rounded-md bg-forest px-2.5 text-[11px] font-bold text-white hover:bg-forestDark"
                  >
                    <Icon name="bell" className="h-3 w-3" /> Join waitlist
                  </button>
                  <Link
                    to="/country/SA"
                    className="inline-flex h-8 items-center gap-1 rounded-md border border-amber-300 bg-white px-2.5 text-[11px] font-semibold text-amber-900 hover:bg-amber-50"
                  >
                    Preview
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Quick filter strip */}
        <div className="container-page pb-3.5">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            <Link to="/shop" className="quick-tile press">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-mint text-forest">
                <Icon name="mapPin" className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-[11.5px] font-bold leading-tight text-ink">Regions</span>
                <span className="block text-[9.5px] text-slate-500">{REGIONS.length} sourcing hubs</span>
              </span>
            </Link>
            <Link to="/shop?express=1" className="quick-tile press">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-mint text-forest">
                <Icon name="truck" className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-[11.5px] font-bold leading-tight text-ink">Express dispatch</span>
                <span className="block text-[9.5px] text-slate-500">{expressCount} next-day SKUs</span>
              </span>
            </Link>
            <Link to="/shop?sort=rating" className="quick-tile press">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-mint text-forest">
                <Icon name="star" className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-[11.5px] font-bold leading-tight text-ink">Best sellers</span>
                <span className="block text-[9.5px] text-slate-500">Top rated origins</span>
              </span>
            </Link>
            <Link to="/shop?max=2000" className="quick-tile press">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-mint text-forest">
                <Icon name="tag" className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-[11.5px] font-bold leading-tight text-ink">Under {formatMoney(2000, currency)}</span>
                <span className="block text-[9.5px] text-slate-500">{budgetCount} everyday finds</span>
              </span>
            </Link>
            <Link to="/shop?category=Regional+Crafts+%26+Heritage" className="quick-tile press">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-mint text-forest">
                <Icon name="layers" className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-[11.5px] font-bold leading-tight text-ink">Heritage crafts</span>
                <span className="block text-[9.5px] text-slate-500">{styleCount} handmade lines</span>
              </span>
            </Link>
            <button onClick={openWaitlist} className="quick-tile press">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-amber-100 text-amber-800">
                <Icon name="bell" className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-[11.5px] font-bold leading-tight text-ink">Saudi launch waitlist</span>
                <span className="block text-[9.5px] text-slate-500">Early access + vendor slots</span>
              </span>
            </button>
          </div>
        </div>

        {/* Trust strip */}
        <div className="border-t border-line bg-white">
          <div className="container-page grid grid-cols-2 gap-px py-1 md:grid-cols-4">
            {[
              { icon: 'mapPin' as const, title: 'Origin traceability', body: 'Batch, harvest and hub on every listing' },
              { icon: 'shield' as const, title: 'KYC vendor governance', body: 'NTN, IBAN and craft proof verified' },
              { icon: 'truck' as const, title: 'Two delivery tiers', body: 'Standard 2–4 days · Express next-day' },
              { icon: 'lock' as const, title: 'COD, card & Raast', body: 'Pay the way Pakistan actually pays' },
            ].map((t) => (
              <div key={t.title} className="flex items-start gap-2.5 border-line px-3 py-2.5 md:border-l md:first:border-l-0">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-mint text-forest">
                  <Icon name={t.icon} className="h-3.5 w-3.5" />
                </span>
                <div>
                  <div className="text-[11px] font-bold text-ink">{t.title}</div>
                  <div className="text-[10px] text-slate-500">{t.body}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* REGION ATLAS */}
      <section className="container-page pt-7">
        <SectionHead
          eyebrow="The origin atlas"
          title="Five regions. Five signatures."
          subtitle="Tap a region to see its sourcing hubs, its signature exports and the live SKUs behind them."
          action={
            <Link to="/shop" className="btn-outline btn-sm">
              All destinations <Icon name="arrowRight" className="h-3.5 w-3.5" />
            </Link>
          }
        />
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {REGIONS.map((r, i) => {
            const hero = live.find((p) => p.region === r);
            const active = region === r;
            return (
              <button
                key={r}
                onClick={() => chooseRegion(r)}
                style={{ animationDelay: `${i * 55}ms` }}
                className={cn(
                  'group relative h-44 overflow-hidden rounded-xl border text-left transition-[transform,box-shadow,border-color] duration-300 animate-fade-up',
                  active
                    ? 'border-jade/60 shadow-[0_0_0_2px_rgba(16,185,129,.28),0_22px_45px_-28px_rgba(18,49,32,.55)]'
                    : 'border-line hover:-translate-y-1 hover:border-jade/40 glow-ring',
                )}
              >
                <div className="absolute inset-0 bg-ivory">
                  {hero ? (
                    <ProductImage
                      product={hero}
                      variant={i % 4}
                      imgClassName="transition-transform duration-700 ease-out group-hover:scale-110"
                    />
                  ) : (
                    <ProductArt motif={REGION_META[r].motif} palette={REGION_META[r].palette} rounded="rounded-none" />
                  )}
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-forestDark/95 via-forest/45 to-forest/5" />
                <div className="relative flex h-full flex-col justify-end p-3 text-white">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded bg-white/15 px-1.5 py-0.5 text-[8.5px] font-bold uppercase tracking-wide backdrop-blur">
                      {regionCounts[r] ?? 0} SKUs live
                    </span>
                    {active && (
                      <span className="inline-flex items-center gap-1 rounded bg-jade px-1.5 py-0.5 text-[8.5px] font-extrabold text-forestDark">
                        <Icon name="check" className="h-2.5 w-2.5" /> Filtered
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 font-display text-[15px] font-extrabold leading-tight tracking-tight">{r}</div>
                  <div className="mt-0.5 line-clamp-2 text-[9px] leading-snug text-emerald-50/75">
                    {REGION_META[r].signature.join(' · ')}
                  </div>
                  <span className="mt-1.5 inline-flex items-center gap-1 text-[9px] font-bold text-cream opacity-80 transition group-hover:opacity-100">
                    Shop origin <Icon name="arrowRight" className="h-2.5 w-2.5 transition group-hover:translate-x-0.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* DENSE CATALOG */}
      <section id="origin-catalog" className="container-page scroll-mt-28 py-5">
        <SectionHead
          eyebrow={region ? `${region} sourcing` : 'Explore Pakistan by region'}
          title={region ? `${region} origin catalog` : 'Trending origin listings'}
          subtitle={
            region
              ? REGION_META[region].blurb
              : 'Dense discovery, origin first. Every card carries its region, verified vendor, batch and delivery tier.'
          }
          action={
            <div className="flex items-center gap-1 rounded-md border border-line bg-white p-0.5">
              {(['featured', 'flash', 'top'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setHomeTab(t)}
                  className={cn(
                    'rounded px-2.5 py-1.5 text-[11px] font-semibold capitalize transition',
                    homeTab === t ? 'bg-mint text-forest' : 'text-body hover:text-ink',
                  )}
                >
                  {t === 'top' ? 'Top rated' : t}
                </button>
              ))}
            </div>
          }
        />

        <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          <button
            onClick={() => setRegion(null)}
            className={cn(
              'shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition',
              !region ? 'border-forest bg-forest text-white' : 'border-line bg-white text-body hover:border-forest/30',
            )}
          >
            All regions · {live.length}
          </button>
          {REGIONS.map((r, i) => (
            <button
              key={r}
              onClick={() => chooseRegion(r)}
              style={{ animationDelay: `${i * 30}ms` }}
              className={cn(
                'inline-flex shrink-0 animate-fade-up items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition',
                region === r ? 'border-forest bg-forest text-white' : 'border-line bg-white text-body hover:border-forest/30',
              )}
            >
              <Icon name="mapPin" className={cn('h-3 w-3', region === r ? 'text-cream' : 'text-slate-400')} />
              {r}
              <span className={cn('rounded px-1 text-[9.5px]', region === r ? 'bg-white/20' : 'bg-canvas text-slate-500')}>
                {regionCounts[r] ?? 0}
              </span>
            </button>
          ))}
        </div>

        {region && (
          <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-line bg-white px-3 py-2 text-[10.5px] text-body animate-fade-up">
            <span className="inline-flex items-center gap-1 font-semibold text-ink">
              <Icon name="mapPin" className="h-3.5 w-3.5 text-forest" /> Hubs
            </span>
            {REGION_META[region].hubs.split(' · ').map((h) => (
              <span key={h} className="inline-flex items-center gap-1">
                <span className="h-1 w-1 rounded-full bg-slate-300" /> {h}
              </span>
            ))}
          </div>
        )}

        {filtering ? (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6" aria-hidden>
            {Array.from({ length: 10 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : gridProducts.length === 0 ? (
          <div className="rounded-lg border border-dashed border-line bg-white p-10 text-center text-sm text-body">
            No listings match this lane yet.{' '}
            <button
              onClick={() => {
                setRegion(null);
                setHomeTab('featured');
              }}
              className="link"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div
            key={`${region ?? 'all'}-${homeTab}`}
            className="stagger-grid grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6"
          >
            {gridProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
        <div className="mt-4 flex justify-center">
          <Link to={region ? `/shop?region=${encodeURIComponent(region)}` : '/shop'} className="btn-outline btn-sm press">
            Browse all {region ? `${region} ` : ''}listings <Icon name="arrowRight" className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* CURATED ORIGIN BOXES */}
      <section className="border-y border-line bg-white py-7">
        <div className="container-page">
          <SectionHead
            eyebrow="Curated origin boxes"
            title="One box. A whole origin story."
            subtitle="Editor-built sets with the vendor, harvest and craft notes inside. Add the full box in one tap and save against buying the pieces separately."
            action={
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-mint px-3 py-1.5 text-[10.5px] font-bold text-forest">
                <Icon name="sparkles" className="h-3.5 w-3.5" /> Bundle pricing applied
              </span>
            }
          />
          <div className="grid gap-3 md:grid-cols-3">
            {BUNDLES.map((bundle) => (
              <BundleCard key={bundle.id} bundle={bundle} />
            ))}
          </div>
        </div>
      </section>

      {/* FLASH COUNTRY DROPS */}
      <section className="relative overflow-hidden border-b border-line bg-forestDark py-7 text-white">
        <div className="pointer-events-none absolute -right-24 top-0 h-72 w-72 rounded-full bg-jade/10 blur-3xl" />
        <div className="container-page relative">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.12em] text-rose-200 ring-1 ring-rose-400/30">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-70" />
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-rose-400" />
                  </span>
                  Live now
                </span>
                <span className="text-[10.5px] font-semibold text-emerald-50/60">Ends tonight · limited batches</span>
              </div>
              <h2 className="mt-2 font-display text-[24px] font-extrabold tracking-tight">Flash country drops</h2>
              <p className="mt-1 max-w-xl text-[12px] leading-relaxed text-emerald-50/65">
                Small-batch origin releases at harvest pricing. When the batch card runs out, the drop closes.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="rounded-xl border border-white/12 bg-white/[0.06] px-3 py-2">
                <div className="mb-1 text-[8.5px] font-bold uppercase tracking-[0.16em] text-emerald-50/50">Closes in</div>
                <Countdown left={countdown} dark />
              </div>
              <Link
                to="/shop?pill=flash"
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-cream px-3.5 text-[12px] font-bold text-forest transition hover:bg-white"
              >
                All flash drops <Icon name="arrowRight" className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
          <div className="stagger-grid grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
            {flash.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      </section>

      {/* SOCIAL PROOF */}
      <section className="container-page py-7">
        <SectionHead
          eyebrow="Verified buyer signals"
          title="Reviews from the source hub"
          subtitle="Ratings are tied to delivered orders and the vendor batch that shipped. No imported review farms."
        />
        <div className="grid gap-3 lg:grid-cols-[0.78fr_1.22fr]">
          <div className="rounded-2xl border border-line bg-white p-4">
            <div className="flex items-end gap-3">
              <span className="font-display text-[42px] font-extrabold leading-none tracking-tight text-ink">
                {reviewStats.avg.toFixed(1)}
              </span>
              <div className="pb-1">
                <Stars rating={reviewStats.avg} size="md" />
                <div className="mt-1 text-[10.5px] text-slate-500">
                  {reviewStats.total.toLocaleString()} verified reviews · {live.length} live listings
                </div>
              </div>
            </div>
            <div className="mt-4 space-y-1.5">
              {[5, 4, 3, 2, 1].map((star, i) => (
                <div key={star} className="flex items-center gap-2">
                  <span className="w-3 text-[10px] font-semibold text-slate-500">{star}</span>
                  <Icon name="star" className="h-3 w-3 fill-amber-400 text-amber-400" />
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-canvas">
                    <span
                      className="rating-fill block h-full rounded-full bg-gradient-to-r from-forest to-jade"
                      style={{ width: `${distribution[i]}%`, animationDelay: `${i * 80}ms` }}
                    />
                  </span>
                  <span className="w-7 text-right text-[9.5px] tabular-nums text-slate-500">{distribution[i]}%</span>
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center gap-1.5 border-t border-line pt-3 text-[10px] text-slate-500">
              <Icon name="shield" className="h-3.5 w-3.5 text-forest" /> Purchase-verified · origin sealed
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {REVIEWS.map((review, i) => {
              const item = products.find((p) => p.id === review.productId);
              return (
                <article
                  key={review.name}
                  style={{ animationDelay: `${i * 70}ms` }}
                  className="flex animate-fade-up flex-col rounded-2xl border border-line bg-white p-3.5 transition duration-300 hover:-translate-y-1 hover:shadow-card"
                >
                  <div className="flex items-center gap-2">
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-mint text-[10px] font-extrabold text-forest ring-1 ring-emerald-100">
                      {review.name
                        .split(' ')
                        .map((n) => n[0])
                        .join('')}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-[11px] font-bold text-ink">{review.name}</div>
                      <div className="text-[9px] text-slate-500">{review.city} · verified buyer</div>
                    </div>
                    <span className="ml-auto inline-flex items-center gap-0.5 rounded bg-amber-50 px-1 py-0.5 text-[9px] font-bold text-amber-700">
                      5.0 <Icon name="star" className="h-2.5 w-2.5 fill-current" />
                    </span>
                  </div>
                  <p className="mt-2.5 line-clamp-4 flex-1 text-[10.5px] leading-relaxed text-body">“{review.quote}”</p>
                  {item && (
                    <Link
                      to={`/product/${item.id}`}
                      className="mt-3 flex items-center gap-2 rounded-lg border border-line bg-canvas/70 p-1.5 transition hover:border-forest/25 hover:bg-mint/40"
                    >
                      <span className="h-9 w-9 shrink-0 overflow-hidden rounded-md border border-line bg-ivory">
                        <ProductImage product={item} />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[9.5px] font-semibold text-ink">{item.title}</span>
                        <span className="block text-[8.5px] text-slate-500">Delivered · batch verified</span>
                      </span>
                      <Icon name="chevronRight" className="ml-auto h-3 w-3 shrink-0 text-slate-400" />
                    </Link>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* COUNTRY ROADMAP */}
      <section className="border-y border-line bg-white py-7">
        <div className="container-page">
          <SectionHead
            eyebrow="Shop the world"
            title="Country expansion roadmap"
            subtitle="Bokataa opens one verified country at a time. Pakistan is live today; Saudi Arabia opens next. Join the waitlist to shop the day each market unlocks."
            action={
              <Link to="/country/SA" className="btn-outline btn-sm">
                <CountryFlag code="SA" /> Saudi preview
              </Link>
            }
          />
          <div className="grid gap-3 lg:grid-cols-[1.5fr_1fr]">
            <div className="overflow-hidden rounded-xl border border-amber-200 bg-white">
              <div className="grid md:grid-cols-[0.85fr_1.15fr]">
                <div className="relative min-h-[180px] bg-ivory">
                  <ProductArt motif="honeycomb" palette="goldDeep" rounded="rounded-none" />
                  <span className="absolute left-3 top-3 rounded bg-white/95 px-2 py-1 text-[9.5px] font-extrabold text-amber-700 shadow-sm">
                    NEXT LAUNCH · Q1 2027
                  </span>
                </div>
                <div className="p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <CountryFlag code="SA" className="h-4 w-6" />
                    <h3 className="font-display text-lg font-extrabold text-ink">Saudi Arabia</h3>
                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[9.5px] font-bold text-amber-800 ring-1 ring-amber-200">
                      Coming Soon
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-body">{sa?.heroSubtitle}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {sa?.comingSoonCategories.slice(0, 4).map((c) => (
                      <span key={c} className="rounded bg-ivory px-2 py-0.5 text-[10px] font-medium text-ink ring-1 ring-line">
                        {c}
                      </span>
                    ))}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <button onClick={openWaitlist} className="btn-primary btn-sm press">
                      <Icon name="bell" className="h-3.5 w-3.5" /> Join waitlist
                    </button>
                    <Link to="/country/SA" className="btn-outline btn-sm">
                      Country preview
                    </Link>
                  </div>
                  <div className="mt-1.5 text-[10px] text-slate-500">{saWaitlist} people already on the list · vendor pre-registration open</div>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              {countries
                .filter((c) => c.code !== 'PK' && c.code !== 'SA')
                .map((c) => (
                  <Link
                    key={c.code}
                    to={`/country/${c.code}`}
                    className="flex items-center gap-2.5 rounded-lg border border-line bg-white p-2.5 transition duration-200 hover:-translate-y-0.5 hover:border-forest/30 hover:shadow-card"
                  >
                    <CountryFlag code={c.code} className="h-5 w-7" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11.5px] font-bold text-ink">{c.name}</span>
                        <span className="rounded bg-canvas px-1 py-0.5 text-[8.5px] font-bold text-slate-500">ROADMAP</span>
                      </div>
                      <div className="truncate text-[9.5px] text-slate-500">{c.regions.join(' · ')}</div>
                    </div>
                    <Icon name="chevronRight" className="h-3.5 w-3.5 text-slate-400" />
                  </Link>
                ))}
              <div className="rounded-lg border border-line bg-ivory p-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-ink">
                  <Icon name="sparkles" className="h-3.5 w-3.5 text-forest" /> Want your country next?
                </div>
                <p className="mt-0.5 text-[10px] leading-relaxed text-body">Vendors in new countries can pre-register now. Verification takes two business days.</p>
                <Link to="/sell" className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-bold text-forest hover:underline">
                  Start a vendor application <Icon name="arrowRight" className="h-3 w-3" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* VERIFIED VENDORS */}
      <section className="container-page py-7">
        <SectionHead
          eyebrow="Verified origin vendors"
          title="The people behind the passport"
          subtitle="Every storefront is tied to a physical sourcing hub, a tax record and an owner we can name."
          action={
            <Link to="/shop?pill=vendors" className="btn-outline btn-sm">
              Open vendor directory
            </Link>
          }
        />
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {topVendors.slice(0, 4).map((v, i) => {
            const count = live.filter((p) => p.vendorId === v.id).length;
            return (
              <Link
                key={v.id}
                to={`/shop?vendor=${v.id}`}
                style={{ animationDelay: `${i * 60}ms` }}
                className="group animate-fade-up rounded-lg border border-line bg-white p-3.5 transition duration-300 hover:-translate-y-1 hover:border-forest/30 hover:shadow-card"
              >
                <div className="flex items-center justify-between">
                  <span className="grid h-8 w-8 place-items-center rounded-md bg-mint text-forest">
                    <Icon name="store" className="h-4 w-4" />
                  </span>
                  <span className="inline-flex items-center gap-1 rounded bg-mint px-1.5 py-0.5 text-[8.5px] font-bold text-forest">
                    <Icon name="shield" className="h-2.5 w-2.5" /> VERIFIED
                  </span>
                </div>
                <div className="mt-2 line-clamp-1 text-[12.5px] font-bold text-ink group-hover:text-forest">{v.brand}</div>
                <div className="text-[10px] text-slate-500">
                  {v.city}, {v.region} · since {v.since}
                </div>
                <p className="mt-1 line-clamp-2 text-[10px] leading-relaxed text-body">{v.story}</p>
                <div className="mt-2 flex items-center justify-between text-[9.5px]">
                  <span className="inline-flex items-center gap-0.5 font-semibold text-amber-500">
                    <Icon name="star" className="h-3 w-3" /> {v.rating.toFixed(1)}
                  </span>
                  <span className="text-slate-500">{count} SKUs</span>
                  <span className="font-semibold text-forest">{v.commissionRate}% commission</span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
