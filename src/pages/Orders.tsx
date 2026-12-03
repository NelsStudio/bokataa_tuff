import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../store/store';
import type { Order } from '../types';
import { cn, formatDateTime, formatMoney, stageIndex } from '../lib/format';
import { ORDER_STAGES } from '../types';
import { Icon } from '../components/Icon';
import { ProductArt } from '../components/ProductArt';
import { ProductImage } from '../components/ProductImage';
import { InvoiceModal } from '../components/InvoiceModal';
import { Breadcrumbs, EmptyState, Modal, Tabs } from '../components/ui';

const TABS = [
  { id: 'all', label: 'All orders' },
  { id: 'active', label: 'Active' },
  { id: 'transit', label: 'In transit' },
  { id: 'delivered', label: 'Delivered' },
  { id: 'cancelled', label: 'Cancelled' },
] as const;

export function statusColor(status: Order['status']) {
  switch (status) {
    case 'DELIVERED':
      return 'bg-mint text-forest';
    case 'CANCELLED':
      return 'bg-rose-50 text-rose-600';
    case 'DISPATCHED':
    case 'OUT_FOR_DELIVERY':
      return 'bg-amber-50 text-amber-700';
    default:
      return 'bg-slate-100 text-slate-600';
  }
}

export function Orders() {
  const orders = useStore((s) => s.orders);
  const currency = useStore((s) => s.currency);
  const addToCart = useStore((s) => s.addToCart);
  const products = useStore((s) => s.products);
  const cancelOrder = useStore((s) => s.cancelOrder);
  const requestReturn = useStore((s) => s.requestReturn);
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('all');
  const [q, setQ] = useState('');
  const [invoiceId, setInvoiceId] = useState<string | null>(null);
  const [returnTarget, setReturnTarget] = useState<Order | null>(null);
  const [returnReason, setReturnReason] = useState('');

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      if (q) {
        const t = q.toLowerCase();
        if (!o.trackingId.toLowerCase().includes(t) && !o.city.toLowerCase().includes(t) && !o.customerName.toLowerCase().includes(t)) {
          return false;
        }
      }
      if (tab === 'active') return o.status !== 'DELIVERED' && o.status !== 'CANCELLED';
      if (tab === 'transit') return o.status === 'DISPATCHED' || o.status === 'OUT_FOR_DELIVERY';
      if (tab === 'delivered') return o.status === 'DELIVERED';
      if (tab === 'cancelled') return o.status === 'CANCELLED';
      return true;
    });
  }, [orders, tab, q]);

  return (
    <div className="container-page py-6">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'My orders' }]} />
      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[30px] font-semibold leading-tight tracking-[-0.02em] text-ink">Your orders</h1>
          <p className="text-xs text-body">
            {orders.length} orders stored in this browser · multi-vendor splits, invoices and live tracking
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Icon name="search" className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tracking ID, city or name"
              className="input h-9 w-56 pl-8 text-xs"
            />
          </div>
          <Link to="/track" className="btn-outline btn-sm">
            <Icon name="truck" className="h-3.5 w-3.5" /> Track
          </Link>
        </div>
      </div>

      <div className="mt-4">
        <Tabs tabs={TABS.map((t) => ({ ...t, count: t.id === 'all' ? orders.length : undefined }))} value={tab} onChange={setTab} />
      </div>

      {filtered.length === 0 ? (
        <div className="mt-5">
          <EmptyState
            title="No orders in this view"
            body="Place an order from the market and it will appear here with a live logistics timeline."
            action={<Link to="/shop" className="btn-primary btn-sm">Browse the market</Link>}
          />
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {filtered.map((o) => {
            const idx = stageIndex(o);
            return (
              <div key={o.id} className="overflow-hidden rounded-xl border border-line bg-white">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-alabaster/60 px-4 py-2.5">
                  <div className="flex flex-wrap items-center gap-3">
                    <div>
                      <div className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500">Tracking</div>
                      <Link to={`/track/${o.trackingId}`} className="font-mono text-xs font-extrabold text-ink hover:text-forest">
                        {o.trackingId}
                      </Link>
                    </div>
                    <div className="hidden h-6 w-px bg-line sm:block" />
                    <div>
                      <div className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500">Placed</div>
                      <div className="text-[11px] font-semibold text-ink">{formatDateTime(o.createdAt)}</div>
                    </div>
                    <div className="hidden h-6 w-px bg-line sm:block" />
                    <div>
                      <div className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500">Total</div>
                      <div className="text-[11px] font-semibold text-ink">{formatMoney(o.total, currency)}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={cn('rounded px-2 py-1 text-[10px] font-bold', statusColor(o.status))}>
                      {o.status.replace(/_/g, ' ')}
                    </span>
                    <button onClick={() => setInvoiceId(o.id)} className="rounded-md border border-line bg-white px-2 py-1 text-[10px] font-semibold text-body hover:text-forest">
                      Invoice
                    </button>
                  </div>
                </div>

                <div className="grid gap-4 p-4 md:grid-cols-[1fr_260px]">
                  <div>
                    <ul className="space-y-2">
                      {o.items.map((i) => (
                        <li key={i.productId} className="flex items-center gap-2.5">
                          <Link to={`/product/${i.productId}`} className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-line">
                            {(() => {
                              const item = products.find((p) => p.id === i.productId);
                              return item ? (
                                <ProductImage product={item} />
                              ) : (
                                <ProductArt motif={i.motif} palette="emerald" />
                              );
                            })()}
                          </Link>
                          <div className="min-w-0 flex-1">
                            <Link to={`/product/${i.productId}`} className="line-clamp-1 text-[12px] font-semibold text-ink hover:text-forest">
                              {i.title}
                            </Link>
                            <div className="text-[10px] text-slate-500">
                              {i.region} · qty {i.qty} · {formatMoney(i.unitPrice, currency)} each
                            </div>
                          </div>
                          <div className="text-[11.5px] font-bold text-ink">{formatMoney(i.unitPrice * i.qty, currency)}</div>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-3 flex items-center gap-1">
                      {ORDER_STAGES.map((s, i) => (
                        <div
                          key={s}
                          title={s.replace(/_/g, ' ')}
                          className={cn('h-1.5 flex-1 rounded-full', i <= idx ? 'bg-jade' : 'bg-slate-200')}
                        />
                      ))}
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-500">
                      <span>{o.timeline[o.timeline.length - 1]?.note}</span>
                      <span className="shrink-0 pl-2 font-semibold text-forest">{o.courier}</span>
                    </div>
                  </div>

                  <div className="rounded-lg border border-line bg-alabaster/70 p-3">
                    <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Delivery to</div>
                    <div className="mt-0.5 text-[11.5px] font-semibold text-ink">{o.customerName}</div>
                    <div className="text-[10.5px] leading-relaxed text-body">
                      {o.address}
                      <br />
                      {o.city}, {o.district}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Link to={`/track/${o.trackingId}`} className="btn-primary btn-sm flex-1">
                        <Icon name="truck" className="h-3.5 w-3.5" /> Track
                      </Link>
                      <button
                        onClick={() => {
                          o.items.forEach((i) => {
                            if (products.find((p) => p.id === i.productId)) addToCart(i.productId, i.qty);
                          });
                        }}
                        className="btn-outline btn-sm flex-1"
                      >
                        <Icon name="refresh" className="h-3.5 w-3.5" /> Reorder
                      </button>
                    </div>
                    {(o.status === 'PLACED' || o.status === 'CONFIRMED') && (
                      <button
                        onClick={() => cancelOrder(o.id, 'customer')}
                        className="btn-outline btn-sm mt-1.5 w-full border-rose-200 text-rose-600 hover:border-rose-300 hover:bg-rose-50"
                      >
                        <Icon name="close" className="h-3.5 w-3.5" /> Cancel order
                      </button>
                    )}
                    {o.status === 'DELIVERED' && !o.returnRequest && (
                      <button
                        onClick={() => {
                          setReturnTarget(o);
                          setReturnReason('');
                        }}
                        className="btn-outline btn-sm mt-1.5 w-full"
                      >
                        <Icon name="refresh" className="h-3.5 w-3.5" /> Request return
                      </button>
                    )}
                    {o.returnRequest && (
                      <div className="mt-1.5 rounded bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-800">
                        Return {o.returnRequest.status.toLowerCase()} · {o.returnRequest.reason}
                      </div>
                    )}
                    {o.refunded > 0 && (
                      <div className="mt-2 rounded bg-rose-50 px-2 py-1 text-[10px] font-semibold text-rose-600">
                        Refunded {formatMoney(o.refunded, currency)}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <InvoiceModal orderId={invoiceId} open={Boolean(invoiceId)} onClose={() => setInvoiceId(null)} />

      <Modal
        open={Boolean(returnTarget)}
        onClose={() => setReturnTarget(null)}
        width="max-w-lg"
        title="Request a return"
        subtitle={returnTarget ? `${returnTarget.trackingId} · delivered order` : undefined}
        footer={
          <div className="flex justify-end gap-2">
            <button className="btn-outline btn-sm" onClick={() => setReturnTarget(null)}>
              Cancel
            </button>
            <button
              className="btn-primary btn-sm"
              onClick={() => {
                if (!returnTarget) return;
                requestReturn(returnTarget.id, returnReason);
                setReturnTarget(null);
              }}
            >
              Submit return request
            </button>
          </div>
        }
      >
        <div className="p-5">
          <p className="text-[11.5px] leading-relaxed text-body">
            Returns are open for 7 days after delivery. Keep the batch card and origin seal in the parcel — the vendor desk
            checks them before approving a pickup.
          </p>
          <label className="label mt-3 block">Why are you returning it?</label>
          <textarea
            value={returnReason}
            onChange={(e) => setReturnReason(e.target.value)}
            placeholder="Seal broken, wrong origin batch, damaged in transit…"
            className="input mt-1 min-h-[86px]"
          />
        </div>
      </Modal>
    </div>
  );
}
