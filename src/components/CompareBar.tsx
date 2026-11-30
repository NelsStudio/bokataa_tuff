import { Link, useLocation } from 'react-router-dom';
import { useStore } from '../store/store';
import { MAX_COMPARE, useCompareStore } from '../store/compare';
import { cn } from '../lib/format';
import { Icon } from './Icon';
import { ProductImage } from './ProductImage';

/** Small toggle used on product cards and the product detail page. */
export function CompareToggle({
  productId,
  title,
  variant = 'icon',
}: {
  productId: string;
  title: string;
  variant?: 'icon' | 'button';
}) {
  const ids = useCompareStore((s) => s.ids);
  const toggle = useCompareStore((s) => s.toggle);
  const active = ids.includes(productId);

  if (variant === 'button') {
    return (
      <button
        onClick={() => toggle(productId)}
        aria-pressed={active}
        className={cn('btn-outline btn-sm', active && 'border-forest bg-mint text-forest')}
      >
        <Icon name="layers" className="h-3.5 w-3.5" />
        {active ? 'In compare' : 'Compare'}
      </button>
    );
  }

  return (
    <button
      data-card-action
      onClick={() => toggle(productId)}
      aria-pressed={active}
      aria-label={active ? `Remove ${title} from comparison` : `Add ${title} to comparison`}
      title={active ? 'Remove from compare' : 'Compare this origin'}
      className={cn(
        'grid h-8 w-8 place-items-center rounded-full bg-white/95 shadow-sm ring-1 ring-black/5 backdrop-blur transition duration-200 hover:scale-105 active:scale-95',
        active ? 'text-forest ring-forest/40' : 'text-slate-500 hover:text-forest',
      )}
    >
      <Icon name="layers" className="h-4 w-4" />
    </button>
  );
}

/** Floating bar that appears once one or more listings are queued for compare. */
export function CompareBar() {
  const ids = useCompareStore((s) => s.ids);
  const remove = useCompareStore((s) => s.remove);
  const clear = useCompareStore((s) => s.clear);
  const products = useStore((s) => s.products);
  const { pathname } = useLocation();

  const picked = ids.map((id) => products.find((p) => p.id === id)).filter((p): p is NonNullable<typeof p> => Boolean(p));
  if (picked.length === 0 || pathname === '/compare') return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[70] px-3 pb-3">
      <div className="pointer-events-auto mx-auto flex w-full max-w-3xl items-center gap-2 rounded-2xl border border-line bg-white/95 p-2 shadow-2xl backdrop-blur sm:gap-3 sm:p-2.5">
        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          {picked.map((p) => (
            <div key={p.id} className="relative h-10 w-10 shrink-0 overflow-hidden rounded-md border border-line bg-ivory">
              <ProductImage product={p} />
              <button
                onClick={() => remove(p.id)}
                className="absolute right-0 top-0 grid h-4 w-4 place-items-center rounded-bl bg-ink/70 text-white"
                aria-label={`Remove ${p.title} from compare`}
              >
                <Icon name="close" className="h-2.5 w-2.5" />
              </button>
            </div>
          ))}
          {Array.from({ length: Math.max(0, MAX_COMPARE - picked.length) }).map((_, i) => (
            <div key={i} className="hidden h-10 w-10 shrink-0 place-items-center rounded-md border border-dashed border-line text-slate-300 sm:grid">
              <Icon name="layers" className="h-4 w-4" />
            </div>
          ))}
          <span className="ml-1 min-w-0 truncate text-[10.5px] font-semibold text-body sm:text-[11.5px]">
            {picked.length} of {MAX_COMPARE} selected
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button onClick={clear} className="hidden rounded-md px-2 py-1 text-[10.5px] font-semibold text-slate-500 hover:text-ink sm:block">
            Clear
          </button>
          <Link to="/compare" className="btn-primary btn-sm">
            Compare <Icon name="arrowRight" className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
