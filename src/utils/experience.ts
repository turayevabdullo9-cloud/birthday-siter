export interface DateParts {
  year: number;
  month: number;
  day: number;
}

export type StoredLanguage = 'uz' | 'ar';

export function resolveInitialLanguage(raw: string | null | undefined): StoredLanguage {
  return raw === 'ar' ? 'ar' : 'uz';
}

/**
 * Builds a privacy-friendly YouTube embed URL with API control enabled
 * and explicit start time (no forced autoplay).
 */
export function buildYouTubeEmbedUrl(
  videoId: string,
  startSeconds = 0,
  origin?: string,
): string {
  const safeId = videoId.trim();
  const safeStart = Math.max(0, Math.floor(startSeconds));
  const params = new URLSearchParams({
    start: String(safeStart),
    enablejsapi: '1',
    rel: '0',
    modestbranding: '1',
    playsinline: '1',
    autoplay: '0',
  });

  if (origin && origin.startsWith('http')) {
    params.set('origin', origin);
  }

  return `https://www.youtube.com/embed/${encodeURIComponent(safeId)}?${params.toString()}`;
}

/**
 * Extracts a YouTube video ID and optional start time (in seconds)
 * from a standard youtu.be or youtube.com URL.
 */
export function parseYouTubeLink(url: string): {
  videoId: string;
  startSeconds: number;
} {
  try {
    const parsed = new URL(url);
    let videoId = '';

    if (parsed.hostname.includes('youtu.be')) {
      videoId = parsed.pathname.replace(/^\/+/, '').split('/')[0] ?? '';
    } else if (parsed.searchParams.has('v')) {
      videoId = parsed.searchParams.get('v') ?? '';
    } else if (parsed.pathname.includes('/embed/')) {
      videoId = parsed.pathname.split('/embed/')[1]?.split('/')[0] ?? '';
    }

    const rawStart = parsed.searchParams.get('t') ?? parsed.searchParams.get('start') ?? '0';
    const startSeconds = Math.max(0, Number.parseInt(rawStart, 10) || 0);

    return {videoId, startSeconds};
  } catch {
    return {videoId: '', startSeconds: 0};
  }
}

/**
 * Wrapping index helper for gallery lightbox navigation.
 */
export function getNextSlideIndex(current: number, total: number): number {
  if (total <= 0) return 0;
  return ((current % total) + total + 1) % total;
}

/**
 * Wrapping previous index helper for gallery lightbox navigation.
 */
export function getPrevSlideIndex(current: number, total: number): number {
  if (total <= 0) return 0;
  return ((current % total) + total - 1) % total;
}

/**
 * Parses an ISO date string (YYYY-MM-DD) safely without timezone shift.
 */
export function parseIsoDateParts(isoDate: string): DateParts {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) {
    throw new Error(`Invalid ISO date format: ${isoDate}`);
  }
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  };
}

/**
 * Computes completed age in years on a reference calendar date.
 */
export function calculateCompletedAge(
  birthIso: string,
  referenceDate: DateParts,
): number {
  const birth = parseIsoDateParts(birthIso);
  let age = referenceDate.year - birth.year;
  if (
    referenceDate.month < birth.month ||
    (referenceDate.month === birth.month && referenceDate.day < birth.day)
  ) {
    age -= 1;
  }
  return Math.max(0, age);
}

/**
 * Clamps a parallax pixel offset to a bounded symmetric range so media
 * never overflows its framing container.
 */
export function clampParallaxOffset(
  progress: number,
  maxShiftPx: number,
): number {
  const clamped = Math.max(-1, Math.min(1, progress));
  const boundedShift = Math.max(0, maxShiftPx);
  return Number((clamped * boundedShift).toFixed(2));
}
