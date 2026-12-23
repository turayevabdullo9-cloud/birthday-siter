import gsap from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {useEffect, useRef} from 'react';
import {MEDIA_ASSETS, type LocalizedContent} from '../i18n/translations';
import {CrescentEmblem, GeometricStar} from './IslamicOrnaments';
import {SafeImage} from './SafeImage';

gsap.registerPlugin(ScrollTrigger);

interface SceneRevealProps {
  copy: LocalizedContent['reveal'];
}

export function SceneReveal({copy}: SceneRevealProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const clipRef = useRef<HTMLDivElement | null>(null);
  const imageInnerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        // Editorial curtain reveal + inner rose bouquet scale scrub
        if (clipRef.current) {
          gsap.fromTo(
            clipRef.current,
            {clipPath: 'inset(14% 0% 0% 0%)', opacity: 0.75},
            {
              clipPath: 'inset(0% 0% 0% 0%)',
              opacity: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: clipRef.current,
                start: 'top 86%',
                end: 'top 30%',
                scrub: 0.85,
              },
            },
          );
        }

        if (imageInnerRef.current) {
          gsap.fromTo(
            imageInnerRef.current,
            {scale: 1.14, yPercent: -5},
            {
              scale: 1,
              yPercent: 5,
              ease: 'none',
              scrollTrigger: {
                trigger: clipRef.current,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 1,
              },
            },
          );
        }

        // Reveal intro typography cleanly as a coherent sequence
        gsap.fromTo(
          section.querySelectorAll('[data-reveal-intro]'),
          {y: 34, opacity: 0},
          {
            y: 0,
            opacity: 1,
            duration: 0.95,
            stagger: 0.12,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: section.querySelector('.scene-reveal__text-col'),
              start: 'top 78%',
              toggleActions: 'play none none reverse',
            },
          },
        );

        // Each personal wish gets its own poetic scrubbed moment
        const moments = section.querySelectorAll('[data-wish-moment]');
        moments.forEach((moment) => {
          const line = moment.querySelectorAll('[data-wish-line]');
          const rule = moment.querySelectorAll('[data-wish-rule]');
          const ornament = moment.querySelectorAll('[data-wish-ornament]');

          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: moment,
              start: 'top 82%',
              end: 'top 34%',
              scrub: 0.8,
            },
          });

          if (rule.length) {
            tl.fromTo(
              rule,
              {scaleX: 0},
              {scaleX: 1, ease: 'power2.out', duration: 0.8},
              0,
            );
          }

          if (ornament.length) {
            tl.fromTo(
              ornament,
              {scale: 0.65, opacity: 0, rotation: -18},
              {scale: 1, opacity: 1, rotation: 0, ease: 'power2.out', duration: 0.7},
              0.08,
            );
          }

          if (line.length) {
            tl.fromTo(
              line,
              {y: 42, opacity: 0},
              {y: 0, opacity: 1, stagger: 0.12, ease: 'power3.out', duration: 1},
              0.12,
            );
          }
        });
      }, section);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, []);

  return (
    <section
      id="reveal"
      ref={sectionRef}
      className="scene-reveal"
      aria-labelledby="reveal-heading"
    >
      {/* Part 1: Bouquet & Opening Spread */}
      <div className="scene-reveal__opening">
        <div className="scene-reveal__inner">
          <div className="scene-reveal__media-col">
            <figure className="scene-reveal__figure">
              <div ref={clipRef} className="scene-reveal__image-wrap">
                <div ref={imageInnerRef} className="scene-reveal__image-inner">
                  <SafeImage
                    media={MEDIA_ASSETS.revealRoses}
                    alt={copy.imageAlt}
                  />
                </div>
              </div>
              <figcaption className="scene-reveal__figcaption">
                {copy.imageCaption}
              </figcaption>
            </figure>
          </div>

          <div className="scene-reveal__text-col">
            <span className="scene-reveal__chapter" data-reveal-intro>
              {copy.chapter}
            </span>
            <h2
              id="reveal-heading"
              className="scene-reveal__heading"
              data-reveal-intro
            >
              {copy.heading}
            </h2>
            <div className="scene-reveal__rule" data-reveal-intro aria-hidden="true" />
            <p className="scene-reveal__intro" data-reveal-intro>
              {copy.intro}
            </p>
          </div>
        </div>
      </div>

      {/* Part 2: Smooth Ivory -> Soft Champagne Dedication Band (3 Separate Visual Moments) */}
      <div
        className="dedication-band"
        aria-label={copy.personalHeading}
      >
        <div className="dedication-band__inner">
          {copy.personalMoments.map((moment) => (
            <article
              key={moment.id}
              data-wish-moment
              className={`wish-moment wish-moment--${moment.layout}`}
            >
              <span
                className="wish-moment__rule"
                data-wish-rule
                aria-hidden="true"
              />

              <div className="wish-moment__body">
                {moment.layout === 'center' && (
                  <GeometricStar
                    className="wish-moment__ornament"
                    size={26}
                  />
                )}
                {moment.layout === 'culmination' && (
                  <CrescentEmblem
                    className="wish-moment__ornament"
                    size={28}
                  />
                )}

                <span className="wish-moment__numeral" data-wish-line>
                  {moment.numeral}
                </span>

                <p className="wish-moment__text" data-wish-line>
                  {moment.text}
                </p>
              </div>

              {moment.layout === 'culmination' && (
                <span
                  className="wish-moment__rule wish-moment__rule--bottom"
                  data-wish-rule
                  aria-hidden="true"
                />
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
