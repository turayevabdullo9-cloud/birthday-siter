import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface ScrollAmbientBackgroundProps {
  isRtl?: boolean;
}

export const ScrollAmbientBackground: React.FC<ScrollAmbientBackgroundProps> = ({
  isRtl = false,
}) => {
  const progressRef = useRef<HTMLDivElement | null>(null);
  const tintLayerRef = useRef<HTMLDivElement | null>(null);
  const rosetteOneRef = useRef<SVGSVGElement | null>(null);
  const rosetteTwoRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      if (progressRef.current) {
        gsap.to(progressRef.current, {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: document.documentElement,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.15,
          },
        });
      }

      if (tintLayerRef.current) {
        gsap.to(tintLayerRef.current, {
          opacity: 0.92,
          ease: 'none',
          scrollTrigger: {
            trigger: document.documentElement,
            start: 'top top',
            end: '50% bottom',
            scrub: true,
          },
        });
      }

      if (rosetteOneRef.current) {
        gsap.to(rosetteOneRef.current, {
          rotate: 90,
          y: -90,
          ease: 'none',
          scrollTrigger: {
            trigger: document.documentElement,
            start: 'top top',
            end: 'bottom bottom',
            scrub: true,
          },
        });
      }

      if (rosetteTwoRef.current) {
        gsap.to(rosetteTwoRef.current, {
          rotate: -75,
          y: 110,
          ease: 'none',
          scrollTrigger: {
            trigger: document.documentElement,
            start: 'top top',
            end: 'bottom bottom',
            scrub: true,
          },
        });
      }
    });

    const rafId = window.requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      ctx.revert();
    };
  }, []);

  return (
    <>
      {/* Sleek top hairline scroll progress indicator */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 inset-x-0 z-50 h-[2px] bg-transparent"
      >
        <div
          ref={progressRef}
          className={`h-full bg-gradient-to-r from-[#D99BB0] via-[#9D4463] to-[#C8A165] ${
            isRtl ? 'origin-right' : 'origin-left'
          }`}
          style={{ transform: 'scaleX(0)' }}
        />
      </div>

      {/* Scroll-shifting ambient watercolor blush tint */}
      <div
        aria-hidden="true"
        ref={tintLayerRef}
        className="pointer-events-none fixed inset-0 z-0 opacity-0"
        style={{
          background:
            'radial-gradient(ellipse 80% 55% at 15% 20%, rgba(244,210,221,0.42), transparent 65%), radial-gradient(ellipse 75% 55% at 85% 75%, rgba(236,216,192,0.32), transparent 65%)',
        }}
      />

      {/* Minimal rotating Islamic geometric watermarks */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <svg
          ref={rosetteOneRef}
          viewBox="0 0 240 240"
          className="hidden sm:block absolute -right-28 top-[18vh] w-[360px] h-[360px] text-[#C88FA2]/[0.08]"
          fill="none"
        >
          <rect x="44" y="44" width="152" height="152" stroke="currentColor" strokeWidth="1" />
          <rect
            x="44"
            y="44"
            width="152"
            height="152"
            transform="rotate(45 120 120)"
            stroke="currentColor"
            strokeWidth="1"
          />
          <circle cx="120" cy="120" r="64" stroke="currentColor" strokeWidth="0.9" />
          <circle cx="120" cy="120" r="24" stroke="currentColor" strokeWidth="0.9" />
        </svg>

        <svg
          ref={rosetteTwoRef}
          viewBox="0 0 240 240"
          className="hidden sm:block absolute -left-28 bottom-[12vh] w-[320px] h-[320px] text-[#B8925A]/[0.08]"
          fill="none"
        >
          <rect x="48" y="48" width="144" height="144" stroke="currentColor" strokeWidth="1" />
          <rect
            x="48"
            y="48"
            width="144"
            height="144"
            transform="rotate(45 120 120)"
            stroke="currentColor"
            strokeWidth="1"
          />
          <circle cx="120" cy="120" r="52" stroke="currentColor" strokeWidth="0.9" />
        </svg>
      </div>
    </>
  );
};
