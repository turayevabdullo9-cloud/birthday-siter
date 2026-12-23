import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, Music, Pause, Play, Volume2, X } from 'lucide-react';
import type { TranslationBundle } from '../i18n/translations';
import { isRtlLanguage, type Language } from '../utils/celebration';

interface MusicPlayerProps {
  t: TranslationBundle;
  lang: Language;
}

const YOUTUBE_VIDEO_ID = '2RQWehJD4ac';
const YOUTUBE_URL = `https://www.youtube.com/watch?v=${YOUTUBE_VIDEO_ID}`;
const VOLUME_STORAGE_KEY = 'sevinch_yt_volume_v1';

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  setVolume: (vol: number) => void;
  getPlayerState: () => number;
  destroy: () => void;
}

interface YTGlobal {
  Player: new (
    el: HTMLElement | string,
    opts: {
      height?: string | number;
      width?: string | number;
      videoId: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: () => void;
        onStateChange?: (e: { data: number }) => void;
      };
    },
  ) => YTPlayerInstance;
  PlayerState: {
    PLAYING: number;
    PAUSED: number;
    ENDED: number;
  };
}

declare global {
  interface Window {
    YT?: YTGlobal;
    onYouTubeIframeAPIReady?: () => void;
  }
}

function loadSavedVolume(): number {
  try {
    const raw = sessionStorage.getItem(VOLUME_STORAGE_KEY);
    if (!raw) return 70;
    const parsed = Number(raw);
    if (Number.isFinite(parsed)) {
      return Math.min(100, Math.max(0, Math.round(parsed)));
    }
    return 70;
  } catch {
    return 70;
  }
}

let ytApiPromise: Promise<void> | null = null;

function ensureYouTubeApi(): Promise<void> {
  if (window.YT?.Player) {
    return Promise.resolve();
  }
  if (ytApiPromise) {
    return ytApiPromise;
  }
  ytApiPromise = new Promise<void>((resolve, reject) => {
    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevCallback === 'function') {
        prevCallback();
      }
      resolve();
    };
    const existing = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]',
    );
    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        script.remove();
        ytApiPromise = null;
        reject(new Error('YouTube API failed to load'));
      };
      document.head.appendChild(script);
    }
  });
  return ytApiPromise;
}

export const MusicPlayer: React.FC<MusicPlayerProps> = ({ t, lang }) => {
  const [expanded, setExpanded] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState<number>(() => loadSavedVolume());
  const [playerReady, setPlayerReady] = useState(false);
  const [apiInitialized, setApiInitialized] = useState(false);

  const playerHostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const pendingPlayRef = useRef(false);
  const volumeRef = useRef(volume);
  const mountedRef = useRef(true);

  const isRtl = isRtlLanguage(lang);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    volumeRef.current = volume;
    try {
      sessionStorage.setItem(VOLUME_STORAGE_KEY, String(volume));
    } catch {
      // Ignore sessionStorage restrictions
    }
  }, [volume]);

  const initPlayerIfNeeded = () => {
    if (apiInitialized || !playerHostRef.current) return;
    setApiInitialized(true);

    ensureYouTubeApi()
      .then(() => {
      if (!mountedRef.current || !playerHostRef.current || !window.YT?.Player || playerRef.current) return;
      playerRef.current = new window.YT.Player(playerHostRef.current, {
        width: '280',
        height: '158',
        videoId: YOUTUBE_VIDEO_ID,
        playerVars: {
          autoplay: 0,
          controls: 1,
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
          loop: 1,
          playlist: YOUTUBE_VIDEO_ID,
        },
        events: {
          onReady: () => {
            setPlayerReady(true);
            try {
              playerRef.current?.setVolume(volumeRef.current);
              if (pendingPlayRef.current) {
                pendingPlayRef.current = false;
                playerRef.current?.playVideo();
              }
            } catch {
              // Ignore player call errors
            }
          },
          onStateChange: (event) => {
            const state = event.data;
            if (window.YT?.PlayerState) {
              if (state === window.YT.PlayerState.PLAYING) {
                setIsPlaying(true);
              } else if (
                state === window.YT.PlayerState.PAUSED ||
                state === window.YT.PlayerState.ENDED
              ) {
                setIsPlaying(false);
              }
            }
          },
        },
      });
      })
      .catch(() => {
        if (mountedRef.current) {
          setApiInitialized(false);
          setPlayerReady(false);
        }
      });
  };

  useEffect(() => {
    return () => {
      try {
        playerRef.current?.destroy();
      } catch {
        // Ignore teardown issues
      }
      playerRef.current = null;
    };
  }, []);

  const handleToggleDrawer = () => {
    const next = !expanded;
    setExpanded(next);
    if (next) {
      initPlayerIfNeeded();
    }
  };

  const handleTogglePlay = () => {
    if (!playerRef.current || !playerReady) {
      pendingPlayRef.current = true;
      initPlayerIfNeeded();
      return;
    }
    try {
      if (isPlaying) {
        playerRef.current.pauseVideo();
      } else {
        playerRef.current.setVolume(volume);
        playerRef.current.playVideo();
      }
    } catch {
      // Fallback handled by visible iframe controls and external link
    }
  };

  const handleVolumeChange = (nextVol: number) => {
    const clamped = Math.min(100, Math.max(0, Math.round(nextVol)));
    setVolume(clamped);
    try {
      playerRef.current?.setVolume(clamped);
    } catch {
      // Ignore if player not yet ready
    }
  };

  return (
    <div
      className={`fixed bottom-5 z-50 flex flex-col gap-3 ${
        isRtl ? 'left-5 items-start' : 'right-5 items-end'
      }`}
    >
      {/* Persistent panel keeps the YouTube iframe mounted even when collapsed so music keeps playing */}
      <div
        id="birthday-music-dialog"
        role="dialog"
        aria-label={t.music.panelTitle}
        aria-hidden={!expanded}
        className={`w-[312px] max-w-[calc(100vw-2.5rem)] rounded-2xl bg-white border border-[#E5CFD5] p-5 shadow-xl transition-all duration-300 ${
          expanded
            ? 'opacity-100 visible translate-y-0 pointer-events-auto'
            : 'opacity-0 invisible translate-y-3 pointer-events-none absolute bottom-14'
        }`}
      >
        <div className="flex items-center justify-between gap-3 mb-3">
          <div>
            <h3 className="font-display text-xl font-semibold text-[#3A2229] leading-tight">
              {t.music.panelTitle}
            </h3>
            <p className="text-[11px] font-medium text-[#9D4463] mt-0.5">
              {isPlaying ? t.music.playingStatus : t.music.pausedStatus}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close music controls"
            onClick={() => setExpanded(false)}
            className="p-1.5 rounded-lg text-[#6B4A54] hover:text-[#3A2229] hover:bg-[#FDF9F8]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-[#6B4A54] leading-relaxed mb-3">
          {t.music.trackTitle}
        </p>

        {/* Official YouTube IFrame Player Container */}
        <div className="w-full aspect-video rounded-xl overflow-hidden bg-[#F7ECEF] border border-[#EAD9DE] mb-4">
          <div ref={playerHostRef} className="w-full h-full" />
        </div>

        <div className="flex items-center gap-3 mb-3">
          <button
            type="button"
            onClick={handleTogglePlay}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#9D4463] text-white text-xs font-medium hover:bg-[#853652] transition-colors whitespace-nowrap shrink-0"
          >
            {isPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.music.pause}</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.music.play}</span>
              </>
            )}
          </button>

          <div className="flex items-center gap-2 flex-1 min-w-0">
            <Volume2 className="w-4 h-4 text-[#7E5B65] shrink-0" aria-hidden="true" />
            <input
              type="range"
              aria-label={t.music.volume}
              min={0}
              max={100}
              step={5}
              value={volume}
              onChange={(e) => handleVolumeChange(Number(e.target.value))}
              className="w-full accent-[#9D4463]"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#F1E2E6]">
          <span className="text-[11px] text-[#7E5B65] truncate">{t.music.trackHint}</span>
          <a
            href={YOUTUBE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9D4463] hover:text-[#7B304A] whitespace-nowrap shrink-0"
          >
            <span>{t.music.openYoutube}</span>
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </a>
        </div>
      </div>

      <button
        type="button"
        onClick={handleToggleDrawer}
        aria-expanded={expanded}
        aria-controls="birthday-music-dialog"
        aria-label={t.music.buttonLabel}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#3A2229] text-white text-xs font-medium shadow-md hover:bg-[#52323B] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9D4463] focus-visible:ring-offset-2"
      >
        <Music
          className={`w-4 h-4 text-[#F2B8C6] ${isPlaying ? 'animate-pulse' : ''}`}
          aria-hidden="true"
        />
        <span className="whitespace-nowrap">{t.music.buttonLabel}</span>
      </button>
    </div>
  );
};
