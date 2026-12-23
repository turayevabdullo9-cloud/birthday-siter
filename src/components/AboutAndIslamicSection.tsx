import React, { useState } from 'react';
import { motion } from 'motion/react';
import type { TranslationBundle } from '../i18n/translations';

interface AboutAndIslamicSectionProps {
  t: TranslationBundle;
}

export const AboutAndIslamicSection: React.FC<AboutAndIslamicSectionProps> = ({ t }) => {
  const [archImgFailed, setArchImgFailed] = useState(false);

  return (
    <>
      {/* Section 3: About Sevinch Opa */}
      <section id="about" className="py-16 lg:py-24 bg-[#FDF9F8]/72 border-b border-[#EAD9DE]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6"
            >
              <div className="w-full h-full min-h-[280px] rounded-2xl overflow-hidden border border-[#E5CFD5] bg-[#F5E6EA]">
                {!archImgFailed ? (
                  <img
                    src="/src/assets/images/islamic_arch_garden_1796653352351.jpg"
                    alt="Serene sunlit courtyard with Islamic geometric archways and blush roses"
                    referrerPolicy="no-referrer"
                    onError={() => setArchImgFailed(true)}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full min-h-[280px] bg-gradient-to-br from-[#FAF0F3] to-[#EFE1E5] flex items-center justify-center p-8 text-center">
                    <span className="font-display text-2xl text-[#9D4463]">Sevinch Opa</span>
                  </div>
                )}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 flex flex-col justify-center"
            >
              <p className="text-xs font-semibold tracking-widest text-[#9D4463] mb-3">
                {t.about.kicker}
              </p>
              <h2
                className="font-display text-3xl sm:text-4xl font-semibold text-[#3A2229] mb-5"
                style={{ textWrap: 'balance' }}
              >
                {t.about.title}
              </h2>
              <p className="text-base text-[#5E414A] leading-relaxed mb-4 max-w-prose">
                {t.about.paragraph1}
              </p>
              <p className="text-base text-[#5E414A] leading-relaxed mb-8 max-w-prose">
                {t.about.paragraph2}
              </p>

              <dl className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6 border-t border-[#EAD9DE]">
                {t.about.facts.map((fact) => (
                  <div key={fact.label}>
                    <dt className="text-xs text-[#7E5B65] mb-1">{fact.label}</dt>
                    <dd className="text-sm font-semibold text-[#3A2229]">{fact.value}</dd>
                  </div>
                ))}
              </dl>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Section 4: Islamic Birthday Wishes */}
      <section
        id="duas"
        className="py-16 lg:py-24 bg-white/72 islamic-lattice-bg border-b border-[#EAD9DE]"
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            {/* Subtle Islamic 8-point geometric gold ornament */}
            <svg
              aria-hidden="true"
              viewBox="0 0 64 64"
              className="w-11 h-11 mx-auto mb-4 text-[#B8925A]"
              fill="none"
            >
              <rect
                x="14"
                y="14"
                width="36"
                height="36"
                stroke="currentColor"
                strokeWidth="1.2"
              />
              <rect
                x="14"
                y="14"
                width="36"
                height="36"
                transform="rotate(45 32 32)"
                stroke="currentColor"
                strokeWidth="1.2"
              />
              <circle cx="32" cy="32" r="7" stroke="currentColor" strokeWidth="1.2" />
            </svg>
            <p className="text-xs font-semibold tracking-widest text-[#B8925A] mb-3">
              {t.islamic.kicker}
            </p>
            <h2
              className="font-display text-3xl sm:text-5xl font-semibold text-[#3A2229]"
              style={{ textWrap: 'balance' }}
            >
              {t.islamic.title}
            </h2>
          </div>

          <div className="space-y-6">
            {t.islamic.duas.map((dua, index) => (
              <motion.blockquote
                key={dua}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.5, delay: index * 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="rounded-2xl bg-[#FDF9F8]/95 border border-[#E5D3C2] p-7 sm:p-9 text-center"
              >
                <p className="font-display text-xl sm:text-2xl leading-relaxed text-[#3A2229]">
                  “{dua}”
                </p>
              </motion.blockquote>
            ))}
          </div>

          <p className="text-center font-arabic text-xl text-[#B8925A] mt-8">
            {t.islamic.closing}
          </p>
        </div>
      </section>
    </>
  );
};
