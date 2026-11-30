import { useId } from 'react';
import { cn } from '../lib/format';

export interface BarDatum {
  label: string;
  value: number;
  hint?: string;
}

export function BarChart({
  data,
  height = 180,
  color = '#10B981',
  altColor = '#047857',
  dark = false,
  formatter,
}: {
  data: BarDatum[];
  height?: number;
  color?: string;
  altColor?: string;
  dark?: boolean;
  formatter?: (v: number) => string;
}) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="w-full">
      <div className="flex items-end gap-2" style={{ height }}>
        {data.map((d, i) => {
          const h = Math.max(6, (d.value / max) * (height - 34));
          return (
            <div key={d.label} className="group flex flex-1 flex-col items-center justify-end gap-1.5">
              <span className={cn('text-[10px] font-semibold tabular-nums opacity-0 transition group-hover:opacity-100', dark ? 'text-jade' : 'text-forest')}>
                {formatter ? formatter(d.value) : d.value}
              </span>
              <div
                className="chart-bar w-full max-w-[46px] animate-bar-grow rounded-t-md transition-[height] duration-500"
                style={{
                  height: h,
                  background: i % 2 === 0 ? `linear-gradient(180deg, ${color}, ${altColor})` : `linear-gradient(180deg, ${altColor}, ${color})`,
                  opacity: dark ? 0.92 : 0.95,
                  animationDelay: `${i * 55}ms`,
                }}
                title={`${d.label}: ${d.hint ?? d.value}`}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex gap-2">
        {data.map((d) => (
          <div key={d.label} className={cn('flex-1 truncate text-center text-[10px] font-medium', dark ? 'text-slate-400' : 'text-slate-500')}>
            {d.label}
          </div>
        ))}
      </div>
    </div>
  );
}

export function AreaChart({
  data,
  height = 170,
  color = '#10B981',
  dark = false,
  formatter,
}: {
  data: BarDatum[];
  height?: number;
  color?: string;
  dark?: boolean;
  formatter?: (v: number) => string;
}) {
  const uid = useId().replace(/:/g, '');
  const w = 560;
  const h = height;
  const pad = 22;
  const max = Math.max(...data.map((d) => d.value), 1);
  const min = Math.min(...data.map((d) => d.value), 0);
  const span = max - min || 1;
  const pts = data.map((d, i) => {
    const x = pad + (i * (w - pad * 2)) / Math.max(1, data.length - 1);
    const y = h - pad - ((d.value - min) / span) * (h - pad * 2);
    return { x, y, ...d };
  });
  const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const area = `${line} L${pts[pts.length - 1].x},${h - pad} L${pts[0].x},${h - pad} Z`;

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" style={{ height }} preserveAspectRatio="none" role="img" aria-label="Trend chart">
        <defs>
          <linearGradient id={`area-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.35" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {[0, 1, 2, 3].map((i) => (
          <line
            key={i}
            x1={pad}
            x2={w - pad}
            y1={pad + (i * (h - pad * 2)) / 3}
            y2={pad + (i * (h - pad * 2)) / 3}
            stroke={dark ? '#22304A' : '#E2E8F0'}
            strokeDasharray="3 5"
          />
        ))}
        <path d={area} fill={`url(#area-${uid})`} className="animate-fade-in" style={{ animationDelay: '420ms' }} />
        <path d={line} fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" className="chart-line" />
        {pts.map((p, i) => (
          <g key={p.label}>
            <circle
              cx={p.x}
              cy={p.y}
              r="3.4"
              fill={dark ? '#0B1220' : '#fff'}
              stroke={color}
              strokeWidth="2"
              className="animate-fade-in"
              style={{ animationDelay: `${500 + i * 70}ms` }}
            />
          </g>
        ))}
      </svg>
      <div className="flex">
        {data.map((d) => (
          <div key={d.label} className={cn('flex-1 text-center text-[10px]', dark ? 'text-slate-500' : 'text-slate-500')}>
            {d.label}
            <div className={cn('font-semibold', dark ? 'text-slate-300' : 'text-ink')}>{formatter ? formatter(d.value) : d.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

const DONUT_COLORS = ['#047857', '#10B981', '#34D399', '#6EE7B7', '#A7F3D0', '#F59E0B', '#94A3B8'];

export function Donut({
  data,
  size = 168,
  dark = false,
  centerLabel,
  centerValue,
}: {
  data: BarDatum[];
  size?: number;
  dark?: boolean;
  centerLabel?: string;
  centerValue?: string;
}) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const r = 56;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="flex flex-wrap items-center gap-5">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90">
          <circle cx="80" cy="80" r={r} fill="none" stroke={dark ? '#22304A' : '#E2E8F0'} strokeWidth="20" />
          {data.map((d, i) => {
            const len = (d.value / total) * c;
            const el = (
              <circle
                key={d.label}
                cx="80"
                cy="80"
                r={r}
                fill="none"
                stroke={DONUT_COLORS[i % DONUT_COLORS.length]}
                strokeWidth="20"
                strokeDasharray={`${len} ${c - len}`}
                strokeDashoffset={-offset}
                strokeLinecap="butt"
                className="animate-fade-in"
                style={{ animationDelay: `${120 + i * 90}ms` }}
              />
            );
            offset += len;
            return el;
          })}
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center">
          <div>
            <div className={cn('font-display text-lg font-extrabold', dark ? 'text-white' : 'text-ink')}>{centerValue ?? total}</div>
            <div className={cn('text-[10px]', dark ? 'text-slate-400' : 'text-slate-500')}>{centerLabel ?? 'total'}</div>
          </div>
        </div>
      </div>
      <ul className="flex-1 space-y-1.5">
        {data.map((d, i) => (
          <li key={d.label} className="flex items-center justify-between gap-2 text-xs">
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: DONUT_COLORS[i % DONUT_COLORS.length] }} />
              <span className={dark ? 'text-slate-300' : 'text-body'}>{d.label}</span>
            </span>
            <span className={cn('font-semibold tabular-nums', dark ? 'text-slate-200' : 'text-ink')}>{d.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ProgressBar({ value, max = 100, className }: { value: number; max?: number; className?: string }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className={cn('h-2 w-full overflow-hidden rounded-full bg-slate-100', className)}>
      <div
        className="h-full origin-left rounded-full bg-gradient-to-r from-forest to-jade animate-grow-x"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
