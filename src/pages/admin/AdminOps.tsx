import { useEffect, useState } from 'react';
import { useStore, vendorPayoutSummary, vendorRevenue } from '../../store/store';
import { useCloudStore } from '../../store/cloud';
import { isSupabaseConfigured } from '../../lib/supabase';
import {
  ORDER_STAGES,
  STAGE_LABEL,
  type EmailTemplate,
  type Order,
  type OrderStage,
  type Product,
  type TemplateKey,
} from '../../types';
import { buildEmail, TEMPLATE_SAMPLE_VARS } from '../../lib/emailService';
import { cn, formatDate, formatDateTime, formatMoney, timeAgo } from '../../lib/format';
import { Icon } from '../../components/Icon';
import { ProductImage } from '../../components/ProductImage';
import { CountUp, Modal, Stat, Toggle } from '../../components/ui';

const TH = 'whitespace-nowrap px-3 py-2.5 text-left font-mono text-[9.5px] font-bold uppercase tracking-[0.16em] text-slate-500';
const TD = 'border-t border-towerLine/70 px-3 py-2.5 align-middle font-mono text-[11px] tabular-nums text-slate-300';
const PANEL = 'hud-panel';

function Panel({ title, sub, action, children }: { title: string; sub?: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className={PANEL}>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-towerLine px-4 py-3">
        <div>
          <h2 className="font-display text-sm font-bold text-white">{title}</h2>
          {sub && <p className="mt-0.5 text-[11px] text-slate-500">{sub}</p>}
        </div>
        {action}
      </header>
      <div className="p-4">{children}</div>
    </section>
  );
}

export function CatalogTab({ focusProductId }: { focusProductId?: string }) {
  const products = useStore((s) => s.products);
  const vendors = useStore((s) => s.vendors);
  const currency = useStore((s) => s.currency);
  const toggleFeatured = useStore((s) => s.toggleProductFeatured);
  const togglePublished = useStore((s) => s.toggleProductPublished);
  const rejectProduct = useStore((s) => s.rejectProduct);
  const deleteProduct = useStore((s) => s.deleteProduct);
  const updateProduct = useStore((s) => s.updateProduct);
  const createProduct = useStore((s) => s.createProduct);

  const [q, setQ] = useState('');
  const [vendorFilter, setVendorFilter] = useState('all');
  const [stateFilter, setStateFilter] = useState('all');
  const [originEdit, setOriginEdit] = useState<Product | null>(null);
  const [originForm, setOriginForm] = useState({ region: '', city: '', tags: '' });
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [createError, setCreateError] = useState('');
  const [draft, setDraft] = useState({
    title: '',
    vendorId: '',
    category: 'Gourmet & Pantry',
    region: '',
    city: '',
    price: '',
    stock: '25',
    unit: '500 g jar',
    description: '',
    express: false,
    featured: false,
    published: true,
  });

  const categories = Array.from(new Set(products.map((p) => p.category))).sort();
  const approvedVendors = vendors.filter((v) => v.status === 'ACTIVE');

  function openCreate() {
    const first = approvedVendors[0];
    setDraft({
      title: '',
      vendorId: first?.id ?? '',
      category: categories[0] ?? 'Gourmet & Pantry',
      region: first?.region ?? 'Punjab',
      city: first?.city ?? 'Lahore',
      price: '',
      stock: '25',
      unit: '500 g jar',
      description: '',
      express: false,
      featured: false,
      published: true,
    });
    setCreateError('');
    setCreateOpen(true);
  }

  function submitCreate() {
    const price = Number(draft.price);
    if (!draft.title.trim()) {
      setCreateError('A listing needs a title.');
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      setCreateError('Enter a valid PKR price.');
      return;
    }
    if (!draft.vendorId) {
      setCreateError('Pick the verified vendor that will fulfil this SKU.');
      return;
    }
    if (!draft.region.trim() || !draft.city.trim()) {
      setCreateError('Origin region and city are required for the traceability passport.');
      return;
    }
    createProduct({
      title: draft.title.trim(),
      category: draft.category,
      region: draft.region.trim(),
      city: draft.city.trim(),
      price: Math.round(price),
      stock: Math.max(0, Number(draft.stock) || 0),
      unit: draft.unit.trim() || '1 unit',
      tags: [draft.region.trim(), draft.city.trim(), draft.category, 'admin-created'],
      batch: `${draft.region.slice(0, 3).toUpperCase()}-${String(Date.now()).slice(-5)}`,
      harvest: 'Current batch',
      shelfLife: 'See pack label',
      storage: 'Store in a cool, dry place',
      certifications: ['Origin verified'],
      description: draft.description.trim() || `${draft.title.trim()} sourced directly from ${draft.city.trim()}, ${draft.region.trim()} by a KYC-verified vendor.`,
      bullets: ['Origin-verified batch passport included', 'Quality checked at the regional hub before dispatch'],
      motifs: ['jar'],
      palette: 'emerald',
      express: draft.express,
      featured: draft.featured,
      published: draft.published,
      vendorId: draft.vendorId,
    });
    setCreateOpen(false);
  }

  const rows = products.filter((p) => {
    if (vendorFilter !== 'all' && p.vendorId !== vendorFilter) return false;
    if (stateFilter === 'live' && !p.published) return false;
    if (stateFilter === 'hidden' && p.published) return false;
    if (stateFilter === 'featured' && !p.featured) return false;
    if (stateFilter === 'low' && p.stock > 20) return false;
    if (q) {
      const hay = `${p.title} ${p.category} ${p.region} ${p.city} ${p.tags.join(' ')}`.toLowerCase();
      if (!hay.includes(q.toLowerCase())) return false;
    }
    return true;
  });

  const openOrigin = (p: Product) => {
    setOriginEdit(p);
    setOriginForm({ region: p.region, city: p.city, tags: p.tags.join(', ') });
  };

  useEffect(() => {
    if (!focusProductId) return;
    const target = products.find((p) => p.id === focusProductId);
    if (!target) return;
    setQ('');
    setVendorFilter('all');
    setStateFilter('all');
    openOrigin(target);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusProductId]);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat tone="dark" label="Total SKUs" value={products.length} note={`${products.filter((p) => p.published).length} live`} />
        <Stat tone="dark" label="Featured on homepage" value={products.filter((p) => p.featured).length} />
        <Stat tone="dark" label="Low stock (≤20)" value={products.filter((p) => p.stock <= 20).length} />
        <Stat tone="dark" label="Catalog value" value={formatMoney(products.reduce((s, p) => s + p.price * p.stock, 0), currency)} note="at cost of stock on hand" />
      </div>

      <Panel
        title="Master catalog moderation"
        sub="Search every SKU across all vendors, feature items, unpublish non-compliant listings and edit origin tags."
        action={
          <div className="flex flex-wrap gap-2">
            <button className="btn-jade h-8 px-2.5 text-[11px]" onClick={openCreate}>
              <Icon name="plus" className="h-3.5 w-3.5" /> Create listing
            </button>
            <input className="tower-input h-8 w-44 text-xs" placeholder="Search SKU, region, tag…" value={q} onChange={(e) => setQ(e.target.value)} />
            <select className="tower-input h-8 w-40 text-xs" value={vendorFilter} onChange={(e) => setVendorFilter(e.target.value)}>
              <option value="all">All vendors</option>
              {vendors.map((v) => <option key={v.id} value={v.id}>{v.brand}</option>)}
            </select>
            <select className="tower-input h-8 w-32 text-xs" value={stateFilter} onChange={(e) => setStateFilter(e.target.value)}>
              <option value="all">All states</option>
              <option value="live">Live only</option>
              <option value="hidden">Hidden</option>
              <option value="featured">Featured</option>
              <option value="low">Low stock</option>
            </select>
          </div>
        }
      >
        <div className="-mx-4 overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead>
              <tr>
                <th className={TH}>SKU</th>
                <th className={TH}>Vendor</th>
                <th className={TH}>Origin</th>
                <th className={TH}>Price</th>
                <th className={TH}>Stock</th>
                <th className={TH}>Visibility</th>
                <th className={cn(TH, 'text-right')}>Moderation</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} className="hover:bg-white/[0.02]">
                  <td className={TD}>
                    <div className="flex items-center gap-2.5">
                      <div className="h-9 w-9 shrink-0 overflow-hidden rounded-md border border-towerLine">
                        <ProductImage product={p} />
                      </div>
                      <div className="min-w-0">
                        <div className="max-w-[240px] truncate font-semibold text-slate-100">{p.title}</div>
                        <div className="text-[10px] text-slate-500">{p.category} · {p.unit}</div>
                      </div>
                    </div>
                  </td>
                  <td className={TD}>{vendors.find((v) => v.id === p.vendorId)?.brand ?? '—'}</td>
                  <td className={TD}>{p.city}, {p.region}</td>
                  <td className={cn(TD, 'font-semibold tabular-nums text-slate-100')}>{formatMoney(p.price, currency)}</td>
                  <td className={cn(TD, 'tabular-nums', p.stock === 0 ? 'text-rose-400' : p.stock <= 20 ? 'text-amber-400' : '')}>{p.stock}</td>
                  <td className={TD}>
                    <div className="flex flex-wrap gap-1">
                      <span className={cn('badge', p.published ? 'badge-live' : 'badge-neutral')}>{p.published ? 'Live' : 'Hidden'}</span>
                      {p.moderation === 'PENDING' && <span className="badge badge-warn">In review</span>}
                      {p.moderation === 'REJECTED' && <span className="badge badge-danger">Rejected</span>}
                      {p.featured && <span className="badge badge-warn">Featured</span>}
                    </div>
                  </td>
                  <td className={cn(TD, 'text-right')}>
                    <div className="flex justify-end gap-1">
                      <button className="btn-tower h-7 px-2 text-[10px]" onClick={() => toggleFeatured(p.id)} title="Toggle homepage feature">
                        <Icon name="star" className="h-3 w-3" /> {p.featured ? 'Unfeature' : 'Feature'}
                      </button>
                      <button className="btn-tower h-7 px-2 text-[10px]" onClick={() => openOrigin(p)}>
                        <Icon name="mapPin" className="h-3 w-3" /> Origin
                      </button>
                      <button className="btn-tower h-7 px-2 text-[10px]" onClick={() => togglePublished(p.id)}>
                        <Icon name="eye" className="h-3 w-3" /> {p.published ? 'Hide' : 'Approve'}
                      </button>
                      <button
                        className="btn-tower h-7 px-2 text-[10px] text-rose-300"
                        onClick={() => rejectProduct(p.id, 'Origin documentation incomplete.')}
                        title="Send the listing back to the vendor"
                      >
                        <Icon name="close" className="h-3 w-3" /> Reject
                      </button>
                      <button className="btn-tower h-7 px-2 text-[10px] text-rose-300" onClick={() => setDeleteTarget(p)}>
                        <Icon name="trash" className="h-3 w-3" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr><td colSpan={7} className="py-10 text-center text-sm text-slate-500">No SKUs match these moderation filters.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Panel>

      <Modal
        open={Boolean(originEdit)}
        onClose={() => setOriginEdit(null)}
        dark
        title="Edit origin tags"
        subtitle={originEdit?.title}
        footer={
          <div className="flex justify-end gap-2">
            <button className="btn-tower text-xs" onClick={() => setOriginEdit(null)}>Cancel</button>
            <button
              className="btn-jade text-xs"
              onClick={() => {
                if (!originEdit) return;
                updateProduct(originEdit.id, {
                  region: originForm.region.trim(),
                  city: originForm.city.trim(),
                  tags: originForm.tags.split(',').map((t) => t.trim()).filter(Boolean),
                });
                setOriginEdit(null);
              }}
            >
              Save origin data
            </button>
          </div>
        }
      >
        <div className="space-y-3 p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="tower-label mb-1.5 block">Region</label>
              <input className="tower-input" value={originForm.region} onChange={(e) => setOriginForm({ ...originForm, region: e.target.value })} />
            </div>
            <div>
              <label className="tower-label mb-1.5 block">Sourcing city</label>
              <input className="tower-input" value={originForm.city} onChange={(e) => setOriginForm({ ...originForm, city: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="tower-label mb-1.5 block">Origin tags</label>
            <input className="tower-input" value={originForm.tags} onChange={(e) => setOriginForm({ ...originForm, tags: e.target.value })} />
          </div>
          <p className="text-[11px] text-slate-500">Tags power the search scope pills, region filters and the AI concierge matching.</p>
        </div>
      </Modal>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        dark
        width="max-w-2xl"
        title="Create listing"
        subtitle="Publish a new origin SKU straight into the master catalog"
        footer={
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] text-slate-500">Prices are stored in PKR base and converted for display.</span>
            <div className="flex gap-2">
              <button className="btn-tower text-xs" onClick={() => setCreateOpen(false)}>
                Cancel
              </button>
              <button className="btn-jade text-xs" onClick={submitCreate}>
                <Icon name="plus" className="h-3.5 w-3.5" /> Publish listing
              </button>
            </div>
          </div>
        }
      >
        <div className="space-y-3 p-5">
          <div>
            <label className="tower-label mb-1.5 block">Listing title</label>
            <input
              className="tower-input"
              placeholder="e.g. Hunza Sun-Dried Apricots"
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="tower-label mb-1.5 block">Fulfilling vendor</label>
              <select
                className="tower-input"
                value={draft.vendorId}
                onChange={(e) => setDraft({ ...draft, vendorId: e.target.value })}
              >
                <option value="">Select an approved vendor</option>
                {approvedVendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.brand} · {v.city}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="tower-label mb-1.5 block">Category</label>
              <select
                className="tower-input"
                value={draft.category}
                onChange={(e) => setDraft({ ...draft, category: e.target.value })}
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="tower-label mb-1.5 block">Origin region</label>
              <input className="tower-input" value={draft.region} onChange={(e) => setDraft({ ...draft, region: e.target.value })} />
            </div>
            <div>
              <label className="tower-label mb-1.5 block">Sourcing city</label>
              <input className="tower-input" value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="tower-label mb-1.5 block">Price (PKR)</label>
              <input
                className="tower-input"
                inputMode="numeric"
                placeholder="1200"
                value={draft.price}
                onChange={(e) => setDraft({ ...draft, price: e.target.value })}
              />
            </div>
            <div>
              <label className="tower-label mb-1.5 block">Stock units</label>
              <input
                className="tower-input"
                inputMode="numeric"
                value={draft.stock}
                onChange={(e) => setDraft({ ...draft, stock: e.target.value })}
              />
            </div>
            <div>
              <label className="tower-label mb-1.5 block">Unit</label>
              <input className="tower-input" value={draft.unit} onChange={(e) => setDraft({ ...draft, unit: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="tower-label mb-1.5 block">Description</label>
            <textarea
              className="tower-input min-h-[84px]"
              placeholder="Origin story, craft, batch notes…"
              value={draft.description}
              onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            />
          </div>
          <div className="flex flex-wrap gap-4 border-t border-towerLine pt-3">
            <Toggle dark checked={draft.published} onChange={(v) => setDraft({ ...draft, published: v })} label="Publish immediately" />
            <Toggle dark checked={draft.featured} onChange={(v) => setDraft({ ...draft, featured: v })} label="Feature on homepage" />
            <Toggle dark checked={draft.express} onChange={(v) => setDraft({ ...draft, express: v })} label="Express eligible" />
          </div>
          {createError && (
            <p className="rounded-md bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-rose-300">{createError}</p>
          )}
        </div>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        dark
        width="max-w-md"
        title="Remove SKU from master catalog"
        footer={
          <div className="flex justify-end gap-2">
            <button className="btn-tower text-xs" onClick={() => setDeleteTarget(null)}>Keep listing</button>
            <button
              className="btn text-xs bg-rose-600 text-white hover:bg-rose-700"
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
        <p className="p-5 text-sm text-slate-300">
          <strong className="text-white">{deleteTarget?.title}</strong> will be delisted, removed from carts and written to the immutable audit log. Historic orders retain their line items.
        </p>
      </Modal>
    </div>
  );
}

export function OrdersTab({ focusOrderId }: { focusOrderId?: string }) {
  const orders = useStore((s) => s.orders);
  const vendors = useStore((s) => s.vendors);
  const currency = useStore((s) => s.currency);
  const advanceOrder = useStore((s) => s.advanceOrder);
  const cancelOrder = useStore((s) => s.cancelOrder);
  const logException = useStore((s) => s.logOrderException);
  const refundOrder = useStore((s) => s.refundOrder);

  const [status, setStatus] = useState('all');
  const [q, setQ] = useState('');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [exception, setException] = useState('');
  const [refund, setRefund] = useState('');
  const [restock, setRestock] = useState(true);

  const active = orders.find((o) => o.id === activeId) ?? null;
  const rows = orders.filter((o) => {
    if (status !== 'all' && o.status !== status) return false;
    if (!q) return true;
    const hay = `${o.trackingId} ${o.customerName} ${o.city} ${o.email}`.toLowerCase();
    return hay.includes(q.toLowerCase());
  });

  const openOrder = (o: Order) => {
    setActiveId(o.id);
    setException('');
    setRefund(String(Math.max(0, o.total - o.refunded)));
    setRestock(true);
  };

  useEffect(() => {
    if (!focusOrderId) return;
    const target = orders.find((o) => o.id === focusOrderId);
    if (!target) return;
    setQ('');
    setStatus('all');
    openOrder(target);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusOrderId]);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          tone="dark"
          label="Orders in flight"
          value={<CountUp value={orders.filter((o) => !['DELIVERED', 'CANCELLED'].includes(o.status)).length} format={(n) => String(Math.round(n))} />}
          pulse
        />
        <Stat
          tone="dark"
          label="Delivered"
          value={<CountUp value={orders.filter((o) => o.status === 'DELIVERED').length} format={(n) => String(Math.round(n))} />}
        />
        <Stat
          tone="dark"
          label="Exceptions logged"
          value={<CountUp value={orders.filter((o) => o.exception).length} format={(n) => String(Math.round(n))} />}
        />
        <Stat
          tone="dark"
          label="Refunded value"
          value={<CountUp value={orders.reduce((s, o) => s + o.refunded, 0)} format={(n) => formatMoney(Math.round(n), currency)} />}
        />
      </div>

      <Panel
        title="Global order & logistics override"
        sub="Inspect every platform order, split by vendor, override milestones, log exceptions and issue refunds."
        action={
          <div className="flex flex-wrap gap-2">
            <input className="tower-input h-8 w-44 text-xs" placeholder="Tracking ID, customer, city…" value={q} onChange={(e) => setQ(e.target.value)} />
            <select className="tower-input h-8 w-40 text-xs" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="all">All statuses</option>
              {ORDER_STAGES.map((s) => <option key={s} value={s}>{STAGE_LABEL[s]}</option>)}
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
        }
      >
        <div className="-mx-4 overflow-x-auto">
          <table className="w-full min-w-[880px]">
            <thead>
              <tr>
                <th className={TH}>Tracking</th>
                <th className={TH}>Customer</th>
                <th className={TH}>Destination</th>
                <th className={TH}>Vendors</th>
                <th className={TH}>Total</th>
                <th className={TH}>Stage</th>
                <th className={cn(TH, 'text-right')}>Override</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.id} className="hover:bg-white/[0.02]">
                  <td className={TD}>
                    <div className="font-mono font-semibold text-slate-100">{o.trackingId}</div>
                    <div className="text-[10px] text-slate-500">{formatDate(o.createdAt)}</div>
                  </td>
                  <td className={TD}>{o.customerName}<div className="text-[10px] text-slate-500">{o.email}</div></td>
                  <td className={TD}>{o.city}<div className="text-[10px] text-slate-500">{o.district} · {o.tier}</div></td>
                  <td className={TD}>
                    <div className="flex flex-wrap gap-1">
                      {Array.from(new Set(o.items.map((i) => i.vendorId))).map((vid) => (
                        <span key={vid} className="badge badge-neutral">{vendors.find((v) => v.id === vid)?.brand.split(' ')[0] ?? vid}</span>
                      ))}
                    </div>
                  </td>
                  <td className={cn(TD, 'font-semibold tabular-nums text-slate-100')}>{formatMoney(o.total, currency)}</td>
                  <td className={TD}>
                    <span key={o.status} className={cn('badge animate-pop-in', o.status === 'CANCELLED' ? 'badge-danger' : o.status === 'DELIVERED' ? 'badge-live' : 'badge-warn')}>
                      {STAGE_LABEL[o.status] ?? o.status}
                    </span>
                  </td>
                  <td className={cn(TD, 'text-right')}>
                    <button className="btn-tower h-7 px-2 text-[10px]" onClick={() => openOrder(o)}>
                      Manage <Icon name="arrowRight" className="h-3 w-3" />
                    </button>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={7} className="py-10 text-center text-sm text-slate-500">No orders match.</td></tr>}
            </tbody>
          </table>
        </div>
      </Panel>

      <Modal
        open={Boolean(active)}
        onClose={() => setActiveId(null)}
        dark
        width="max-w-3xl"
        title={active ? `Order ${active.trackingId}` : ''}
        subtitle={active ? `${active.customerName} · ${active.address}, ${active.city}` : ''}
        footer={
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <label className="tower-label">Milestone</label>
              <select
                className="tower-input h-8 w-52 text-xs"
                value={active?.status ?? ''}
                onChange={(e) => {
                  if (!active) return;
                  advanceOrder(active.id, e.target.value as OrderStage, 'Milestone overridden from the Control Tower.');
                }}
              >
                {ORDER_STAGES.map((s) => <option key={s} value={s}>{STAGE_LABEL[s]}</option>)}
                {active?.status === 'CANCELLED' && <option value="CANCELLED">Cancelled</option>}
              </select>
            </div>
            <div className="flex gap-2">
              <button
                className="btn-tower text-xs text-rose-300"
                disabled={active?.status === 'CANCELLED' || active?.status === 'DELIVERED'}
                onClick={() => active && cancelOrder(active.id)}
              >
                Cancel & restock
              </button>
              <button className="btn-jade text-xs" onClick={() => setActiveId(null)}>Done</button>
            </div>
          </div>
        }
      >
        {active && (
          <div className="space-y-4 p-5">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-towerLine bg-towerRaised p-3">
                <div className="tower-label">Order value</div>
                <div className="mt-1 font-display text-lg font-bold text-white">{formatMoney(active.total, currency)}</div>
                <div className="text-[10px] text-slate-500">{active.payment.toUpperCase()} · {active.tier}</div>
              </div>
              <div className="rounded-lg border border-towerLine bg-towerRaised p-3">
                <div className="tower-label">Courier</div>
                <div className="mt-1 text-sm font-semibold text-slate-100">{active.courier}</div>
                <div className="text-[10px] text-slate-500">{active.rider}</div>
              </div>
              <div className="rounded-lg border border-towerLine bg-towerRaised p-3">
                <div className="tower-label">Refunded so far</div>
                <div className="mt-1 font-display text-lg font-bold text-white">{formatMoney(active.refunded, currency)}</div>
                <div className="text-[10px] text-slate-500">{active.promoCode ? `Promo ${active.promoCode}` : 'No promo'}</div>
              </div>
            </div>

            <div>
              <div className="tower-label mb-2">Multi-vendor split</div>
              <div className="overflow-x-auto rounded-lg border border-towerLine">
                <table className="w-full min-w-[520px]">
                  <thead>
                    <tr>
                      <th className={TH}>Item</th>
                      <th className={TH}>Vendor</th>
                      <th className={TH}>Qty</th>
                      <th className={TH}>Line total</th>
                      <th className={TH}>Commission</th>
                    </tr>
                  </thead>
                  <tbody>
                    {active.items.map((i) => {
                      const v = vendors.find((x) => x.id === i.vendorId);
                      const rate = v?.commissionRate ?? 10;
                      return (
                        <tr key={i.productId}>
                          <td className={TD}>{i.title}<div className="text-[10px] text-slate-500">{i.region}</div></td>
                          <td className={TD}>{v?.brand ?? '—'}</td>
                          <td className={TD}>×{i.qty}</td>
                          <td className={cn(TD, 'tabular-nums')}>{formatMoney(i.unitPrice * i.qty, currency)}</td>
                          <td className={cn(TD, 'tabular-nums text-jade')}>
                            {formatMoney(Math.round((i.unitPrice * i.qty * rate) / 100), currency)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <div className="tower-label mb-2">Timeline</div>
                <ol className="space-y-2">
                  {active.timeline.map((t, idx) => (
                    <li key={`${t.stage}-${idx}`} className="flex gap-2.5">
                      <span className={cn('mt-1 h-2 w-2 shrink-0 rounded-full', idx === active.timeline.length - 1 ? 'bg-jade' : 'bg-slate-600')} />
                      <div>
                        <div className="text-xs font-semibold text-slate-200">{STAGE_LABEL[t.stage] ?? t.stage.replace(/_/g, ' ')}</div>
                        <div className="text-[11px] text-slate-500">{formatDateTime(t.at)} · {t.actor}</div>
                        <div className="text-[11px] text-slate-400">{t.note}</div>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="space-y-4">
                <div className="rounded-lg border border-towerLine bg-towerRaised p-3">
                  <div className="tower-label mb-2">Log delivery exception</div>
                  <textarea className="tower-input min-h-[64px] text-xs" value={exception} onChange={(e) => setException(e.target.value)} placeholder="Address unreachable, rescheduled to tomorrow…" />
                  <button
                    className="btn-tower mt-2 h-7 w-full text-[11px]"
                    disabled={!exception.trim()}
                    onClick={() => {
                      if (!active || !exception.trim()) return;
                      logException(active.id, exception.trim());
                      setException('');
                    }}
                  >
                    <Icon name="alert" className="h-3 w-3" /> Record exception
                  </button>
                  {active.exception && <p className="mt-2 text-[11px] text-amber-400">Current: {active.exception}</p>}
                </div>
                <div className="rounded-lg border border-towerLine bg-towerRaised p-3">
                  <div className="tower-label mb-2">Issue refund</div>
                  <input className="tower-input text-xs" type="number" value={refund} onChange={(e) => setRefund(e.target.value)} />
                  <div className="mt-2">
                    <Toggle dark checked={restock} onChange={setRestock} label="Restock inventory" />
                  </div>
                  <button
                    className="btn mt-2 h-7 w-full bg-rose-600 text-[11px] text-white hover:bg-rose-700"
                    onClick={() => {
                      if (!active) return;
                      const amount = Number(refund);
                      if (!amount || amount <= 0) return;
                      refundOrder(active.id, Math.round(amount), restock);
                    }}
                  >
                    <Icon name="money" className="h-3 w-3" /> Refund {formatMoney(Number(refund) || 0, currency)}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export function FinanceTab() {
  const vendors = useStore((s) => s.vendors);
  const orders = useStore((s) => s.orders);
  const payouts = useStore((s) => s.payouts);
  const currency = useStore((s) => s.currency);
  const approvePayout = useStore((s) => s.approvePayout);

  const gmv = orders.filter((o) => o.status !== 'CANCELLED').reduce((s, o) => s + o.total, 0);
  const commission = orders
    .filter((o) => o.status !== 'CANCELLED')
    .reduce(
      (sum, o) =>
        sum +
        o.items.reduce((s, i) => {
          const rate = vendors.find((v) => v.id === i.vendorId)?.commissionRate ?? 10;
          return s + (i.unitPrice * i.qty * rate) / 100;
        }, 0),
      0,
    );
  const pending = payouts.filter((p) => p.status === 'REQUESTED').reduce((s, p) => s + p.amount, 0);
  const released = payouts.filter((p) => p.status === 'PAID').reduce((s, p) => s + p.amount, 0);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat tone="dark" label="Platform GMV" value={formatMoney(gmv, currency)} note={`${orders.length} orders`} />
        <Stat tone="dark" label="Commission retained" value={formatMoney(Math.round(commission), currency)} />
        <Stat tone="dark" label="Pending payouts" value={formatMoney(pending, currency)} note={`${payouts.filter((p) => p.status === 'REQUESTED').length} requests`} />
        <Stat tone="dark" label="Released to vendors" value={formatMoney(released, currency)} />
      </div>

      <Panel title="Vendor clearinghouse" sub="Gross volume, retained commission and withdrawable balance per vendor.">
        <div className="-mx-4 overflow-x-auto">
          <table className="w-full min-w-[880px]">
            <thead>
              <tr>
                <th className={TH}>Vendor</th>
                <th className={TH}>Gross</th>
                <th className={TH}>Commission</th>
                <th className={TH}>Net earned</th>
                <th className={TH}>Paid</th>
                <th className={TH}>Available</th>
                <th className={cn(TH, 'text-right')}>Settlement</th>
              </tr>
            </thead>
            <tbody>
              {vendors.map((v) => {
                const rev = vendorRevenue(orders, v.id);
                const sum = vendorPayoutSummary(orders, payouts, v);
                const requests = payouts.filter((p) => p.vendorId === v.id && p.status === 'REQUESTED');
                return (
                  <tr key={v.id} className="hover:bg-white/[0.02]">
                    <td className={TD}>
                      <div className="font-semibold text-slate-100">{v.brand}</div>
                      <div className="text-[10px] text-slate-500">{v.status.replace('_', ' ')} · {v.commissionRate}% · {rev.orderCount} orders</div>
                    </td>
                    <td className={cn(TD, 'tabular-nums')}>{formatMoney(sum.gross, currency)}</td>
                    <td className={cn(TD, 'tabular-nums text-jade')}>− {formatMoney(sum.commission, currency)}</td>
                    <td className={cn(TD, 'tabular-nums font-semibold text-slate-100')}>{formatMoney(sum.net, currency)}</td>
                    <td className={cn(TD, 'tabular-nums')}>{formatMoney(sum.paid, currency)}</td>
                    <td className={cn(TD, 'tabular-nums')}>{formatMoney(sum.available, currency)}</td>
                    <td className={cn(TD, 'text-right')}>
                      {requests.length ? (
                        <div className="flex flex-col items-end gap-1">
                          {requests.map((r) => (
                            <button key={r.id} className="btn-jade h-7 px-2 text-[10px]" onClick={() => approvePayout(r.id)}>
                              Release {formatMoney(r.amount, currency)}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-500">No open request</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title="Payout ledger" sub="Every withdrawal request and release, newest first.">
        <div className="-mx-4 overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead>
              <tr>
                <th className={TH}>Payout</th>
                <th className={TH}>Vendor</th>
                <th className={TH}>Requested</th>
                <th className={TH}>Amount</th>
                <th className={TH}>Status</th>
                <th className={cn(TH, 'text-right')}>Action</th>
              </tr>
            </thead>
            <tbody>
              {payouts.map((p) => (
                <tr key={p.id}>
                  <td className={cn(TD, 'font-mono')}>{p.id}</td>
                  <td className={TD}>{vendors.find((v) => v.id === p.vendorId)?.brand ?? p.vendorId}</td>
                  <td className={TD}>{formatDate(p.at)}</td>
                  <td className={cn(TD, 'font-semibold tabular-nums text-slate-100')}>{formatMoney(p.amount, currency)}</td>
                  <td className={TD}><span className={cn('badge', p.status === 'PAID' ? 'badge-live' : 'badge-warn')}>{p.status}</span></td>
                  <td className={cn(TD, 'text-right')}>
                    {p.status === 'REQUESTED' ? (
                      <button className="btn-jade h-7 px-2 text-[10px]" onClick={() => approvePayout(p.id)}>Approve & release</button>
                    ) : (
                      <span className="text-[11px] text-slate-500">{p.paidAt ? formatDate(p.paidAt) : '—'}</span>
                    )}
                  </td>
                </tr>
              ))}
              {payouts.length === 0 && <tr><td colSpan={6} className="py-8 text-center text-sm text-slate-500">No payout history.</td></tr>}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

export function StudioTab() {
  const templates = useStore((s) => s.templates);
  const updateTemplate = useStore((s) => s.updateTemplate);
  const promos = useStore((s) => s.promos);
  const addPromo = useStore((s) => s.addPromo);
  const togglePromo = useStore((s) => s.togglePromo);
  const deletePromo = useStore((s) => s.deletePromo);
  const currency = useStore((s) => s.currency);
  const emails = useStore((s) => s.emails);

  const [activeKey, setActiveKey] = useState<TemplateKey>(templates[0]?.key ?? 'order_confirmed');
  const active = templates.find((t) => t.key === activeKey) ?? templates[0];
  const [draft, setDraft] = useState<EmailTemplate>(active);
  const [draftKey, setDraftKey] = useState<TemplateKey>(active.key);
  const [promoForm, setPromoForm] = useState({ code: '', percent: '10', minSpend: '2000' });

  useEffect(() => {
    setDraft(active);
    setDraftKey(active.key);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active.key]);

  const preview = buildEmail(draft, TEMPLATE_SAMPLE_VARS[draft.key]);
  const sentCount = emails.filter((e) => e.template === draft.key).length;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        <Panel title="Automated templates" sub="Each event fires from the store automatically.">
          <div className="space-y-1">
            {templates.map((t) => (
              <button
                key={t.key}
                onClick={() => setActiveKey(t.key)}
                className={cn(
                  'w-full rounded-lg px-3 py-2 text-left text-xs transition',
                  t.key === activeKey ? 'bg-jade/15 text-jade ring-1 ring-jade/30' : 'text-slate-400 hover:bg-white/5 hover:text-slate-200',
                )}
              >
                <div className="font-semibold">{t.name}</div>
                <div className="mt-0.5 font-mono text-[10px] opacity-70">{t.key}</div>
                <div className="mt-0.5 text-[10px] opacity-60">{emails.filter((e) => e.template === t.key).length} sent</div>
              </button>
            ))}
          </div>
        </Panel>

        <Panel
          title={`Editing · ${active.name}`}
          sub="Use {{variable}} placeholders — they resolve from live order, vendor and waitlist records."
          action={
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-slate-500">{sentCount} in outbox</span>
              <button className="btn-jade h-7 px-3 text-[11px]" onClick={() => updateTemplate(draft.key, draft)}>
                <Icon name="check" className="h-3 w-3" /> Save template
              </button>
            </div>
          }
        >
          <div className="grid gap-4 xl:grid-cols-2">
            <div className="space-y-3">
              <div>
                <label className="tower-label mb-1.5 block">Subject line</label>
                <input className="tower-input text-xs" value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value })} />
              </div>
              <div>
                <label className="tower-label mb-1.5 block">Heading</label>
                <input className="tower-input text-xs" value={draft.heading} onChange={(e) => setDraft({ ...draft, heading: e.target.value })} />
              </div>
              <div>
                <label className="tower-label mb-1.5 block">Body</label>
                <textarea
                  className="tower-input min-h-[220px] font-mono text-[11px] leading-relaxed"
                  value={draft.body}
                  onChange={(e) => setDraft({ ...draft, body: e.target.value })}
                />
              </div>
              <div>
                <label className="tower-label mb-1.5 block">CTA label</label>
                <input className="tower-input text-xs" value={draft.ctaLabel} onChange={(e) => setDraft({ ...draft, ctaLabel: e.target.value })} />
              </div>
              <div className="flex flex-wrap gap-1">
                {Object.keys(TEMPLATE_SAMPLE_VARS[draft.key]).map((v) => (
                  <span key={v} className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">{`{{${v}}}`}</span>
                ))}
              </div>
            </div>
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="tower-label">Live preview</label>
                <span className="text-[10px] text-slate-500">{preview.subject}</span>
              </div>
              <iframe
                title="email preview"
                srcDoc={preview.html}
                className="h-[420px] w-full rounded-lg border border-towerLine bg-white"
                sandbox=""
              />
            </div>
          </div>
        </Panel>
      </div>

      <Panel title="Promo engine" sub="Discount codes validated live at checkout with minimum-spend rules.">
        <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_120px_140px_auto]">
          <input className="tower-input text-xs" placeholder="CODE (e.g. BOKATAAPK20)" value={promoForm.code} onChange={(e) => setPromoForm({ ...promoForm, code: e.target.value.toUpperCase() })} />
          <input className="tower-input text-xs" type="number" min="1" max="90" placeholder="% off" value={promoForm.percent} onChange={(e) => setPromoForm({ ...promoForm, percent: e.target.value })} />
          <input className="tower-input text-xs" type="number" min="0" placeholder="Min spend PKR" value={promoForm.minSpend} onChange={(e) => setPromoForm({ ...promoForm, minSpend: e.target.value })} />
          <button
            className="btn-jade h-9 text-xs"
            onClick={() => {
              addPromo(promoForm.code, Number(promoForm.percent), Number(promoForm.minSpend));
              setPromoForm({ code: '', percent: '10', minSpend: '2000' });
            }}
          >
            <Icon name="plus" className="h-3.5 w-3.5" /> Create
          </button>
        </div>
        <div className="-mx-4 overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead>
              <tr>
                <th className={TH}>Code</th>
                <th className={TH}>Discount</th>
                <th className={TH}>Min spend</th>
                <th className={TH}>Uses</th>
                <th className={TH}>State</th>
                <th className={cn(TH, 'text-right')}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {promos.map((p) => (
                <tr key={p.code}>
                  <td className={cn(TD, 'font-mono font-bold text-slate-100')}>{p.code}</td>
                  <td className={TD}>{p.percent}%</td>
                  <td className={cn(TD, 'tabular-nums')}>{formatMoney(p.minSpend, currency)}</td>
                  <td className={TD}>{p.uses}</td>
                  <td className={TD}><span className={cn('badge', p.active ? 'badge-live' : 'badge-neutral')}>{p.active ? 'Active' : 'Paused'}</span></td>
                  <td className={cn(TD, 'text-right')}>
                    <div className="flex justify-end gap-1">
                      <button className="btn-tower h-7 px-2 text-[10px]" onClick={() => togglePromo(p.code)}>{p.active ? 'Pause' : 'Activate'}</button>
                      <button className="btn-tower h-7 px-2 text-[10px] text-rose-300" onClick={() => deletePromo(p.code)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

export function RbacTab() {
  const accounts = useStore((s) => s.accounts);
  const audit = useStore((s) => s.audit);
  const updateRole = useStore((s) => s.updateAccountRole);
  const toggleStatus = useStore((s) => s.toggleAccountStatus);

  const activeCount = accounts.filter((a) => a.status === 'ACTIVE').length;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat tone="dark" label="Accounts" value={accounts.length} note={`${activeCount} active`} />
        <Stat tone="dark" label="Admins & ops" value={accounts.filter((a) => a.role === 'Super Admin' || a.role === 'Ops Manager').length} />
        <Stat tone="dark" label="Vendors" value={accounts.filter((a) => a.role === 'Vendor').length} />
        <Stat tone="dark" label="Audit entries" value={audit.length} />
      </div>

      <Panel title="Role-based access control" sub="Change roles and suspend access. Every change is written to the immutable audit trail.">
        <div className="-mx-4 overflow-x-auto">
          <table className="w-full min-w-[720px]">
            <thead>
              <tr>
                <th className={TH}>Account</th>
                <th className={TH}>Role</th>
                <th className={TH}>Joined</th>
                <th className={TH}>Status</th>
                <th className={cn(TH, 'text-right')}>Toggle access</th>
              </tr>
            </thead>
            <tbody>
              {accounts.map((a) => (
                <tr key={a.id}>
                  <td className={TD}>
                    <div className="font-semibold text-slate-100">{a.name}</div>
                    <div className="text-[10px] text-slate-500">{a.email}</div>
                  </td>
                  <td className={TD}>
                    <select
                      className="tower-input h-7 w-36 text-[11px] disabled:opacity-60"
                      value={a.role}
                      disabled={a.role === 'Super Admin' || a.role === 'Ops Manager'}
                      onChange={(e) => updateRole(a.id, e.target.value as typeof a.role)}
                    >
                      {(a.role === 'Super Admin' || a.role === 'Ops Manager') && <option value={a.role}>{a.role} · fixed</option>}
                      {['Vendor', 'Customer'].map((r) => <option key={r}>{r}</option>)}
                    </select>
                  </td>
                  <td className={TD}>{formatDate(a.joined)}</td>
                  <td className={TD}><span className={cn('badge', a.status === 'ACTIVE' ? 'badge-live' : 'badge-danger')}>{a.status}</span></td>
                  <td className={cn(TD, 'text-right')}>
                    <button className="btn-tower h-7 px-2 text-[10px]" onClick={() => toggleStatus(a.id)}>
                      {a.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title="Immutable audit log" sub={`${audit.length} recorded actions, newest first.`}>
        <div className="max-h-[420px] space-y-1.5 overflow-y-auto pr-1">
          {audit.map((a) => (
            <div key={a.id} className="flex flex-wrap items-start gap-2 rounded-lg border border-towerLine/70 bg-towerRaised px-3 py-2">
              <span className="badge badge-neutral font-mono">{a.action}</span>
              <span className="flex-1 text-[11px] text-slate-300">{a.detail}</span>
              <span className="text-[10px] text-slate-500">{a.actor} · {timeAgo(a.at)}</span>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

function DatabasePanel() {
  const products = useStore((s) => s.products);
  const vendors = useStore((s) => s.vendors);
  const orders = useStore((s) => s.orders);
  const waitlist = useStore((s) => s.waitlist);
  const accounts = useStore((s) => s.accounts);
  const audit = useStore((s) => s.audit);
  const status = useCloudStore((s) => s.status);
  const message = useCloudStore((s) => s.message);
  const latencyMs = useCloudStore((s) => s.latencyMs);
  const lastSync = useCloudStore((s) => s.lastSync);
  const lastPull = useCloudStore((s) => s.lastPull);
  const lastError = useCloudStore((s) => s.lastError);
  const syncing = useCloudStore((s) => s.syncing);
  const pushedRows = useCloudStore((s) => s.pushedRows);
  const push = useCloudStore((s) => s.push);
  const pull = useCloudStore((s) => s.pull);
  const refreshStatus = useCloudStore((s) => s.refreshStatus);

  const configured = isSupabaseConfigured();
  const connected = status === 'connected';
  const tone = connected
    ? 'border-jade/35 bg-jade/10 text-jade'
    : status === 'error'
      ? 'border-rose-400/35 bg-rose-400/10 text-rose-300'
      : 'border-amber-400/35 bg-amber-400/10 text-amber-300';

  const tables = [
    { name: 'bokataa_products', rows: products.length },
    { name: 'bokataa_orders', rows: orders.length },
    { name: 'bokataa_vendors', rows: vendors.length },
    { name: 'bokataa_waitlist', rows: waitlist.length },
    { name: 'bokataa_accounts', rows: accounts.length },
    { name: 'bokataa_audit_log', rows: audit.length },
  ];

  return (
    <Panel
      title="Database & connection"
      sub="PostgreSQL persistence for products, orders, shipment tracking, waitlist leads, vendor applications and admin updates."
      action={
        <div className="flex flex-wrap gap-1.5">
          <button className="btn-tower h-7 px-2 text-[10px]" onClick={() => void refreshStatus()} disabled={!configured || syncing}>
            <Icon name="refresh" className="h-3 w-3" /> Recheck
          </button>
          <button className="btn-tower h-7 px-2 text-[10px]" onClick={() => void pull()} disabled={!configured || syncing}>
            <Icon name="download" className="h-3 w-3" /> Pull snapshot
          </button>
          <button className="btn-jade h-7 px-2 text-[10px]" onClick={() => void push()} disabled={!configured || syncing}>
            <Icon name="upload" className="h-3 w-3" /> Push now
          </button>
        </div>
      }
    >
      <div className={cn('flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2.5', tone)}>
        <div className="flex items-center gap-2">
          <span className={cn('h-2 w-2 rounded-full', connected ? 'bg-jade animate-pulse-soft' : status === 'error' ? 'bg-rose-400' : 'bg-amber-400')} />
          <span className="text-[12px] font-bold">{message}</span>
        </div>
        <span className="text-[10px] font-semibold uppercase tracking-wide opacity-80">
          {connected ? `Supabase · ${latencyMs ?? '—'} ms` : configured ? 'Keys found · not reachable' : 'No DB keys in build'}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          { label: 'Storage mode', value: connected ? 'PostgreSQL' : 'Browser + JSON' },
          { label: 'Round trip', value: latencyMs != null ? `${latencyMs} ms` : '—' },
          { label: 'Last push', value: lastSync ? timeAgo(lastSync) : 'Not yet' },
          { label: 'Last pull', value: lastPull ? timeAgo(lastPull) : 'Not yet' },
        ].map((k) => (
          <div key={k.label} className="rounded-lg border border-towerLine bg-tower/60 px-3 py-2">
            <div className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-500">{k.label}</div>
            <div className="mt-0.5 truncate text-[13px] font-bold text-white">{k.value}</div>
          </div>
        ))}
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-[1.15fr_1fr]">
        <div className="overflow-hidden rounded-lg border border-towerLine">
          <table className="w-full">
            <thead className="bg-white/[0.03]">
              <tr>
                <th className={TH}>Table</th>
                <th className={TH}>Rows ready</th>
                <th className={TH}>State</th>
              </tr>
            </thead>
            <tbody>
              {tables.map((t) => (
                <tr key={t.name}>
                  <td className={cn(TD, 'font-mono text-[10.5px]')}>{t.name}</td>
                  <td className={cn(TD, 'tabular-nums')}>{t.rows}</td>
                  <td className={TD}>
                    <span className={cn('rounded px-1.5 py-0.5 text-[9px] font-bold', connected ? 'bg-jade/15 text-jade' : 'bg-white/5 text-slate-400')}>
                      {connected ? 'SYNCED' : 'LOCAL'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="rounded-lg border border-towerLine bg-tower/60 p-3">
          <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">Setup</div>
          <ol className="mt-1.5 space-y-1 text-[11px] leading-relaxed text-slate-400">
            <li>
              1. Run <span className="font-mono text-jade">supabase/schema.sql</span> in the Supabase SQL editor.
            </li>
            <li>
              2. Add <span className="font-mono text-jade">VITE_SUPABASE_URL</span> and{' '}
              <span className="font-mono text-jade">VITE_SUPABASE_ANON_KEY</span> to <span className="font-mono">.env</span>.
            </li>
            <li>
              3. Rebuild (<span className="font-mono">npm run build</span>) and upload <span className="font-mono">dist/</span>.
            </li>
            <li>4. Changes auto-push ~2s after every edit; the snapshot row restores the full workspace.</li>
          </ol>
          <div className="mt-2 rounded border border-towerLine bg-tower px-2 py-1.5 font-mono text-[10px] text-slate-400">
            VITE_SUPABASE_URL=https://xxxx.supabase.co
            <br />VITE_SUPABASE_ANON_KEY=eyJ…
          </div>
          {pushedRows != null && <div className="mt-2 text-[10px] text-slate-500">Last push carried {pushedRows} normalised rows + 1 snapshot.</div>}
          {lastError && <div className="mt-2 break-words rounded border border-rose-400/25 bg-rose-400/5 px-2 py-1.5 text-[10px] text-rose-300">{lastError}</div>}
          {!configured && (
            <p className="mt-2 text-[10px] leading-relaxed text-amber-300/90">
              Local Demo Mode is fully functional: data persists in this browser and via JSON backup until keys are added.
            </p>
          )}
        </div>
      </div>
    </Panel>
  );
}

export function SystemTab() {
  const exportStore = useStore((s) => s.exportStore);
  const importStore = useStore((s) => s.importStore);
  const resetStore = useStore((s) => s.resetStore);
  const aiProvider = useStore((s) => s.aiProvider);
  const aiKey = useStore((s) => s.aiKey);
  const emailHookUrl = useStore((s) => s.emailHookUrl);
  const setAiConfig = useStore((s) => s.setAiConfig);
  const setEmailHook = useStore((s) => s.setEmailHook);
  const notify = useStore((s) => s.notify);

  const [provider, setProvider] = useState(aiProvider);
  const [key, setKey] = useState(aiKey);
  const [hook, setHook] = useState(emailHookUrl);
  const [importText, setImportText] = useState('');
  const [confirmReset, setConfirmReset] = useState('');
  const [dump, setDump] = useState(() => exportStore());

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(dump);
      notify('Backup JSON copied to clipboard');
    } catch {
      notify('Clipboard blocked — select the JSON and copy manually.', 'error');
    }
  };

  const download = () => {
    const blob = new Blob([dump], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bokataa-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Backup downloaded');
  };

  const onFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      setImportText(text);
      const res = importStore(text);
      notify(res.message, res.ok ? 'success' : 'error');
    };
    reader.readAsText(file);
  };

  const paymentProviders = useStore((s) => s.paymentProviders);
  const setPaymentProvider = useStore((s) => s.setPaymentProvider);

  return (
    <div className="space-y-4">
      <Panel
        title="Launch configuration"
        sub="Provider-backed payments stay off until the integration is configured, tested and enabled here."
      >
        <div className="grid gap-2 sm:grid-cols-2">
          {([
            { key: 'card' as const, label: 'Card payments', detail: 'Visa / Mastercard through a payment provider' },
            { key: 'raast' as const, label: 'Raast / bank transfer', detail: 'State Bank Raast rails' },
          ]).map((item) => (
            <div
              key={item.key}
              className="flex items-center justify-between gap-3 rounded-lg border border-towerLine bg-tower/60 px-3 py-2.5"
            >
              <div>
                <div className="text-[12px] font-semibold text-slate-100">{item.label}</div>
                <div className="text-[10px] text-slate-500">{item.detail}</div>
              </div>
              <button
                className={cn(
                  paymentProviders[item.key] ? 'btn-jade h-7 px-2.5 text-[10px]' : 'btn-tower h-7 px-2.5 text-[10px]',
                )}
                onClick={() => setPaymentProvider(item.key, !paymentProviders[item.key])}
              >
                {paymentProviders[item.key] ? 'Enabled' : 'Disabled'}
              </button>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[10.5px] leading-relaxed text-amber-300/90">
          Enabling a method only offers it at checkout. Orders stay recorded as “awaiting provider” until a verified
          payment callback confirms settlement — the browser never marks an order paid.
        </p>
      </Panel>
      <DatabasePanel />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          title="Backup / Export store data"
          sub="Full JSON snapshot of every product, vendor, order, email, waitlist entry, promo and setting."
          action={
            <div className="flex gap-1.5">
              <button className="btn-tower h-7 px-2 text-[10px]" onClick={() => setDump(exportStore())}>
                <Icon name="refresh" className="h-3 w-3" /> Refresh
              </button>
              <button className="btn-tower h-7 px-2 text-[10px]" onClick={copy}>
                <Icon name="copy" className="h-3 w-3" /> Copy
              </button>
              <button className="btn-jade h-7 px-2 text-[10px]" onClick={download}>
                <Icon name="download" className="h-3 w-3" /> Download
              </button>
            </div>
          }
        >
          <textarea className="tower-input h-[240px] font-mono text-[10px] leading-relaxed" readOnly value={dump} />
        </Panel>

        <Panel
          title="Import / restore"
          sub="Paste a backup or load a .json file. Cart is cleared; all other records are replaced."
          action={
            <label className="btn-tower h-7 cursor-pointer px-2 text-[10px]">
              <Icon name="upload" className="h-3 w-3" /> Load file
              <input type="file" accept="application/json,.json" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
            </label>
          }
        >
          <textarea
            className="tower-input h-[190px] font-mono text-[10px]"
            placeholder='{ "products": [...], "orders": [...] }'
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
          />
          <button
            className="btn-jade mt-2 h-8 w-full text-xs"
            onClick={() => {
              const res = importStore(importText);
              notify(res.message, res.ok ? 'success' : 'error');
            }}
          >
            <Icon name="upload" className="h-3.5 w-3.5" /> Import this backup
          </button>
          <div className="mt-4 rounded-lg border border-rose-500/30 bg-rose-500/5 p-3">
            <div className="text-[11px] font-bold uppercase tracking-wide text-rose-300">Danger zone</div>
            <p className="mt-1 text-[11px] text-slate-400">Reset the store to the seeded demo dataset. Cannot be undone.</p>
            <div className="mt-2 flex gap-2">
              <input className="tower-input h-8 text-xs" placeholder='Type RESET' value={confirmReset} onChange={(e) => setConfirmReset(e.target.value)} />
              <button
                className="btn h-8 shrink-0 bg-rose-600 px-3 text-[11px] text-white hover:bg-rose-700"
                disabled={confirmReset !== 'RESET'}
                onClick={() => {
                  resetStore();
                  setConfirmReset('');
                  setDump(exportStore());
                }}
              >
                Reset store
              </button>
            </div>
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="AI concierge configuration" sub="The local engine needs no key. Add a provider key to route answers through a hosted model.">
          <div className="space-y-3">
            <div>
              <label className="tower-label mb-1.5 block">Engine</label>
              <select className="tower-input text-xs" value={provider} onChange={(e) => setProvider(e.target.value as typeof provider)}>
                <option value="local">Local engine (zero backend, recommended)</option>
                <option value="openai">OpenAI compatible</option>
                <option value="gemini">Google Gemini</option>
              </select>
            </div>
            <div>
              <label className="tower-label mb-1.5 block">API key</label>
              <input
                className="tower-input font-mono text-xs"
                type="password"
                placeholder="sk-… (stored only in this browser)"
                value={key}
                onChange={(e) => setKey(e.target.value)}
                disabled={provider === 'local'}
              />
            </div>
            <button className="btn-jade h-8 text-xs" onClick={() => setAiConfig(provider, key.trim())}>
              Save AI settings
            </button>
            <p className="text-[11px] text-slate-500">
              Keys live in localStorage only. On shared static hosting, calls go straight from the shopper's browser to the provider.
            </p>
          </div>
        </Panel>

        <Panel title="Transactional email provider" sub="Every rendered email is stored in the outbox. Add a webhook to also deliver it.">
          <div className="space-y-3">
            <div>
              <label className="tower-label mb-1.5 block">Webhook / relay URL</label>
              <input
                className="tower-input font-mono text-xs"
                placeholder="https://api.resend.com/emails or your own endpoint"
                value={hook}
                onChange={(e) => setHook(e.target.value)}
              />
            </div>
            <button className="btn-jade h-8 text-xs" onClick={() => setEmailHook(hook.trim())}>
              Save provider hook
            </button>
            <p className="text-[11px] text-slate-500">
              Without a hook emails are generated and archived in the outbox only, so the full flow is testable offline.
            </p>
          </div>
        </Panel>
      </div>
    </div>
  );
}
