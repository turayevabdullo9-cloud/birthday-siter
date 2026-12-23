import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { TranslationBundle } from '../i18n/translations';
import { isRtlLanguage, type Language } from '../utils/celebration';

interface LoadingScreenProps {
  visible: boolean;
  t: TranslationBundle;
  lang: Language;
  message?: string;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  visible,
  t,
  lang,
  message,
}) => {
  const isRtl = isRtlLanguage(lang);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="site-loading-overlay"
          role="status"
          aria-live="polite"
          aria-busy="true"
          data-testid="loading-screen"
          dir={isRtl ? 'rtl' : 'ltr'}
          lang={lang}
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.015 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#FDF9F8] islamic-lattice-bg px-6"
        >
          {/* Soft blush-ivory radial warmth */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_65%_55%_at_50%_46%,rgba(255,252,253,0.92),rgba(247,232,237,0.72)_68%,rgba(244,225,232,0.85))]"
          />

          <div className="relative z-10 flex flex-col items-center text-center max-w-sm w-full">
            {/* Minimalist rotating Islamic 8-point gold geometry + blush rose crest */}
            <div className="relative w-24 h-24 mb-7 flex items-center justify-center">
              <motion.svg
                aria-hidden="true"
                viewBox="0 0 120 120"
                className="w-24 h-24 text-[#C8A165]"
                fill="none"
                animate={{ rotate: 360 }}
                transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
              >
                <rect
                  x="22"
                  y="22"
                  width="76"
                  height="76"
                  stroke="currentColor"
                  strokeWidth="0.9"
                  strokeOpacity="0.65"
                />
                <rect
                  x="22"
                  y="22"
                  width="76"
                  height="76"
                  transform="rotate(45 60 60)"
                  stroke="currentColor"
                  strokeWidth="0.9"
                  strokeOpacity="0.65"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="42"
                  stroke="#D9A3B4"
                  strokeWidth="0.7"
                  strokeOpacity="0.55"
                />
              </motion.svg>

              {/* Delicate central blush rose bud emblem */}
              <motion.svg
                aria-hidden="true"
                viewBox="0 0 48 48"
                className="w-9 h-9 absolute text-[#9D4463]"
                fill="none"
                animate={{ scale: [0.95, 1.04, 0.95], opacity: [0.85, 1, 0.85] }}
                transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
              >
                <path
                  d="M24 10 C31 13 35 21 31 28 C28 33 20 33 17 28 C13 21 17 13 24 10 Z"
                  fill="#E8A9BC"
                  fillOpacity="0.32"
                  stroke="currentColor"
                  strokeWidth="1.25"
                />
                <path
                  d="M24 15 C28 18 29 24 24 27 C19 24 20 18 24 15 Z"
                  stroke="currentColor"
                  strokeWidth="1.2"
                />
                <path
                  d="M24 32 V40"
                  stroke="#6F8C6D"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                />
                <path
                  d="M24 36 C27 34 30 34 31 32"
                  stroke="#6F8C6D"
                  strokeWidth="1.1"
                  strokeLinecap="round"
                />
              </motion.svg>
            </div>

            <p className="font-arabic text-xl text-[#B8925A] mb-2" lang="ar">
              بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
            </p>

            <p className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#3A2229] mb-6">
              {t.brandTitle}
            </p>

            {/* Hairline loading progress bar */}
            <div className="w-48 h-[2px] rounded-full bg-[#EAD8DE] overflow-hidden mb-3">
              <motion.div
                className={`h-full w-full bg-gradient-to-r from-[#D99BB0] via-[#9D4463] to-[#C8A165] ${
                  isRtl ? 'origin-right' : 'origin-left'
                }`}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>

            <p className="text-xs tracking-wide text-[#7E5B65]">
              {message || t.loading.label}
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
