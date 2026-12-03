import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../store/store';
import { ORDER_STAGES, STAGE_LABEL } from '../types';
import { cn, formatDateTime, formatMoney, stageIndex } from '../lib/format';
import { Icon } from '../components/Icon';
import { ProductArt } from '../components/ProductArt';
import { ProductImage } from '../components/ProductImage';
import { InvoiceModal } from '../components/InvoiceModal';
import { Breadcrumbs, EmptyState } from '../components/ui';
import { RouteMap } from '../components/RouteMap';

const STAGE_ICON: Record<string, 'cart' | 'check' | 'box' | 'truck' | 'mapPin' | 'package'> = {
  PLACED: 'cart',
  CONFIRMED: 'check',
  PACKED: 'box',
  DISPATCHED: 'truck',
  OUT_FOR_DELIVERY: 'mapPin',
  DELIVERED: 'package',
};

export function Track() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const orders = useStore((s) => s.orders);
  const currency = useStore((s) => s.currency);
  const vendors = useStore((s) => s.vendors);
  const products = useStore((s) => s.products);
  const [lookup, setLookup] = useState('');
  const [invoiceId, setInvoiceId] = useState<string | null>(null);

  const order = useMemo(() => {
    if (!orderId) return undefined;
    const needle = orderId.trim().toLowerCase();
    return orders.find(
      (o) =>
        o.trackingId.toLowerCase() === needle ||
        o.id.toLowerCase() === needle ||
        o.trackingId.toLowerCase().endsWith(needle) ||
        o.id.toLowerCase().endsWith(needle),
    );
  }, [orders, orderId]);

  const idx = order ? stageIndex(order) : -1;

  if (!orderId) {
    return (
      <div className="container-page py-8">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Track order' }]} />
        <div className="mx-auto mt-5 max-w-2xl">
          <div className="rounded-2xl border border-line bg-white p-6">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-mint text-forest">
                <Icon name="truck" className="h-5 w-5" />
              </span>
              <div>
                <h1 className="font-display text-xl font-semibold text-ink">Track your origin parcel</h1>
                <p className="text-xs text-body">Enter a Bokataa tracking ID, e.g. BKT-PK-84920.</p>
              </div>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (lookup.trim()) navigate(`/track/${lookup.trim()}`);
              }}
              className="mt-4 flex gap-2"
            >
              <input
                className="input font-mono uppercase"
                placeholder="BKT-PK-84920"
                value={lookup}
                onChange={(e) => setLookup(e.target.value)}
              />
              <button type="submit" className="btn-primary shrink-0">
                Track <Icon name="arrowRight" className="h-4 w-4" />
              </button>
            </form>
            <div className="mt-4">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Recent orders in this browser</div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {orders.slice(0, 4).map((o) => (
                  <button key={o.id} onClick={() => navigate(`/track/${o.trackingId}`)} className="pill hover:border-forest hover:text-forest">
                    <span className="font-mono">{o.trackingId}</span>
                    <span className="text-forest">{o.status.replace(/_/g, ' ')}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="container-page py-10">
        <EmptyState
          title={`No order found for “${orderId}”`}
          body="Tracking IDs look like BKT-PK-84920. Orders created in a different browser or after a store reset will not resolve."
          action={
            <div className="flex gap-2">
              <Link to="/track" className="btn-primary btn-sm">Try another ID</Link>
              <Link to="/orders" className="btn-outline btn-sm">Open order history</Link>
            </div>
          }
        />
      </div>
    );
  }

  const latest = order.timeline[order.timeline.length - 1];
  const activeStages = ORDER_STAGES.map((s) => {
    const events = order.timeline.filter((t) => t.stage === s);
    return { stage: s, events };
  });

  return (
    <div className="container-page py-6">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Orders', to: '/orders' }, { label: order.trackingId }]} />

      <div className="mt-3 grid gap-5 lg:grid-cols-[1.25fr_1fr]">
        <div className="space-y-4">
          <RouteMap order={order} />
          <div className="rounded-2xl border border-line bg-white overflow-hidden">
            <div className="bg-gradient-to-br from-forest to-emerald-800 px-5 py-4 text-white">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-200">Live tracking</div>
                  <div className="font-mono text-lg font-extrabold">{order.trackingId}</div>
                  <div className="mt-0.5 text-[11px] text-emerald-100">
                    {order.tier === 'express' ? 'Express next-day' : 'Standard 2–4 days'} · {order.items.length} line item(s) from{' '}
                    {new Set(order.items.map((i) => i.vendorId)).size} vendor(s)
                  </div>
                </div>
                <span className="rounded-md bg-white/15 px-2 py-1 text-[10px] font-bold uppercase tracking-wide">
                  {order.status.replace(/_/g, ' ')}
                </span>
              </div>
              <div className="mt-3 flex gap-1">
                {ORDER_STAGES.map((s, i) => (
                  <div key={s} className={cn('h-1.5 flex-1 rounded-full', i <= idx ? 'bg-jade' : 'bg-white/20')} />
                ))}
              </div>
            </div>

            <div className="p-5">
              <div className="mb-4 rounded-lg border border-line bg-alabaster p-3">
                <div className="flex items-center gap-2 text-[11px] font-bold text-ink">
                  <Icon name="info" className="h-3.5 w-3.5 text-forest" /> {latest?.note}
                </div>
                <div className="mt-1 text-[10px] text-slate-500">{formatDateTime(latest?.at ?? order.createdAt)}</div>
              </div>

              <ol className="relative space-y-0">
                {activeStages.map(({ stage, events }, i) => {
                  const done = i <= idx;
                  const current = i === idx;
                  return (
                    <li key={stage} className="relative flex gap-3 pb-5 last:pb-0">
                      {i < activeStages.length - 1 && (
                        <span className={cn('absolute left-[15px] top-8 h-[calc(100%-2rem)] w-0.5', i < idx ? 'bg-jade' : 'bg-slate-200')} />
                      )}
                      <span
                        className={cn(
                          'relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border-2',
                          done ? 'border-forest bg-forest text-white' : 'border-slate-200 bg-white text-slate-400',
                          current && 'animate-pulseRing',
                        )}
                      >
                        <Icon name={STAGE_ICON[stage] ?? 'check'} className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0 flex-1 pt-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={cn('text-[12px] font-bold', done ? 'text-ink' : 'text-slate-400')}>{STAGE_LABEL[stage]}</span>
                          {current && <span className="badge">Current stage</span>}
                        </div>
                        {events.length === 0 ? (
                          <div className="text-[10.5px] text-slate-400">Pending</div>
                        ) : (
                          events.map((e) => (
                            <div key={e.at} className="mt-1">
                              <div className="text-[10.5px] leading-relaxed text-body">{e.note}</div>
                              <div className="text-[9.5px] text-slate-400">
                                {formatDateTime(e.at)} · {e.actor}
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>

              {order.exception && (
                <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-800">
                  <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
                  <span><span className="font-bold">Delivery exception:</span> {order.exception}</span>
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-line bg-white p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-ink">Parcel contents</h2>
              <span className="text-[10px] text-slate-500">{order.items.reduce((s, i) => s + i.qty, 0)} units</span>
            </div>
            <ul className="mt-3 divide-y divide-line">
              {order.items.map((i) => (
                <li key={i.productId} className="flex items-center gap-2.5 py-2 first:pt-0">
                  <Link to={`/product/${i.productId}`} className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-line">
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
                    <div className="line-clamp-1 text-[12px] font-semibold text-ink">{i.title}</div>
                    <div className="text-[10px] text-slate-500">
                      {vendors.find((v) => v.id === i.vendorId)?.brand} · {i.region}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] font-bold text-ink">{formatMoney(i.unitPrice * i.qty, currency)}</div>
                    <div className="text-[9.5px] text-slate-500">qty {i.qty}</div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <aside className="space-y-3">
          <div className="rounded-xl border border-line bg-white p-4">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Courier & rider</div>
            <div className="mt-2 flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-lg bg-mint text-forest">
                <Icon name="truck" className="h-5 w-5" />
              </span>
              <div>
                <div className="text-sm font-bold text-ink">{order.courier}</div>
                <div className="text-[10.5px] text-slate-500">{order.rider}</div>
              </div>
            </div>
            <div className="mt-3 space-y-1 border-t border-line pt-2 text-[11px]">
              <div className="flex justify-between"><span className="text-slate-500">Destination</span><span className="font-semibold text-ink">{order.city}, {order.district}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Recipient</span><span className="font-semibold text-ink">{order.customerName}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Payment</span><span className="font-semibold text-ink uppercase">{order.payment}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Order total</span><span className="font-semibold text-forest">{formatMoney(order.total, currency)}</span></div>
            </div>
          </div>

          <div className="rounded-xl border border-line bg-white p-4">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Shipping address</div>
            <div className="mt-1.5 text-[11.5px] font-semibold text-ink">{order.customerName}</div>
            <div className="text-[11px] leading-relaxed text-body">
              {order.address}
              <br />
              {order.city}, {order.district}
              <br />
              {order.phone}
            </div>
            <div className="mt-3 flex gap-2">
              <button onClick={() => setInvoiceId(order.id)} className="btn-outline btn-sm flex-1">
                <Icon name="print" className="h-3.5 w-3.5" /> Invoice
              </button>
              <Link to="/orders" className="btn-ghost btn-sm flex-1">All orders</Link>
            </div>
          </div>

          {order.status !== 'DELIVERED' && order.status !== 'CANCELLED' && (
            <div className="rounded-xl border border-emerald-100 bg-mint/50 p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-forest">
                <Icon name="info" className="h-4 w-4" /> Need to change something?
              </div>
              <p className="mt-1 text-[10.5px] leading-relaxed text-body">
                Courier changes must be requested before the “Out for delivery” scan. The vendor desk can advance or hold the
                shipment from the Vendor Command Portal.
              </p>
            </div>
          )}

          <div className="rounded-xl border border-line bg-alabaster p-3.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Something not right?</div>
            <p className="mt-1 text-[10.5px] leading-relaxed text-body">
              If a scan looks stuck for more than 24 hours, our origin desk can chase the courier and update this timeline.
            </p>
            <a
              href="mailto:support@bokataa.com?subject=Shipment%20help"
              className="mt-2 inline-flex items-center gap-1 text-[10.5px] font-bold text-forest hover:underline"
            >
              Contact support <Icon name="arrowRight" className="h-3 w-3" />
            </a>
          </div>
        </aside>
      </div>

      <InvoiceModal orderId={invoiceId} open={Boolean(invoiceId)} onClose={() => setInvoiceId(null)} />
    </div>
  );
}
