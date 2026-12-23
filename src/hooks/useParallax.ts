import {useEffect, useRef, useState} from 'react';
import {clampParallaxOffset} from '../utils/experience';

/**
 * Computes a gentle vertical parallax offset (transform only) relative to
 * the element's position in the viewport. Respects prefers-reduced-motion.
 */
export function useParallax<T extends HTMLElement = HTMLDivElement>(
  maxShiftPx = 22,
) {
  const ref = useRef<T | null>(null);
  const [offsetY, setOffsetY] = useState(0);

  useEffect(() => {
    const prefersReduced = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    if (prefersReduced) return;

    let rafId = 0;

    const update = () => {
      rafId = 0;
      const node = ref.current;
      if (!node) return;

      const rect = node.getBoundingClientRect();
      const viewportHeight = window.innerHeight || 1;
      const centerDelta = rect.top + rect.height / 2 - viewportHeight / 2;
      const progress = centerDelta / (viewportHeight * 0.85);
      setOffsetY(clampParallaxOffset(-progress, maxShiftPx));
    };

    const onScroll = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, {passive: true});
    window.addEventListener('resize', onScroll, {passive: true});

    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [maxShiftPx]);

  return {ref, offsetY};
}
