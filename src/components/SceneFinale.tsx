import gsap from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {useEffect, useRef} from 'react';
import {MEDIA_ASSETS, type LocalizedContent} from '../i18n/translations';
import {GeometricStar} from './IslamicOrnaments';
import {SafeImage} from './SafeImage';

gsap.registerPlugin(ScrollTrigger);

interface SceneFinaleProps {
  copy: LocalizedContent['finale'];
}

export function SceneFinale({copy}: SceneFinaleProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        gsap.fromTo(
          section.querySelectorAll('[data-finale-head]'),
          {y: 28, opacity: 0},
          {
            y: 0,
            opacity: 1,
            stagger: 0.12,
            duration: 0.95,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: section.querySelector('.scene-finale__header'),
              start: 'top 80%',
              toggleActions: 'play none none reverse',
            },
          },
        );

        if (frameRef.current) {
          gsap.fromTo(
            frameRef.current,
            {clipPath: 'inset(10% 4% 0% 4%)', opacity: 0.85},
            {
              clipPath: 'inset(0% 0% 0% 0%)',
              opacity: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: frameRef.current,
                start: 'top 86%',
                end: 'top 34%',
                scrub: 0.85,
              },
            },
          );
        }

        if (innerRef.current) {
          gsap.fromTo(
            innerRef.current,
            {scale: 1.1},
            {
              scale: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: frameRef.current,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 1,
              },
            },
          );
        }

        gsap.fromTo(
          section.querySelectorAll('[data-finale-sign]'),
          {y: 24, opacity: 0},
          {
            y: 0,
            opacity: 1,
            stagger: 0.14,
            duration: 0.95,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: section.querySelector('.scene-finale__message-wrap'),
              start: 'top 82%',
              toggleActions: 'play none none reverse',
            },
          },
        );
      }, section);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, []);

  return (
    <section
      id="finale"
      ref={sectionRef}
      className="scene-finale"
      aria-labelledby="finale-heading"
    >
      <div className="scene-finale__inner">
        <div className="scene-finale__header">
          <span className="scene-finale__chapter" data-finale-head>
            {copy.chapter}
          </span>
          <h2
            id="finale-heading"
            className="scene-finale__heading"
            data-finale-head
          >
            {copy.heading}
          </h2>
        </div>

        <div ref={frameRef} className="scene-finale__image-frame">
          <div ref={innerRef} className="scene-finale__image-inner">
            <SafeImage media={MEDIA_ASSETS.finaleCake} alt={copy.imageAlt} />
          </div>
        </div>

        <div className="scene-finale__message-wrap">
          <p className="scene-finale__message" data-finale-sign>
            {copy.message}
          </p>
          <div className="scene-finale__divider-group" data-finale-sign>
            <span className="scene-finale__divider" aria-hidden="true" />
            <GeometricStar className="scene-finale__star" size={20} />
            <span className="scene-finale__divider" aria-hidden="true" />
          </div>
          <p className="scene-finale__signature" data-finale-sign>
            {copy.signature}
          </p>
        </div>
      </div>

      <footer className="editorial-footer">
        <span>{copy.footerLeft}</span>
        <span>{copy.footerRight}</span>
      </footer>
    </section>
  );
}
