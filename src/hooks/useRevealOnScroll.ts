import {useEffect, useRef, useState} from 'react';

export function useRevealOnScroll<T extends HTMLElement = HTMLDivElement>(
  threshold = 0.16,
) {
  const ref = useRef<T | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const prefersReduced = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
            observer.unobserve(entry.target);
          }
        });
      },
      {threshold, rootMargin: '0px 0px -40px 0px'},
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [threshold]);

  return {ref, isVisible};
}
