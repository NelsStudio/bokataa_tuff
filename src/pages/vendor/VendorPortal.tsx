import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore, vendorPayoutSummary, vendorRevenue } from '../../store/store';
import { ORDER_STAGES, STAGE_LABEL, type Order, type OrderStage, type Product } from '../../types';
import { cn, formatDate, formatDateTime, formatMoney } from '../../lib/format';
import { generateListing } from '../../lib/listing';
import { Icon } from '../../components/Icon';
import { BokataaLogo } from '../../components/Brand';
import { ProductArt } from '../../components/ProductArt';
import { ProductImage } from '../../components/ProductImage';
import { BarChart, ProgressBar } from '../../components/Charts';
import { CountUp, Modal, QtyStepper, Stat, Tabs, Toggle } from '../../components/ui';

type TabId = 'overview' | 'catalog' | 'orders' | 'earnings';

const CATEGORIES = [
  'Gourmet & Pantry',
  'Natural Wellness & Oils',
  'Regional Crafts & Heritage',
  'Textiles & Leather',
  'Sports & Handcrafted Goods',
];

const MOTIFS = [
  'salt',
  'saltBowl',
  'saltGrinder',
  'lamp',
  'mango',
  'mangoSlice',
  'jar',
  'marmalade',
  'citrus',
  'oil',
  'apricot',
  'bottle',
  'driedFruit',
  'bowl',
  'walnut',
  'nuts',
  'rice',
  'sack',
  'riceBowl',
  'chai',
  'cup',
  'spice',
  'honey',
  'honeycomb',
  'chappal',
  'leather',
  'sole',
  'pottery',
  'vase',
  'tile',
  'cricket',
  'ball',
  'stitch',
  'gloves',
  'shawl',
  'embroidery',
  'thread',
  'ajrak',
  'blockPrint',
  'khussa',
  'pakol',
  'wool',
  'figs',
  'giftBox',
  'masala',
  'tin',
  'saffron',
  'vial',
];

const PALETTES = [
  'emerald',
  'rose',
  'amber',
  'gold',
  'cobalt',
  'indigo',
  'clay',
  'maroon',
  'sand',
  'plum',
  'greenLight',
  'amberDeep',
  'sandDeep',
  'maroonDeep',
  'clayLight',
  'plumLight',
];

const COURIERS = ['TCS Express', 'Leopards Courier', 'M&P Express', 'BlueEX', 'Pakistan Post', 'Bokataa Rider Network'];

interface ProductFormState {
  title: string;
  category: string;
  region: string;
  city: string;
  price: string;
  stock: string;
  unit: string;
  batch: string;
  harvest: string;
  shelfLife: string;
  storage: string;
  description: string;
  bullets: string;
  tags: string;
  certifications: string;
  motifs: string[];
  palette: string;
  express: boolean;
  featured: boolean;
  published: boolean;
}

function emptyForm(region: string, city: string): ProductFormState {
  return {
    title: '',
    category: CATEGORIES[0],
    region,
    city,
    price: '',
    stock: '25',
    unit: '500 g',
    batch: '',
    harvest: '',
    shelfLife: '',
    storage: '',
    description: '',
    bullets: '',
    tags: '',
    certifications: 'Origin authenticity proof',
    motifs: ['jar'],
    palette: 'emerald',
    express: true,
    featured: false,
    published: true,
  };
}

function formFromProduct(p: Product): ProductFormState {
  return {
    title: p.title,
    category: p.category,
    region: p.region,
    city: p.city,
    price: String(p.price),
    stock: String(p.stock),
    unit: p.unit,
    batch: p.batch,
    harvest: p.harvest,
    shelfLife: p.shelfLife,
    storage: p.storage,
    description: p.description,
    bullets: p.bullets.join('\n'),
    tags: p.tags.join(', '),
    certifications: p.certifications.join(', '),
    motifs: p.motifs.length ? p.motifs : ['jar'],
    palette: p.palette,
    express: p.express,
    featured: p.featured,
    published: p.published,
  };
}

export default function VendorPortal() {
  const vendors = useStore((s) => s.vendors);
  const products = useStore((s) => s.products);
  const orders = useStore((s) => s.orders);
  const payouts = useStore((s) => s.payouts);
  const countries = useStore((s) => s.countries);
  const currency = useStore((s) => s.currency);
  const activeVendorId = useStore((s) => s.activeVendorId);
  const setActiveVendorId = useStore((s) => s.setActiveVendorId);
  const createProduct = useStore((s) => s.createProduct);
  const updateProduct = useStore((s) => s.updateProduct);
  const deleteProduct = useStore((s) => s.deleteProduct);
  const advanceOrder = useStore((s) => s.advanceOrder);
  const requestPayout = useStore((s) => s.requestPayout);
  const notify = useStore((s) => s.notify);

  const [tab, setTab] = useState<TabId>('overview');
  const [editing, setEditing] = useState<Product | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<ProductFormState>(emptyForm('Punjab', 'Lahore'));
  const [dispatchOrder, setDispatchOrder] = useState<Order | null>(null);
  const [courier, setCourier] = useState(COURIERS[0]);
  const [rider, setRider] = useState('Imran Yousaf · 0300-4412211');
  const [slipOrder, setSlipOrder] = useState<Order | null>(null);
  const [payoutOpen, setPayoutOpen] = useState(false);
  const [payoutAmount, setPayoutAmount] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const vendor = vendors.find((v) => v.id === activeVendorId) ?? vendors.find((v) => v.status === 'ACTIVE') ?? vendors[0];

  const myProducts = useMemo(() => products.filter((p) => p.vendorId === vendor?.id), [products, vendor?.id]);
  const myOrders = useMemo(
    () => orders.filter((o) => o.items.some((i) => i.vendorId === vendor?.id)),
    [orders, vendor?.id],
  );
  const openOrders = myOrders.filter((o) => o.status !== 'CANCELLED' && laneStage(o) !== 'DELIVERED');
  const revenue = vendor ? vendorRevenue(orders, vendor.id) : { gross: 0, units: 0, orderCount: 0 };
  const summary = vendor
    ? vendorPayoutSummary(orders, payouts, vendor)
    : { gross: 0, commission: 0, net: 0, paid: 0, pending: 0, available: 0 };

  const lowStock = myProducts.filter((p) => p.stock <= 20).sort((a, b) => a.stock - b.stock);

  const last7 = useMemo(() => {
    const days: Array<{ label: string; value: number }> = [];
    for (let i = 6; i >= 0; i -= 1) {
      const day = new Date();
      day.setHours(0, 0, 0, 0);
      day.setDate(day.getDate() - i);
      const next = new Date(day);
      next.setDate(next.getDate() + 1);
      const total = myOrders
        .filter((o) => {
          const at = new Date(o.createdAt).getTime();
          return o.status !== 'CANCELLED' && at >= day.getTime() && at < next.getTime();
        })
        .reduce(
          (sum, o) =>
            sum + o.items.filter((i) => i.vendorId === vendor?.id).reduce((s, i) => s + i.unitPrice * i.qty, 0),
          0,
        );
      days.push({ label: day.toLocaleDateString('en-GB', { weekday: 'short' }), value: total });
    }
    return days;
  }, [myOrders, vendor?.id]);

  const topSkus = useMemo(() => {
    const map = new Map<string, { title: string; units: number; revenue: number }>();
    for (const o of myOrders) {
      if (o.status === 'CANCELLED') continue;
      for (const i of o.items) {
        if (i.vendorId !== vendor?.id) continue;
        const cur = map.get(i.productId) ?? { title: i.title, units: 0, revenue: 0 };
        cur.units += i.qty;
        cur.revenue += i.unitPrice * i.qty;
        map.set(i.productId, cur);
      }
    }
    return [...map.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5);
  }, [myOrders, vendor?.id]);

  const sla = useMemo(() => {
    const judged = myOrders.filter((o) => ['DISPATCHED', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(o.status));
    if (!judged.length) return 100;
    const onTime = judged.filter((o) => o.timeline.some((t) => t.stage === 'DISPATCHED')).length;
    return Math.round((onTime / judged.length) * 100);
  }, [myOrders]);

  if (!vendor) {
    return <div className="p-10 text-center text-body">No vendor profile available. Submit an application first.</div>;
  }

  const startCreate = () => {
    setEditing(null);
    setForm(emptyForm(vendor.region, vendor.city));
    setFormOpen(true);
  };

  const startEdit = (p: Product) => {
    setEditing(p);
    setForm(formFromProduct(p));
    setFormOpen(true);
  };

  const runGenerator = () => {
    if (!form.title.trim()) {
      notify('Add a product title first so the generator has an anchor.', 'error');
      return;
    }
    const out = generateListing({
      title: form.title,
      category: form.category,
      region: form.region,
      city: form.city,
      unit: form.unit,
      tags: form.tags,
    });
    setForm((f) => ({
      ...f,
      description: out.description,
      bullets: out.bullets.join('\n'),
      harvest: out.harvest,
      storage: out.storage,
      shelfLife: out.shelfLife,
      tags: out.tags.join(', '),
    }));
    notify('AI listing copy drafted — review before publishing');
  };

  const saveForm = () => {
    const price = Number(form.price);
    if (!form.title.trim()) {
      notify('A listing needs a title.', 'error');
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      notify('Enter a valid price in PKR.', 'error');
      return;
    }
    if (!form.region.trim() || !form.city.trim()) {
      notify('Origin region and city are required for the traceability passport.', 'error');
      return;
    }
    const payload = {
      title: form.title.trim(),
      category: form.category,
      region: form.region.trim(),
      city: form.city.trim(),
      price: Math.round(price),
      stock: Math.max(0, Number(form.stock) || 0),
      unit: form.unit.trim() || '1 unit',
      tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
      batch: form.batch.trim() || `${form.region.slice(0, 3).toUpperCase()}-${String(Date.now()).slice(-5)}`,
      harvest: form.harvest.trim() || 'Current batch',
      shelfLife: form.shelfLife.trim() || 'See pack label',
      storage: form.storage.trim() || 'Store in a cool, dry place',
      certifications: form.certifications.split(',').map((t) => t.trim()).filter(Boolean),
      description: form.description.trim(),
      bullets: form.bullets.split('\n').map((t) => t.trim()).filter(Boolean),
      motifs: form.motifs.length ? form.motifs : ['jar'],
      palette: form.palette,
      express: form.express,
      featured: form.featured,
      published: form.published,
      vendorId: vendor.id,
    };
    if (editing) {
      updateProduct(editing.id, payload);
    } else {
      createProduct(payload);
    }
    setFormOpen(false);
  };

  /** This vendor's own lane in the order. Legacy orders without lanes fall back
   *  to the order status only when this vendor is the sole seller involved. */
  function laneStage(order: Order): OrderStage {
    const lane = order.fulfillment?.find((f) => f.vendorId === vendor?.id);
    if (lane) return lane.stage;
    // Legacy orders (no lanes) were advanced globally, so every vendor starts at
    // the order's recorded stage the first time they touch it.
    return order.status === 'CANCELLED' ? 'PLACED' : (order.status as OrderStage);
  }

  const laneIndex = (order: Order) => ORDER_STAGES.indexOf(laneStage(order));

  const nextStage = (order: Order): OrderStage | null => {
    const idx = laneIndex(order);
    if (idx < 0 || idx >= ORDER_STAGES.length - 1) return null;
    return ORDER_STAGES[idx + 1];
  };

  const advance = (order: Order) => {
    const next = nextStage(order);
    if (!next) {
      notify('This order is already delivered.', 'info');
      return;
    }
    if (next === 'DISPATCHED') {
      setDispatchOrder(order);
      setCourier(COURIERS[0]);
      setRider('Imran Yousaf · 0300-4412211');
      return;
    }
    const notes: Record<string, string> = {
      CONFIRMED: 'Vendor accepted the order and reserved stock at origin.',
      PACKED: 'Origin verified, batch checked and packed for handover to the courier.',
      OUT_FOR_DELIVERY: 'Rider is en route to the delivery address.',
      DELIVERED: 'Delivered and signed for. Buyer protection window opened.',
    };
    advanceOrder(order.id, next, notes[next], { vendorId: vendor.id });
    if (next === 'DELIVERED') setTab('earnings');
  };

  const confirmDispatch = () => {
    if (!dispatchOrder) return;
    advanceOrder(dispatchOrder.id, 'DISPATCHED', `Dispatched via ${courier}. Rider ${rider}.`, {
      courier,
      rider,
      vendorId: vendor.id,
    });
    setDispatchOrder(null);
  };

  const submitPayout = () => {
    const amount = Number(payoutAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      notify('Enter a payout amount.', 'error');
      return;
    }
    if (amount > summary.available) {
      notify(`Available balance is ${formatMoney(summary.available, currency)}.`, 'error');
      return;
    }
    requestPayout(vendor.id, Math.round(amount));
    setPayoutAmount('');
    setPayoutOpen(false);
  };

  const vendorOrders = (order: Order) => order.items.filter((i) => i.vendorId === vendor.id);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <BokataaLogo className="h-5" />
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-forest">Vendor Command Portal</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-semibold text-ink">{vendor.brand}</h1>
          <p className="mt-1 text-sm text-body">
            {vendor.city}, {vendor.region} · {vendor.country} · {vendor.commissionRate}% platform commission
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Operating as</label>
          <select
            className="input h-9 max-w-[260px] text-xs"
            value={vendor.id}
            onChange={(e) => setActiveVendorId(e.target.value)}
          >
            {vendors.map((v) => (
              <option key={v.id} value={v.id}>
                {v.brand} — {v.status.replace('_', ' ')}
              </option>
            ))}
          </select>
          <button className="btn-outline h-9 text-xs" onClick={startCreate}>
            <Icon name="plus" className="h-4 w-4" /> New listing
          </button>
        </div>
      </div>

      {vendor.status !== 'ACTIVE' && (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <strong className="font-bold">{vendor.status.replace('_', ' ')}</strong> — this storefront is not publicly visible.
          {vendor.adminNote ? ` Admin note: ${vendor.adminNote}` : ' Complete KYC review in the Control Tower to unlock the storefront.'}
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { id: 'overview', label: 'Analytics overview' },
            { id: 'catalog', label: 'Catalog & origin', count: myProducts.length },
            { id: 'orders', label: 'Dispatch desk', count: openOrders.length },
            { id: 'earnings', label: 'Earnings & payouts' },
          ]}
        />
        <span className="text-[11px] text-slate-500">
          Storefront: <Link className="font-semibold text-forest hover:underline" to={`/shop?vendor=${vendor.id}`}>View public storefront</Link>
        </span>
      </div>

      {tab === 'overview' && (
        <div className="mt-5 space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat
              label="Gross sales"
              value={<CountUp value={revenue.gross} format={(n) => formatMoney(Math.round(n), currency)} />}
              note={`${revenue.orderCount} orders`}
              icon={<Icon name="money" className="h-4 w-4" />}
            />
            <Stat
              label="Net after commission"
              value={<CountUp value={summary.net} format={(n) => formatMoney(Math.round(n), currency)} />}
              note={`${vendor.commissionRate}% retained by Bokataa`}
              icon={<Icon name="chart" className="h-4 w-4" />}
            />
            <Stat
              label="Fulfilment SLA"
              value={<CountUp value={sla} format={(n) => `${Math.round(n)}%`} />}
              note={`${openOrders.length} open orders`}
              trend={sla >= 95 ? 'On target' : 'Watch'}
              icon={<Icon name="truck" className="h-4 w-4" />}
              pulse
            />
            <Stat
              label="Units shipped"
              value={<CountUp value={revenue.units} format={(n) => String(Math.round(n))} />}
              note={`${myProducts.filter((p) => p.published).length} live listings`}
              icon={<Icon name="package" className="h-4 w-4" />}
            />
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            <div className="rounded-xl border border-line bg-white p-4 lg:col-span-2">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-sm font-bold text-ink">Net revenue · last 7 days</h2>
                <span className="text-[11px] text-slate-500">PKR base, converted at checkout</span>
              </div>
              <BarChart data={last7} formatter={(v) => formatMoney(v, currency)} height={190} />
            </div>
            <div className="rounded-xl border border-line bg-white p-4">
              <h2 className="font-display text-sm font-bold text-ink">Top SKUs by revenue</h2>
              <div className="mt-3 space-y-3">
                {topSkus.length === 0 && <p className="text-xs text-body">No sales recorded yet.</p>}
                {topSkus.map((s, i) => (
                  <div key={s.title}>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-medium text-ink">{i + 1}. {s.title}</span>
                      <span className="shrink-0 tabular-nums text-body">{formatMoney(s.revenue, currency)}</span>
                    </div>
                    <div className="mt-1.5">
                      <ProgressBar value={s.revenue} max={topSkus[0].revenue || 1} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-xl border border-line bg-white p-4">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-sm font-bold text-ink">Open fulfilment queue</h2>
                <button className="text-[11px] font-semibold text-forest hover:underline" onClick={() => setTab('orders')}>
                  Open dispatch desk
                </button>
              </div>
              <div className="space-y-2">
                {openOrders.slice(0, 4).map((o) => (
                  <div key={o.id} className="flex items-center justify-between gap-2 rounded-lg border border-line px-3 py-2">
                    <div>
                      <div className="font-mono text-xs font-semibold text-ink">{o.trackingId}</div>
                      <div className="text-[11px] text-slate-500">{o.city} · {formatDate(o.createdAt)}</div>
                    </div>
                    <span className="badge badge-neutral">{STAGE_LABEL[o.status] ?? o.status}</span>
                  </div>
                ))}
                {openOrders.length === 0 && <p className="text-xs text-body">Nothing awaiting action — all caught up.</p>}
              </div>
            </div>
            <div className="rounded-xl border border-line bg-white p-4">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-sm font-bold text-ink">Low stock warning</h2>
                <button className="text-[11px] font-semibold text-forest hover:underline" onClick={() => setTab('catalog')}>
                  Manage catalog
                </button>
              </div>
              <div className="space-y-2">
                {lowStock.slice(0, 4).map((p) => (
                  <div key={p.id} className="flex items-center gap-3 rounded-lg border border-line px-3 py-2">
                    <div className="h-9 w-9 overflow-hidden rounded-md border border-line">
                      <ProductImage product={p} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-semibold text-ink">{p.title}</div>
                      <div className="text-[11px] text-slate-500">{formatMoney(p.price, currency)} · {p.unit}</div>
                    </div>
                    <span className={cn('text-[11px] font-bold', p.stock === 0 ? 'text-rose-600' : 'text-amber-600')}>
                      {p.stock === 0 ? 'Out' : `${p.stock} left`}
                    </span>
                    <button className="btn-ghost h-7 px-2 text-[11px]" onClick={() => startEdit(p)}>
                      Restock
                    </button>
                  </div>
                ))}
                {lowStock.length === 0 && <p className="text-xs text-body">All listings are comfortably stocked.</p>}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'catalog' && (
        <div className="mt-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-body">
              {myProducts.length} listings · {myProducts.filter((p) => p.published).length} live ·{' '}
              {myProducts.filter((p) => p.featured).length} featured on the homepage
            </p>
            <button className="btn-primary h-9 text-xs" onClick={startCreate}>
              <Icon name="plus" className="h-4 w-4" /> Add origin listing
            </button>
          </div>
          <div className="overflow-x-auto rounded-xl border border-line bg-white">
            <table className="table-dense w-full min-w-[880px]">
              <thead>
                <tr>
                  <th>Listing</th>
                  <th>Origin</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {myProducts.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <div className="h-10 w-10 shrink-0 overflow-hidden rounded-md border border-line">
                          <ProductImage product={p} />
                        </div>
                        <div className="min-w-0">
                          <Link to={`/product/${p.id}`} className="block max-w-[240px] truncate text-xs font-semibold text-ink hover:text-forest">
                            {p.title}
                          </Link>
                          <div className="text-[11px] text-slate-500">{p.category} · {p.unit}</div>
                        </div>
                      </div>
                    </td>
                    <td className="text-xs text-body">{p.city}, {p.region}</td>
                    <td className="text-xs font-semibold tabular-nums text-ink">{formatMoney(p.price, currency)}</td>
                    <td>
                      <span className={cn('text-xs font-semibold tabular-nums', p.stock === 0 ? 'text-rose-600' : p.stock <= 20 ? 'text-amber-600' : 'text-ink')}>
                        {p.stock}
                      </span>
                    </td>
                    <td>
                      <div className="flex flex-wrap gap-1">
                        <span className={cn('badge', p.moderation === 'REJECTED' ? 'badge-danger' : p.moderation === 'PENDING' ? 'badge-warn' : p.published ? 'badge-live' : 'badge-neutral')}>
                          {p.moderation === 'PENDING' ? 'In review' : p.moderation === 'REJECTED' ? 'Rejected' : p.published ? 'Live' : 'Hidden'}
                        </span>
                        {p.moderation === 'REJECTED' && p.moderationNote && (
                          <span className="text-[10px] text-rose-600">{p.moderationNote}</span>
                        )}
                        {p.featured && <span className="badge badge-mint">Featured</span>}
                        {p.stock === 0 && <span className="badge badge-warn">Restocking</span>}
                      </div>
                    </td>
                    <td>
                      <div className="flex justify-end gap-1">
                        <button className="btn-ghost h-7 px-2 text-[11px]" onClick={() => startEdit(p)}>
                          <Icon name="edit" className="h-3.5 w-3.5" /> Edit
                        </button>
                        <Link to={`/product/${p.id}`} className="btn-ghost h-7 px-2 text-[11px]">
                          <Icon name="eye" className="h-3.5 w-3.5" /> View
                        </Link>
                        <button className="btn-ghost h-7 px-2 text-[11px] text-rose-600 hover:bg-rose-50" onClick={() => setDeleteTarget(p)}>
                          <Icon name="trash" className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {myProducts.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-sm text-body">
                      No listings yet. Add your first origin product to open the storefront.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'orders' && (
        <div className="mt-5 space-y-3">
          {myOrders.length === 0 && (
            <div className="rounded-xl border border-dashed border-line bg-alabaster px-6 py-12 text-center text-sm text-body">
              No orders have included your listings yet.
            </div>
          )}
          {myOrders.map((o) => {
            const mine = vendorOrders(o);
            const myTotal = mine.reduce((s, i) => s + i.unitPrice * i.qty, 0);
            const next = nextStage(o);
            const lane = laneStage(o);
            const otherVendors = new Set(o.items.filter((i) => i.vendorId !== vendor.id).map((i) => i.vendorId)).size;
            return (
              <div key={o.id} className="rounded-xl border border-line bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-bold text-ink">{o.trackingId}</span>
                      <span className={cn('badge', o.status === 'CANCELLED' ? 'badge-danger' : lane === 'DELIVERED' ? 'badge-live' : 'badge-mint')}>
                        {o.status === 'CANCELLED' ? 'Cancelled' : STAGE_LABEL[lane] ?? lane}
                      </span>
                      <span className="rounded bg-canvas px-1.5 py-0.5 text-[9.5px] font-semibold text-slate-500 ring-1 ring-line">
                        your lane{otherVendors > 0 ? ` · ${otherVendors} other vendor${otherVendors > 1 ? 's' : ''}` : ''}
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] text-slate-500">
                      {o.customerName} · {o.city}, {o.district} · {formatDateTime(o.createdAt)}
                      {otherVendors > 0 && o.status !== 'CANCELLED' && (
                        <span className="ml-1 text-slate-400">· order status {STAGE_LABEL[o.status] ?? o.status}</span>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-ink">{formatMoney(myTotal, currency)}</div>
                    <div className="text-[11px] text-slate-500">your share · {o.tier === 'express' ? 'Express' : 'Standard'}</div>
                  </div>
                </div>

                <ul className="mt-3 divide-y divide-line rounded-lg border border-line">
                  {mine.map((i) => (
                    <li key={i.productId} className="flex items-center justify-between gap-2 px-3 py-1.5 text-xs">
                      <span className="truncate text-ink">{i.title}</span>
                      <span className="shrink-0 text-slate-500">×{i.qty} · {formatMoney(i.unitPrice * i.qty, currency)}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {ORDER_STAGES.map((st, idx) => {
                      const done = ORDER_STAGES.indexOf(lane) >= idx && o.status !== 'CANCELLED';
                      return (
                        <span
                          key={st}
                          title={STAGE_LABEL[st]}
                          className={cn('h-1.5 w-8 rounded-full', done ? 'bg-jade' : 'bg-slate-200')}
                        />
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button className="btn-outline h-8 text-[11px]" onClick={() => setSlipOrder(o)}>
                      <Icon name="print" className="h-3.5 w-3.5" /> Packing slip
                    </button>
                    {o.status === 'CANCELLED' ? (
                      <span className="text-[11px] text-rose-600">Cancelled by operations</span>
                    ) : next ? (
                      <button className="btn-primary h-8 text-[11px]" onClick={() => advance(o)}>
                        {next === 'DISPATCHED' ? 'Assign courier & dispatch' : `Mark ${STAGE_LABEL[next]}`}
                        <Icon name="arrowRight" className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <span className="badge badge-live">Completed</span>
                    )}
                  </div>
                </div>

                {o.courier && ORDER_STAGES.indexOf(lane) >= ORDER_STAGES.indexOf('DISPATCHED') && (
                  <div className="mt-2 text-[11px] text-slate-500">
                    Courier: <strong className="font-semibold text-ink">{o.courier}</strong> · Rider: {o.rider}
                  </div>
                )}
                {o.exception && (
                  <div className="mt-2 rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] text-rose-700">
                    Exception logged: {o.exception}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {tab === 'earnings' && (
        <div className="mt-5 space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Gross sales" value={formatMoney(summary.gross, currency)} />
            <Stat label={`Commission (${vendor.commissionRate}%)`} value={`− ${formatMoney(summary.commission, currency)}`} />
            <Stat label="Net earned" value={formatMoney(summary.net, currency)} />
            <Stat label="Available to withdraw" value={formatMoney(summary.available, currency)} note={`${formatMoney(summary.pending, currency)} pending`} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white p-4">
            <div>
              <div className="font-display text-sm font-bold text-ink">Payout account</div>
              <div className="text-xs text-body">IBAN {vendor.iban} · NTN {vendor.ntn}</div>
            </div>
            <button
              className="btn-primary h-9 text-xs"
              disabled={summary.available <= 0}
              onClick={() => {
                setPayoutAmount(String(summary.available));
                setPayoutOpen(true);
              }}
            >
              <Icon name="money" className="h-4 w-4" /> Request payout
            </button>
          </div>
          <div className="overflow-x-auto rounded-xl border border-line bg-white">
            <table className="table-dense w-full min-w-[640px]">
              <thead>
                <tr>
                  <th>Payout ID</th>
                  <th>Requested</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Settled</th>
                </tr>
              </thead>
              <tbody>
                {payouts.filter((p) => p.vendorId === vendor.id).map((p) => (
                  <tr key={p.id}>
                    <td className="font-mono text-xs text-ink">{p.id}</td>
                    <td className="text-xs text-body">{formatDate(p.at)}</td>
                    <td className="text-xs font-semibold tabular-nums text-ink">{formatMoney(p.amount, currency)}</td>
                    <td>
                      <span className={cn('badge', p.status === 'PAID' ? 'badge-live' : 'badge-warn')}>{p.status}</span>
                    </td>
                    <td className="text-xs text-body">{p.paidAt ? formatDate(p.paidAt) : '—'}</td>
                  </tr>
                ))}
                {payouts.filter((p) => p.vendorId === vendor.id).length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-sm text-body">
                      No payouts yet. Settlements release every Friday once the delivery window closes.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ------- listing form ------- */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit origin listing' : 'New origin listing'}
        subtitle="Every field feeds the product page, traceability passport and admin moderation queue."
        width="max-w-4xl"
        footer={
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button className="btn-ghost text-xs" onClick={runGenerator}>
              <Icon name="sparkles" className="h-4 w-4 text-jade" /> AI listing generator
            </button>
            <div className="flex gap-2">
              <button className="btn-outline text-xs" onClick={() => setFormOpen(false)}>Cancel</button>
              <button className="btn-primary text-xs" onClick={saveForm}>{editing ? 'Save changes' : 'Publish listing'}</button>
            </div>
          </div>
        }
      >
        <div className="grid gap-4 p-5 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className="label">Product title</label>
            <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Hunza Sun-Dried Apricots — 1 kg" />
          </div>
          <div>
            <label className="label">Category</label>
            <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Unit / pack spec</label>
            <input className="input" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} placeholder="500 g, 1 pc, pair" />
          </div>
          <div>
            <label className="label">Origin region</label>
            <input className="input" value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} list="vendor-regions" />
            <datalist id="vendor-regions">
              {[...new Set(countries.flatMap((c) => c.regions))].map((r) => <option key={r} value={r} />)}
            </datalist>
          </div>
          <div>
            <label className="label">City / sourcing hub</label>
            <input className="input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          </div>
          <div>
            <label className="label">Price (PKR base)</label>
            <input className="input" type="number" min="1" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
          </div>
          <div>
            <label className="label">Stock on hand</label>
            <input className="input" type="number" min="0" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} />
          </div>
          <div>
            <label className="label">Batch / craft number</label>
            <input className="input" value={form.batch} onChange={(e) => setForm({ ...form, batch: e.target.value })} placeholder="Auto-generated if blank" />
          </div>
          <div>
            <label className="label">Harvest / production note</label>
            <input className="input" value={form.harvest} onChange={(e) => setForm({ ...form, harvest: e.target.value })} />
          </div>
          <div>
            <label className="label">Shelf life</label>
            <input className="input" value={form.shelfLife} onChange={(e) => setForm({ ...form, shelfLife: e.target.value })} />
          </div>
          <div>
            <label className="label">Storage instructions</label>
            <input className="input" value={form.storage} onChange={(e) => setForm({ ...form, storage: e.target.value })} />
          </div>
          <div className="md:col-span-2">
            <label className="label">Description</label>
            <textarea className="input min-h-[120px]" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Tell the origin story — or generate it." />
          </div>
          <div>
            <label className="label">Bullet points (one per line)</label>
            <textarea className="input min-h-[100px]" value={form.bullets} onChange={(e) => setForm({ ...form, bullets: e.target.value })} />
          </div>
          <div>
            <label className="label">Origin tags (comma separated)</label>
            <textarea className="input min-h-[100px]" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} />
          </div>
          <div className="md:col-span-2">
            <label className="label">Certifications (comma separated)</label>
            <input className="input" value={form.certifications} onChange={(e) => setForm({ ...form, certifications: e.target.value })} />
          </div>
          <div className="md:col-span-2 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Artwork motifs (first is the cover)</label>
              <div className="flex max-h-40 flex-wrap gap-1 overflow-y-auto rounded-lg border border-line p-2">
                {MOTIFS.map((m) => {
                  const on = form.motifs.includes(m);
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          motifs: on ? form.motifs.filter((x) => x !== m) : [...form.motifs, m],
                        })
                      }
                      className={cn('rounded-md border px-2 py-1 text-[10px] font-medium', on ? 'border-emerald-300 bg-mint text-forest' : 'border-line text-body hover:bg-alabaster')}
                    >
                      {m}
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <label className="label">Palette</label>
              <select className="input" value={form.palette} onChange={(e) => setForm({ ...form, palette: e.target.value })}>
                {PALETTES.map((p) => <option key={p}>{p}</option>)}
              </select>
              <div className="mt-2 flex gap-2">
                <div className="h-24 w-24 overflow-hidden rounded-lg border border-line">
                  <ProductArt motif={form.motifs[0] ?? 'jar'} palette={form.palette} rounded="rounded-lg" />
                </div>
                <div className="space-y-1.5">
                  <Toggle checked={form.express} onChange={(v) => setForm({ ...form, express: v })} label="Express eligible" />
                  <p className="max-w-[220px] text-[10.5px] leading-relaxed text-slate-500">
                    New and edited listings go to the Bokataa review queue. Publishing and homepage features are approved by
                    the marketplace team.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Modal>

      {/* ------- dispatch modal ------- */}
      <Modal
        open={Boolean(dispatchOrder)}
        onClose={() => setDispatchOrder(null)}
        title="Assign courier & dispatch"
        subtitle="This instantly updates the customer tracking page and sends a dispatch email."
        footer={
          <div className="flex justify-end gap-2">
            <button className="btn-outline text-xs" onClick={() => setDispatchOrder(null)}>Cancel</button>
            <button className="btn-primary text-xs" onClick={confirmDispatch}>Confirm dispatch</button>
          </div>
        }
      >
        <div className="space-y-4 p-5">
          <div className="rounded-lg border border-line bg-alabaster px-3 py-2 text-xs text-body">
            Order <strong className="font-mono text-ink">{dispatchOrder?.trackingId}</strong> → {dispatchOrder?.customerName}, {dispatchOrder?.city}
          </div>
          <div>
            <label className="label">Courier partner</label>
            <select className="input" value={courier} onChange={(e) => setCourier(e.target.value)}>
              {COURIERS.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Assigned rider / dispatch contact</label>
            <input className="input" value={rider} onChange={(e) => setRider(e.target.value)} />
          </div>
          <p className="text-[11px] text-slate-500">
            A tracking ID is already reserved at checkout. The courier reference is written to the order timeline and invoice.
          </p>
        </div>
      </Modal>

      {/* ------- packing slip ------- */}
      <Modal
        open={Boolean(slipOrder)}
        onClose={() => setSlipOrder(null)}
        title="Packing slip"
        subtitle={slipOrder?.trackingId}
        footer={
          <div className="flex justify-end gap-2">
            <button className="btn-outline text-xs" onClick={() => setSlipOrder(null)}>Close</button>
            <button className="btn-primary text-xs" onClick={() => window.print()}>
              <Icon name="print" className="h-4 w-4" /> Print slip
            </button>
          </div>
        }
      >
        {slipOrder && (
          <div id="print-area" className="p-6 text-sm text-ink">
            <div className="flex items-start justify-between border-b border-line pb-3">
              <div>
                <div className="font-display text-lg font-extrabold">Bokataa · Packing slip</div>
                <div className="text-xs text-body">{vendor.brand} — {vendor.city}, {vendor.region}</div>
              </div>
              <div className="text-right text-xs">
                <div className="font-mono font-bold">{slipOrder.trackingId}</div>
                <div className="text-body">{formatDate(slipOrder.createdAt)}</div>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
              <div>
                <div className="font-bold uppercase tracking-wide text-slate-500">Ship to</div>
                <div className="mt-1">{slipOrder.customerName}</div>
                <div>{slipOrder.address}</div>
                <div>{slipOrder.city}, {slipOrder.district}</div>
                <div>{slipOrder.phone}</div>
              </div>
              <div>
                <div className="font-bold uppercase tracking-wide text-slate-500">Dispatch</div>
                <div className="mt-1">{slipOrder.courier}</div>
                <div>{slipOrder.rider}</div>
                <div>{slipOrder.tier === 'express' ? 'Express next-day' : 'Standard 2–4 days'}</div>
                <div>{slipOrder.payment === 'cod' ? `Collect ${formatMoney(slipOrder.total, currency)}` : 'Prepaid'}</div>
              </div>
            </div>
            <table className="mt-4 w-full text-xs">
              <thead>
                <tr className="border-b border-line text-left text-[10px] uppercase tracking-wide text-slate-500">
                  <th className="py-1">Item</th>
                  <th className="py-1">Origin</th>
                  <th className="py-1 text-right">Qty</th>
                </tr>
              </thead>
              <tbody>
                {vendorOrders(slipOrder).map((i) => (
                  <tr key={i.productId} className="border-b border-line">
                    <td className="py-1.5">{i.title}</td>
                    <td className="py-1.5">{i.region}</td>
                    <td className="py-1.5 text-right tabular-nums">{i.qty}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-4 text-[10px] text-slate-500">
              Verify batch codes against the origin passport before sealing. Attach this slip to the outer parcel.
            </p>
          </div>
        )}
      </Modal>

      {/* ------- payout modal ------- */}
      <Modal
        open={payoutOpen}
        onClose={() => setPayoutOpen(false)}
        title="Request a payout"
        subtitle={`Available balance ${formatMoney(summary.available, currency)}`}
        footer={
          <div className="flex justify-end gap-2">
            <button className="btn-outline text-xs" onClick={() => setPayoutOpen(false)}>Cancel</button>
            <button className="btn-primary text-xs" onClick={submitPayout}>Submit request</button>
          </div>
        }
      >
        <div className="space-y-3 p-5">
          <div>
            <label className="label">Amount (PKR)</label>
            <input className="input" type="number" min="1" value={payoutAmount} onChange={(e) => setPayoutAmount(e.target.value)} />
          </div>
          <div className="flex items-center gap-2">
            <QtyStepper
              value={Number(payoutAmount) || 0}
              onChange={(v) => setPayoutAmount(String(v))}
              max={summary.available}
            />
            <button className="btn-ghost text-[11px]" onClick={() => setPayoutAmount(String(summary.available))}>Use full balance</button>
          </div>
          <p className="text-[11px] text-slate-500">
            Requests are queued to the finance desk. Released payouts settle to IBAN {vendor.iban} within two business days.
          </p>
        </div>
      </Modal>

      {/* ------- delete confirm ------- */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Remove this listing?"
        width="max-w-md"
        footer={
          <div className="flex justify-end gap-2">
            <button className="btn-outline text-xs" onClick={() => setDeleteTarget(null)}>Keep listing</button>
            <button
              className="btn-primary bg-rose-600 text-xs hover:bg-rose-700"
              onClick={() => {
                if (deleteTarget) deleteProduct(deleteTarget.id);
                setDeleteTarget(null);
              }}
            >
              Delete permanently
            </button>
          </div>
        }
      >
        <p className="p-5 text-sm text-body">
          <strong className="text-ink">{deleteTarget?.title}</strong> will be removed from the master catalog, the storefront and any
          active carts. Order history keeps the original line items.
        </p>
      </Modal>
    </div>
  );
}
