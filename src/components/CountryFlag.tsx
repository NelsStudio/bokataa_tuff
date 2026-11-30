import { cn } from '../lib/format';

const FLAGS: Record<string, { from: string; via: string; to: string; label: string }> = {
  PK: { from: '#01411C', via: '#046A38', to: '#0B6B3A', label: 'Pakistan' },
  SA: { from: '#165D31', via: '#1B7A3E', to: '#0E4429', label: 'Saudi Arabia' },
  TR: { from: '#E30A17', via: '#C8102E', to: '#8B0A17', label: 'Turkey' },
  AE: { from: '#00732F', via: '#0B7A3B', to: '#111827', label: 'UAE' },
  JP: { from: '#BC002D', via: '#D91E48', to: '#7A0020', label: 'Japan' },
  MA: { from: '#C1272D', via: '#A61E23', to: '#5C1418', label: 'Morocco' },
};

export function CountryFlag({ code, className }: { code: string; className?: string }) {
  const f = FLAGS[code] ?? { from: '#047857', via: '#10B981', to: '#065F46', label: code };
  return (
    <span
      role="img"
      aria-label={`${f.label} flag`}
      title={f.label}
      className={cn('relative inline-block h-3.5 w-5 shrink-0 overflow-hidden rounded-[3px] ring-1 ring-black/10', className)}
      style={{ background: `linear-gradient(135deg, ${f.from} 0%, ${f.via} 55%, ${f.to} 100%)` }}
    >
      {code === 'PK' && (
        <svg viewBox="0 0 40 28" className="absolute inset-0 h-full w-full">
          <rect width="40" height="28" fill="#01411C" />
          <rect width="10" height="28" fill="#F7F9F8" opacity="0.92" />
          <circle cx="25" cy="14" r="7.2" fill="#FFFFFF" />
          <circle cx="28" cy="11.6" r="6" fill="#01411C" />
          <path d="M29.5 6.6l.8 1.9 2 .2-1.5 1.4.4 2-1.7-1.2-1.8 1.1.5-2-1.4-1.4 2-.2Z" fill="#FFFFFF" />
        </svg>
      )}
      {code === 'SA' && (
        <svg viewBox="0 0 40 28" className="absolute inset-0 h-full w-full">
          <rect width="40" height="28" fill="#165D31" />
          <path d="M9 10h20M10 15h18M12 20h16" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M15 7h10" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      )}
      {code === 'JP' && (
        <svg viewBox="0 0 40 28" className="absolute inset-0 h-full w-full">
          <rect width="40" height="28" fill="#F7F7F7" />
          <circle cx="20" cy="14" r="7" fill="#BC002D" />
        </svg>
      )}
      {code === 'TR' && (
        <svg viewBox="0 0 40 28" className="absolute inset-0 h-full w-full">
          <rect width="40" height="28" fill="#E30A17" />
          <circle cx="17" cy="14" r="6.4" fill="#FFFFFF" />
          <circle cx="19.2" cy="14" r="5.2" fill="#E30A17" />
          <path d="M25.5 11.2l.8 2 2.1.2-1.6 1.5.5 2.1-1.8-1.2-1.9 1.2.5-2.1-1.5-1.5 2.1-.2Z" fill="#FFFFFF" />
        </svg>
      )}
      {code === 'AE' && (
        <svg viewBox="0 0 40 28" className="absolute inset-0 h-full w-full">
          <rect width="40" height="9.3" fill="#00732F" />
          <rect y="9.3" width="40" height="9.3" fill="#FFFFFF" />
          <rect y="18.6" width="40" height="9.4" fill="#111827" />
          <rect width="11" height="28" fill="#FF0000" />
        </svg>
      )}
      {code === 'MA' && (
        <svg viewBox="0 0 40 28" className="absolute inset-0 h-full w-full">
          <rect width="40" height="28" fill="#C1272D" />
          <path
            d="M20 8l2.1 4.3 4.7.6-3.5 3.2.9 4.6-4.2-2.3-4.2 2.3.9-4.6-3.5-3.2 4.7-.6L20 8Z"
            fill="none"
            stroke="#006233"
            strokeWidth="1.5"
          />
        </svg>
      )}
    </span>
  );
}
