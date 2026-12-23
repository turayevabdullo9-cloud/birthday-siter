import gsap from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {ArrowDown, ChevronDown} from 'lucide-react';
import {useEffect, useRef, useState, type CSSProperties} from 'react';
import {MEDIA_ASSETS, type LocalizedContent} from '../i18n/translations';
import {GeometricLatticeBackdrop} from './IslamicOrnaments';
import {SafeImage} from './SafeImage';

gsap.registerPlugin(ScrollTrigger);

interface SceneArrivalProps {
  copy: LocalizedContent['arrival'];
  appReady: boolean;
  onHeroImageReady: () => void;
}

const BURST_PETALS = [
  {dx: '-140px', dy: '-110px', rot: '-145deg', delay: '0.02s', size: '13px'},
  {dx: '125px', dy: '-125px', rot: '165deg', delay: '0.05s', size: '15px'},
  {dx: '-172px', dy: '-34px', rot: '-185deg', delay: '0.08s', size: '12px'},
  {dx: '168px', dy: '-22px', rot: '130deg', delay: '0.04s', size: '14px'},
  {dx: '-90px', dy: '-155px', rot: '-90deg', delay: '0.1s', size: '13px'},
  {dx: '84px', dy: '-148px', rot: '108deg', delay: '0.12s', size: '15px'},
  {dx: '-122px', dy: '72px', rot: '-210deg', delay: '0.14s', size: '12px'},
  {dx: '128px', dy: '66px', rot: '220deg', delay: '0.09s', size: '14px'},
];

export function SceneArrival({
  copy,
  appReady,
  onHeroImageReady,
}: SceneArrivalProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const copyRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const latticeRef = useRef<HTMLDivElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [burstKey, setBurstKey] = useState(0);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        // Choreographed entrance when loading curtain lifts
        if (appReady) {
          gsap.fromTo(
            section.querySelectorAll('[data-hero-enter]'),
            {y: 28, opacity: 0},
            {
              y: 0,
              opacity: 1,
              duration: 1.05,
              stagger: 0.1,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
            },
          );

          gsap.fromTo(
            stageRef.current,
            {scale: 1.035, opacity: 0, y: 22},
            {
              scale: 1,
              opacity: 1,
              y: 0,
              duration: 1.2,
              ease: 'power3.out',
              delay: 0.16,
              clearProps: 'transform,opacity',
            },
          );
        }

        // Scrubbed exit depth choreography
        const exitTl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: 'bottom top',
            scrub: 0.9,
          },
        });

        exitTl
          .to(copyRef.current, {y: -58, opacity: 0.25, ease: 'none'}, 0)
          .to(stageRef.current, {y: 36, scale: 0.955, ease: 'none'}, 0)
          .to(
            latticeRef.current,
            {y: -90, rotation: 24, opacity: 0.05, ease: 'none'},
            0,
          );
      }, section);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, [appReady]);

  const toggleGift = () => {
    setIsOpen((prev) => {
      const next = !prev;
      if (next) {
        setBurstKey((k) => k + 1);
      }
      return next;
    });
  };

  const scrollToReveal = () => {
    document.getElementById('reveal')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  return (
    <section
      id="arrival"
      ref={sectionRef}
      className="scene-arrival"
      aria-labelledby="arrival-heading"
    >
      <div
        ref={latticeRef}
        className="scene-arrival__lattice"
        aria-hidden="true"
      >
        <GeometricLatticeBackdrop />
      </div>

      <div className="scene-arrival__inner">
        <div ref={copyRef} className="scene-arrival__copy">
          <span className="scene-arrival__date" data-hero-enter>
            {copy.dateLabel}
          </span>

          <h1
            id="arrival-heading"
            className="scene-arrival__title"
            data-hero-enter
          >
            {copy.title}
          </h1>

          <p className="scene-arrival__subtitle" data-hero-enter>
            {copy.subtitle}
          </p>

          <div className="scene-arrival__actions" data-hero-enter>
            <button
              type="button"
              className="editorial-btn editorial-btn--primary"
              onClick={toggleGift}
              aria-expanded={isOpen}
            >
              {isOpen ? copy.closeAction : copy.openAction}
            </button>

            <button
              type="button"
              className="editorial-btn editorial-btn--ghost"
              onClick={scrollToReveal}
            >
              <span>{copy.scrollAction}</span>
              <ArrowDown size={14} strokeWidth={1.5} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div
          ref={stageRef}
          className={`gift-stage${isOpen ? ' is-open' : ''}`}
        >
          <div className="gift-stage__frame" data-testid="gift-box-stage">
            <div className="gift-stage__photo">
              <SafeImage
                media={MEDIA_ASSETS.arrivalGiftBox}
                alt={copy.boxAlt}
                priority
                onReady={onHeroImageReady}
              />
            </div>

            <div className="gift-stage__veil" aria-hidden="true" />
            <div className="gift-stage__band" aria-hidden="true" />

            <button
              type="button"
              className="gift-stage__seal"
              onClick={toggleGift}
              aria-label={copy.sealAriaLabel}
              aria-expanded={isOpen}
              tabIndex={isOpen ? -1 : 0}
            >
              <span className="gift-stage__seal-mono">S</span>
              <span className="gift-stage__seal-hint">{copy.sealHint}</span>
            </button>

            <div
              className="gift-stage__note"
              aria-hidden={!isOpen}
              data-testid="gift-revealed-note"
            >
              <span className="gift-stage__note-kicker">
                {copy.revealedKicker}
              </span>
              <span className="gift-stage__note-divider" aria-hidden="true" />
              <p className="gift-stage__note-text">{copy.revealedMessage}</p>
              <button
                type="button"
                className="editorial-btn editorial-btn--ghost"
                onClick={scrollToReveal}
                tabIndex={isOpen ? 0 : -1}
              >
                <span>{copy.scrollAction}</span>
                <ArrowDown size={14} strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>

            {burstKey > 0 && isOpen && (
              <div
                key={burstKey}
                className="gift-stage__burst"
                aria-hidden="true"
              >
                {BURST_PETALS.map((petal, index) => (
                  <span
                    key={index}
                    className="gift-stage__petal"
                    style={
                      {
                        '--dx': petal.dx,
                        '--dy': petal.dy,
                        '--rot': petal.rot,
                        '--delay': petal.delay,
                        width: petal.size,
                        height: `calc(${petal.size} * 1.28)`,
                      } as CSSProperties
                    }
                  />
                ))}
              </div>
            )}
          </div>

          <div className="gift-stage__caption">
            <span>{isOpen ? copy.captionOpened : copy.captionClosed}</span>
            <span>{copy.yearLabel}</span>
          </div>
        </div>
      </div>

      <a
        href="#reveal"
        className="scene-arrival__scroll-cue"
        aria-label={copy.scrollCueLabel}
      >
        <span>{copy.scrollCueLabel}</span>
        <ChevronDown size={16} strokeWidth={1.4} aria-hidden="true" />
      </a>
    </section>
  );
}
