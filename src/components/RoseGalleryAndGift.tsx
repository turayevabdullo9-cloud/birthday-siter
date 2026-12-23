import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { TranslationBundle } from '../i18n/translations';
import { LivingPinkRose } from './LivingPinkRose';

interface RoseGalleryAndGiftProps {
  t: TranslationBundle;
}

const GALLERY_IMAGES = [
  '/src/assets/images/rose_centerpiece_3d_1796653351951.jpg',
  '/src/assets/images/rose_bouquet_editorial_1796653352524.jpg',
  '/src/assets/images/rose_petals_silk_1796653360792.jpg',
];

export const RoseGalleryAndGift: React.FC<RoseGalleryAndGiftProps> = ({ t }) => {
  const [letterOpen, setLetterOpen] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});
  const [bouquetFailed, setBouquetFailed] = useState(false);

  return (
    <>
      {/* Photorealistic Pink Rose Gallery */}
      <section
        id="roses"
        className="py-16 lg:py-24 bg-[#FDF9F8]/82 border-b border-[#EAD9DE]"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold tracking-widest text-[#9D4463] mb-3">
              {t.gallery.kicker}
            </p>
            <h2
              className="font-display text-3xl sm:text-4xl font-semibold text-[#3A2229] mb-4"
              style={{ textWrap: 'balance' }}
            >
              {t.gallery.title}
            </h2>
            <p className="text-base text-[#5E414A] leading-relaxed">
              {t.gallery.subtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Interactive Photorealistic 3D-Tilt Pink Rose */}
            <div className="lg:col-span-5 rounded-2xl bg-white/95 border border-[#EAD9DE] p-5 flex flex-col">
              <div className="w-full h-[360px] sm:h-[400px] lg:flex-1">
                <LivingPinkRose alt={t.gallery.interactiveTitle} />
              </div>
              <div className="pt-4">
                <h3 className="font-display text-2xl font-semibold text-[#3A2229]">
                  {t.gallery.interactiveTitle}
                </h3>
                <p className="text-sm text-[#6B4A54] mt-1">{t.gallery.interactiveHint}</p>
              </div>
            </div>

            {/* Natural Editorial Rose Photography Grid */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
              {t.gallery.cards.map((card, idx) => (
                <motion.figure
                  key={card.title}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.55, delay: idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
                  className={`rounded-2xl bg-white/95 border border-[#EAD9DE] overflow-hidden flex flex-col ${
                    idx === 2 ? 'sm:col-span-2' : ''
                  }`}
                >
                  <div
                    className={`w-full overflow-hidden bg-[#F6E9ED] ${
                      idx === 2 ? 'aspect-[16/9]' : 'aspect-[4/3]'
                    }`}
                  >
                    {!failedImages[idx] ? (
                      <img
                        src={GALLERY_IMAGES[idx]}
                        alt={card.title}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [idx]: true }))
                        }
                        className="w-full h-full object-cover transition-transform duration-700 hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center p-6 text-center bg-gradient-to-br from-[#FAF0F3] to-[#F1D8E0]">
                        <span className="font-display text-xl text-[#9D4463]">
                          {card.title}
                        </span>
                      </div>
                    )}
                  </div>
                  <figcaption className="p-5">
                    <h3 className="font-display text-xl font-semibold text-[#3A2229]">
                      {card.title}
                    </h3>
                    <p className="text-sm text-[#6B4A54] mt-1">{card.caption}</p>
                  </figcaption>
                </motion.figure>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Real Pink Rose Bouquet & Unfolding Letter Surprise (replaces boxy 3D gift cube) */}
      <section id="gift" className="py-16 lg:py-24 bg-white/90 border-b border-[#EAD9DE]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-semibold tracking-widest text-[#9D4463] mb-3">
              {t.giftSection.kicker}
            </p>
            <h2
              className="font-display text-3xl sm:text-5xl font-semibold text-[#3A2229] mb-4"
              style={{ textWrap: 'balance' }}
            >
              {t.giftSection.title}
            </h2>
            <p className="text-base text-[#5E414A]">
              {letterOpen ? t.giftSection.instructionOpened : t.giftSection.instructionClosed}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Natural Silk-Ribbon Pink Rose Bouquet */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 flex flex-col items-center"
            >
              <button
                type="button"
                onClick={() => setLetterOpen((prev) => !prev)}
                aria-expanded={letterOpen}
                className="group relative w-full aspect-[4/3] rounded-2xl overflow-hidden border border-[#EAD9DE] bg-[#FBF3F5] shadow-[0_22px_50px_-24px_rgba(92,42,58,0.22)] text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9D4463] focus-visible:ring-offset-2"
              >
                {!bouquetFailed ? (
                  <img
                    src="/src/assets/images/pink_rose_wrapped_clean_1797837835176.jpg"
                    alt="Natural blush pink rose bouquet wrapped in ivory linen with a silk ribbon"
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    onError={() => setBouquetFailed(true)}
                    className={`w-full h-full object-cover transition-transform duration-700 ${
                      letterOpen ? 'scale-[1.04]' : 'group-hover:scale-[1.03]'
                    }`}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#FAF0F3] to-[#EDD5DD]">
                    <span className="font-display text-2xl text-[#9D4463]">Sevinch Opa</span>
                  </div>
                )}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#3A2229]/25 via-transparent to-transparent"
                />
              </button>

              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => setLetterOpen((prev) => !prev)}
                  className="px-7 py-3 rounded-xl bg-[#9D4463] text-white text-sm font-medium hover:bg-[#853652] transition-colors shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9D4463] focus-visible:ring-offset-2"
                >
                  {letterOpen ? t.giftSection.resetButton : t.giftSection.openButton}
                </button>
              </div>
            </motion.div>

            {/* Elegant Editorial Letter Reveal */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl bg-[#FDF9F8] border border-[#E5D3C2] p-8 sm:p-11 shadow-sm min-h-[280px] flex flex-col justify-center">
                <p className="text-xs font-semibold tracking-widest text-[#B8925A] mb-4">
                  {t.giftSection.letterHeading}
                </p>

                <AnimatePresence mode="wait">
                  {letterOpen ? (
                    <motion.div
                      key="letter-open"
                      data-testid="gift-revealed-message"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                    >
                      <p className="font-display text-2xl sm:text-[27px] leading-relaxed text-[#3A2229] mb-6">
                        “{t.giftSection.message}”
                      </p>
                      <p className="text-base font-medium text-[#9D4463] pt-5 border-t border-[#EAD9DE]">
                        {t.giftSection.signature}
                      </p>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="letter-closed"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.3 }}
                      className="py-10 text-center"
                    >
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 64 64"
                        className="w-10 h-10 mx-auto mb-4 text-[#C89AA8]"
                        fill="none"
                      >
                        <rect
                          x="10"
                          y="18"
                          width="44"
                          height="30"
                          rx="4"
                          stroke="currentColor"
                          strokeWidth="1.4"
                        />
                        <path
                          d="M12 20 L32 36 L52 20"
                          stroke="currentColor"
                          strokeWidth="1.4"
                          strokeLinejoin="round"
                        />
                      </svg>
                      <p className="font-display italic text-2xl text-[#7E5B65]">
                        {t.giftSection.instructionClosed}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
