import type React from 'react';

export function triggerInkRipple(
  e: React.PointerEvent<HTMLElement> | React.MouseEvent<HTMLElement>,
  variant: 'primary' | 'surface' = 'surface'
): void {
  if (typeof window === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

  const target = e.currentTarget;
  if (!target) return;

  const rect = target.getBoundingClientRect();
  const diameter = Math.max(rect.width, rect.height) * 2.15;
  const radius = diameter / 2;

  const hasCoords = e.clientX !== 0 || e.clientY !== 0;
  const x = hasCoords ? e.clientX - rect.left - radius : rect.width / 2 - radius;
  const y = hasCoords ? e.clientY - rect.top - radius : rect.height / 2 - radius;

  const ripple = document.createElement('span');
  ripple.className = `m3-ink-ripple ${
    variant === 'primary' ? 'm3-ink-ripple-primary' : 'm3-ink-ripple-surface'
  }`;
  ripple.style.width = `${diameter}px`;
  ripple.style.height = `${diameter}px`;
  ripple.style.left = `${x}px`;
  ripple.style.top = `${y}px`;
  ripple.setAttribute('aria-hidden', 'true');

  target.appendChild(ripple);

  target.classList.remove('m3-glow-burst');
  void target.offsetWidth;
  target.classList.add('m3-glow-burst');

  const cleanup = () => {
    ripple.remove();
  };
  ripple.addEventListener('animationend', cleanup, { once: true });
  window.setTimeout(cleanup, 650);
  window.setTimeout(() => target.classList.remove('m3-glow-burst'), 420);
}
