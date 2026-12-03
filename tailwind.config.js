/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  safelist: [
    {
      pattern: /(bg|text|border)-(forest|forestDark|botanical|jade|mint|canvas|cream|ivory)$/,
      variants: ['hover', 'focus'],
    },
    {
      pattern: /(bg|text|border)-(forest|forestDark|botanical|jade|mint)\/(10|15|20|25|30|40)$/,
      variants: ['hover'],
    },
    // Control Tower HUD tokens: kept available in case a class is built at runtime.
    'bg-tower',
    'bg-towerDeep',
    'bg-towerPanel',
    'bg-towerRaised',
    'border-towerLine',
    'border-towerLine/70',
    'border-towerLine/90',
    'text-jadeBright',
    'text-hudCyan',
    'text-hudAmber',
    'bg-jadeBright',
    'bg-hudCyan',
    'bg-hudAmber',
    'ring-towerLine',
  ],
  theme: {
    extend: {
      colors: {
        canvas: '#F5F7F5',
        alabaster: '#FAF8F2',
        cream: '#F3F0E4',
        ivory: '#FAF8F2',
        forest: '#1B432C',
        forestDark: '#123120',
        botanical: '#235E37',
        jade: '#10B981',
        mint: '#E9F1EA',
        ink: '#0F172A',
        body: '#475569',
        line: '#E2E8F0',
        tower: '#070D0B',
        towerDeep: '#050A08',
        towerPanel: '#0C1512',
        towerRaised: '#101C17',
        towerLine: '#1E312A',
        jadeBright: '#34D399',
        hudCyan: '#38BDF8',
        hudAmber: '#FBBF24',
      },
      fontFamily: {
        // Body: a crisp neutral grotesque. Headings: an editorial serif with
        // optical sizing so long product names still read cleanly at small sizes.
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
        display: ['Fraunces', 'Iowan Old Style', 'Georgia', 'Cambria', 'Times New Roman', 'serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
      },
      fontSize: {
        // A slightly wider editorial scale — display sizes breathe on desktop.
        'display-sm': ['28px', { lineHeight: '1.15', letterSpacing: '-0.015em' }],
        'display-md': ['36px', { lineHeight: '1.1', letterSpacing: '-0.02em' }],
        'display-lg': ['48px', { lineHeight: '1.05', letterSpacing: '-0.025em' }],
        'display-xl': ['60px', { lineHeight: '1.02', letterSpacing: '-0.03em' }],
      },
      boxShadow: {
        // Softer, wider shadows read as editorial rather than UI-kit default.
        card: '0 1px 1px rgba(13,31,22,0.035), 0 12px 30px -24px rgba(13,31,22,0.35)',
        lift: '0 26px 60px -40px rgba(13,31,22,0.55)',
        inset: 'inset 0 1px 0 rgba(255,255,255,0.6)',
        tower: 'inset 0 1px 0 rgba(255,255,255,0.04), 0 18px 40px -24px rgba(0,0,0,0.6)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'scale-in': {
          '0%': { opacity: '0', transform: 'translateY(8px) scale(.97)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'sheet-in': {
          '0%': { opacity: '0', transform: 'translateY(24px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'drawer-in': {
          '0%': { opacity: '0.6', transform: 'translateX(100%)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        'drop-in': {
          '0%': { opacity: '0', transform: 'translateY(-6px) scale(.98)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'mega-in': {
          '0%': { opacity: '0', transform: 'translateY(-10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'toast-in': {
          '0%': { opacity: '0', transform: 'translateY(14px) scale(.97)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'hero-copy': {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'hero-progress': {
          '0%': { transform: 'scaleX(0)' },
          '100%': { transform: 'scaleX(1)' },
        },
        'hero-art': {
          '0%': { opacity: '0', transform: 'scale(1.04) translateY(6px)' },
          '15%': { opacity: '1' },
          '100%': { opacity: '1', transform: 'scale(1.08) translateY(-4px)' },
        },
        'heart-pop': {
          '0%': { transform: 'scale(1)' },
          '35%': { transform: 'scale(1.38)' },
          '62%': { transform: 'scale(.9)' },
          '100%': { transform: 'scale(1)' },
        },
        'heart-burst': {
          '0%': { opacity: '.8', transform: 'scale(.6)' },
          '100%': { opacity: '0', transform: 'scale(1.9)' },
        },
        'pop-in': {
          '0%': { opacity: '0', transform: 'scale(.94)' },
          '55%': { opacity: '1', transform: 'scale(1.02)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        'badge-bounce': {
          '0%': { transform: 'scale(1)' },
          '30%': { transform: 'scale(1.22)' },
          '60%': { transform: 'scale(.94)' },
          '100%': { transform: 'scale(1)' },
        },
        'cart-ripple': {
          '0%': { opacity: '.55', transform: 'scale(.4)' },
          '100%': { opacity: '0', transform: 'scale(1.05)' },
        },
        'bar-grow': {
          '0%': { transform: 'scaleY(0)' },
          '100%': { transform: 'scaleY(1)' },
        },
        'grow-x': {
          '0%': { transform: 'scaleX(0)' },
          '100%': { transform: 'scaleX(1)' },
        },
        'line-draw': {
          '0%': { strokeDashoffset: '1200' },
          '100%': { strokeDashoffset: '0' },
        },
        'pulse-soft': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '.35' },
        },
        'hud-reveal': {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'hud-scan': {
          '0%': { transform: 'translateX(-120%)' },
          '100%': { transform: 'translateX(120%)' },
        },
        'hud-flicker': {
          '0%, 92%, 100%': { opacity: '1' },
          '94%': { opacity: '.55' },
          '96%': { opacity: '1' },
          '97%': { opacity: '.7' },
        },
        'telemetry': {
          '0%': { transform: 'scaleX(0)' },
          '100%': { transform: 'scaleX(1)' },
        },
        marquee: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        pulseRing: {
          '0%': { boxShadow: '0 0 0 0 rgba(16,185,129,0.55)' },
          '100%': { boxShadow: '0 0 0 10px rgba(16,185,129,0)' },
        },
        'route-flow': {
          '0%': { strokeDashoffset: '0' },
          '100%': { strokeDashoffset: '-24' },
        },
        'map-ping': {
          '0%, 100%': { transform: 'scale(1)', opacity: '1' },
          '50%': { transform: 'scale(1.35)', opacity: '.6' },
        },
      },
      animation: {
        'fade-up': 'fade-up .35s ease-out both',
        'fade-in': 'fade-in .3s ease-out both',
        'scale-in': 'scale-in .32s cubic-bezier(.16,1,.3,1) both',
        'sheet-in': 'sheet-in .38s cubic-bezier(.16,1,.3,1) both',
        'drawer-in': 'drawer-in .42s cubic-bezier(.16,1,.3,1) both',
        'drop-in': 'drop-in .2s cubic-bezier(.16,1,.3,1) both',
        'mega-in': 'mega-in .28s cubic-bezier(.16,1,.3,1) both',
        'toast-in': 'toast-in .38s cubic-bezier(.16,1,.3,1) both',
        'hero-copy': 'hero-copy .65s cubic-bezier(.16,1,.3,1) both',
        'hero-progress': 'hero-progress 7.5s linear forwards',
        'hero-art': 'hero-art 7.5s ease-out both',
        'heart-pop': 'heart-pop .42s cubic-bezier(.2,.8,.3,1.4)',
        'heart-burst': 'heart-burst .55s ease-out forwards',
        'pop-in': 'pop-in .26s cubic-bezier(.2,.8,.3,1.25) both',
        'badge-bounce': 'badge-bounce .5s cubic-bezier(.2,.8,.3,1.2) both',
        'cart-ripple': 'cart-ripple .6s ease-out forwards',
        'bar-grow': 'bar-grow .7s cubic-bezier(.16,1,.3,1) both',
        'grow-x': 'grow-x .9s cubic-bezier(.16,1,.3,1) both',
        'line-draw': 'line-draw 1.5s cubic-bezier(.16,1,.3,1) both',
        'pulse-soft': 'pulse-soft 2s ease-in-out infinite',
        'hud-reveal': 'hud-reveal .4s cubic-bezier(.16,1,.3,1) both',
        'hud-scan': 'hud-scan 7s ease-in-out infinite',
        'hud-flicker': 'hud-flicker 9s linear infinite',
        telemetry: 'telemetry .9s cubic-bezier(.16,1,.3,1) both',
        marquee: 'marquee 28s linear infinite',
        pulseRing: 'pulseRing 1.8s ease-out infinite',
        'route-flow': 'route-flow 1.1s linear infinite',
        'map-ping': 'map-ping 2.4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
