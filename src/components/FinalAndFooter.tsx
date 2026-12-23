import React from 'react';
import { motion } from 'motion/react';
import type { TranslationBundle } from '../i18n/translations';

interface FinalAndFooterProps {
  t: TranslationBundle;
}

export const FinalAndFooter: React.FC<FinalAndFooterProps> = ({ t }) => {
  return (
    <>
      {/* Section 10: Final Birthday Greeting */}
      <section className="py-16 lg:py-24 bg-white/78 border-b border-[#EAD9DE]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
          <p className="text-xs font-semibold tracking-widest text-[#B8925A] mb-3">
            {t.finalSection.kicker}
          </p>
          <h2
            className="font-display text-4xl sm:text-5xl font-semibold text-[#3A2229] mb-5"
            style={{ textWrap: 'balance' }}
          >
            {t.finalSection.headline}
          </h2>
          <p className="text-base sm:text-lg text-[#5E414A] leading-relaxed mb-7">
            {t.finalSection.body}
          </p>
          <p className="text-base font-medium text-[#9D4463]">
            {t.finalSection.brotherSign}
          </p>
        </div>
      </section>

      {/* Section 11: Creator Credit Footer */}
      <footer className="bg-[#FAF0F3] border-t border-[#E6CFD6] py-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center">
          {/* Small animated pink rose ornament */}
          <motion.svg
            aria-hidden="true"
            viewBox="0 0 48 48"
            width={34}
            height={34}
            animate={{ rotate: [0, 3, -3, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
            className="mx-auto mb-4 text-[#C46A87]"
            fill="none"
          >
            <path
              d="M24 8 C30 12 34 19 30 26 C27 31 21 31 18 26 C14 19 18 12 24 8 Z"
              fill="currentColor"
              fillOpacity="0.22"
              stroke="currentColor"
              strokeWidth="1.4"
            />
            <path
              d="M24 14 C27 17 28 22 24 25 C20 22 21 17 24 14 Z"
              stroke="currentColor"
              strokeWidth="1.4"
            />
            <path d="M24 30 V42" stroke="#5A7D59" strokeWidth="1.5" strokeLinecap="round" />
          </motion.svg>

          <p className="font-display text-2xl font-semibold text-[#3A2229] mb-2">
            {t.footer.madeWithLove}
          </p>
          <p className="text-sm text-[#5E414A] mb-3">{t.footer.dedication}</p>
          <p className="text-xs tracking-wide text-[#7E5B65]">{t.footer.designedBy}</p>
        </div>
      </footer>
    </>
  );
};
