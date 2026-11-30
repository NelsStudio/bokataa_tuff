import { useId } from 'react';
import { cn } from '../lib/format';

const PALETTES: Record<string, [string, string, string, string, string]> = {
  rose: ['#FDF2F4', '#F9DDE4', '#BE123C', '#FB7185', '#881337'],
  roseLight: ['#FFF5F7', '#FCE7EB', '#E11D48', '#FDA4AF', '#9F1239'],
  amber: ['#FFF8EB', '#FDE9C4', '#B45309', '#FBBF24', '#78350F'],
  amberLight: ['#FFFCF2', '#FEF3C7', '#D97706', '#FCD34D', '#92400E'],
  amberDeep: ['#FFF4E3', '#FDE0B4', '#92400E', '#F59E0B', '#6B2F06'],
  gold: ['#FFFBEB', '#FEF3C7', '#A16207', '#FACC15', '#713F12'],
  goldDeep: ['#FEF6E0', '#FBE7B4', '#854D0E', '#EAB308', '#5C3A08'],
  emerald: ['#ECFDF5', '#D1FAE5', '#047857', '#34D399', '#065F46'],
  greenLight: ['#F2FBF5', '#E3F5E8', '#15803D', '#86EFAC', '#14532D'],
  cobalt: ['#EFF6FF', '#DBEAFE', '#1D4ED8', '#60A5FA', '#1E3A8A'],
  indigo: ['#EEF2FF', '#E0E7FF', '#4338CA', '#818CF8', '#312E81'],
  indigoDeep: ['#E9EEFB', '#D6DFF5', '#1E3A8A', '#3B82F6', '#172554'],
  clay: ['#FDF6F0', '#F3E3D2', '#9A3412', '#EA8C55', '#7C2D12'],
  clayLight: ['#FDF8F3', '#F5E7D8', '#B45309', '#E0A370', '#92400E'],
  maroon: ['#FEF2F2', '#FBDADA', '#991B1B', '#F87171', '#7F1D1D'],
  maroonLight: ['#FFF5F5', '#FBE4E4', '#B91C1C', '#FCA5A5', '#7F1D1D'],
  maroonDeep: ['#FEF0F0', '#F8D6D6', '#7F1D1D', '#EF4444', '#5C1212'],
  sand: ['#FAF8F2', '#F1EADD', '#A16207', '#D9BE86', '#713F12'],
  sandDeep: ['#F8F3E8', '#EEE2CC', '#92400E', '#C9A96A', '#6B3E0F'],
  plum: ['#FAF5FF', '#F0E1FC', '#7E22CE', '#C084FC', '#581C87'],
  plumLight: ['#FCF7FF', '#F3E8FF', '#9333EA', '#D8B4FE', '#6B21A8'],
};

export function paletteOf(key: string): [string, string, string, string, string] {
  return PALETTES[key] ?? PALETTES.emerald;
}

type Motif =
  | 'salt'
  | 'saltBowl'
  | 'saltGrinder'
  | 'lamp'
  | 'mango'
  | 'mangoSlice'
  | 'jar'
  | 'marmalade'
  | 'citrus'
  | 'oil'
  | 'bottle'
  | 'apricot'
  | 'driedFruit'
  | 'bowl'
  | 'walnut'
  | 'nuts'
  | 'rice'
  | 'sack'
  | 'riceBowl'
  | 'chai'
  | 'cup'
  | 'spice'
  | 'honey'
  | 'honeycomb'
  | 'chappal'
  | 'khussa'
  | 'leather'
  | 'sole'
  | 'pottery'
  | 'vase'
  | 'tile'
  | 'cricket'
  | 'ball'
  | 'stitch'
  | 'gloves'
  | 'shawl'
  | 'embroidery'
  | 'thread'
  | 'ajrak'
  | 'blockPrint'
  | 'pakol'
  | 'wool'
  | 'figs'
  | 'giftBox'
  | 'masala'
  | 'tin'
  | 'saffron'
  | 'vial'
  | string;

export function ProductArt({
  motif = 'salt',
  palette = 'emerald',
  variant = 0,
  className,
  rounded = 'rounded-lg',
  showBackdrop = true,
}: {
  motif?: Motif;
  palette?: string;
  variant?: number;
  className?: string;
  rounded?: string;
  showBackdrop?: boolean;
}) {
  const uid = useId().replace(/:/g, '');
  const [bg1, bg2, ink, accent, deep] = paletteOf(palette);
  const scale = 1 - (variant % 4) * 0.05;
  const rotate = ((variant % 4) - 1.5) * 3.5;
  const shift = ((variant % 4) - 1.5) * 10;

  return (
    <svg
      viewBox="0 0 400 400"
      className={cn('h-full w-full', className)}
      role="img"
      aria-label={`${motif} origin product illustration`}
    >
      <defs>
        <linearGradient id={`bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={bg1} />
          <stop offset="100%" stopColor={bg2} />
        </linearGradient>
        <linearGradient id={`metal-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={ink} />
          <stop offset="100%" stopColor={deep} />
        </linearGradient>
        <radialGradient id={`glow-${uid}`} cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.55" />
          <stop offset="100%" stopColor={accent} stopOpacity="0" />
        </radialGradient>
      </defs>

      {showBackdrop && <rect width="400" height="400" fill={`url(#bg-${uid})`} />}
      <circle cx="200" cy="188" r="140" fill={`url(#glow-${uid})`} />
      <g opacity="0.18" stroke={ink} strokeWidth="1">
        <circle cx="200" cy="196" r="118" fill="none" strokeDasharray="2 10" />
        <circle cx="200" cy="196" r="150" fill="none" strokeDasharray="1 14" />
      </g>
      <ellipse cx="200" cy="322" rx="112" ry="17" fill={deep} opacity="0.1" />

      <g
        transform={`translate(${shift} 0) rotate(${rotate} 200 200) translate(200 200) scale(${scale}) translate(-200 -200)`}
      >
        <MotifShape motif={motif} ink={ink} accent={accent} deep={deep} uid={uid} />
      </g>

      <g opacity="0.5">
        <circle cx="356" cy="44" r="3" fill={accent} />
        <circle cx="330" cy="64" r="1.7" fill={ink} />
        <circle cx="44" cy="340" r="2.4" fill={accent} />
      </g>
    </svg>
  );
}

function MotifShape({
  motif,
  ink,
  accent,
  deep,
  uid,
}: {
  motif: Motif;
  ink: string;
  accent: string;
  deep: string;
  uid: string;
}) {
  const metal = `url(#metal-${uid})`;

  switch (motif) {
    case 'salt':
      return (
        <g>
          <path d="M128 268 168 150l34 118Z" fill={accent} opacity="0.9" />
          <path d="M168 150l34 118 26-96Z" fill={ink} opacity="0.85" />
          <path d="M196 268l32-132 46 132Z" fill={ink} opacity="0.7" />
          <path d="M228 136l46 132 26-104Z" fill={accent} opacity="0.7" />
          <path d="M160 268l40-62 30 62Z" fill={deep} opacity="0.25" />
          <g fill={deep} opacity="0.55">
            <circle cx="140" cy="292" r="6" />
            <circle cx="166" cy="300" r="4" />
            <circle cx="270" cy="296" r="5" />
            <circle cx="294" cy="286" r="3.4" />
          </g>
        </g>
      );
    case 'saltBowl':
    case 'bowl':
      return (
        <g>
          <path d="M118 214h164c0 46-36 74-82 74s-82-28-82-74Z" fill={metal} />
          <path d="M118 214h164c0 10-2 19-5 27H123c-3-8-5-17-5-27Z" fill={accent} opacity="0.85" />
          <ellipse cx="200" cy="214" rx="82" ry="17" fill={deep} />
          <ellipse cx="200" cy="211" rx="66" ry="10" fill={accent} opacity="0.7" />
          <path d="M164 300c-8 10-8 20 2 28" stroke={deep} strokeWidth="2" fill="none" opacity="0.2" />
        </g>
      );
    case 'saltGrinder':
      return (
        <g>
          <rect x="168" y="132" width="64" height="58" rx="12" fill={metal} />
          <rect x="176" y="146" width="48" height="30" rx="6" fill={accent} opacity="0.6" />
          <path d="M160 190h80l14 96a18 18 0 0 1-18 20h-72a18 18 0 0 1-18-20l14-96Z" fill={accent} opacity="0.9" />
          <path d="M188 190h24l8 96h-40l8-96Z" fill={bgTint(ink)} opacity="0.28" />
          <g fill={deep} opacity="0.45">
            <circle cx="200" cy="220" r="2.6" />
            <circle cx="214" cy="244" r="2" />
            <circle cx="188" cy="262" r="2.2" />
          </g>
          <rect x="162" y="300" width="76" height="10" rx="4" fill={deep} opacity="0.35" />
        </g>
      );
    case 'lamp':
      return (
        <g>
          <circle cx="200" cy="196" r="92" fill={accent} opacity="0.15" />
          <path d="M136 250c0-52 28-92 64-92s64 40 64 92c0 16-28 24-64 24s-64-8-64-24Z" fill={accent} opacity="0.85" />
          <path d="M150 248c0-42 22-74 50-74s50 32 50 74c0 10-22 16-50 16s-50-6-50-16Z" fill={ink} opacity="0.18" />
          <path d="M132 274h136l-6 18H138l-6-18Z" fill={metal} />
          <g fill={deep} opacity="0.3">
            <path d="M168 200l10 34 8-40Z" />
            <path d="M226 190l-6 44 14-36Z" />
            <path d="M196 176l-4 52 10-48Z" />
          </g>
          <circle cx="200" cy="240" r="26" fill="#FDE68A" opacity="0.35" />
        </g>
      );
    case 'mango':
    case 'apricot':
      return (
        <g>
          <path
            d="M206 132c44 0 78 38 78 88 0 52-38 78-86 78s-78-30-78-78c0-44 30-70 56-70 16 0 20 8 20 18s6 14 22 14Z"
            fill={motif === 'apricot' ? accent : ink}
            opacity="0.92"
          />
          <path d="M206 132c44 0 78 38 78 88 0 22-7 40-20 53-6-64-32-104-78-120 4-13 9-21 20-21Z" fill={accent} opacity="0.5" />
          <path d="M206 132c-14-26-32-36-52-38 8 22 26 34 46 38Z" fill="#15803D" opacity="0.85" />
          <path d="M204 132c-2-18 6-30 18-38" stroke={deep} strokeWidth="4" fill="none" opacity="0.5" />
          <ellipse cx="182" cy="196" rx="16" ry="22" fill="#FFFFFF" opacity="0.18" transform="rotate(-25 182 196)" />
        </g>
      );
    case 'mangoSlice':
    case 'citrus':
      return (
        <g>
          <circle cx="200" cy="204" r="84" fill={accent} opacity="0.95" />
          <circle cx="200" cy="204" r="70" fill={bgTint('#FFFFFF')} opacity="0.7" />
          <g stroke={ink} strokeWidth="2.4" opacity="0.5" fill="none">
            <path d="M200 136v136M136 204h128M154 158l92 92M246 158l-92 92" />
          </g>
          <circle cx="200" cy="204" r="10" fill={accent} opacity="0.8" />
          <path d="M200 120c-20-4-30-14-32-30 20 2 30 12 32 30Z" fill="#15803D" opacity="0.7" />
        </g>
      );
    case 'jar':
    case 'marmalade':
    case 'honey':
      return (
        <g>
          {motif === 'honey' && <circle cx="200" cy="196" r="108" fill={accent} opacity="0.18" />}
          <path d="M148 176h104v112a18 18 0 0 1-18 18h-68a18 18 0 0 1-18-18V176Z" fill={accent} opacity="0.92" />
          <path d="M148 176h24v130h-6a18 18 0 0 1-18-18V176Z" fill="#FFFFFF" opacity="0.2" />
          <rect x="140" y="152" width="120" height="28" rx="8" fill={metal} />
          <rect x="140" y="160" width="120" height="6" fill="#FFFFFF" opacity="0.18" />
          <rect x="164" y="212" width="72" height="52" rx="6" fill="#FEFBF3" opacity="0.92" />
          <path d="M176 228h44M176 238h48M176 248h30" stroke={deep} strokeWidth="3" opacity="0.5" strokeLinecap="round" />
          {motif === 'honey' && (
            <g opacity="0.9">
              <path d="M232 300c0-18 14-32 32-32s32 14 32 32" stroke={deep} strokeWidth="5" fill="none" />
              <rect x="256" y="300" width="16" height="40" rx="6" fill={deep} opacity="0.7" />
            </g>
          )}
        </g>
      );
    case 'honeycomb':
      return (
        <g fill="none" stroke={accent} strokeWidth="4" opacity="0.9">
          {[0, 1, 2].map((row) =>
            [0, 1, 2].map((col) => (
              <path
                key={`${row}-${col}`}
                d="M170 150l22 0 11 19-11 19h-22l-11-19Z"
                transform={`translate(${col * 36 + row * 18} ${row * 34})`}
                fill={accent}
                fillOpacity="0.16"
              />
            )),
          )}
          <path d="M154 250h72v88h-72Z" fill={accent} fillOpacity="0.12" />
        </g>
      );
    case 'oil':
    case 'bottle':
    case 'vial':
      return (
        <g>
          <rect x="176" y="86" width="48" height="34" rx="8" fill={metal} />
          <rect x="190" y="112" width="20" height="26" fill={ink} opacity="0.5" />
          <path
            d="M166 148c0-12 10-18 22-18h24c12 0 22 6 22 18v116a22 22 0 0 1-22 22h-24a22 22 0 0 1-22-22V148Z"
            fill={accent}
            opacity="0.9"
          />
          <path d="M172 156h20v126h-8a16 16 0 0 1-12-16V156Z" fill="#FFFFFF" opacity="0.22" />
          <rect x="172" y="196" width="56" height="52" rx="4" fill="#FEFBF3" opacity="0.95" />
          <path d="M182 212h36M182 222h28M182 232h32" stroke={deep} strokeWidth="3" opacity="0.45" strokeLinecap="round" />
          {motif === 'vial' && <rect x="166" y="160" width="68" height="10" fill={deep} opacity="0.2" />}
        </g>
      );
    case 'saffron':
      return (
        <g>
          <rect x="160" y="140" width="80" height="150" rx="14" fill={accent} opacity="0.92" />
          <rect x="150" y="124" width="100" height="26" rx="8" fill={metal} />
          <rect x="170" y="186" width="60" height="76" rx="6" fill="#FEF8EC" opacity="0.95" />
          <g stroke={deep} strokeWidth="2.4" fill="none" opacity="0.75" strokeLinecap="round">
            <path d="M184 200c8 6 6 18 14 24" />
            <path d="M198 196c6 8 4 20 12 28" />
            <path d="M212 202c6 6 4 16 10 22" />
            <path d="M188 250c10-4 18-2 26 4" />
          </g>
          <g fill={deep} opacity="0.35">
            <circle cx="200" cy="292" r="3" />
            <circle cx="214" cy="288" r="2" />
          </g>
        </g>
      );
    case 'walnut':
    case 'nuts':
    case 'driedFruit':
    case 'figs':
      return (
        <g>
          <ellipse cx="170" cy="228" rx="54" ry="50" fill={ink} opacity="0.9" />
          <ellipse cx="170" cy="222" rx="44" ry="40" fill={accent} opacity="0.55" />
          <g stroke={deep} strokeWidth="3" fill="none" opacity="0.55">
            <path d="M170 190v70M146 210c10 8 10 30 0 38M194 210c-10 8-10 30 0 38" />
          </g>
          <ellipse cx="254" cy="200" rx="42" ry="38" fill={accent} opacity="0.85" />
          <ellipse cx="254" cy="196" rx="33" ry="29" fill={bgTint(ink)} opacity="0.25" />
          <ellipse cx="228" cy="278" rx="38" ry="32" fill={ink} opacity="0.7" />
          <ellipse cx="228" cy="274" rx="29" ry="24" fill={accent} opacity="0.5" />
        </g>
      );
    case 'rice':
    case 'sack':
      return (
        <g>
          <path d="M138 168h124l14 122a16 16 0 0 1-16 18h-120a16 16 0 0 1-16-18l14-122Z" fill={accent} opacity="0.92" />
          <path d="M138 168c14-18 30-26 62-26s48 8 62 26" fill={ink} opacity="0.75" />
          <path d="M150 178h20v124h-26l6-124Z" fill="#FFFFFF" opacity="0.18" />
          <rect x="164" y="212" width="72" height="58" rx="5" fill="#FEFBF3" opacity="0.94" />
          <g stroke={deep} strokeWidth="3" opacity="0.55" strokeLinecap="round">
            <path d="M176 228h48M176 238h40M176 248h46M190 258h24" />
          </g>
          <g fill={ink} opacity="0.35">
            <ellipse cx="300" cy="300" rx="8" ry="4" transform="rotate(-24 300 300)" />
            <ellipse cx="312" cy="286" rx="8" ry="4" transform="rotate(-10 312 286)" />
            <ellipse cx="288" cy="284" rx="8" ry="4" transform="rotate(-40 288 284)" />
          </g>
        </g>
      );
    case 'riceBowl':
      return (
        <g>
          <path d="M120 216h160c0 46-34 76-80 76s-80-30-80-76Z" fill={metal} />
          <path d="M138 198c0-22 28-34 62-34s62 12 62 34c0 12-28 20-62 20s-62-8-62-20Z" fill={accent} opacity="0.9" />
          <g fill={ink} opacity="0.5">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <ellipse
                key={i}
                cx={158 + i * 18}
                cy={190 - (i % 2) * 8}
                rx="9"
                ry="4"
                transform={`rotate(${-24 + i * 8} ${158 + i * 18} ${190 - (i % 2) * 8})`}
              />
            ))}
          </g>
        </g>
      );
    case 'chai':
    case 'cup':
      return (
        <g>
          <path d="M126 190h124v58c0 34-26 58-62 58s-62-24-62-58v-58Z" fill={accent} opacity="0.92" />
          <path d="M250 202h22a34 34 0 0 1 0 68h-22v-20h20a14 14 0 0 0 0-28h-20v-20Z" fill={accent} opacity="0.7" />
          <ellipse cx="188" cy="190" rx="62" ry="16" fill={ink} opacity="0.8" />
          <ellipse cx="188" cy="188" rx="48" ry="10" fill={deep} opacity="0.55" />
          <path d="M106 306h168" stroke={ink} strokeWidth="8" strokeLinecap="round" opacity="0.55" />
          <g stroke={deep} strokeWidth="4" fill="none" opacity="0.3" strokeLinecap="round">
            <path d="M164 148c-10-12 8-20 0-32" />
            <path d="M194 142c-10-12 8-20 0-32" />
            <path d="M224 148c-10-12 8-20 0-32" />
          </g>
          <circle cx="256" cy="286" r="20" fill={ink} opacity="0.15" />
        </g>
      );
    case 'spice':
    case 'masala':
      return (
        <g>
          <path d="M116 220h168c0 48-38 80-84 80s-84-32-84-80Z" fill={metal} />
          <ellipse cx="200" cy="220" rx="84" ry="20" fill={deep} opacity="0.8" />
          <path d="M138 214c14-20 34-32 62-32s48 12 62 32c-16 12-38 18-62 18s-46-6-62-18Z" fill={accent} opacity="0.95" />
          <g fill={ink} opacity="0.45">
            <circle cx="176" cy="204" r="4" />
            <circle cx="204" cy="198" r="5" />
            <circle cx="228" cy="206" r="3.4" />
            <circle cx="190" cy="212" r="2.6" />
          </g>
          <rect x="236" y="112" width="54" height="70" rx="8" fill={accent} opacity="0.8" transform="rotate(14 236 112)" />
          <rect x="248" y="126" width="30" height="28" rx="3" fill="#FEFBF3" opacity="0.85" transform="rotate(14 248 126)" />
        </g>
      );
    case 'tin':
      return (
        <g>
          <rect x="150" y="150" width="100" height="128" rx="12" fill={metal} />
          <rect x="150" y="150" width="100" height="20" rx="10" fill={accent} opacity="0.8" />
          <rect x="150" y="258" width="100" height="20" rx="10" fill={accent} opacity="0.8" />
          <rect x="164" y="188" width="72" height="52" rx="4" fill="#FEFBF3" opacity="0.94" />
          <path d="M176 204h48M176 214h38M176 224h44" stroke={deep} strokeWidth="3" opacity="0.5" strokeLinecap="round" />
        </g>
      );
    case 'chappal':
    case 'khussa':
    case 'sole':
      return (
        <g>
          <path
            d="M120 250c0-16 14-24 34-30l58-18c18-6 34 2 40 18l12 34c6 18-4 36-24 40l-56 10c-30 6-58-6-64-28-2-8 0-18 0-26Z"
            fill={accent}
            opacity="0.92"
          />
          <path d="M124 268c8 22 34 34 62 28l54-10c12-2 20-10 22-20-18 6-40 10-64 12-30 2-56-2-74-10Z" fill={deep} opacity="0.55" />
          <path d="M154 236c22-14 46-24 66-26l-8 24-40 14-18 10v-22Z" fill={ink} opacity="0.55" />
          <g stroke={deep} strokeWidth="2" opacity="0.5">
            <path d="M150 268c26 8 62 8 92-4" />
            <path d="M160 282c26 6 56 4 82-6" />
          </g>
          <circle cx="254" cy="232" r="10" fill="#FDE68A" opacity="0.7" />
          {motif === 'khussa' && (
            <g fill="#FDE68A" opacity="0.7">
              <circle cx="186" cy="252" r="4" />
              <circle cx="202" cy="246" r="3" />
              <circle cx="218" cy="242" r="4" />
            </g>
          )}
        </g>
      );
    case 'leather':
      return (
        <g>
          <path d="M110 178c40-24 128-34 180-6 20 10 22 32 6 48-30 30-146 44-178 18-18-14-20-44-8-60Z" fill={accent} opacity="0.9" />
          <path d="M128 196c34-16 106-24 152-6" stroke={deep} strokeWidth="2" opacity="0.4" fill="none" strokeDasharray="8 8" />
          <path d="M118 236c46 20 134 12 166-12" stroke={deep} strokeWidth="2" opacity="0.35" fill="none" strokeDasharray="6 9" />
          <circle cx="132" cy="206" r="20" fill="#FFFFFF" opacity="0.12" />
        </g>
      );
    case 'pottery':
    case 'vase':
    case 'tile':
      return (
        <g>
          <path d="M180 118h40l-6 34c24 16 36 40 36 70 0 46-34 74-50 74s-50-28-50-74c0-30 12-54 36-70l-6-34Z" fill="#F8FAFC" />
          <path d="M180 118h40l-6 34c24 16 36 40 36 70 0 46-34 74-50 74V118Z" fill={accent} opacity="0.14" />
          <path d="M200 152c-20 2-32 14-36 30M200 152c20 2 32 14 36 30" stroke={ink} strokeWidth="3" opacity="0.4" fill="none" />
          <g stroke={ink} strokeWidth="3.4" fill="none" opacity="0.85" strokeLinecap="round">
            <path d="M182 196c-8 10 8 16 0 26s8 16 0 26 8 16 0 24" />
            <path d="M218 196c8 10-8 16 0 26s-8 16 0 26-8 16 0 24" />
            <path d="M200 206v70" />
          </g>
          <g fill={accent} opacity="0.75">
            <circle cx="200" cy="226" r="7" />
            <circle cx="200" cy="256" r="5" />
            <circle cx="200" cy="280" r="4" />
          </g>
          {motif === 'tile' && (
            <rect x="252" y="230" width="60" height="60" rx="4" fill={accent} opacity="0.35" transform="rotate(10 252 230)" />
          )}
        </g>
      );
    case 'cricket':
    case 'ball':
    case 'stitch':
      return (
        <g>
          <circle cx="200" cy="206" r="88" fill={ink} />
          <circle cx="200" cy="206" r="88" fill="url(#metal-none)" opacity="0" />
          <path d="M200 118c22 42 22 134 0 176" stroke="#F5E6C8" strokeWidth="4" fill="none" opacity="0.9" />
          <g stroke="#F5E6C8" strokeWidth="2.4" opacity="0.85">
            {Array.from({ length: 9 }).map((_, i) => (
              <path key={i} d={`M${196 + (i % 2) * 8} ${134 + i * 17}l8 8`} />
            ))}
          </g>
          <ellipse cx="170" cy="170" rx="30" ry="20" fill="#FFFFFF" opacity="0.12" transform="rotate(-25 170 170)" />
        </g>
      );
    case 'gloves':
      return (
        <g>
          <path
            d="M142 300V196c0-10 8-16 16-16s14 6 14 16v-8c0-10 8-16 16-16s14 6 14 16v-6c0-10 8-16 16-16s14 6 14 16v10c0-10 8-16 16-16s14 8 14 18v74c0 30-20 50-54 50h-22c-28 0-44-16-44-38Z"
            fill={accent}
            opacity="0.92"
          />
          <path d="M142 250h96M158 180v70M188 176v74M218 180v70" stroke={deep} strokeWidth="2" opacity="0.25" />
          <rect x="140" y="296" width="102" height="26" rx="8" fill={ink} opacity="0.75" />
          <g stroke="#FFFFFF" strokeWidth="2" opacity="0.35" strokeDasharray="5 5">
            <path d="M150 310h84" />
          </g>
        </g>
      );
    case 'shawl':
    case 'embroidery':
    case 'thread':
    case 'ajrak':
    case 'blockPrint':
      return (
        <g>
          <path d="M118 158c54-26 110-26 164 0v152c-54-26-110-26-164 0V158Z" fill={accent} opacity="0.9" />
          <path d="M200 154v160" stroke={deep} strokeWidth="2" opacity="0.3" />
          <g stroke={ink} strokeWidth="2" opacity="0.45" fill="none">
            <path d="M136 184c40-16 88-16 128 0M136 214c40-16 88-16 128 0M136 244c40-16 88-16 128 0M136 274c40-16 88-16 128 0" />
          </g>
          <g fill={ink} opacity="0.55">
            {[0, 1, 2, 3].map((r) =>
              [0, 1, 2, 3, 4].map((c) => (
                <circle key={`${r}-${c}`} cx={146 + c * 28} cy={184 + r * 30} r={motif === 'ajrak' ? 4 : 2.6} />
              )),
            )}
          </g>
          <path d="M200 154v160" stroke="#FDE68A" strokeWidth="2" opacity="0.5" strokeDasharray="4 8" />
          <g fill={ink} opacity="0.25">
            <path d="M118 158l20 8v142l-20 8V158Z" />
          </g>
        </g>
      );
    case 'pakol':
      return (
        <g>
          <path d="M120 218c0-54 34-88 80-88s80 34 80 88c0 30-36 46-80 46s-80-16-80-46Z" fill={accent} opacity="0.92" />
          <path d="M112 230c14-12 34-18 88-18s74 6 88 18c-4 22-40 32-88 32s-84-10-88-32Z" fill={ink} opacity="0.8" />
          <path d="M118 218c10 18 38 28 82 28s72-10 82-28" stroke={deep} strokeWidth="3" opacity="0.3" fill="none" />
          <g stroke={deep} strokeWidth="2" opacity="0.25">
            <path d="M160 160c14 18 16 40 8 62M200 148v74M240 160c-14 18-16 40-8 62" />
          </g>
        </g>
      );
    case 'wool':
      return (
        <g>
          <circle cx="200" cy="206" r="80" fill={accent} opacity="0.9" />
          <g stroke={deep} strokeWidth="3" fill="none" opacity="0.5">
            <path d="M126 190c40-30 98-38 146-6" />
            <path d="M122 218c46-26 104-30 152 0" />
            <path d="M136 246c36-20 90-22 134-2" />
            <path d="M152 168c10 40 6 78-4 112" />
            <path d="M204 138c12 46 12 90 2 130" />
            <path d="M250 160c-6 44-16 84-34 116" />
          </g>
          <path d="M264 272c20 16 18 32-2 36" stroke={accent} strokeWidth="5" fill="none" />
        </g>
      );
    case 'giftBox':
      return (
        <g>
          <rect x="128" y="188" width="144" height="120" rx="10" fill={accent} opacity="0.9" />
          <rect x="116" y="160" width="168" height="40" rx="8" fill={metal} />
          <path d="M200 160v148" stroke="#FDE68A" strokeWidth="14" opacity="0.85" />
          <path d="M200 160c-24-30-58-36-64-12-4 16 20 20 64 12ZM200 160c24-30 58-36 64-12 4 16-20 20-64 12Z" fill="#FDE68A" opacity="0.85" />
          <rect x="158" y="228" width="40" height="28" rx="4" fill="#FEFBF3" opacity="0.85" />
          <path d="M166 238h24M166 246h18" stroke={deep} strokeWidth="2.6" opacity="0.5" strokeLinecap="round" />
        </g>
      );
    default:
      return (
        <g>
          <circle cx="200" cy="206" r="84" fill={accent} opacity="0.9" />
          <path d="M116 206h168M200 122c30 26 30 142 0 168M200 122c-30 26-30 142 0 168" stroke="#FFFFFF" strokeWidth="3" fill="none" opacity="0.55" />
          <circle cx="200" cy="206" r="84" fill="none" stroke="#FFFFFF" strokeWidth="2" opacity="0.4" />
        </g>
      );
  }
}

function bgTint(color: string) {
  return color === '#FFFFFF' ? '#FFFFFF' : color;
}
