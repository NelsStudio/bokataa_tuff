import { Link, useSearchParams } from 'react-router-dom';
import { useStore } from '../../store/store';
import { cn } from '../../lib/format';
import { Icon } from '../Icon';

const PILLS = [
  { id: 'all', label: 'All Pakistan Origins', to: '/shop' },
  { id: 'crafts', label: 'Regional Crafts & Heritage', to: '/shop?category=Regional+Crafts+%26+Heritage' },
  { id: 'gourmet', label: 'Gourmet & Pantry', to: '/shop?category=Gourmet+%26+Pantry' },
  { id: 'wellness', label: 'Natural Wellness & Oils', to: '/shop?category=Natural+Wellness+%26+Oils' },
  { id: 'textiles', label: 'Textiles & Leather', to: '/shop?category=Textiles+%26+Leather' },
  { id: 'vendors', label: 'Verified Origin Vendors', to: '/shop?pill=vendors' },
  { id: 'flash', label: 'Flash Country Drops', to: '/shop?pill=flash' },
];

export function MegaNav() {
  const [params] = useSearchParams();
  const products = useStore((s) => s.products);
  const vendors = useStore((s) => s.vendors);

  const activeCategory = params.get('category');
  const pill = params.get('pill');
  const q = params.get('q');

  return (
    <div className="border-b border-line bg-white">
      <div className="container-page flex h-11 items-center gap-2">
        <div className="flex flex-1 items-center gap-1.5 overflow-x-auto scrollbar-none">
          {PILLS.map((p) => {
            const active =
              p.id === 'all'
                ? !activeCategory && !pill && !q
                : p.id === 'vendors'
                  ? pill === 'vendors'
                  : p.id === 'flash'
                    ? pill === 'flash'
                    : decodeURIComponent(p.to.split('category=')[1] ?? '') === activeCategory;
            return (
              <Link
                key={p.id}
                to={p.to}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11.5px] font-semibold transition',
                  active
                    ? 'border-emerald-200 bg-mint text-forest'
                    : 'border-transparent text-body hover:border-line hover:bg-alabaster hover:text-ink',
                )}
              >
                {p.id === 'flash' && <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />}
                {p.label}
              </Link>
            );
          })}
        </div>
        <div className="hidden shrink-0 items-center gap-3 pl-3 text-[10.5px] text-slate-500 xl:flex">
          <span className="inline-flex items-center gap-1">
            <Icon name="shield" className="h-3.5 w-3.5 text-forest" /> {vendors.filter((v) => v.status === 'ACTIVE').length} verified vendors
          </span>
          <span className="h-3 w-px bg-line" />
          <Link to="/shop?region=Gilgit-Baltistan" className="inline-flex items-center gap-1 hover:text-forest">
            <Icon name="mapPin" className="h-3.5 w-3.5 text-jade" /> Hunza harvest window open
          </Link>
        </div>
      </div>
    </div>
  );
}
