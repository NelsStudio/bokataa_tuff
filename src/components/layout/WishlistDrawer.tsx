import { Link } from 'react-router-dom';
import { useStore } from '../../store/store';
import { useUiStore } from '../../store/ui';
import { formatMoney } from '../../lib/format';
import { Drawer } from '../ui';
import { Icon } from '../Icon';
import { ProductImage } from '../ProductImage';

export function WishlistDrawer() {
  const open = useUiStore((s) => s.wishlistOpen);
  const setOpen = useUiStore((s) => s.setWishlistOpen);
  const wishlist = useUiStore((s) => s.wishlist);
  const toggleWishlist = useUiStore((s) => s.toggleWishlist);
  const products = useStore((s) => s.products);
  const vendors = useStore((s) => s.vendors);
  const currency = useStore((s) => s.currency);
  const addToCart = useStore((s) => s.addToCart);
  const setCartOpen = useStore((s) => s.setCartOpen);

  const saved = products.filter((p) => wishlist.includes(p.id));

  function add(productId: string) {
    addToCart(productId);
    setCartOpen(false);
    setOpen(false);
  }

  return (
    <Drawer
      open={open}
      onClose={() => setOpen(false)}
      title={
        <span className="flex items-center gap-2">
          Wishlist
          <span className="rounded bg-mint px-1.5 py-0.5 text-[10px] font-bold text-forest">{saved.length}</span>
        </span>
      }
      footer={
        saved.length > 0 ? (
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span>Saved items stay on this device</span>
            <Link to="/shop" onClick={() => setOpen(false)} className="font-semibold text-forest hover:underline">
              Keep browsing
            </Link>
          </div>
        ) : undefined
      }
    >
      {saved.length === 0 ? (
        <div className="grid place-items-center px-6 py-16 text-center">
          <div className="grid h-14 w-14 place-items-center rounded-full bg-mint text-forest">
            <Icon name="heart" className="h-6 w-6" />
          </div>
          <h3 className="mt-3 font-display text-base font-bold text-ink">Nothing saved yet</h3>
          <p className="mt-1 text-xs text-body">Tap the heart on any listing to keep its origin close.</p>
          <Link to="/shop" onClick={() => setOpen(false)} className="btn-primary mt-4">
            Browse the market
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {saved.map((p) => {
            const vendor = vendors.find((v) => v.id === p.vendorId);
            return (
              <li key={p.id} className="flex gap-3 p-4">
                <Link to={`/product/${p.id}`} onClick={() => setOpen(false)} className="h-20 w-20 shrink-0 overflow-hidden rounded-md border border-line bg-ivory">
                  <ProductImage product={p} />
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">{p.region}</div>
                      <Link
                        to={`/product/${p.id}`}
                        onClick={() => setOpen(false)}
                        className="line-clamp-2 text-xs font-semibold text-ink hover:text-forest"
                      >
                        {p.title}
                      </Link>
                      <div className="mt-0.5 truncate text-[10px] text-slate-500">{vendor?.brand}</div>
                    </div>
                    <button
                      onClick={() => toggleWishlist(p.id)}
                      className="rounded p-1 text-forest hover:bg-mint"
                      aria-label={`Remove ${p.title} from wishlist`}
                    >
                      <Icon name="heart" className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-ink">{formatMoney(p.price, currency)}</span>
                    <button onClick={() => add(p.id)} className="btn-primary btn-sm">
                      <Icon name="cart" className="h-3.5 w-3.5" /> Add
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Drawer>
  );
}
