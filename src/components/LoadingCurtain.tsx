import {useEffect, useState} from 'react';
import type {LocalizedContent} from '../i18n/translations';
import {GeometricStar} from './IslamicOrnaments';

interface LoadingCurtainProps {
  ready: boolean;
  progress: number;
  copy: LocalizedContent['loader'];
}

/**
 * Luxury minimal silk loading curtain reflecting real 3D scene initialization progress.
 */
export function LoadingCurtain({ready, progress, copy}: LoadingCurtainProps) {
  const [unmounted, setUnmounted] = useState(false);

  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => {
      setUnmounted(true);
    }, 780);
    return () => window.clearTimeout(timer);
  }, [ready]);

  if (unmounted) return null;

  const clamped = Math.min(1, Math.max(0.08, progress));

  return (
    <div
      className={`loading-curtain${ready ? ' is-ready' : ''}`}
      aria-hidden={ready}
      role="status"
      aria-live="polite"
    >
      <div className="loading-curtain__inner">
        <GeometricStar className="loading-curtain__star" size={34} />
        <span className="loading-curtain__title">{copy.title}</span>
        <span className="loading-curtain__subtitle">{copy.subtitle}</span>
        <div className="loading-curtain__track" aria-hidden="true">
          <span
            className="loading-curtain__fill"
            style={{transform: `scaleX(${clamped})`}}
          />
        </div>
      </div>
    </div>
  );
}
