import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../../store/store';
import { useCloudStore } from '../../store/cloud';
import { type Country, type CountryStatus, type Currency, type Vendor } from '../../types';
import { cn, formatDate, formatMoney, formatCompact, timeAgo, pct } from '../../lib/format';
import { Icon } from '../../components/Icon';
import { BokataaLogo } from '../../components/Brand';
import { CountryFlag } from '../../components/CountryFlag';
import { BarChart, Donut } from '../../components/Charts';
import { CountUp, Modal, Stat } from '../../components/ui';
import { CatalogTab, OrdersTab, FinanceTab, StudioTab, RbacTab, SystemTab } from './AdminOps';
import { CommandPalette, TAB_META, type AdminTab, type JumpTarget } from './CommandPalette';

const TH = 'whitespace-nowrap px-3 py-2.5 text-left font-mono text-[9.5px] font-bold uppercase tracking-[0.16em] text-slate-500';
const TD = 'border-t border-towerLine/70 px-3 py-2.5 align-middle font-mono text-[11px] tabular-nums text-slate-300';
const PANEL = 'hud-panel';

function download(filename: string, text: string, type = 'text/plain') {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const STATUS_TONE: Record<CountryStatus, string> = {
  LIVE: 'bg-jade/15 text-jade ring-jade/30',
  COMING_SOON: 'bg-amber-400/10 text-amber-300 ring-amber-400/30',
  MAINTENANCE: 'bg-rose-400/10 text-rose-300 ring-rose-400/30',
};

export default function AdminTower() {
  const [tab, setTab] = useState<AdminTab>('telemetry');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [focus, setFocus] = useState<Omit<JumpTarget, 'tab'>>({});
  const setRole = useStore((s) => s.setRole);
  const orders = useStore((s) => s.orders);
  const vendors = useStore((s) => s.vendors);
  const waitlist = useStore((s) => s.waitlist);
  const role = useStore((s) => s.role);
  const cloudStatus = useCloudStore((s) => s.status);
  const cloudMessage = useCloudStore((s) => s.message);
  const cloudLatency = useCloudStore((s) => s.latencyMs);

  const openOrders = orders.filter((o) => !['DELIVERED', 'CANCELLED'].includes(o.status));
  const pendingKyc = vendors.filter((v) => v.status === 'PENDING_KYC' || v.status === 'INFO_REQUESTED');
  const saWaitlist = waitlist.filter((w) => w.country === 'SA');

  const openTab = (t: AdminTab) => {
    setTab(t);
    setFocus({});
  };

  const jumpTo = (target: JumpTarget) => {
    const { tab: next, ...rest } = target;
    setTab(next);
    setFocus(rest);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing = !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
        return;
      }
      if (e.key === '/' && !typing) {
        e.preventDefault();
        setPaletteOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const activeMeta = TAB_META.find((t) => t.id === tab);

  return (
    <div className="hud-scope hud-grid min-h-screen overflow-x-hidden bg-tower pb-16 text-slate-100">
      <header className="sticky top-0 z-30 border-b border-towerLine bg-tower/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5 sm:px-4">
          <div className="flex items-center gap-2.5">
            <BokataaLogo className="h-7" theme="dark" />
            <div className="border-l border-towerLine pl-2.5">
              <div className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-jade animate-pulse-soft" />
                <span className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-jade">Command online</span>
              </div>
              <div className="font-display text-sm font-extrabold tracking-tight text-white">Control Tower</div>
            </div>
          </div>

          <button
            onClick={() => openTab('system')}
            title="Open database & connection settings"
            className={cn(
              'inline-flex max-w-full items-center gap-1.5 truncate rounded-md border px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] transition hover:brightness-110',
              cloudStatus === 'connected'
                ? 'border-jade/30 bg-jade/10 text-jade'
                : cloudStatus === 'error'
                  ? 'border-rose-400/30 bg-rose-400/10 text-rose-300'
                  : 'border-amber-400/30 bg-amber-400/10 text-amber-300',
            )}
          >
            <span
              className={cn(
                'h-1.5 w-1.5 shrink-0 rounded-full',
                cloudStatus === 'connected' ? 'bg-jade animate-pulse-soft' : cloudStatus === 'error' ? 'bg-rose-400' : 'bg-amber-400',
              )}
            />
            <span className="truncate">
              {cloudStatus === 'connected' ? `DB linked${cloudLatency != null ? ` · ${cloudLatency}ms` : ''}` : cloudMessage}
            </span>
          </button>

          <div className="hidden items-center gap-2 lg:flex">
            <HeaderMetric label="In flight" value={openOrders.length} tone="jade" />
            <HeaderMetric label="KYC" value={pendingKyc.length} tone={pendingKyc.length ? 'amber' : 'slate'} />
            <HeaderMetric label="SA leads" value={saWaitlist.length} tone="cyan" />
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-2">
            <HudClock />
            <button
              onClick={() => setPaletteOpen(true)}
              className="inline-flex h-8 items-center gap-2 rounded-md border border-towerLine bg-towerRaised px-2.5 text-[11px] text-slate-400 transition hover:border-jade/30 hover:text-slate-200"
            >
              <Icon name="search" className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Search console</span>
              <kbd className="rounded border border-towerLine bg-white/[0.04] px-1 font-mono text-[9.5px] text-slate-400">Ctrl K</kbd>
            </button>
            <div className="flex overflow-hidden rounded-md border border-towerLine font-mono text-[10px] uppercase tracking-[0.06em]">
              {(['customer', 'vendor', 'admin'] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setRole(r)}
                  className={cn('px-2 py-1.5 font-semibold transition', role === r ? 'bg-jade text-emerald-950' : 'text-slate-400 hover:bg-white/5')}
                >
                  {r}
                </button>
              ))}
            </div>
            <Link to="/" className="btn-tower h-8 px-2.5 text-[11px]">
              <Icon name="external" className="h-3.5 w-3.5" /> Storefront
            </Link>
            <Link to="/vendor" className="btn-tower hidden h-8 px-2.5 text-[11px] sm:inline-flex">
              <Icon name="store" className="h-3.5 w-3.5" /> Vendor portal
            </Link>
          </div>
        </div>

        <div className="mx-auto max-w-[1440px] overflow-x-auto px-2 scrollbar-none">
          <nav className="flex min-w-max items-end gap-0.5 pb-px">
            {TAB_META.map((t, i) => (
              <button
                key={t.id}
                onClick={() => openTab(t.id)}
                className={cn(
                  'group inline-flex shrink-0 items-center gap-1.5 rounded-t-md border-b px-2.5 py-2 text-[11px] font-semibold transition',
                  tab === t.id
                    ? 'hud-tab-on border-jade/70 bg-jade/[0.07] text-white'
                    : 'border-transparent text-slate-400 hover:bg-white/[0.04] hover:text-slate-200',
                )}
              >
                <span className={cn('font-mono text-[9px] tabular-nums', tab === t.id ? 'text-jade' : 'text-slate-600')}>{String(i + 1).padStart(2, '0')}</span>
                <Icon name={t.icon as never} className={cn('h-3.5 w-3.5', tab === t.id ? 'text-jade' : 'text-slate-500')} />
                {t.label}
                {t.id === 'vendors' && pendingKyc.length > 0 && (
                  <span className="rounded bg-amber-400/20 px-1 font-mono text-[9.5px] text-amber-300">{pendingKyc.length}</span>
                )}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <div className="mx-auto max-w-[1440px] px-3 py-4 sm:px-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-slate-500">
          <span className="flex items-center gap-2">
            <Icon name="layers" className="h-3 w-3 text-jade" />
            {activeMeta?.label}
            <span className="text-slate-700">/</span>
            <span className="text-slate-400">Super admin</span>
          </span>
          <span className="hidden sm:block">Press / or Ctrl K for the command palette</span>
        </div>

        <div key={tab} className="animate-fade-up">
          {tab === 'telemetry' && <Telemetry onJump={jumpTo} />}
          {tab === 'countries' && <CountriesTab focusCountry={focus.country} />}
          {tab === 'vendors' && <VendorsTab focusVendorId={focus.vendorId} />}
          {tab === 'catalog' && <CatalogTab focusProductId={focus.productId} />}
          {tab === 'orders' && <OrdersTab focusOrderId={focus.orderId} />}
          {tab === 'finance' && <FinanceTab />}
          {tab === 'studio' && <StudioTab />}
          {tab === 'rbac' && <RbacTab />}
          {tab === 'system' && <SystemTab />}
        </div>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} onJump={jumpTo} />
    </div>
  );
}

function HeaderMetric({ label, value, tone }: { label: string; value: number; tone: 'jade' | 'amber' | 'cyan' | 'slate' }) {
  const dot = tone === 'jade' ? 'bg-jade' : tone === 'amber' ? 'bg-amber-400' : tone === 'cyan' ? 'bg-sky-400' : 'bg-slate-600';
  return (
    <span className="inline-flex items-center gap-1.5 rounded border border-towerLine bg-white/[0.02] px-2 py-1">
      <span className={cn('h-1 w-1 rounded-full', dot)} />
      <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-slate-500">{label}</span>
      <span className="hud-num text-[11px] font-bold text-slate-100">{value}</span>
    </span>
  );
}

function HudClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <div className="hidden items-center gap-2 rounded-md border border-towerLine bg-towerRaised px-2 py-1 md:flex">
      <span className="h-1.5 w-1.5 rounded-full bg-jade animate-pulse-soft" />
      <span className="hud-num text-[11px] font-bold text-slate-200">{now.toLocaleTimeString('en-GB', { hour12: false })}</span>
      <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-slate-500">
        {now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
      </span>
    </div>
  );
}

/* ------------------------------- telemetry ------------------------------- */

function Telemetry({ onJump }: { onJump: (t: JumpTarget) => void }) {
  const orders = useStore((s) => s.orders);
  const vendors = useStore((s) => s.vendors);
  const products = useStore((s) => s.products);
  const waitlist = useStore((s) => s.waitlist);
  const audit = useStore((s) => s.audit);
  const countries = useStore((s) => s.countries);
  const currency = useStore((s) => s.currency);

  const live = orders.filter((o) => o.status !== 'CANCELLED');
  const gmv = live.reduce((s, o) => s + o.total, 0);
  const activeOrders = orders.filter((o) => !['DELIVERED', 'CANCELLED'].includes(o.status)).length;
  const commission = live.reduce(
    (sum, o) =>
      sum +
      o.items.reduce((s, i) => s + (i.unitPrice * i.qty * (vendors.find((v) => v.id === i.vendorId)?.commissionRate ?? 10)) / 100, 0),
    0,
  );
  const delivered = orders.filter((o) => o.status === 'DELIVERED').length;
  const sla = orders.length ? Math.round(((delivered + orders.filter((o) => o.status === 'OUT_FOR_DELIVERY').length) / orders.length) * 100) : 0;

  const regionMap = new Map<string, number>();
  for (const o of live) {
    for (const i of o.items) regionMap.set(i.region, (regionMap.get(i.region) ?? 0) + i.unitPrice * i.qty);
  }
  const regionData = [...regionMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 7)
    .map(([label, value]) => ({ label, value }));

  const statusData = [
    { label: 'Placed', value: orders.filter((o) => o.status === 'PLACED').length },
    { label: 'Confirmed', value: orders.filter((o) => o.status === 'CONFIRMED').length },
    { label: 'Packed', value: orders.filter((o) => o.status === 'PACKED').length },
    { label: 'Dispatched', value: orders.filter((o) => o.status === 'DISPATCHED').length },
    { label: 'Out for delivery', value: orders.filter((o) => o.status === 'OUT_FOR_DELIVERY').length },
    { label: 'Delivered', value: delivered },
  ].filter((d) => d.value > 0);

  const saWaitlist = waitlist.filter((w) => w.country === 'SA');
  const pendingKyc = vendors.filter((v) => v.status === 'PENDING_KYC' || v.status === 'INFO_REQUESTED').length;

  return (
    <div className="space-y-4">
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <Stat
          tone="dark"
          label="GMV"
          value={<CountUp value={gmv} format={(n) => formatCompact(Math.round(n), currency)} />}
          note={`${orders.length} orders`}
          trend={`${formatMoney(gmv, currency)}`}
        />
        <Stat
          tone="dark"
          label="Net commission"
          value={<CountUp value={Math.round(commission)} format={(n) => formatCompact(Math.round(n), currency)} />}
          note={`${pct((commission / (gmv || 1)) * 100, 1)} take rate`}
        />
        <Stat
          tone="dark"
          label="Active orders"
          value={<CountUp value={activeOrders} format={(n) => String(Math.round(n))} />}
          note="in fulfilment"
          pulse
        />
        <Stat tone="dark" label="SLA fulfilment" value={<CountUp value={sla} format={(n) => `${Math.round(n)}%`} />} note="delivered or with rider" />
        <Stat
          tone="dark"
          label="Pending KYC"
          value={<CountUp value={pendingKyc} format={(n) => String(Math.round(n))} />}
          note={`${vendors.filter((v) => v.status === 'ACTIVE').length} live vendors`}
          pulse={pendingKyc > 0}
        />
        <Stat tone="dark" label="SA waitlist" value={<CountUp value={saWaitlist.length} format={(n) => String(Math.round(n))} />} note={`${saWaitlist.filter((w) => w.type === 'vendor').length} vendor leads`} />
      </div>

      <PriorityQueue onJump={onJump} />

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <OpsBriefing onJump={onJump} />

        <section className={cn(PANEL, 'overflow-hidden')}>
          <header className="flex items-center justify-between border-b border-towerLine px-4 py-3">
            <div>
              <h2 className="font-display text-sm font-bold text-white">Market readiness</h2>
              <p className="text-[11px] text-slate-500">Launch states across the roadmap</p>
            </div>
            <button className="btn-tower h-7 px-2 text-[10px]" onClick={() => onJump({ tab: 'countries' })}>
              Control <Icon name="arrowRight" className="h-3 w-3" />
            </button>
          </header>
          <div className="space-y-2 p-3">
            {countries
              .slice()
              .sort((a, b) => a.order - b.order)
              .map((c) => (
                <button
                  key={c.code}
                  onClick={() => onJump({ tab: 'countries', country: c.code })}
                  className="flex w-full items-center justify-between gap-2 rounded-md border border-towerLine bg-towerRaised px-3 py-2 text-left transition hover:border-jade/30"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <CountryFlag code={c.code} />
                    <span className="truncate text-xs font-semibold text-slate-200">{c.name}</span>
                  </span>
                  <span key={c.status} className={cn('shrink-0 rounded px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.08em] ring-1 ring-inset animate-pop-in', STATUS_TONE[c.status])}>
                    {c.status.replace('_', ' ')}
                  </span>
                </button>
              ))}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-md border border-towerLine bg-towerRaised p-2.5">
                <div className="hud-label">SKUs live</div>
                <div className="hud-num mt-0.5 font-display text-lg font-bold text-white">{products.filter((p) => p.published).length}</div>
              </div>
              <div className="rounded-md border border-towerLine bg-towerRaised p-2.5">
                <div className="hud-label">Vendors</div>
                <div className="hud-num mt-0.5 font-display text-lg font-bold text-white">{vendors.filter((v) => v.status === 'ACTIVE').length}</div>
              </div>
            </div>
          </div>
        </section>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <section className={cn(PANEL, 'overflow-hidden')}>
          <header className="flex items-center justify-between border-b border-towerLine px-4 py-3">
            <div>
              <h2 className="font-display text-sm font-bold text-white">Revenue by origin region</h2>
              <p className="text-[11px] text-slate-500">Gross merchandise value across all live markets</p>
            </div>
            <button className="btn-tower h-7 px-2 text-[10px]" onClick={() => onJump({ tab: 'finance' })}>
              Finance desk <Icon name="arrowRight" className="h-3 w-3" />
            </button>
          </header>
          <div className="p-4">
            <BarChart data={regionData.length ? regionData : [{ label: 'No sales', value: 0 }]} dark height={210} formatter={(v) => formatCompact(v, currency)} />
          </div>
        </section>

        <section className={cn(PANEL, 'overflow-hidden')}>
          <header className="border-b border-towerLine px-4 py-3">
            <h2 className="font-display text-sm font-bold text-white">Order pipeline</h2>
            <p className="text-[11px] text-slate-500">Live status distribution</p>
          </header>
          <div className="p-4">
            <Donut data={statusData.length ? statusData : [{ label: 'No orders', value: 1 }]} dark centerLabel="orders" centerValue={String(orders.length)} size={150} />
          </div>
        </section>
      </div>

      <section className={cn(PANEL, 'overflow-hidden')}>
        <header className="flex items-center justify-between border-b border-towerLine px-4 py-3">
          <div>
            <h2 className="font-display text-sm font-bold text-white">System event stream</h2>
            <p className="text-[11px] text-slate-500">Immutable audit trail, newest first</p>
          </div>
          <span className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-jade">
            <span className="h-1.5 w-1.5 rounded-full bg-jade animate-pulse-soft" /> live
          </span>
        </header>
        <div className="max-h-[320px] overflow-y-auto p-2">
          {audit.slice(0, 40).map((a) => (
            <div key={a.id} className="flex items-start gap-2 rounded-md px-2 py-1.5 hover:bg-white/[0.03]">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-jade/70" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-[10px] font-bold text-jade">{a.action}</span>
                  <span className="font-mono text-[9.5px] text-slate-500">{timeAgo(a.at)}</span>
                </div>
                <div className="text-[11px] text-slate-300">{a.detail}</div>
                <div className="font-mono text-[9.5px] text-slate-600">{a.actor}</div>
              </div>
            </div>
          ))}
          {audit.length === 0 && <div className="px-3 py-8 text-center font-mono text-[10px] uppercase tracking-[0.14em] text-slate-600">No events recorded</div>}
        </div>
      </section>
    </div>
  );
}

/* ----------------------------- priority queue ----------------------------- */

type PriorityTone = 'critical' | 'warn' | 'info' | 'clear';

interface Priority {
  id: string;
  tone: PriorityTone;
  label: string;
  detail: string;
  cta: string;
  icon: string;
  run: () => void;
}

const TONE_RING: Record<PriorityTone, string> = {
  critical: 'border-rose-400/30 bg-rose-400/[0.05]',
  warn: 'border-amber-400/30 bg-amber-400/[0.05]',
  info: 'border-sky-400/25 bg-sky-400/[0.04]',
  clear: 'border-towerLine bg-white/[0.02]',
};

const TONE_DOT: Record<PriorityTone, string> = {
  critical: 'bg-rose-400',
  warn: 'bg-amber-400',
  info: 'bg-sky-400',
  clear: 'bg-jade',
};

function PriorityQueue({ onJump }: { onJump: (t: JumpTarget) => void }) {
  const orders = useStore((s) => s.orders);
  const vendors = useStore((s) => s.vendors);
  const products = useStore((s) => s.products);
  const waitlist = useStore((s) => s.waitlist);

  const pendingKyc = vendors.filter((v) => v.status === 'PENDING_KYC' || v.status === 'INFO_REQUESTED');
  const lowStock = products.filter((p) => p.published && p.stock <= 20).sort((a, b) => a.stock - b.stock);
  const dispatchQueue = orders.filter((o) => ['CONFIRMED', 'PACKED'].includes(o.status));
  const cutoff = Date.now() - 1000 * 60 * 60 * 48;
  const stalled = orders.filter((o) => !['DELIVERED', 'CANCELLED'].includes(o.status) && new Date(o.createdAt).getTime() < cutoff);
  const saLeads = waitlist.filter((w) => w.country === 'SA');

  const items: Priority[] = [];

  if (pendingKyc.length) {
    items.push({
      id: 'kyc',
      tone: 'critical',
      label: `${pendingKyc.length} vendor KYC awaiting decision`,
      detail: pendingKyc
        .slice(0, 2)
        .map((v) => v.brand)
        .join(' · '),
      cta: 'Review queue',
      icon: 'shield',
      run: () => onJump({ tab: 'vendors', vendorId: pendingKyc[0]?.id }),
    });
  }
  if (dispatchQueue.length) {
    items.push({
      id: 'dispatch',
      tone: 'warn',
      label: `${dispatchQueue.length} orders need dispatch`,
      detail: `Oldest ${dispatchQueue[0]?.trackingId ?? '—'} · ${dispatchQueue[0]?.city ?? ''}`,
      cta: 'Open order',
      icon: 'truck',
      run: () => onJump({ tab: 'orders', orderId: dispatchQueue[0]?.id }),
    });
  }
  if (stalled.length) {
    items.push({
      id: 'stalled',
      tone: 'critical',
      label: `${stalled.length} orders stalled >48h`,
      detail: `${stalled[0]?.trackingId ?? '—'} · ${stalled[0]?.customerName ?? ''}`,
      cta: 'Inspect',
      icon: 'alert',
      run: () => onJump({ tab: 'orders', orderId: stalled[0]?.id }),
    });
  }
  if (lowStock.length) {
    items.push({
      id: 'stock',
      tone: 'warn',
      label: `${lowStock.length} live SKUs low on stock`,
      detail: `${lowStock[0]?.title ?? '—'} · ${lowStock[0]?.stock ?? 0} left`,
      cta: 'Open SKU',
      icon: 'layers',
      run: () => onJump({ tab: 'catalog', productId: lowStock[0]?.id }),
    });
  }
  if (saLeads.length) {
    items.push({
      id: 'waitlist',
      tone: 'info',
      label: `${saLeads.length} Saudi waitlist leads`,
      detail: `${saLeads.filter((w) => w.type === 'vendor').length} vendor pre-registrations`,
      cta: 'View market',
      icon: 'globe',
      run: () => onJump({ tab: 'countries', country: 'SA' }),
    });
  }
  if (!items.length) {
    items.push({
      id: 'clear',
      tone: 'clear',
      label: 'No open anomalies',
      detail: 'KYC, stock, dispatch and waitlist are all within tolerance',
      cta: 'Telemetry',
      icon: 'check',
      run: () => onJump({ tab: 'telemetry' }),
    });
  }

  return (
    <section className="hud-panel overflow-hidden">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-towerLine px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Icon name="alert" className="h-3.5 w-3.5 text-amber-300" />
          <h2 className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-slate-300">Priority queue</h2>
        </div>
        <span className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-slate-500">{items.length} signals</span>
      </header>
      <div className="reveal-stagger grid gap-2 p-2.5 sm:grid-cols-2 xl:grid-cols-3">
        {items.slice(0, 6).map((item) => (
          <button
            key={item.id}
            onClick={item.run}
            className={cn('group flex items-start gap-2.5 rounded-md border px-3 py-2.5 text-left transition hover:brightness-125', TONE_RING[item.tone])}
          >
            <span className={cn('mt-1 h-1.5 w-1.5 shrink-0 rounded-full', TONE_DOT[item.tone])} />
            <span className="min-w-0 flex-1">
              <span className="block text-[12px] font-semibold leading-snug text-slate-100">{item.label}</span>
              <span className="mt-0.5 block truncate font-mono text-[9.5px] uppercase tracking-[0.06em] text-slate-500">{item.detail}</span>
            </span>
            <span className="mt-0.5 flex shrink-0 items-center gap-1 font-mono text-[9px] font-bold uppercase tracking-[0.1em] text-jade opacity-70 transition group-hover:opacity-100">
              {item.cta}
              <Icon name="arrowRight" className="h-2.5 w-2.5" />
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------ ops briefing ------------------------------ */

function OpsBriefing({ onJump }: { onJump: (t: JumpTarget) => void }) {
  const orders = useStore((s) => s.orders);
  const vendors = useStore((s) => s.vendors);
  const products = useStore((s) => s.products);
  const waitlist = useStore((s) => s.waitlist);
  const countries = useStore((s) => s.countries);
  const currency = useStore((s) => s.currency);
  const cloudStatus = useCloudStore((s) => s.status);
  const syncing = useCloudStore((s) => s.syncing);
  const exportStore = useStore((s) => s.exportStore);
  const notify = useStore((s) => s.notify);

  const lines = useMemo(() => {
    const out: Array<{ tone: PriorityTone; text: string }> = [];
    const pendingKyc = vendors.filter((v) => v.status === 'PENDING_KYC' || v.status === 'INFO_REQUESTED');
    const dispatch = orders.filter((o) => ['CONFIRMED', 'PACKED'].includes(o.status));
    const cancelled = orders.filter((o) => o.status === 'CANCELLED');
    const lowStock = products.filter((p) => p.published && p.stock <= 20);
    const sa = waitlist.filter((w) => w.country === 'SA');
    const live = countries.filter((c) => c.status === 'LIVE');

    out.push({
      tone: 'info',
      text: `${live.length} market${live.length === 1 ? '' : 's'} live · ${products.filter((p) => p.published).length} published SKUs · ${vendors.filter((v) => v.status === 'ACTIVE').length} verified vendors on the floor.`,
    });
    if (pendingKyc.length) {
      out.push({ tone: 'critical', text: `${pendingKyc.length} vendor dossier${pendingKyc.length === 1 ? '' : 's'} blocked at KYC — oldest application ${timeAgo(pendingKyc[0].appliedAt)}.` });
    }
    if (dispatch.length) {
      out.push({ tone: 'warn', text: `${dispatch.length} paid order${dispatch.length === 1 ? '' : 's'} between confirmation and pack. Oldest ${dispatch[0].trackingId}.` });
    }
    if (lowStock.length) {
      out.push({ tone: 'warn', text: `${lowStock.length} live listing${lowStock.length === 1 ? '' : 's'} at or below 20 units; ${lowStock[0].title} is down to ${lowStock[0].stock}.` });
    }
    if (sa.length) {
      out.push({ tone: 'info', text: `Saudi Arabia holds ${sa.length} waitlist lead${sa.length === 1 ? '' : 's'} (${sa.filter((w) => w.type === 'vendor').length} vendor) ahead of the Q1 launch.` });
    }
    if (cancelled.length) {
      out.push({ tone: 'clear', text: `${cancelled.length} cancelled order${cancelled.length === 1 ? '' : 's'} on record; refunded exposure ${formatMoney(cancelled.reduce((s, o) => s + o.refunded, 0), currency)}.` });
    }
    out.push({
      tone: 'clear',
      text:
        cloudStatus === 'connected'
          ? 'Supabase link healthy — every mutation auto-pushes within two seconds.'
          : 'Running on the local demo database. Add Supabase keys in System to enable cloud persistence.',
    });
    return out;
  }, [orders, vendors, products, waitlist, countries, currency, cloudStatus]);

  const exportJson = () => {
    download(`bokataa-backup-${new Date().toISOString().slice(0, 10)}.json`, exportStore(), 'application/json');
    notify('Workspace JSON exported');
  };

  const sync = async () => {
    if (cloudStatus === 'local') {
      notify('Add Supabase keys, then rebuild to enable cloud sync.', 'error');
      return;
    }
    await useCloudStore.getState().push();
  };

  return (
    <section className={cn(PANEL, 'overflow-hidden')}>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-towerLine px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="grid h-6 w-6 place-items-center rounded border border-jade/30 bg-jade/10">
            <Icon name="sparkles" className="h-3.5 w-3.5 text-jade" />
          </span>
          <div>
            <h2 className="font-display text-sm font-bold text-white">Ops briefing</h2>
            <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-slate-500">Live state synthesis</p>
          </div>
        </div>
        <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-jade">J.A.R.V.I.S. · v2</span>
      </header>

      <div className="space-y-2 p-4">
        {lines.map((line, i) => (
          <div key={i} className="flex gap-2.5">
            <span className={cn('mt-1.5 h-1 w-1 shrink-0 rounded-full', TONE_DOT[line.tone])} />
            <p className="text-[12px] leading-relaxed text-slate-300">{line.text}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2 border-t border-towerLine bg-white/[0.015] px-4 py-3">
        <button className="btn-jade h-7 px-2.5 text-[10px]" onClick={() => onJump({ tab: 'vendors' })}>
          <Icon name="shield" className="h-3 w-3" /> KYC queue
        </button>
        <button className="btn-tower h-7 px-2.5 text-[10px]" onClick={() => onJump({ tab: 'orders' })}>
          <Icon name="truck" className="h-3 w-3" /> Dispatch board
        </button>
        <button className="btn-tower h-7 px-2.5 text-[10px]" onClick={() => onJump({ tab: 'countries', country: 'SA' })}>
          <Icon name="globe" className="h-3 w-3" /> Saudi pipeline
        </button>
        <button className="btn-tower h-7 px-2.5 text-[10px]" onClick={() => void sync()} disabled={syncing}>
          <Icon name="upload" className="h-3 w-3" /> Sync cloud
        </button>
        <button className="btn-tower h-7 px-2.5 text-[10px]" onClick={exportJson}>
          <Icon name="download" className="h-3 w-3" /> Export JSON
        </button>
      </div>
    </section>
  );
}

/* ------------------------------- countries ------------------------------- */

function CountriesTab({ focusCountry }: { focusCountry?: string }) {
  const countries = useStore((s) => s.countries);
  const waitlist = useStore((s) => s.waitlist);
  const updateCountry = useStore((s) => s.updateCountry);
  const addCountry = useStore((s) => s.addCountry);
  const notify = useStore((s) => s.notify);
  const currency = useStore((s) => s.currency);
  const orders = useStore((s) => s.orders);

  const [editing, setEditing] = useState<Country | null>(null);
  const [form, setForm] = useState<Country | null>(null);
  const [adding, setAdding] = useState(false);
  const [newCountry, setNewCountry] = useState({ code: '', name: '', status: 'COMING_SOON' as CountryStatus, currency: 'USD' as Currency, regions: '' });

  const openEdit = (c: Country) => {
    setEditing(c);
    setForm({ ...c });
  };

  useEffect(() => {
    if (!focusCountry) return;
    const c = countries.find((x) => x.code === focusCountry);
    if (c) openEdit(c);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusCountry]);

  const save = () => {
    if (!form) return;
    updateCountry(form.code, form);
    setEditing(null);
    notify(`${form.name} configuration saved`);
  };

  const waitlistCsv = () => {
    const header = 'Name,Email,Type,Country,City,Note,Created';
    const rows = waitlist.map((w) => [w.name, w.email, w.type, w.country, w.city, `"${w.note.replace(/"/g, "'")}"`, w.createdAt].join(','));
    download(`bokataa-waitlist-${new Date().toISOString().slice(0, 10)}.csv`, [header, ...rows].join('\n'), 'text/csv');
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        <Stat tone="dark" label="Live markets" value={countries.filter((c) => c.status === 'LIVE').length} note={`${countries.length} configured`} />
        <Stat tone="dark" label="Coming soon" value={countries.filter((c) => c.status === 'COMING_SOON').length} />
        <Stat tone="dark" label="Waitlist total" value={waitlist.length} note={`${waitlist.filter((w) => w.type === 'vendor').length} vendor leads`} />
        <Stat tone="dark" label="Saudi pre-registrations" value={waitlist.filter((w) => w.country === 'SA').length} />
      </div>

      <section className={PANEL}>
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-towerLine px-4 py-3">
          <div>
            <h2 className="font-display text-sm font-bold text-white">Country master control</h2>
            <p className="text-[11px] text-slate-500">Flip a market live in one click. Storefront, checkout and nav update instantly.</p>
          </div>
          <button className="btn-jade h-8 px-3 text-[11px]" onClick={() => setAdding(true)}>
            <Icon name="plus" className="h-3.5 w-3.5" /> Add country
          </button>
        </header>
        <div className="overflow-x-auto p-4">
          <table className="w-full min-w-[940px]">
            <thead>
              <tr>
                <th className={TH}>Country</th>
                <th className={TH}>Launch state</th>
                <th className={TH}>Currency</th>
                <th className={TH}>Base shipping</th>
                <th className={TH}>Free over</th>
                <th className={TH}>Tax</th>
                <th className={TH}>Orders</th>
                <th className={cn(TH, 'text-right')}>Configure</th>
              </tr>
            </thead>
            <tbody>
              {countries
                .slice()
                .sort((a, b) => a.order - b.order)
                .map((c) => (
                  <tr key={c.code} className="transition-colors hover:bg-white/[0.02]">
                    <td className={TD}>
                      <div className="flex items-center gap-2">
                        <CountryFlag code={c.code} className="h-4 w-6" />
                        <div>
                          <div className="font-sans font-semibold text-slate-100">{c.name}</div>
                          <div className="text-[10px] text-slate-500">
                            {c.code} · {c.regions.length} regions
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className={TD}>
                      <select className="tower-input h-7 w-36 text-[11px]" value={c.status} onChange={(e) => updateCountry(c.code, { status: e.target.value as CountryStatus })}>
                        <option value="LIVE">LIVE</option>
                        <option value="COMING_SOON">COMING SOON</option>
                        <option value="MAINTENANCE">MAINTENANCE</option>
                      </select>
                    </td>
                    <td className={TD}>{c.currency}</td>
                    <td className={TD}>{formatMoney(c.shippingFlat, currency)}</td>
                    <td className={TD}>{formatMoney(c.freeShippingThreshold, currency)}</td>
                    <td className={TD}>{c.taxRate}%</td>
                    <td className={TD}>{orders.filter((o) => o.country === c.code).length}</td>
                    <td className={cn(TD, 'text-right')}>
                      <button className="btn-tower h-7 px-2 text-[10px]" onClick={() => openEdit(c)}>
                        <Icon name="edit" className="h-3 w-3" /> Edit
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={PANEL}>
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-towerLine px-4 py-3">
          <div>
            <h2 className="font-display text-sm font-bold text-white">Expansion waitlist</h2>
            <p className="text-[11px] text-slate-500">Customers and early vendors waiting on the next country launch.</p>
          </div>
          <button className="btn-tower h-8 px-3 text-[11px]" onClick={waitlistCsv}>
            <Icon name="download" className="h-3.5 w-3.5" /> Export CSV
          </button>
        </header>
        <div className="overflow-x-auto p-4">
          <table className="w-full min-w-[760px]">
            <thead>
              <tr>
                <th className={TH}>Name</th>
                <th className={TH}>Email</th>
                <th className={TH}>Type</th>
                <th className={TH}>Market</th>
                <th className={TH}>City</th>
                <th className={TH}>Joined</th>
                <th className={TH}>Note</th>
              </tr>
            </thead>
            <tbody>
              {waitlist.map((w) => (
                <tr key={w.id}>
                  <td className={cn(TD, 'font-sans font-semibold text-slate-100')}>{w.name}</td>
                  <td className={TD}>{w.email}</td>
                  <td className={TD}>
                    <span className={cn('badge', w.type === 'vendor' ? 'badge-warn' : 'badge-neutral')}>{w.type}</span>
                  </td>
                  <td className={TD}>{w.country}</td>
                  <td className={TD}>{w.city}</td>
                  <td className={TD}>{formatDate(w.createdAt)}</td>
                  <td className={cn(TD, 'max-w-[260px] truncate font-sans')}>{w.note}</td>
                </tr>
              ))}
              {waitlist.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-sm text-slate-500">
                    No waitlist entries yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        dark
        width="max-w-2xl"
        title={form ? `Configure ${form.name}` : ''}
        subtitle="Hero, currency, shipping and tax rules for this market."
        footer={
          <div className="flex justify-end gap-2">
            <button className="btn-tower text-xs" onClick={() => setEditing(null)}>
              Cancel
            </button>
            <button className="btn-jade text-xs" onClick={save}>
              Save country
            </button>
          </div>
        }
      >
        {form && (
          <div className="grid gap-3 p-5 sm:grid-cols-2">
            <div>
              <label className="tower-label mb-1.5 block">Country name</label>
              <input className="tower-input text-xs" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="tower-label mb-1.5 block">Launch status</label>
              <select className="tower-input text-xs" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as CountryStatus })}>
                <option value="LIVE">LIVE</option>
                <option value="COMING_SOON">COMING SOON</option>
                <option value="MAINTENANCE">MAINTENANCE</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="tower-label mb-1.5 block">Hero title</label>
              <input className="tower-input text-xs" value={form.heroTitle} onChange={(e) => setForm({ ...form, heroTitle: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label className="tower-label mb-1.5 block">Hero subtitle</label>
              <input className="tower-input text-xs" value={form.heroSubtitle} onChange={(e) => setForm({ ...form, heroSubtitle: e.target.value })} />
            </div>
            <div>
              <label className="tower-label mb-1.5 block">Default currency</label>
              <select className="tower-input text-xs" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value as Currency })}>
                <option value="PKR">PKR</option>
                <option value="SAR">SAR</option>
                <option value="USD">USD</option>
              </select>
            </div>
            <div>
              <label className="tower-label mb-1.5 block">Tax rate %</label>
              <input className="tower-input text-xs" type="number" value={form.taxRate} onChange={(e) => setForm({ ...form, taxRate: Number(e.target.value) })} />
            </div>
            <div>
              <label className="tower-label mb-1.5 block">Flat shipping (PKR)</label>
              <input className="tower-input text-xs" type="number" value={form.shippingFlat} onChange={(e) => setForm({ ...form, shippingFlat: Number(e.target.value) })} />
            </div>
            <div>
              <label className="tower-label mb-1.5 block">Free shipping over (PKR)</label>
              <input className="tower-input text-xs" type="number" value={form.freeShippingThreshold} onChange={(e) => setForm({ ...form, freeShippingThreshold: Number(e.target.value) })} />
            </div>
            <div>
              <label className="tower-label mb-1.5 block">Express fee (PKR)</label>
              <input className="tower-input text-xs" type="number" value={form.expressFee} onChange={(e) => setForm({ ...form, expressFee: Number(e.target.value) })} />
            </div>
            <div>
              <label className="tower-label mb-1.5 block">Launch note</label>
              <input className="tower-input text-xs" value={form.launchNote} onChange={(e) => setForm({ ...form, launchNote: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label className="tower-label mb-1.5 block">Sourcing regions (comma separated)</label>
              <input
                className="tower-input text-xs"
                value={form.regions.join(', ')}
                onChange={(e) => setForm({ ...form, regions: e.target.value.split(',').map((r) => r.trim()).filter(Boolean) })}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="tower-label mb-1.5 block">Coming-soon teaser categories (comma separated)</label>
              <input
                className="tower-input text-xs"
                value={form.comingSoonCategories.join(', ')}
                onChange={(e) => setForm({ ...form, comingSoonCategories: e.target.value.split(',').map((r) => r.trim()).filter(Boolean) })}
              />
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={adding}
        onClose={() => setAdding(false)}
        dark
        width="max-w-lg"
        title="Add a country to the roadmap"
        subtitle="New markets start as COMING_SOON and appear on the storefront roadmap."
        footer={
          <div className="flex justify-end gap-2">
            <button className="btn-tower text-xs" onClick={() => setAdding(false)}>
              Cancel
            </button>
            <button
              className="btn-jade text-xs"
              onClick={() => {
                if (!newCountry.code.trim() || !newCountry.name.trim()) {
                  notify('Country code and name are required.', 'error');
                  return;
                }
                addCountry({
                  code: newCountry.code.trim().slice(0, 2),
                  name: newCountry.name.trim(),
                  flag: newCountry.code.trim().slice(0, 2).toUpperCase(),
                  status: newCountry.status,
                  currency: newCountry.currency,
                  regions: newCountry.regions.split(',').map((r) => r.trim()).filter(Boolean),
                });
                setAdding(false);
                setNewCountry({ code: '', name: '', status: 'COMING_SOON', currency: 'USD', regions: '' });
              }}
            >
              Add market
            </button>
          </div>
        }
      >
        <div className="grid gap-3 p-5 sm:grid-cols-2">
          <div>
            <label className="tower-label mb-1.5 block">ISO code</label>
            <input className="tower-input text-xs uppercase" maxLength={2} value={newCountry.code} onChange={(e) => setNewCountry({ ...newCountry, code: e.target.value.toUpperCase() })} placeholder="TR" />
          </div>
          <div>
            <label className="tower-label mb-1.5 block">Country name</label>
            <input className="tower-input text-xs" value={newCountry.name} onChange={(e) => setNewCountry({ ...newCountry, name: e.target.value })} placeholder="Turkey" />
          </div>
          <div>
            <label className="tower-label mb-1.5 block">Status</label>
            <select className="tower-input text-xs" value={newCountry.status} onChange={(e) => setNewCountry({ ...newCountry, status: e.target.value as CountryStatus })}>
              <option value="COMING_SOON">COMING SOON</option>
              <option value="LIVE">LIVE</option>
              <option value="MAINTENANCE">MAINTENANCE</option>
            </select>
          </div>
          <div>
            <label className="tower-label mb-1.5 block">Currency</label>
            <select className="tower-input text-xs" value={newCountry.currency} onChange={(e) => setNewCountry({ ...newCountry, currency: e.target.value as Currency })}>
              <option value="USD">USD</option>
              <option value="PKR">PKR</option>
              <option value="SAR">SAR</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="tower-label mb-1.5 block">Regions</label>
            <input className="tower-input text-xs" value={newCountry.regions} onChange={(e) => setNewCountry({ ...newCountry, regions: e.target.value })} placeholder="Aegean, Anatolia, Cappadocia" />
          </div>
        </div>
      </Modal>
    </div>
  );
}

/* -------------------------------- vendors -------------------------------- */

function VendorsTab({ focusVendorId }: { focusVendorId?: string }) {
  const vendors = useStore((s) => s.vendors);
  const products = useStore((s) => s.products);
  const orders = useStore((s) => s.orders);
  const currency = useStore((s) => s.currency);
  const approveVendor = useStore((s) => s.approveVendor);
  const requestInfo = useStore((s) => s.requestVendorInfo);
  const suspendVendor = useStore((s) => s.suspendVendor);
  const reactivateVendor = useStore((s) => s.reactivateVendor);
  const setVendorCommission = useStore((s) => s.setVendorCommission);

  const [filter, setFilter] = useState('all');
  const [dossier, setDossier] = useState<Vendor | null>(null);
  const [commission, setCommission] = useState('10');
  const [note, setNote] = useState('');

  const rows = vendors.filter((v) => (filter === 'all' ? true : filter === 'pending' ? v.status === 'PENDING_KYC' || v.status === 'INFO_REQUESTED' : v.status === filter));

  const open = (v: Vendor) => {
    setDossier(v);
    setCommission(String(v.commissionRate));
    setNote('');
  };

  useEffect(() => {
    if (!focusVendorId) return;
    const v = vendors.find((x) => x.id === focusVendorId);
    if (v) open(v);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusVendorId]);

  return (
    <div className="space-y-4">
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        <Stat tone="dark" label="Active vendors" value={<CountUp value={vendors.filter((v) => v.status === 'ACTIVE').length} format={(n) => String(Math.round(n))} />} />
        <Stat tone="dark" label="Pending KYC" value={<CountUp value={vendors.filter((v) => v.status === 'PENDING_KYC').length} format={(n) => String(Math.round(n))} />} pulse />
        <Stat tone="dark" label="Info requested" value={<CountUp value={vendors.filter((v) => v.status === 'INFO_REQUESTED').length} format={(n) => String(Math.round(n))} />} />
        <Stat tone="dark" label="Suspended" value={<CountUp value={vendors.filter((v) => v.status === 'SUSPENDED').length} format={(n) => String(Math.round(n))} />} />
      </div>

      <section className={PANEL}>
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-towerLine px-4 py-3">
          <div>
            <h2 className="font-display text-sm font-bold text-white">Vendor governance & KYC queue</h2>
            <p className="text-[11px] text-slate-500">Inspect dossiers, verify tax and origin proof, set commission and unlock storefronts.</p>
          </div>
          <select className="tower-input h-8 w-44 text-xs" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">All vendors</option>
            <option value="pending">Needs review</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
          </select>
        </header>
        <div className="overflow-x-auto p-4">
          <table className="w-full min-w-[900px]">
            <thead>
              <tr>
                <th className={TH}>Vendor</th>
                <th className={TH}>Origin</th>
                <th className={TH}>KYC</th>
                <th className={TH}>Commission</th>
                <th className={TH}>SKUs</th>
                <th className={TH}>Applied</th>
                <th className={cn(TH, 'text-right')}>Review</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((v) => (
                <tr key={v.id} className="transition-colors duration-300 hover:bg-white/[0.035]">
                  <td className={TD}>
                    <div className="font-sans font-semibold text-slate-100">{v.brand}</div>
                    <div className="text-[10px] text-slate-500">
                      {v.ownerName} · {v.email}
                    </div>
                  </td>
                  <td className={cn(TD, 'font-sans')}>
                    {v.city}, {v.region}
                  </td>
                  <td className={TD}>
                    <span key={v.status} className={cn('badge animate-pop-in', v.status === 'ACTIVE' ? 'badge-live' : v.status === 'SUSPENDED' ? 'badge-danger' : 'badge-warn')}>
                      {v.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className={TD}>{v.commissionRate}%</td>
                  <td className={TD}>{products.filter((p) => p.vendorId === v.id).length}</td>
                  <td className={TD}>{formatDate(v.appliedAt)}</td>
                  <td className={cn(TD, 'text-right')}>
                    <button className="btn-tower h-7 px-2 text-[10px]" onClick={() => open(v)}>
                      <Icon name="shield" className="h-3 w-3" /> Dossier
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Modal
        open={Boolean(dossier)}
        onClose={() => setDossier(null)}
        dark
        width="max-w-3xl"
        title={dossier?.brand ?? ''}
        subtitle={dossier ? `${dossier.ownerName} · ${dossier.email} · ${dossier.phone}` : ''}
        footer={
          dossier ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <label className="tower-label">Commission %</label>
                <input className="tower-input h-8 w-20 text-xs" type="number" min="5" max="30" value={commission} onChange={(e) => setCommission(e.target.value)} />
                <button className="btn-tower h-8 px-2 text-[10px]" onClick={() => setVendorCommission(dossier.id, Number(commission))}>
                  Apply rate
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                <button className="btn-tower h-8 text-[11px]" onClick={() => requestInfo(dossier.id, note || 'Please confirm origin authenticity documentation and current bank details.')}>
                  Request info
                </button>
                {dossier.status === 'ACTIVE' ? (
                  <button className="btn h-8 bg-rose-600 px-3 text-[11px] text-white hover:bg-rose-700" onClick={() => suspendVendor(dossier.id)}>
                    Suspend storefront
                  </button>
                ) : (
                  <>
                    <button className="btn-jade h-8 text-[11px]" onClick={() => approveVendor(dossier.id, Number(commission))}>
                      Approve vendor
                    </button>
                    {dossier.status === 'SUSPENDED' && (
                      <button className="btn-tower h-8 text-[11px]" onClick={() => reactivateVendor(dossier.id)}>
                        Reactivate
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          ) : null
        }
      >
        {dossier && (
          <div className="space-y-4 p-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-md border border-towerLine bg-towerRaised p-3">
                <div className="tower-label">Business registration / NTN</div>
                <div className="mt-1 font-mono text-sm text-slate-100">{dossier.ntn}</div>
              </div>
              <div className="rounded-md border border-towerLine bg-towerRaised p-3">
                <div className="tower-label">Payout IBAN</div>
                <div className="mt-1 font-mono text-sm text-slate-100">{dossier.iban}</div>
              </div>
              <div className="rounded-md border border-towerLine bg-towerRaised p-3">
                <div className="tower-label">Origin</div>
                <div className="mt-1 text-sm text-slate-100">
                  {dossier.city}, {dossier.region}
                </div>
                <div className="text-[10px] text-slate-500">Trading since {dossier.since}</div>
              </div>
              <div className="rounded-md border border-towerLine bg-towerRaised p-3">
                <div className="tower-label">Storefront performance</div>
                <div className="mt-1 text-sm text-slate-100">
                  {products.filter((p) => p.vendorId === dossier.id).length} SKUs · {orders.filter((o) => o.items.some((i) => i.vendorId === dossier.id)).length} orders
                </div>
              </div>
            </div>

            <div>
              <div className="tower-label mb-1.5">Origin authenticity proof</div>
              <div className="flex flex-wrap gap-1.5">
                {dossier.certifications.length ? (
                  dossier.certifications.map((c) => (
                    <span key={c} className="badge badge-mint">
                      {c}
                    </span>
                  ))
                ) : (
                  <span className="text-[11px] text-slate-500">No certifications uploaded.</span>
                )}
              </div>
            </div>

            <div>
              <div className="tower-label mb-1.5">Vendor story</div>
              <p className="rounded-md border border-towerLine bg-towerRaised p-3 text-[11px] leading-relaxed text-slate-300">{dossier.story}</p>
            </div>

            <div>
              <div className="tower-label mb-1.5">Admin note (sent with info requests)</div>
              <textarea className="tower-input min-h-[70px] text-xs" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Explain what is missing from the dossier…" />
            </div>

            {dossier.adminNote && <div className="rounded-md border border-amber-400/30 bg-amber-400/5 p-3 text-[11px] text-amber-200">Previous note: {dossier.adminNote}</div>}

            <div className="flex flex-wrap gap-3 font-mono text-[10px] text-slate-500">
              <span>Applied {formatDate(dossier.appliedAt)}</span>
              <span>·</span>
              <span>
                Gross to date {formatMoney(orders.filter((o) => o.items.some((i) => i.vendorId === dossier.id)).reduce((s, o) => s + o.total, 0), currency)}
              </span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
