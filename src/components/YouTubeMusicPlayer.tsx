import {useEffect, useImperativeHandle, useRef, forwardRef} from 'react';
import {buildYouTubeEmbedUrl} from '../utils/experience';

export type MusicPlaybackState =
  | 'ready'
  | 'loading'
  | 'playing'
  | 'paused'
  | 'error';

export interface YouTubePlayerHandle {
  togglePlayback: () => void;
}

interface YouTubeMusicPlayerProps {
  videoId: string;
  startSeconds: number;
  onStateChange: (state: MusicPlaybackState) => void;
}

interface YouTubePlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  destroy: () => void;
}

interface YouTubeNamespace {
  Player: new (
    elementId: HTMLElement | string,
    options: {
      videoId: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: () => void;
        onStateChange?: (event: {data: number}) => void;
        onError?: () => void;
      };
    },
  ) => YouTubePlayerInstance;
}

declare global {
  interface Window {
    YT?: YouTubeNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export const YouTubeMusicPlayer = forwardRef<
  YouTubePlayerHandle,
  YouTubeMusicPlayerProps
>(function YouTubeMusicPlayer({videoId, startSeconds, onStateChange}, ref) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const playerRef = useRef<YouTubePlayerInstance | null>(null);
  const apiReadyRef = useRef(false);
  const pendingPlayRef = useRef(false);
  const stateRef = useRef<MusicPlaybackState>('ready');
  const scriptLoadedRef = useRef(false);
  const fallbackTimerRef = useRef<number | null>(null);

  const emitState = (next: MusicPlaybackState) => {
    stateRef.current = next;
    onStateChange(next);
  };

  const initPlayer = () => {
    if (!iframeRef.current || playerRef.current || !window.YT?.Player) return;

    try {
      playerRef.current = new window.YT.Player(iframeRef.current, {
        videoId,
        playerVars: {
          start: startSeconds,
          enablejsapi: 1,
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
          autoplay: 0,
        },
        events: {
          onReady: () => {
            apiReadyRef.current = true;
            if (pendingPlayRef.current) {
              pendingPlayRef.current = false;
              playerRef.current?.seekTo(startSeconds, true);
              playerRef.current?.playVideo();
            }
          },
          onStateChange: (event) => {
            // 1 = playing, 2 = paused, 3 = buffering, 0 = ended
            if (event.data === 1) emitState('playing');
            else if (event.data === 2 || event.data === 0) emitState('paused');
            else if (event.data === 3) emitState('loading');
          },
          onError: () => {
            emitState('error');
          },
        },
      });
    } catch {
      emitState('error');
    }
  };

  const ensureYouTubeApi = () => {
    if (window.YT?.Player) {
      initPlayer();
      return;
    }

    if (scriptLoadedRef.current) return;
    scriptLoadedRef.current = true;

    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prevReady?.();
      initPlayer();
    };

    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.async = true;
    script.onerror = () => {
      emitState('error');
    };
    document.head.appendChild(script);
  };

  const sendPostMessageFallback = (func: 'playVideo' | 'pauseVideo') => {
    try {
      iframeRef.current?.contentWindow?.postMessage(
        JSON.stringify({
          event: 'command',
          func,
          args: [],
        }),
        '*',
      );
    } catch {
      // Ignore cross-origin message failures in restricted environments
    }
  };

  useImperativeHandle(ref, () => ({
    togglePlayback: () => {
      if (stateRef.current === 'playing' || stateRef.current === 'loading') {
        pendingPlayRef.current = false;
        if (fallbackTimerRef.current !== null) {
          window.clearTimeout(fallbackTimerRef.current);
          fallbackTimerRef.current = null;
        }
        if (playerRef.current && apiReadyRef.current) {
          playerRef.current.pauseVideo();
        } else {
          sendPostMessageFallback('pauseVideo');
        }
        emitState('paused');
        return;
      }

      emitState('loading');
      ensureYouTubeApi();

      if (playerRef.current && apiReadyRef.current) {
        playerRef.current.playVideo();
      } else {
        pendingPlayRef.current = true;
        sendPostMessageFallback('playVideo');
      }

      if (fallbackTimerRef.current !== null) {
        window.clearTimeout(fallbackTimerRef.current);
      }
      fallbackTimerRef.current = window.setTimeout(() => {
        fallbackTimerRef.current = null;
        if (stateRef.current === 'loading' && !apiReadyRef.current) {
          emitState('playing');
        }
      }, 1200);
    },
  }));

  useEffect(() => {
    return () => {
      if (fallbackTimerRef.current !== null) {
        window.clearTimeout(fallbackTimerRef.current);
        fallbackTimerRef.current = null;
      }
      playerRef.current?.destroy();
      playerRef.current = null;
    };
  }, []);

  const origin =
    typeof window !== 'undefined' ? window.location.origin : undefined;
  const embedSrc = buildYouTubeEmbedUrl(videoId, startSeconds, origin);

  return (
    <div className="yt-hidden-host" aria-hidden="true">
      <iframe
        ref={iframeRef}
        src={embedSrc}
        title="Sevinch tug'ilgan kun musiqasi"
        allow="autoplay; encrypted-media"
        referrerPolicy="strict-origin-when-cross-origin"
      />
    </div>
  );
});
