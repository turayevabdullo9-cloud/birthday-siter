import React from 'react';
import type { TranslationBundle } from '../i18n/translations';

interface NavbarProps {
  t: TranslationBundle;
  onScrollTo: (sectionId: string) => void;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ t, onScrollTo, onLogout }) => {
  return (
    <header className="sticky top-0 z-40 bg-[#FDF9F8] border-b border-[#EAD9DE]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
        <a
          href="#hero"
          onClick={(e) => {
            e.preventDefault();
            onScrollTo('hero');
          }}
          className="font-display text-2xl font-semibold tracking-tight text-[#3A2229] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9D4463] rounded"
        >
          {t.brandTitle}
        </a>

        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#6B4A54]"
        >
          <a
            href="#countdown"
            onClick={(e) => {
              e.preventDefault();
              onScrollTo('countdown');
            }}
            className="hover:text-[#9D4463] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#9D4463]"
          >
            {t.nav.celebration}
          </a>
          <a
            href="#duas"
            onClick={(e) => {
              e.preventDefault();
              onScrollTo('duas');
            }}
            className="hover:text-[#9D4463] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#9D4463]"
          >
            {t.nav.duas}
          </a>
          <a
            href="#roses"
            onClick={(e) => {
              e.preventDefault();
              onScrollTo('roses');
            }}
            className="hover:text-[#9D4463] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#9D4463]"
          >
            {t.nav.roses}
          </a>
          <a
            href="#gift"
            onClick={(e) => {
              e.preventDefault();
              onScrollTo('gift');
            }}
            className="hover:text-[#9D4463] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#9D4463]"
          >
            {t.nav.gift}
          </a>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onLogout}
            className="px-3 py-2 text-xs sm:text-sm font-medium text-[#6B4A54] hover:text-[#3A2229] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9D4463] rounded-lg"
          >
            {t.nav.signOut}
          </button>
          <button
            type="button"
            onClick={() => onScrollTo('portal')}
            className="px-4 py-2 rounded-lg bg-[#9D4463] text-white text-sm font-medium hover:bg-[#853652] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9D4463] focus-visible:ring-offset-2"
          >
            {t.nav.wishesCta}
          </button>
        </div>
      </div>
    </header>
  );
};
