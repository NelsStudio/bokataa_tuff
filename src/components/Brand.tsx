import { Link } from 'react-router-dom';
import { cn } from '../lib/format';

const LOGO_DARK = '/bokataa-logo.png';
const LOGO_LIGHT = '/bokataa-logo-light.png';

/**
 * Official `bokataa.` wordmark.
 * `theme="light"` is the forest-green artwork for white/cream surfaces.
 * `theme="dark"` is the cream artwork for the Super Admin Control Tower.
 */
export function BokataaLogo({
  className = 'h-7',
  theme = 'light',
}: {
  className?: string;
  theme?: 'light' | 'dark';
}) {
  return (
    <img
      src={theme === 'dark' ? LOGO_LIGHT : LOGO_DARK}
      alt="Bokataa"
      draggable={false}
      className={cn('w-auto shrink-0 select-none object-contain', className)}
    />
  );
}

export function BrandLink({
  theme = 'light',
  className,
}: {
  theme?: 'light' | 'dark';
  className?: string;
}) {
  return (
    <Link to="/" className={cn('inline-flex items-center', className)} aria-label="Bokataa home">
      <BokataaLogo theme={theme} className="h-7 w-auto sm:h-8" />
    </Link>
  );
}
