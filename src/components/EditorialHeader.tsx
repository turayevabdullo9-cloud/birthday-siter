import {Play} from 'lucide-react';
import type {Language, LocalizedContent} from '../i18n/translations';
import type {SceneId} from '../three/experienceMath';
import type {MusicPlaybackState} from './YouTubeMusicPlayer';

interface EditorialHeaderProps {
  theme: 'light' | 'dark';
  activeScene: SceneId;
  language: Language;
  copy: LocalizedContent;
  musicState: MusicPlaybackState;
  onLanguageChange: (lang: Language) => void;
  onToggleMusic: () => void;
  onJumpScene: (id: SceneId) => void;
  onOpenGallery: () => void;
}

export function EditorialHeader({
  theme,
  activeScene,
  language,
  copy,
  musicState,
  onLanguageChange,
  onToggleMusic,
  onJumpScene,
  onOpenGallery,
}: EditorialHeaderProps) {
  const isPlaying = musicState === 'playing' || musicState === 'loading';
  const statusLabel = copy.music[musicState];

  return (
    <>
      <header className={`editorial-header editorial-header--${theme}`}>
        <div className="editorial-header__inner">
          <button
            type="button"
            className="editorial-header__brand"
            onClick={() => onJumpScene('gift')}
          >
            {copy.brand}
          </button>

          <nav
            className="editorial-header__nav"
            aria-label={language === 'ar' ? 'أقسام الصفحة' : "Sahifa bo'limlari"}
          >
            {copy.cinema.scenes.map((scene) => (
              <button
                key={scene.id}
                type="button"
                className={`editorial-header__link${
                  activeScene === scene.id ? ' is-active' : ''
                }`}
                onClick={() => onJumpScene(scene.id)}
              >
                {scene.label}
              </button>
            ))}
            <button
              type="button"
              className="editorial-header__link"
              onClick={onOpenGallery}
            >
              {copy.cinema.openGallery}
            </button>
          </nav>

          <div className="editorial-header__controls">
            <div
              className="lang-switch"
              role="group"
              aria-label={copy.langSwitch.ariaLabel}
            >
              <button
                type="button"
                className={`lang-switch__btn${
                  language === 'uz' ? ' is-active' : ''
                }`}
                onClick={() => onLanguageChange('uz')}
                aria-pressed={language === 'uz'}
              >
                {copy.langSwitch.uzLabel}
              </button>
              <span className="lang-switch__sep" aria-hidden="true">
                /
              </span>
              <button
                type="button"
                className={`lang-switch__btn lang-switch__btn--ar${
                  language === 'ar' ? ' is-active' : ''
                }`}
                onClick={() => onLanguageChange('ar')}
                aria-pressed={language === 'ar'}
              >
                {copy.langSwitch.arLabel}
              </button>
            </div>

            <button
              type="button"
              className={`music-control${isPlaying ? ' is-playing' : ''}`}
              onClick={onToggleMusic}
              aria-pressed={isPlaying}
              aria-label={`${
                isPlaying ? copy.music.pause : copy.music.play
              } — ${statusLabel}`}
            >
              {isPlaying ? (
                <span className="music-control__bars" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </span>
              ) : (
                <Play size={11} strokeWidth={1.6} aria-hidden="true" />
              )}
              <span className="music-control__label">
                {musicState === 'loading'
                  ? copy.music.loading
                  : isPlaying
                    ? copy.music.pause
                    : copy.music.play}
              </span>
            </button>
          </div>
        </div>
      </header>

      <span className="sr-only" aria-live="polite">
        {statusLabel}
      </span>
    </>
  );
}
