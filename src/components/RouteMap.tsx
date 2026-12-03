import type { Order } from '../types';
import { cn, formatDateTime } from '../lib/format';
import { Icon } from './Icon';

/** The five customer-facing milestones a parcel moves through. */
const MILESTONES = [
  { id: 'ORIGIN', label: 'Origin hub', body: 'Collected from the maker', stages: ['PLACED', 'CONFIRMED'] },
  { id: 'PROCESSING', label: 'Processing', body: 'Batch card checked & sealed', stages: ['PACKED'] },
  { id: 'DISPATCHED', label: 'Dispatched', body: 'Handed to the courier', stages: ['DISPATCHED'] },
  { id: 'OUT', label: 'Out for delivery', body: 'Rider on the final leg', stages: ['OUT_FOR_DELIVERY'] },
  { id: 'DELIVERED', label: 'Delivered', body: 'Signed at your door', stages: ['DELIVERED'] },
];

const POINTS = [
  { x: 58, y: 176 },
  { x: 170, y: 104 },
  { x: 300, y: 132 },
  { x: 432, y: 74 },
  { x: 548, y: 118 },
];

/** Smooth path through the milestone points (quadratic midpoints). */
function routePath() {
  const [first, ...rest] = POINTS;
  let d = `M ${first.x} ${first.y}`;
  rest.forEach((p, i) => {
    const prev = POINTS[i];
    const midX = (prev.x + p.x) / 2;
    const midY = (prev.y + p.y) / 2;
    d += ` Q ${prev.x} ${midY} ${midX} ${midY} Q ${p.x} ${midY} ${p.x} ${p.y}`;
  });
  return d;
}

function milestoneIndex(order: Order, cancelled: boolean) {
  if (cancelled) return -1;
  const reached = order.timeline.map((e) => e.stage);
  let idx = 0;
  MILESTONES.forEach((m, i) => {
    if (m.stages.some((s) => reached.includes(s))) idx = i;
  });
  return idx;
}

export function RouteMap({ order }: { order: Order }) {
  const cancelled = order.status === 'CANCELLED';
  const current = milestoneIndex(order, cancelled);
  const progress = current <= 0 ? 4 : (current / (MILESTONES.length - 1)) * 100;

  const eventFor = (stages: string[]) =>
    [...order.timeline].reverse().find((e) => stages.includes(e.stage));

  return (
    <section className="overflow-hidden rounded-2xl border border-line bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3.5">
        <div>
          <div className="eyebrow">Route map</div>
          <h2 className="mt-1 font-display text-[19px] font-semibold tracking-[-0.015em] text-ink">
            {cancelled ? 'Shipment cancelled' : `${MILESTONES[current].label} · on the way to ${order.city}`}
          </h2>
        </div>
        <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em]',
          cancelled ? 'bg-rose-50 text-rose-700' : 'bg-mint text-forest')}>
          <span className={cn('h-1.5 w-1.5 rounded-full', cancelled ? 'bg-rose-500' : 'bg-jade')} />
          {cancelled ? 'Cancelled' : `${Math.round(progress)}% of journey`}
        </span>
      </div>

      <div className="relative bg-[#F7F8F4]">
        <svg viewBox="0 0 640 240" className="h-[220px] w-full sm:h-[260px]" role="img" aria-label={`Parcel route from ${order.items[0]?.region ?? 'origin'} to ${order.city}`}>
          {/* Abstract terrain */}
          <g fill="#EBEFE6" stroke="#DDE4D7" strokeWidth="1">
            <path d="M-20 210 C 70 168, 140 214, 232 196 S 360 156, 452 186 S 566 214, 670 184 L 670 260 L -20 260 Z" />
            <path d="M-20 60 C 60 30, 150 74, 236 46 S 380 8, 470 44 S 590 70, 670 40 L 670 -20 L -20 -20 Z" opacity="0.55" />
          </g>
          {/* Faint grid */}
          <g stroke="#DBE2D6" strokeWidth="0.6" opacity="0.9">
            {Array.from({ length: 9 }).map((_, i) => (
              <line key={`v${i}`} x1={i * 80} y1="0" x2={i * 80} y2="240" />
            ))}
            {Array.from({ length: 4 }).map((_, i) => (
              <line key={`h${i}`} x1="0" y1={i * 80} x2="640" y2={i * 80} />
            ))}
          </g>

          {/* Route rail + travelled progress */}
          <path d={routePath()} fill="none" stroke="#C9D3C6" strokeWidth="4" strokeLinecap="round" strokeDasharray="1 9" pathLength={100} />
          <path
            d={routePath()}
            fill="none"
            stroke={cancelled ? '#E11D48' : '#1B432C'}
            strokeWidth="4"
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray={100}
            strokeDashoffset={100 - progress}
            className="transition-[stroke-dashoffset] duration-700 ease-out"
          />

          {POINTS.map((p, i) => {
            const done = !cancelled && i <= current;
            const isCurrent = !cancelled && i === current;
            return (
              <g key={MILESTONES[i].id}>
                {isCurrent && (
                  <circle cx={p.x} cy={p.y} r="16" fill="#10B981" opacity="0.18" className="origin-center animate-map-ping" />
                )}
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isCurrent ? 10 : 8}
                  fill={done ? '#1B432C' : '#FFFFFF'}
                  stroke={done ? '#1B432C' : '#C3CDC0'}
                  strokeWidth="2"
                />
                {done && <circle cx={p.x} cy={p.y} r="3" fill="#E9F1EA" />}
                <text
                  x={p.x}
                  y={p.y - 20}
                  textAnchor="middle"
                  className="fill-ink"
                  style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.02em' }}
                >
                  {MILESTONES[i].label}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="pointer-events-none absolute left-3 top-3 rounded-lg border border-line bg-white/90 px-2.5 py-1.5 backdrop-blur">
          <div className="text-[8.5px] font-bold uppercase tracking-[0.14em] text-slate-500">From</div>
          <div className="text-[11px] font-bold text-ink">{order.items[0]?.region ?? 'Origin hub'}</div>
        </div>
        <div className="pointer-events-none absolute bottom-3 right-3 rounded-lg border border-line bg-white/90 px-2.5 py-1.5 text-right backdrop-blur">
          <div className="text-[8.5px] font-bold uppercase tracking-[0.14em] text-slate-500">Destination</div>
          <div className="text-[11px] font-bold text-ink">
            {order.city}, {order.district}
          </div>
        </div>
      </div>

      <ol className="grid gap-3 border-t border-line p-4 sm:grid-cols-5 sm:gap-2">
        {MILESTONES.map((m, i) => {
          const event = eventFor(m.stages);
          const done = !cancelled && i <= current;
          return (
            <li
              key={m.id}
              className={cn(
                'rounded-xl border px-3 py-2.5',
                done ? 'border-forest/20 bg-mint/30' : 'border-line bg-white',
              )}
            >
              <div className="flex items-center gap-1.5">
                <Icon
                  name={done ? 'check' : 'clock'}
                  className={cn('h-3.5 w-3.5', done ? 'text-forest' : 'text-slate-400')}
                />
                <span className={cn('text-[11px] font-bold', done ? 'text-ink' : 'text-slate-500')}>{m.label}</span>
              </div>
              <div className="mt-0.5 text-[9.5px] leading-snug text-slate-500">{event ? formatDateTime(event.at) : m.body}</div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
