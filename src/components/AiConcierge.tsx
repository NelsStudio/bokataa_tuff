import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useStore } from '../store/store';
import { useUiStore } from '../store/ui';
import type { ChatMessage } from '../types';
import { askBokataa, askProvider } from '../lib/ai';
import { formatMoney, stageIndex, uid } from '../lib/format';
import { ORDER_STAGES } from '../types';
import { Icon } from './Icon';
import { ProductImage } from './ProductImage';
import { QtyStepper } from './ui';
import { cn } from '../lib/format';

const STARTER: ChatMessage = {
  id: 'intro',
  role: 'assistant',
  text:
    "Assalam-o-Alaikum. I'm the Bokataa Origin Concierge — grounded in the live catalog and order desk.\n\nAsk me to find an origin, compare two options, track a parcel, or tell you when Saudi Arabia opens.",
  suggestions: [
    'Show me organic items from Hunza under PKR 3,000',
    'Compare your Basmati rice options',
    'Track order BKT-PK-84920',
    'When is Saudi Arabia launching?',
  ],
};

function renderRich(text: string) {
  return text.split('\n').map((line, i) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <p key={i} className={cn('text-[12.5px] leading-relaxed', line.trim() === '' && 'h-2')}>
        {parts.map((part, j) =>
          part.startsWith('**') && part.endsWith('**') ? (
            <strong key={j} className="font-semibold text-ink">
              {part.slice(2, -2)}
            </strong>
          ) : (
            <span key={j}>{part}</span>
          ),
        )}
      </p>
    );
  });
}

export function AiConcierge() {
  const open = useUiStore((s) => s.conciergeOpen);
  const setOpen = useUiStore((s) => s.setConciergeOpen);
  const openWaitlist = useUiStore((s) => s.openWaitlist);
  const products = useStore((s) => s.products);
  const orders = useStore((s) => s.orders);
  const vendors = useStore((s) => s.vendors);
  const countries = useStore((s) => s.countries);
  const currency = useStore((s) => s.currency);
  const activeCountry = useStore((s) => s.activeCountry);
  const addToCart = useStore((s) => s.addToCart);
  const notify = useStore((s) => s.notify);
  const aiKey = useStore((s) => s.aiKey);
  const aiProvider = useStore((s) => s.aiProvider);
  const { pathname } = useLocation();
  const liftLauncher = pathname.startsWith('/product/');

  const [messages, setMessages] = useState<ChatMessage[]>([STARTER]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [qtyMap, setQtyMap] = useState<Record<string, number>>({});
  const [blocked, setBlocked] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  /* The launcher must never sit on top of a card's Add / qty controls, so it
     fades out while its corner intersects one and returns when clear. */
  useEffect(() => {
    if (open) return;
    let frame = 0;
    const check = () => {
      frame = 0;
      const nodes = document.querySelectorAll<HTMLElement>('[data-card-action]');
      if (!nodes.length) {
        setBlocked(false);
        return;
      }
      const compact = window.innerWidth < 640;
      const width = compact ? 52 : 186;
      const height = 48;
      const left = window.innerWidth - 20 - width;
      const bottom = window.innerHeight - 20;
      const top = bottom - height;
      let hit = false;
      nodes.forEach((node) => {
        const rect = node.getBoundingClientRect();
        if (rect.bottom > top && rect.top < bottom && rect.right > left) hit = true;
      });
      setBlocked(hit);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    check();
    const settle = window.setTimeout(check, 500);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.clearTimeout(settle);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [pathname, open]);

  const ctx = useMemo(
    () => ({ products, orders, vendors, countries, currency, activeCountry }),
    [products, orders, vendors, countries, currency, activeCountry],
  );

  async function send(text: string) {
    const q = text.trim();
    if (!q || thinking) return;
    const userMsg: ChatMessage = { id: uid('m'), role: 'user', text: q };
    setMessages((m) => [...m, userMsg]);
    setInput('');
    setThinking(true);

    const local = askBokataa(q, ctx);
    let narrative = local.text;
    if (aiProvider !== 'local' && aiKey.trim()) {
      const remote = await askProvider(q, ctx, aiKey.trim(), aiProvider);
      if (remote) narrative = `${remote.trim()}\n\n_Origin matches are resolved from the live Bokataa catalog below._`;
    }

    setMessages((m) => [
      ...m,
      {
        id: uid('m'),
        role: 'assistant',
        text: narrative,
        productIds: local.productIds,
        orderId: local.orderId,
        showWaitlist: local.waitlist,
        suggestions: local.suggestions,
      },
    ]);
    setThinking(false);
    window.setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
  }

  function handleQuickReply(text: string) {
    if (/^add the top pick/i.test(text)) {
      const last = [...messages].reverse().find((m) => m.role === 'assistant' && m.productIds?.length);
      const pid = last?.productIds?.[0];
      if (pid) {
        addToCart(pid, 1);
        setOpen(false);
        notify('Top pick added to your cart');
        return;
      }
    }
    send(text);
  }

  const unread = 0;

  return (
    <>
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className={cn(
            'fixed right-4 z-[70] inline-flex items-center gap-2 rounded-full bg-forest px-3 py-2.5 text-xs font-bold text-white shadow-lift transition duration-200 hover:bg-forestDark sm:right-5 sm:px-4 sm:py-3 sm:text-sm',
            liftLauncher ? 'bottom-[76px] lg:bottom-5' : 'bottom-4 sm:bottom-5',
            blocked && 'pointer-events-none translate-y-2 opacity-0',
          )}
          aria-label="Open Bokataa AI concierge"
          tabIndex={blocked ? -1 : 0}
        >
          <span className="relative grid h-6 w-6 place-items-center">
            <Icon name="sparkles" className="h-5 w-5 text-emerald-200" />
            <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-jade animate-pulseRing" />
          </span>
          <span className="hidden sm:block">Ask Bokataa AI</span>
        </button>
      )}

      {open && (
        <div className="fixed inset-0 z-[90]" role="dialog" aria-modal="true">
          <button className="absolute inset-0 h-full w-full cursor-default bg-ink/40 backdrop-blur-sm animate-fade-in" onClick={() => setOpen(false)} aria-label="Close concierge" />
          <aside className="absolute right-0 top-0 flex h-full w-full max-w-[440px] animate-drawer-in flex-col border-l border-emerald-900/20 bg-white shadow-2xl">
            <div className="bg-gradient-to-br from-forest to-emerald-800 px-4 py-3.5 text-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-white/15">
                    <Icon name="sparkles" className="h-5 w-5 text-emerald-100" />
                  </span>
                  <div>
                    <div className="font-display text-sm font-bold">Bokataa Origin Concierge</div>
                    <div className="flex items-center gap-1.5 text-[10px] text-emerald-200">
                      <span className="h-1.5 w-1.5 rounded-full bg-jade" />
                      {aiProvider === 'local' || !aiKey ? 'Local smart engine · zero config' : `Grounded via ${aiProvider}`}
                    </div>
                  </div>
                </div>
                <button onClick={() => setOpen(false)} className="rounded-lg p-1.5 text-emerald-100 hover:bg-white/10" aria-label="Close">
                  <Icon name="close" className="h-5 w-5" />
                </button>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-semibold">{products.filter((p) => p.published).length} live SKUs</span>
                <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-semibold">{orders.length} tracked orders</span>
                <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-semibold">Origin grounded</span>
              </div>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto bg-alabaster/40 px-3.5 py-4">
              {messages.map((m) => (
                <div key={m.id}>
                  {m.role === 'user' ? (
                    <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-forest px-3.5 py-2.5 text-[12.5px] font-medium text-white">
                      {m.text}
                    </div>
                  ) : (
                    <div className="max-w-[95%] space-y-2">
                      <div className="flex items-start gap-2">
                        <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-mint text-forest ring-1 ring-emerald-100">
                          <Icon name="sparkles" className="h-3.5 w-3.5" />
                        </span>
                        <div className="rounded-2xl rounded-tl-md border border-line bg-white px-3.5 py-2.5 text-body">
                          {renderRich(m.text)}
                        </div>
                      </div>

                      {m.orderId && <OrderMini orderId={m.orderId} />}

                      {m.productIds && m.productIds.length > 0 && (
                        <div className="ml-8 space-y-2">
                          {m.productIds.map((id) => {
                            const p = products.find((x) => x.id === id);
                            if (!p) return null;
                            const qty = qtyMap[p.id] ?? 1;
                            return (
                              <div key={id} className="flex gap-2 rounded-xl border border-line bg-white p-2 shadow-sm">
                                <Link to={`/product/${p.id}`} onClick={() => setOpen(false)} className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-line">
                                  <ProductImage product={p} />
                                </Link>
                                <div className="min-w-0 flex-1">
                                  <div className="line-clamp-2 text-[11.5px] font-semibold leading-snug text-ink">{p.title}</div>
                                  <div className="mt-0.5 text-[10px] text-slate-500">
                                    {p.region} · {p.unit}
                                  </div>
                                  <div className="mt-1 flex items-center justify-between gap-1">
                                    <span className="text-[11.5px] font-bold text-forest">{formatMoney(p.price, currency)}</span>
                                    <div className="flex items-center gap-1">
                                      <QtyStepper
                                        small
                                        value={qty}
                                        max={Math.max(1, p.stock)}
                                        onChange={(v) => setQtyMap((prev) => ({ ...prev, [p.id]: v }))}
                                      />
                                      <button
                                        onClick={() => addToCart(p.id, qty)}
                                        disabled={p.stock <= 0}
                                        className="rounded-md bg-forest px-2 py-1 text-[10px] font-bold text-white hover:bg-forestDark disabled:opacity-40"
                                      >
                                        Add
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {m.showWaitlist && (
                        <div className="ml-8 rounded-xl border border-amber-200 bg-amber-50 p-3">
                          <div className="text-[11px] font-bold text-amber-900">🇸🇦 Saudi Arabia early access</div>
                          <p className="mt-1 text-[11px] leading-relaxed text-amber-800">
                            Register as a customer or early vendor and we will email you at launch.
                          </p>
                          <button onClick={openWaitlist} className="mt-2 inline-flex items-center gap-1 rounded-md bg-amber-500 px-2.5 py-1.5 text-[10px] font-bold text-white hover:bg-amber-600">
                            <Icon name="bell" className="h-3 w-3" /> Join the launch list
                          </button>
                        </div>
                      )}

                      {m.suggestions && m.suggestions.length > 0 && (
                        <div className="ml-8 flex flex-wrap gap-1.5 pt-1">
                          {m.suggestions.map((s) => (
                            <button
                              key={s}
                              onClick={() => handleQuickReply(s)}
                              className="rounded-full border border-line bg-white px-2.5 py-1 text-[10px] font-semibold text-body transition hover:border-forest hover:text-forest"
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}

              {thinking && (
                <div className="flex items-center gap-2 text-[11px] text-slate-500">
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-mint text-forest">
                    <Icon name="sparkles" className="h-3.5 w-3.5 animate-pulse" />
                  </span>
                  Reading the origin catalog…
                </div>
              )}
              <div ref={endRef} />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
              className="border-t border-line bg-white p-3"
            >
              <div className="flex items-end gap-2">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      send(input);
                    }
                  }}
                  rows={1}
                  placeholder="Ask about an origin, a budget, or an order…"
                  className="max-h-28 min-h-[42px] flex-1 resize-none rounded-lg border border-line px-3 py-2.5 text-[12.5px] text-ink placeholder:text-slate-400 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/15"
                />
                <button type="submit" disabled={!input.trim() || thinking} className="btn-primary h-[42px] px-3.5" aria-label="Send message">
                  <Icon name="send" className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[9.5px] text-slate-400">
                <span>Answers are grounded in this browser’s live Bokataa data.</span>
                <span>{unread}</span>
              </div>
            </form>
          </aside>
        </div>
      )}
    </>
  );
}

function OrderMini({ orderId }: { orderId: string }) {
  const orders = useStore((s) => s.orders);
  const currency = useStore((s) => s.currency);
  const order = orders.find((o) => o.id === orderId);
  if (!order) return null;
  const idx = stageIndex(order);
  const latest = order.timeline[order.timeline.length - 1];
  return (
    <div className="ml-8 rounded-xl border border-line bg-white p-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="font-mono text-[11px] font-bold text-ink">{order.trackingId}</div>
          <div className="text-[10px] text-slate-500">
            {order.customerName} · {order.city} · {formatMoney(order.total, currency)}
          </div>
        </div>
        <span className="badge">{order.status.replace(/_/g, ' ')}</span>
      </div>
      <div className="mt-2 flex gap-1">
        {ORDER_STAGES.map((s, i) => (
          <div key={s} className={cn('h-1 flex-1 rounded-full', i <= idx ? 'bg-jade' : 'bg-slate-200')} />
        ))}
      </div>
      <div className="mt-2 text-[10px] text-body">{latest?.note}</div>
      <div className="mt-1 text-[10px] text-slate-500">
        {order.courier} · {order.rider}
      </div>
      <Link to={`/track/${order.trackingId}`} className="mt-2 inline-flex items-center gap-1 text-[10px] font-bold text-forest hover:underline">
        Open live tracking <Icon name="arrowRight" className="h-3 w-3" />
      </Link>
    </div>
  );
}
