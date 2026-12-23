import gsap from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {ChevronLeft, ChevronRight, X} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import type {
  GalleryItemCopy,
  Language,
  LocalizedContent,
} from '../i18n/translations';
import {getNextSlideIndex, getPrevSlideIndex} from '../utils/experience';
import {SafeImage} from './SafeImage';

gsap.registerPlugin(ScrollTrigger);

interface SceneGalleryProps {
  copy: LocalizedContent['gallery'];
  language: Language;
}

export function SceneGallery({copy, language}: SceneGalleryProps) {
  const items = copy.items;
  const portraitItem = items[0];
  const stackedItems = items.slice(1);

  const sectionRef = useRef<HTMLElement | null>(null);
  const leftColRef = useRef<HTMLDivElement | null>(null);
  const rightColRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        // Header reveal
        gsap.fromTo(
          section.querySelectorAll('[data-gallery-header]'),
          {y: 26, opacity: 0},
          {
            y: 0,
            opacity: 1,
            stagger: 0.1,
            duration: 0.9,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: section.querySelector('.scene-gallery__header'),
              start: 'top 82%',
              toggleActions: 'play none none reverse',
            },
          },
        );

        // Editorial clip-path reveals for each gallery plate
        section.querySelectorAll('[data-gallery-plate]').forEach((plate) => {
          const media = plate.querySelector('.gallery-plate__media');
          if (!media) return;

          gsap.fromTo(
            media,
            {clipPath: 'inset(10% 0% 0% 0%)', opacity: 0.8},
            {
              clipPath: 'inset(0% 0% 0% 0%)',
              opacity: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: plate,
                start: 'top 88%',
                end: 'top 42%',
                scrub: 0.8,
              },
            },
          );
        });

        // Subtle opposing vertical depth parallax across the asymmetric grid (desktop only)
        if (window.innerWidth > 1024 && leftColRef.current && rightColRef.current) {
          gsap.fromTo(
            leftColRef.current,
            {y: 24},
            {
              y: -30,
              ease: 'none',
              scrollTrigger: {
                trigger: section.querySelector('.scene-gallery__grid'),
                start: 'top bottom',
                end: 'bottom top',
                scrub: 1.1,
              },
            },
          );

          gsap.fromTo(
            rightColRef.current,
            {y: -18},
            {
              y: 28,
              ease: 'none',
              scrollTrigger: {
                trigger: section.querySelector('.scene-gallery__grid'),
                start: 'top bottom',
                end: 'bottom top',
                scrub: 1.1,
              },
            },
          );
        }
      }, section);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, []);

  const openLightbox = (index: number, trigger: HTMLButtonElement) => {
    lastTriggerRef.current = trigger;
    setActiveIndex(index);
  };

  const closeLightbox = () => {
    setActiveIndex(null);
    window.requestAnimationFrame(() => {
      lastTriggerRef.current?.focus();
    });
  };

  const showNext = () => {
    setActiveIndex((prev) =>
      prev === null ? null : getNextSlideIndex(prev, items.length),
    );
  };

  const showPrev = () => {
    setActiveIndex((prev) =>
      prev === null ? null : getPrevSlideIndex(prev, items.length),
    );
  };

  useEffect(() => {
    if (activeIndex === null) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeLightbox();
      if (event.key === 'ArrowRight') {
        if (language === 'ar') showPrev();
        else showNext();
      }
      if (event.key === 'ArrowLeft') {
        if (language === 'ar') showNext();
        else showPrev();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex, language]);

  const activeItem: GalleryItemCopy | null =
    activeIndex !== null ? items[activeIndex] ?? null : null;

  const renderPlate = (item: GalleryItemCopy, index: number) => (
    <button
      key={item.id}
      type="button"
      data-gallery-plate
      className="gallery-plate"
      onClick={(e) => openLightbox(index, e.currentTarget)}
      aria-label={`${item.plate}: ${item.title} — ${copy.expandHint}`}
    >
      <div
        className="gallery-plate__media"
        style={{aspectRatio: item.aspectRatio}}
      >
        <SafeImage media={item.media} alt={item.alt} />
        <span className="gallery-plate__expand-hint" aria-hidden="true">
          {copy.expandHint}
        </span>
      </div>

      <div className="gallery-plate__meta">
        <div className="gallery-plate__top-row">
          <span className="gallery-plate__title">{item.title}</span>
          <span className="gallery-plate__index">{item.plate}</span>
        </div>
        <p className="gallery-plate__caption">{item.caption}</p>
      </div>
    </button>
  );

  return (
    <section
      id="gallery"
      ref={sectionRef}
      className="scene-gallery"
      aria-labelledby="gallery-heading"
    >
      <div className="scene-gallery__inner">
        <div className="scene-gallery__header">
          <div>
            <span className="scene-gallery__chapter" data-gallery-header>
              {copy.chapter}
            </span>
            <h2
              id="gallery-heading"
              className="scene-gallery__heading"
              data-gallery-header
            >
              {copy.heading}
            </h2>
          </div>
          <p className="scene-gallery__subtitle" data-gallery-header>
            {copy.subtitle}
          </p>
        </div>

        <div className="scene-gallery__grid">
          <div ref={leftColRef}>{renderPlate(portraitItem, 0)}</div>
          <div ref={rightColRef} className="scene-gallery__stack">
            {stackedItems.map((item, idx) => renderPlate(item, idx + 1))}
          </div>
        </div>
      </div>

      {activeItem && activeIndex !== null && (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`${activeItem.plate}: ${activeItem.title}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) closeLightbox();
          }}
        >
          <div className="lightbox__inner">
            <div className="lightbox__toolbar">
              <span className="lightbox__counter">
                {activeItem.plate} · {activeIndex + 1} / {items.length}
              </span>
              <button
                ref={closeBtnRef}
                type="button"
                className="lightbox__close"
                onClick={closeLightbox}
                aria-label={copy.closeLabel}
              >
                <span>{copy.closeLabel}</span>
                <X size={16} strokeWidth={1.6} aria-hidden="true" />
              </button>
            </div>

            <div className="lightbox__stage">
              <button
                type="button"
                className="lightbox__nav lightbox__nav--prev"
                onClick={showPrev}
                aria-label={copy.prevLabel}
              >
                <ChevronLeft size={22} strokeWidth={1.5} aria-hidden="true" />
              </button>

              <picture>
                <source srcSet={activeItem.media.webp} type="image/webp" />
                <img
                  src={activeItem.media.fallback}
                  alt={activeItem.alt}
                  width={activeItem.media.width}
                  height={activeItem.media.height}
                  referrerPolicy="no-referrer"
                />
              </picture>

              <button
                type="button"
                className="lightbox__nav lightbox__nav--next"
                onClick={showNext}
                aria-label={copy.nextLabel}
              >
                <ChevronRight size={22} strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>

            <div className="lightbox__footer">
              <h3 className="lightbox__title">{activeItem.title}</h3>
              <p className="lightbox__caption">{activeItem.caption}</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
