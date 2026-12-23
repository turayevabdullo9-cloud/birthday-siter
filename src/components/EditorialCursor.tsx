import {useEffect, useRef} from 'react';

interface EditorialCursorProps {
  theme: 'light' | 'dark';
}

/**
 * Whisper-thin antique-gold cursor reticle for fine-pointer desktop devices only.
 * Uses direct compositor transforms outside React state and disables automatically
 * on touch screens or when prefers-reduced-motion is enabled.
 */
export function EditorialCursor({theme}: EditorialCursorProps) {
  const ringRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reduced) return;

    const ring = ringRef.current;
    if (!ring) return;

    let targetX = -100;
    let targetY = -100;
    let currentX = -100;
    let currentY = -100;
    let active = false;
    let hovering = false;
    let rafId = 0;

    const tick = () => {
      currentX += (targetX - currentX) * 0.22;
      currentY += (targetY - currentY) * 0.22;
      ring.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) translate(-50%, -50%) scale(${
        hovering ? 1.72 : 1
      })`;
      if (
        Math.abs(targetX - currentX) > 0.25 ||
        Math.abs(targetY - currentY) > 0.25
      ) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      targetX = e.clientX;
      targetY = e.clientY;
      if (!active) {
        active = true;
        currentX = targetX;
        currentY = targetY;
        ring.classList.add('is-visible');
      }
      const el = e.target as HTMLElement | null;
      const nextHover = Boolean(el?.closest('button, a, [role="tab"]'));
      if (nextHover !== hovering) {
        hovering = nextHover;
        ring.classList.toggle('is-hovering', hovering);
      }
      schedule();
    };

    const onLeave = () => {
      active = false;
      ring.classList.remove('is-visible');
    };

    window.addEventListener('pointermove', onMove, {passive: true});
    document.addEventListener('mouseleave', onLeave);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  return (
    <div
      ref={ringRef}
      className={`editorial-cursor editorial-cursor--${theme}`}
      aria-hidden="true"
    />
  );
}
