import { useEffect, useRef, useState } from 'react';

/** True when the visitor asked the OS to minimise motion. */
export function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Eases a number from its previous value to `target` with requestAnimationFrame.
 * Falls back to the final value when reduced motion is requested.
 */
export function useCountUp(target: number, duration = 1000) {
  const [value, setValue] = useState(() => (prefersReducedMotion() ? target : 0));
  const previous = useRef(prefersReducedMotion() ? target : 0);

  useEffect(() => {
    if (!Number.isFinite(target)) {
      setValue(target);
      return;
    }
    if (prefersReducedMotion()) {
      previous.current = target;
      setValue(target);
      return;
    }
    const from = previous.current;
    if (from === target) {
      setValue(target);
      return;
    }
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(from + (target - from) * eased);
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        previous.current = target;
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);

  return value;
}

/**
 * Flies a clone of the product image into the header cart target using the
 * Web Animations API (transform + opacity only, so it stays on the compositor).
 */
export function flyToCart(source: HTMLElement | null) {
  if (!source || typeof document === 'undefined' || prefersReducedMotion()) return;
  const target = document.querySelector<HTMLElement>('[data-cart-target]');
  if (!target) return;

  const start = source.getBoundingClientRect();
  const end = target.getBoundingClientRect();
  if (!start.width || !start.height || !end.width) return;

  const size = 72;
  const image = source.querySelector('img');
  const ghost = document.createElement(image ? 'img' : 'div');
  const fromX = start.left + start.width / 2 - size / 2;
  const fromY = start.top + start.height / 2 - size / 2;
  const deltaX = end.left + end.width / 2 - (fromX + size / 2);
  const deltaY = end.top + end.height / 2 - (fromY + size / 2);

  ghost.setAttribute('aria-hidden', 'true');
  Object.assign(ghost.style, {
    position: 'fixed',
    left: `${fromX}px`,
    top: `${fromY}px`,
    width: `${size}px`,
    height: `${size}px`,
    borderRadius: '14px',
    objectFit: 'cover',
    zIndex: '130',
    pointerEvents: 'none',
    opacity: '0.95',
    boxShadow: '0 18px 40px -18px rgba(18,49,32,.55)',
    border: '1px solid rgba(255,255,255,.65)',
    background: '#E9F1EA',
    willChange: 'transform, opacity',
  });
  if (image instanceof HTMLImageElement) {
    (ghost as HTMLImageElement).src = image.currentSrc || image.src;
    (ghost as HTMLImageElement).alt = '';
  }

  document.body.appendChild(ghost);

  const flight = ghost.animate(
    [
      { transform: 'translate(0, 0) scale(1)', opacity: 0.95, offset: 0 },
      { transform: `translate(${deltaX * 0.45}px, ${deltaY * 0.45 - 64}px) scale(.62)`, opacity: 0.92, offset: 0.5 },
      { transform: `translate(${deltaX}px, ${deltaY}px) scale(.14)`, opacity: 0.1, offset: 1 },
    ],
    { duration: 720, easing: 'cubic-bezier(.2,.75,.3,1)' },
  );

  const cleanup = () => ghost.remove();
  flight.onfinish = cleanup;
  flight.oncancel = cleanup;
  window.setTimeout(cleanup, 1000);
}
