import {ChevronLeft, ChevronRight, X} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import type {
  GalleryItemCopy,
  Language,
  LocalizedContent,
} from '../i18n/translations';
import {getNextSlideIndex, getPrevSlideIndex} from '../utils/experience';
import {SafeImage} from './SafeImage';

interface GalleryDrawerProps {
  open: boolean;
  copy: LocalizedContent['gallery'];
  language: Language;
  onClose: () => void;
}

/**
 * On-demand editorial gallery overlay preserving the 3 modest WebP photographic plates
 * and keyboard-accessible lightbox without cluttering the full-screen 3D viewport.
 */
export function GalleryDrawer({open, copy, language, onClose}: GalleryDrawerProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const items = copy.items;

  useEffect(() => {
    if (!open) {
      setActiveIndex(null);
      return;
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (activeIndex !== null) setActiveIndex(null);
        else onClose();
      } else if (activeIndex !== null && event.key === 'ArrowRight') {
        setActiveIndex((prev) =>
          prev === null
            ? null
            : language === 'ar'
              ? getPrevSlideIndex(prev, items.length)
              : getNextSlideIndex(prev, items.length),
        );
      } else if (activeIndex !== null && event.key === 'ArrowLeft') {
        setActiveIndex((prev) =>
          prev === null
            ? null
            : language === 'ar'
              ? getNextSlideIndex(prev, items.length)
              : getPrevSlideIndex(prev, items.length),
        );
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, activeIndex, language, items.length, onClose]);

  if (!open) return null;

  const activeItem: GalleryItemCopy | null =
    activeIndex !== null ? items[activeIndex] ?? null : null;

  return (
    <div
      className="gallery-modal"
      role="dialog"
      aria-modal="true"
      aria-label={copy.heading}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          if (activeIndex !== null) setActiveIndex(null);
          else onClose();
        }
      }}
    >
      <div className="gallery-modal__panel">
        <div className="gallery-modal__toolbar">
          <div>
            <span className="gallery-modal__chapter">{copy.chapter}</span>
            <h2 className="gallery-modal__heading">{copy.heading}</h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="gallery-modal__close"
            onClick={() => (activeIndex !== null ? setActiveIndex(null) : onClose())}
            aria-label={copy.closeLabel}
          >
            <span>{copy.closeLabel}</span>
            <X size={16} strokeWidth={1.6} aria-hidden="true" />
          </button>
        </div>

        {activeItem && activeIndex !== null ? (
          <div className="gallery-modal__lightbox">
            <div
              className="lightbox__stage"
              onTouchStart={(e) => {
                touchStartXRef.current = e.touches[0]?.clientX ?? null;
              }}
              onTouchEnd={(e) => {
                const startX = touchStartXRef.current;
                const endX = e.changedTouches[0]?.clientX ?? null;
                touchStartXRef.current = null;
                if (startX === null || endX === null) return;
                const dx = endX - startX;
                if (Math.abs(dx) < 42) return;
                const goNext = language === 'ar' ? dx > 0 : dx < 0;
                setActiveIndex((prev) =>
                  prev === null
                    ? null
                    : goNext
                      ? getNextSlideIndex(prev, items.length)
                      : getPrevSlideIndex(prev, items.length),
                );
              }}
            >
              <button
                type="button"
                className="lightbox__nav lightbox__nav--prev"
                onClick={() =>
                  setActiveIndex((prev) =>
                    prev === null ? null : getPrevSlideIndex(prev, items.length),
                  )
                }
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
                onClick={() =>
                  setActiveIndex((prev) =>
                    prev === null ? null : getNextSlideIndex(prev, items.length),
                  )
                }
                aria-label={copy.nextLabel}
              >
                <ChevronRight size={22} strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>
            <div className="lightbox__footer">
              <h3 className="lightbox__title">
                {activeItem.plate} · {activeItem.title}
              </h3>
              <p className="lightbox__caption">{activeItem.caption}</p>
            </div>
          </div>
        ) : (
          <div className="gallery-modal__grid">
            {items.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                className={`gallery-plate gallery-plate--modal${
                  idx === 0 ? ' gallery-plate--lead' : ' gallery-plate--stack'
                }`}
                onClick={() => setActiveIndex(idx)}
                aria-label={`${item.plate}: ${item.title} — ${copy.expandHint}`}
              >
                <div
                  className="gallery-plate__media"
                  style={{aspectRatio: idx === 0 ? '3 / 4' : '4 / 3'}}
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
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
