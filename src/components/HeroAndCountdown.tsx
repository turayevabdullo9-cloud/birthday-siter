import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from 'motion/react';
import { LANGUAGE_OPTIONS, type TranslationBundle } from '../i18n/translations';
import { computeBirthdayCountdown, type Language } from '../utils/celebration';

gsap.registerPlugin(ScrollTrigger);

interface HeroAndCountdownProps {
  t: TranslationBundle;
  lang: Language;
  displayName: string;
  onChangeLang: (lang: Language) => void;
  onOpenGiftScroll: () => void;
}

export const HeroAndCountdown: React.FC<HeroAndCountdownProps> = ({
  t,
  lang,
  displayName,
  onChangeLang,
  onOpenGiftScroll,
}) => {
  const [countdown, setCountdown] = useState(() => computeBirthdayCountdown());
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [roseImgFailed, setRoseImgFailed] = useState(false);

  const sectionRef = useRef<HTMLElement | null>(null);
  const portraitRef = useRef<HTMLDivElement | null>(null);
  const roseLayerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdown(computeBirthdayCountdown());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !sectionRef.current) return;

    const ctx = gsap.context(() => {
      if (portraitRef.current) {
        gsap.to(portraitRef.current, {
          y: -38,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
      }
      if (roseLayerRef.current) {
        gsap.to(roseLayerRef.current, {
          y: 44,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const pad2 = (n: number) => String(n).padStart(2, '0');

  return (
    <>
      <section
        id="hero"
        ref={sectionRef}
        className="relative overflow-hidden islamic-lattice-bg border-b border-[#EAD9DE]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#FFF9FA]/82 via-[#FDF5F7]/72 to-[#FDF9F8]/88"
        />

        <div className="relative z-20 max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-16 lg:pt-12 lg:pb-24">
          {/* Welcome strip + 5-Language Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-10 pb-4 border-b border-[#EAD9DE]/70">
            <p className="text-xs sm:text-sm text-[#7E5B65]">
              {t.hero.welcomePrefix},{' '}
              <span className="font-semibold text-[#3A2229]">{displayName}</span>
            </p>
            <div
              role="group"
              aria-label="Language"
              className="inline-flex items-center gap-0.5 p-1 rounded-lg bg-white border border-[#EAD9DE]"
            >
              {LANGUAGE_OPTIONS.map((option) => (
                <button
                  key={option.code}
                  type="button"
                  onClick={() => onChangeLang(option.code)}
                  aria-pressed={lang === option.code}
                  title={option.label}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9D4463] ${
                    lang === option.code
                      ? 'bg-[#9D4463] text-white'
                      : 'text-[#6B4A54] hover:text-[#3A2229]'
                  }`}
                >
                  {option.short}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Left Column: Hero Typography & Primary CTA */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-7 flex flex-col justify-center"
            >
              <p className="font-arabic text-xl text-[#B8925A] mb-3" lang="ar">
                بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
              </p>

              <h1
                className="font-display text-[clamp(2.35rem,4.4vw,3.9rem)] leading-[1.12] font-semibold text-[#3A2229] mb-5"
                style={{ textWrap: 'balance' }}
              >
                {t.hero.greeting}
              </h1>

              <p className="text-base sm:text-lg text-[#5E414A] leading-relaxed max-w-xl mb-4">
                {t.hero.subtitle}
              </p>

              <p className="font-display italic text-2xl sm:text-3xl text-[#9D4463] mb-8">
                {t.hero.mainWish}
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onOpenGiftScroll}
                  className="px-7 py-3.5 rounded-xl bg-[#9D4463] text-white text-base font-medium hover:bg-[#853652] transition-colors shadow-sm whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9D4463] focus-visible:ring-offset-2"
                >
                  {t.hero.openGiftBtn}
                </button>
              </div>
            </motion.div>

            {/* Right Column: Modest Hijab-Wearing Girl Parallax Frame + Real Pink Rose Depth Accent */}
            <div className="lg:col-span-5 relative flex items-center justify-center">
              <div
                ref={portraitRef}
                className="relative w-full max-w-md aspect-[3/4] rounded-2xl overflow-hidden border border-[#E5CFD5] bg-[#F5E6EA] shadow-[0_24px_60px_-28px_rgba(92,42,58,0.22)]"
              >
                {!heroImgFailed ? (
                  <img
                    src="/src/assets/images/hero_modest_hijab_1796653360664.jpg"
                    alt="Graceful modest Muslim girl in soft blush pink hijab holding pale roses"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover object-center"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#FAF0F3] to-[#F1D8E0]">
                    <span className="font-display text-3xl text-[#9D4463] mb-2">
                      {t.brandTitle}
                    </span>
                    <span className="text-sm text-[#6B4A54]">{t.hero.portraitCaption}</span>
                  </div>
                )}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#3A2229]/30 via-transparent to-transparent"
                />
              </div>

              {/* Floating Real Macro Pink Rose Accent at Opposite Parallax Depth */}
              <div
                ref={roseLayerRef}
                className="hidden sm:block absolute -bottom-6 -start-6 w-36 h-36 rounded-2xl overflow-hidden border border-[#E5CFD5] bg-white shadow-lg"
              >
                {!roseImgFailed ? (
                  <img
                    src="/src/assets/images/pink_rose_macro_real_1797837819037.jpg"
                    alt="Natural macro blush pink garden rose"
                    referrerPolicy="no-referrer"
                    onError={() => setRoseImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-[#F8E7EC]" />
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Birthday Countdown */}
      <section
        id="countdown"
        className="py-14 sm:py-16 bg-white/90 border-b border-[#EAD9DE]"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold tracking-widest text-[#9D4463] mb-2">
                {t.countdown.kicker}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#3A2229]">
                {countdown.isBirthdayToday ? t.countdown.birthdayToday : t.countdown.title}
              </h2>
            </div>
            <div className="text-sm text-[#6B4A54] flex items-center gap-2">
              <span>{t.countdown.birthDateLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums font-medium text-[#9D4463]">
                {countdown.ageTurning} {t.countdown.turningLabel}
              </span>
            </div>
          </div>

          <div
            data-testid="countdown-grid"
            className="grid grid-cols-2 sm:grid-cols-4 gap-4"
          >
            {[
              { value: pad2(countdown.days), label: t.countdown.days },
              { value: pad2(countdown.hours), label: t.countdown.hours },
              { value: pad2(countdown.minutes), label: t.countdown.minutes },
              { value: pad2(countdown.seconds), label: t.countdown.seconds },
            ].map((item) => (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="rounded-xl bg-[#FDF9F8] border border-[#EAD9DE] p-6 text-center"
              >
                <div className="font-display text-4xl sm:text-5xl font-semibold text-[#3A2229] tabular-nums">
                  {item.value}
                </div>
                <div className="text-xs sm:text-sm font-medium text-[#7E5B65] mt-2">
                  {item.label}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
};
