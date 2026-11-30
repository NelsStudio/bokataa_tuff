import { useStore } from '../store/store';
import { formatDateTime, formatMoney } from '../lib/format';
import { Modal } from './ui';
import { Icon } from './Icon';
import { BokataaLogo } from './Brand';

const PAYMENT_LABEL: Record<string, string> = {
  cod: 'Cash on Delivery',
  card: 'Card (authorised)',
  raast: 'Raast / Bank Transfer',
};

export function InvoiceModal({
  orderId,
  open,
  onClose,
}: {
  orderId: string | null;
  open: boolean;
  onClose: () => void;
}) {
  const orders = useStore((s) => s.orders);
  const currency = useStore((s) => s.currency);
  const vendors = useStore((s) => s.vendors);
  const order = orders.find((o) => o.id === orderId);

  return (
    <Modal
      open={open && Boolean(order)}
      onClose={onClose}
      width="max-w-3xl"
      title="Itemized tax invoice"
      subtitle="Printable · generated from live order state"
      footer={
        <div className="no-print flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-slate-500">Invoice FBK-INV-{order?.trackingId.slice(-5)}</span>
          <div className="flex gap-2">
            <button onClick={onClose} className="btn-outline btn-sm">
              Close
            </button>
            <button onClick={() => window.print()} className="btn-primary btn-sm">
              <Icon name="print" className="h-3.5 w-3.5" /> Print / save PDF
            </button>
          </div>
        </div>
      }
    >
      {order && (
        <div id="print-area" className="bg-white p-6 text-ink">
          <div className="flex items-start justify-between gap-4 border-b border-line pb-4">
            <div className="flex items-center gap-3">
              <BokataaLogo className="h-8" />
              <div>
                <div className="text-[10px] uppercase tracking-[0.16em] text-slate-500">Bokataa World Market</div>
                <div className="mt-1 text-[10px] text-slate-500">bokataa.com · orders@bokataa.com</div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Tax invoice</div>
              <div className="font-mono text-sm font-bold">FBK-INV-{order.trackingId.slice(-5)}</div>
              <div className="text-[10px] text-slate-500">{formatDateTime(order.createdAt)}</div>
              <div className="mt-1 inline-flex rounded bg-mint px-1.5 py-0.5 text-[10px] font-bold text-forest">
                {order.status === 'CANCELLED' ? 'CANCELLED' : 'PAID / PAYABLE'}
              </div>
            </div>
          </div>

          <div className="grid gap-4 py-4 sm:grid-cols-2">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Billed to</div>
              <div className="mt-1 text-sm font-semibold">{order.customerName}</div>
              <div className="text-[11px] leading-relaxed text-body">
                {order.address}
                <br />
                {order.city}, {order.district}
                <br />
                {order.phone} · {order.email}
              </div>
            </div>
            <div className="sm:text-right">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Tracking & payment</div>
              <div className="mt-1 font-mono text-sm font-bold">{order.trackingId}</div>
              <div className="text-[11px] text-body">{PAYMENT_LABEL[order.payment]}</div>
              <div className="text-[11px] text-body">
                {order.tier === 'express' ? 'Express next-day' : 'Standard 2–4 days'} · {order.courier}
              </div>
              <div className="text-[11px] text-body">Origin country: Pakistan (PK)</div>
            </div>
          </div>

          <table className="w-full border-collapse text-[11px]">
            <thead>
              <tr className="border-y border-line bg-alabaster">
                <th className="px-2 py-2 text-left font-bold uppercase tracking-wide text-slate-500">Item</th>
                <th className="px-2 py-2 text-left font-bold uppercase tracking-wide text-slate-500">Vendor / origin</th>
                <th className="px-2 py-2 text-right font-bold uppercase tracking-wide text-slate-500">Qty</th>
                <th className="px-2 py-2 text-right font-bold uppercase tracking-wide text-slate-500">Unit</th>
                <th className="px-2 py-2 text-right font-bold uppercase tracking-wide text-slate-500">Amount</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((i) => (
                <tr key={i.productId} className="border-b border-line/70">
                  <td className="px-2 py-2 font-medium">{i.title}</td>
                  <td className="px-2 py-2 text-body">
                    {vendors.find((v) => v.id === i.vendorId)?.brand ?? i.vendorId}
                    <span className="block text-[10px] text-slate-500">{i.region}</span>
                  </td>
                  <td className="px-2 py-2 text-right">{i.qty}</td>
                  <td className="px-2 py-2 text-right">{formatMoney(i.unitPrice, currency)}</td>
                  <td className="px-2 py-2 text-right font-semibold">{formatMoney(i.unitPrice * i.qty, currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-3 ml-auto w-full max-w-[260px] space-y-1 text-[11px]">
            <div className="flex justify-between">
              <span className="text-body">Subtotal</span>
              <span className="font-semibold">{formatMoney(order.subtotal + (order.packSavings ?? 0), currency)}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-forest">
                <span>Promo {order.promoCode}</span>
                <span className="font-semibold">− {formatMoney(order.discount, currency)}</span>
              </div>
            )}
            {(order.packSavings ?? 0) > 0 && (
              <div className="flex justify-between text-forest">
                <span>Origin pack saving</span>
                <span className="font-semibold">− {formatMoney(order.packSavings!, currency)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-body">Shipping</span>
              <span className="font-semibold">{order.shipping === 0 ? 'Free' : formatMoney(order.shipping, currency)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-body">Sales tax / VAT</span>
              <span className="font-semibold">{formatMoney(order.tax, currency)}</span>
            </div>
            {order.refunded > 0 && (
              <div className="flex justify-between text-rose-600">
                <span>Refunded</span>
                <span className="font-semibold">− {formatMoney(order.refunded, currency)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-line pt-1.5 text-sm font-extrabold">
              <span>Total</span>
              <span>{formatMoney(order.total, currency)}</span>
            </div>
          </div>

          <div className="mt-4 border-t border-line pt-3 text-[9.5px] leading-relaxed text-slate-500">
            Bokataa acts as a marketplace of record for origin-verified vendors. Prices are stored in PKR and converted for
            display at the currency rate active at invoice time. This invoice is generated client-side from the persisted
            order record and is valid without a wet signature. Origin Guarantee: batch cards accompany every parcel.
          </div>
        </div>
      )}
    </Modal>
  );
}
