import gsap from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {ArrowDown, Heart, Images, RotateCcw, Sparkles} from 'lucide-react';
import {lazy, Suspense, useCallback, useEffect, useRef, useState} from 'react';
import {CinemaDock} from './components/CinemaDock';
import {EditorialCursor} from './components/EditorialCursor';
import {EditorialHeader} from './components/EditorialHeader';
import {HeartBurst} from './components/HeartBurst';
import {GeometricStar} from './components/IslamicOrnaments';
import {LoadingCurtain} from './components/LoadingCurtain';
import {SceneArrival} from './components/SceneArrival';
import {SceneAtmosphere} from './components/SceneAtmosphere';
import {SceneFinale} from './components/SceneFinale';
import {SceneGallery} from './components/SceneGallery';
import {SceneReveal} from './components/SceneReveal';
import {
  YouTubeMusicPlayer,
  type MusicPlaybackState,
  type YouTubePlayerHandle,
} from './components/YouTubeMusicPlayer';
import {
  MUSIC_CONFIG,
  TRANSLATIONS,
  type Language,
} from './i18n/translations';
import {CinemaScene, isWebGLAvailable} from './three/CinemaScene';
import {
  evaluateRoseWishOpacities,
  evaluateSceneWeights,
  evaluateSisterWishOpacities,
  getActiveSceneId,
  getSceneJumpProgress,
  type SceneId,
} from './three/experienceMath';
import {resolveInitialLanguage} from './utils/experience';

const GalleryDrawer = lazy(() =>
  import('./components/GalleryDrawer').then((mod) => ({default: mod.GalleryDrawer})),
);

gsap.registerPlugin(ScrollTrigger);

const LANG_STORAGE_KEY = 'sevinch-birthday-lang';

export default function App() {
  const playerRef = useRef<YouTubePlayerHandle | null>(null);
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const cinemaRef = useRef<CinemaScene | null>(null);
  const scrollTrackRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLSpanElement | null>(null);

  const [language, setLanguage] = useState<Language>(() => {
    try {
      return resolveInitialLanguage(window.localStorage.getItem(LANG_STORAGE_KEY));
    } catch {
      return 'uz';
    }
  });

  const [musicState, setMusicState] = useState<MusicPlaybackState>('ready');
  const [heroReady, setHeroReady] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0.08);
  const [webglFailed, setWebglFailed] = useState(() => !isWebGLAvailable());
  const [scrollProgress, setScrollProgress] = useState(0);
  const [cinemaTheme, setCinemaTheme] = useState<'light' | 'dark'>('light');
  const [giftOpen, setGiftOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [heartCount, setHeartCount] = useState(0);

  const copy = TRANSLATIONS[language];
  const weights = evaluateSceneWeights(scrollProgress);
  const roseWishes = evaluateRoseWishOpacities(scrollProgress);
  const sisterWishes = evaluateSisterWishOpacities(scrollProgress);
  const activeScene = getActiveSceneId(scrollProgress);
  const theme = webglFailed ? 'light' : cinemaTheme;

  // Sync HTML lang, dir, document.title & localStorage on language toggle
  useEffect(() => {
    document.documentElement.lang = copy.meta.lang;
    document.documentElement.dir = copy.meta.dir;
    document.title = copy.meta.documentTitle;
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, language);
    } catch {
      // Ignore storage errors in private browsing
    }
    window.requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
  }, [language, copy.meta.lang, copy.meta.dir, copy.meta.documentTitle]);

  // Mount continuous full-viewport Three.js CinemaScene
  useEffect(() => {
    if (webglFailed) {
      setLoadProgress(1);
      return;
    }

    const mount = canvasMountRef.current;
    if (!mount) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let instance: CinemaScene | null = null;
    try {
      instance = new CinemaScene({
        container: mount,
        reducedMotion: Boolean(prefersReduced),
        isRtl: language === 'ar',
        onProgress: (p) => setLoadProgress(p),
        onThemeChange: (nextTheme) => setCinemaTheme(nextTheme),
        onGiftClick: () => setGiftOpen((prev) => !prev),
        onReady: () => {
          setLoadProgress(1);
          setHeroReady(true);
        },
        onContextLost: () => {
          setWebglFailed(true);
          setHeroReady(true);
        },
      });
      cinemaRef.current = instance;
    } catch {
      setWebglFailed(true);
      setHeroReady(true);
    }

    // Safety guard so curtain never stalls
    const safety = window.setTimeout(() => {
      setLoadProgress(1);
      setHeroReady(true);
    }, 2200);

    return () => {
      window.clearTimeout(safety);
      cinemaRef.current = null;
      instance?.dispose();
    };
  }, [webglFailed]);

  // Keep CinemaScene synced with manual gift button toggle & RTL camera mirror
  useEffect(() => {
    cinemaRef.current?.setManualGiftOpen(giftOpen);
  }, [giftOpen]);

  useEffect(() => {
    cinemaRef.current?.setRtl(language === 'ar');
  }, [language]);

  // GSAP ScrollTrigger drives the entire 4-scene continuous 3D camera & world
  useEffect(() => {
    if (webglFailed) return;
    const track = scrollTrackRef.current;
    if (!track) return;

    const trigger = ScrollTrigger.create({
      trigger: track,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.25,
      onUpdate: (self) => {
        const p = self.progress;
        setScrollProgress(p);
        cinemaRef.current?.setTargetProgress(p);
        progressBarRef.current?.style.setProperty('--scroll-progress', String(p));
      },
    });

    // Sync initial state on mount / resize
    const initialMax = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const initialP = Math.min(1, Math.max(0, window.scrollY / initialMax));
    setScrollProgress(initialP);
    cinemaRef.current?.snapToProgress(initialP);
    progressBarRef.current?.style.setProperty('--scroll-progress', String(initialP));

    return () => {
      trigger.kill();
    };
  }, [webglFailed]);

  // Jump cleanly to any of the 4 scenes along the scroll track
  const handleJumpScene = useCallback(
    (sceneId: SceneId) => {
      if (webglFailed) {
        const map: Record<SceneId, string> = {
          gift: 'arrival',
          rose: 'reveal',
          sister: 'gallery',
          finale: 'finale',
        };
        document.getElementById(map[sceneId])?.scrollIntoView({behavior: 'smooth'});
        return;
      }

      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight,
      );
      const targetP = getSceneJumpProgress(sceneId);
      window.scrollTo({top: maxScroll * targetP, behavior: 'smooth'});
    },
    [webglFailed],
  );

  const handleToggleMusic = () => {
    playerRef.current?.togglePlayback();
  };

  const handleToggleGift = () => {
    setGiftOpen((prev) => !prev);
  };

  const handleSendLove = useCallback(() => {
    setHeartCount((prev) => prev + 1);
  }, []);

  const handleReplay = useCallback(() => {
    setGiftOpen(false);
    window.scrollTo({top: 0, behavior: 'smooth'});
  }, []);

  // Fallback experience if WebGL is unavailable or context lost
  if (webglFailed) {
    return (
      <div
        className={`experience-shell${language === 'ar' ? ' is-rtl' : ''}`}
        data-lang={language}
      >
        <LoadingCurtain ready={heroReady} progress={loadProgress} copy={copy.loader} />
        <EditorialHeader
          theme="light"
          activeScene={activeScene}
          language={language}
          copy={copy}
          musicState={musicState}
          onLanguageChange={setLanguage}
          onToggleMusic={handleToggleMusic}
          onJumpScene={handleJumpScene}
          onOpenGallery={() => setGalleryOpen(true)}
        />
        <main>
          <SceneArrival
            copy={copy.arrival}
            appReady={heroReady}
            onHeroImageReady={() => setHeroReady(true)}
          />
          <SceneReveal copy={copy.reveal} />
          <SceneGallery copy={copy.gallery} language={language} />
          <SceneAtmosphere copy={copy.atmosphere} />
          <SceneFinale copy={copy.finale} />
        </main>
        <Suspense fallback={null}>
          <GalleryDrawer
            open={galleryOpen}
            copy={copy.gallery}
            language={language}
            onClose={() => setGalleryOpen(false)}
          />
        </Suspense>
        <YouTubeMusicPlayer
          ref={playerRef}
          videoId={MUSIC_CONFIG.youtubeVideoId}
          startSeconds={MUSIC_CONFIG.startSeconds}
          onStateChange={setMusicState}
        />
      </div>
    );
  }

  const wish1 = copy.reveal.personalMoments[0];
  const wish2 = copy.reveal.personalMoments[1];
  const wish3 = copy.reveal.personalMoments[2];

  // Scene 02 shows Wish I alone; Scene 03 reveals Wish II & Wish III sequentially (zero overlap)
  const wish1Visible = roseWishes.wish1;
  const wish2Visible = sisterWishes.wish2;
  const wish3Visible = sisterWishes.wish3;
  const isGiftRevealed = giftOpen || scrollProgress > 0.085;

  return (
    <div
      className={`experience-shell experience-shell--cinema theme-${theme}${
        language === 'ar' ? ' is-rtl' : ''
      }`}
      data-lang={language}
      data-scene={activeScene}
    >
      <EditorialCursor theme={theme} />
      <LoadingCurtain ready={heroReady} progress={loadProgress} copy={copy.loader} />

      <div className="scroll-hairline" aria-hidden="true">
        <span ref={progressBarRef} className="scroll-hairline__fill" />
      </div>

      {/* Fixed full-viewport 3D Three.js canvas stage (isolated from DOM overlay updates) */}
      <div className="cinema-stage" aria-hidden="true">
        <div ref={canvasMountRef} className="cinema-stage__canvas" />
      </div>

      <EditorialHeader
        theme={theme}
        activeScene={activeScene}
        language={language}
        copy={copy}
        musicState={musicState}
        onLanguageChange={setLanguage}
        onToggleMusic={handleToggleMusic}
        onJumpScene={handleJumpScene}
        onOpenGallery={() => setGalleryOpen(true)}
      />

      {/* Semantic continuous overlay HUD synchronized to scroll weights */}
      <div className="cinema-hud" role="main">
        {/* SCENE 01 — THE GIFT */}
        <section
          id="scene-gift"
          className="cinema-overlay cinema-overlay--gift"
          style={{
            opacity: weights.gift,
            transform: `translate3d(0, ${(1 - weights.gift) * -28}px, 0)`,
            pointerEvents: weights.gift > 0.35 ? 'auto' : 'none',
          }}
          aria-hidden={weights.gift <= 0.05}
        >
          <div className="cinema-overlay__top">
            <span className="cinema-kicker">{copy.arrival.dateLabel}</span>
            <h1 className="cinema-hero-title">{copy.arrival.title}</h1>
            <p className="cinema-hero-subtitle">{copy.arrival.subtitle}</p>
          </div>

          <div className="cinema-overlay__bottom">
            <p
              className={`cinema-gift-note${isGiftRevealed ? ' is-visible' : ''}`}
              aria-live="polite"
            >
              {copy.arrival.revealedMessage}
            </p>
            <div className="cinema-actions">
              <button
                type="button"
                className="cinema-btn cinema-btn--primary"
                onClick={handleToggleGift}
              >
                <Sparkles size={14} strokeWidth={1.6} aria-hidden="true" />
                <span>{giftOpen ? copy.arrival.closeAction : copy.arrival.openAction}</span>
              </button>
              <button
                type="button"
                className="cinema-btn cinema-btn--quiet"
                onClick={() => handleJumpScene('rose')}
              >
                <span>{copy.cinema.scrollPrompt}</span>
                <ArrowDown size={13} strokeWidth={1.6} aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>

        {/* SCENE 02 — THE ROSE WORLD */}
        <section
          id="scene-rose"
          className="cinema-overlay cinema-overlay--rose"
          style={{
            opacity: weights.rose,
            pointerEvents: weights.rose > 0.35 ? 'auto' : 'none',
          }}
          aria-hidden={weights.rose <= 0.05}
        >
          <div className="cinema-overlay__top cinema-overlay__top--rose">
            <span className="cinema-kicker cinema-kicker--light">
              {copy.cinema.scenes[1].num} · {copy.cinema.scenes[1].label}
            </span>

            <div className="cinema-wish-stack">
              {wish1 && (
                <blockquote
                  className="cinema-wish cinema-wish--light"
                  style={{
                    opacity: wish1Visible,
                    transform: `translate3d(0, ${(1 - wish1Visible) * 20}px, 0)`,
                  }}
                >
                  <span className="cinema-wish__numeral">{wish1.numeral}</span>
                  <p className="cinema-wish__text">{wish1.text}</p>
                </blockquote>
              )}
            </div>
          </div>
        </section>

        {/* SCENE 03 — A SPECIAL SISTER (MODEST ISLAMIC SANCTUARY) */}
        <section
          id="scene-sister"
          className="cinema-overlay cinema-overlay--sister"
          style={{
            opacity: weights.sister,
            transform: `translate3d(0, ${(1 - weights.sister) * 24}px, 0)`,
            pointerEvents: weights.sister > 0.35 ? 'auto' : 'none',
          }}
          aria-hidden={weights.sister <= 0.05}
        >
          <div className="cinema-overlay__top cinema-overlay__top--sister">
            <span className="cinema-kicker">
              {copy.cinema.scenes[2].num} · {copy.cinema.scenes[2].label}
            </span>
            <div className="cinema-wish-stack cinema-wish-stack--sister">
              {wish2 && (
                <blockquote
                  className="cinema-wish cinema-wish--sanctuary"
                  style={{
                    opacity: wish2Visible,
                    transform: `translate3d(0, ${(1 - wish2Visible) * 18}px, 0)`,
                  }}
                >
                  <GeometricStar className="cinema-wish__star" size={22} />
                  <p className="cinema-wish__text">{wish2.text}</p>
                </blockquote>
              )}
              {wish3 && (
                <blockquote
                  className="cinema-wish cinema-wish--sanctuary"
                  style={{
                    opacity: wish3Visible,
                    transform: `translate3d(0, ${(1 - wish3Visible) * 18}px, 0)`,
                  }}
                >
                  <GeometricStar className="cinema-wish__star" size={22} />
                  <p className="cinema-wish__text">{wish3.text}</p>
                </blockquote>
              )}
            </div>
          </div>

          <div className="cinema-overlay__bottom">
            <p className="cinema-sanctuary-sub">{copy.gallery.subtitle}</p>
            <button
              type="button"
              className="cinema-btn cinema-btn--outline"
              onClick={() => setGalleryOpen(true)}
            >
              <Images size={14} strokeWidth={1.6} aria-hidden="true" />
              <span>{copy.cinema.openGallery}</span>
            </button>
          </div>
        </section>

        {/* SCENE 04 — THE FINAL CELEBRATION */}
        <section
          id="scene-finale"
          className="cinema-overlay cinema-overlay--finale"
          style={{
            opacity: weights.finale,
            transform: `translate3d(0, ${(1 - weights.finale) * 24}px, 0)`,
            pointerEvents: weights.finale > 0.35 ? 'auto' : 'none',
          }}
          aria-hidden={weights.finale <= 0.05}
        >
          <div className="cinema-overlay__top cinema-overlay__top--finale">
            <span className="cinema-kicker">
              {copy.cinema.scenes[3].num} · {copy.arrival.dateLabel}
            </span>
            <h2 className="cinema-finale-title">{copy.finale.heading}</h2>
            <p className="cinema-finale-message">{copy.finale.message}</p>
            <div className="cinema-finale-sig-wrap">
              <GeometricStar className="cinema-wish__star" size={18} />
              <p className="cinema-finale-sig">{copy.finale.signature}</p>
            </div>
          </div>

          <div className="cinema-overlay__bottom">
            <div className="cinema-actions">
              <button
                type="button"
                className="cinema-btn cinema-btn--outline"
                onClick={handleSendLove}
              >
                <Heart size={14} strokeWidth={1.6} aria-hidden="true" />
                <span>{copy.cinema.sendLove}</span>
              </button>
              <button
                type="button"
                className="cinema-btn cinema-btn--quiet"
                onClick={handleReplay}
              >
                <RotateCcw size={13} strokeWidth={1.6} aria-hidden="true" />
                <span>{copy.cinema.replay}</span>
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Tasteful rising heart blessing overlay */}
      <HeartBurst triggerCount={heartCount} theme={theme} />

      {/* Tall scrollable track driving the GSAP ScrollTrigger camera choreography */}
      <div
        ref={scrollTrackRef}
        className="cinema-scroll-track"
        aria-hidden="true"
      />

      {/* Minimal collapsible bottom scene dock */}
      <CinemaDock
        activeScene={activeScene}
        progress={scrollProgress}
        theme={theme}
        copy={copy.cinema}
        onJumpScene={handleJumpScene}
        onOpenGallery={() => setGalleryOpen(true)}
        onSendLove={handleSendLove}
      />

      {/* Lazy-loaded on-demand editorial gallery modal & lightbox */}
      <Suspense fallback={null}>
        <GalleryDrawer
          open={galleryOpen}
          copy={copy.gallery}
          language={language}
          onClose={() => setGalleryOpen(false)}
        />
      </Suspense>

      <YouTubeMusicPlayer
        ref={playerRef}
        videoId={MUSIC_CONFIG.youtubeVideoId}
        startSeconds={MUSIC_CONFIG.startSeconds}
        onStateChange={setMusicState}
      />
    </div>
  );
}
