import {useState} from 'react';
import type {MediaAsset} from '../i18n/translations';

interface SafeImageProps {
  media: MediaAsset;
  alt: string;
  priority?: boolean;
  className?: string;
  onReady?: () => void;
}

/**
 * Optimized responsive picture component with:
 * - WebP primary source + JPEG fallback
 * - Explicit width & height to prevent layout shifts (CLS = 0)
 * - Skeleton shimmer placeholder
 * - Smooth blur-up transition when decoded
 * - Styled fallback surface on error
 */
export function SafeImage({
  media,
  alt,
  priority = false,
  className = '',
  onReady,
}: SafeImageProps) {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>(
    'loading',
  );

  const handleLoad = () => {
    setStatus('loaded');
    onReady?.();
  };

  const handleError = () => {
    setStatus('error');
    onReady?.();
  };

  return (
    <div
      className={`safe-image-frame is-${status} ${className}`.trim()}
      data-image-state={status}
    >
      {status === 'loading' && (
        <div className="safe-image-frame__skeleton" aria-hidden="true" />
      )}

      {status === 'error' ? (
        <div className="safe-image-frame__fallback" role="img" aria-label={alt}>
          <span>{alt}</span>
        </div>
      ) : (
        <picture>
          <source srcSet={media.webp} type="image/webp" />
          <img
            src={media.fallback}
            alt={alt}
            width={media.width}
            height={media.height}
            loading={priority ? 'eager' : 'lazy'}
            decoding={priority ? 'sync' : 'async'}
            fetchPriority={priority ? 'high' : 'auto'}
            referrerPolicy="no-referrer"
            onLoad={handleLoad}
            onError={handleError}
          />
        </picture>
      )}
    </div>
  );
}
