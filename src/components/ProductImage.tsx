import { useState } from 'react';
import type { Product } from '../types';
import { cn } from '../lib/format';
import { ProductArt } from './ProductArt';

/**
 * Product photography with a graceful illustrated fallback. Photos are shipped
 * in /products and served from the same origin, so there are no third-party
 * image hosts, no CORS issues and no broken tiles on Namecheap.
 *
 * variant 0 = hero shot · 1 = framed detail · 2 = close crop · 3 = alternate crop
 */
export function ProductImage({
  product,
  variant = 0,
  className,
  imgClassName,
  alt,
  priority = false,
}: {
  product: Product;
  variant?: number;
  className?: string;
  imgClassName?: string;
  alt?: string;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const photo = product.image;

  if (!photo || failed) {
    return (
      <div className={cn('h-full w-full', className)}>
        <ProductArt
          motif={product.motifs[variant % Math.max(1, product.motifs.length)] ?? product.motifs[0]}
          palette={product.palette}
          variant={variant}
          rounded="rounded-none"
        />
      </div>
    );
  }

  const zoom = variant === 1 ? 'scale-[1.22]' : variant === 2 ? 'scale-[1.65]' : variant === 3 ? 'scale-[1.1] -rotate-2' : '';
  const position = variant === 2 ? 'object-[42%_38%]' : variant === 3 ? 'object-[58%_52%]' : 'object-center';

  return (
    <div className={cn('relative h-full w-full overflow-hidden bg-ivory', className)}>
      <img
        src={photo}
        alt={alt ?? product.title}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        draggable={false}
        onError={() => setFailed(true)}
        className={cn('h-full w-full object-cover transition duration-500', position, zoom, imgClassName)}
      />
    </div>
  );
}
