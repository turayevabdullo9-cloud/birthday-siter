export type Language = 'uz' | 'ru' | 'en' | 'it' | 'ar';

export type UserRole = 'friend' | 'relative' | 'owner';

export type WishCategory = 'Dugona' | 'Qarindosh';

export type GiftKey = 'rose_bouquet' | 'silk_hijab' | 'golden_tasbih' | 'duas_keepsake';

export const GIFT_KEYS: GiftKey[] = [
  'rose_bouquet',
  'silk_hijab',
  'golden_tasbih',
  'duas_keepsake',
];

export interface WishRecord {
  id: string;
  senderName: string;
  category: WishCategory;
  message: string;
  createdAt: string;
  displayDate: string;
  source?: 'server' | 'firestore';
}

export interface GiftRecord {
  id: string;
  senderName: string;
  category: WishCategory;
  giftKey: GiftKey;
  note: string;
  createdAt: string;
  displayDate: string;
  source?: 'server' | 'firestore';
}

export interface CountdownState {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isBirthdayToday: boolean;
  targetYear: number;
  ageTurning: number;
}

export const SEVINCH_BIRTH_YEAR = 2009;
export const SEVINCH_BIRTH_MONTH = 11; // December (0-indexed)
export const SEVINCH_BIRTH_DAY = 25;

export function isRtlLanguage(lang: Language): boolean {
  return lang === 'ar';
}

export function computeBirthdayCountdown(now: Date = new Date()): CountdownState {
  const year = now.getFullYear();
  const month = now.getMonth();
  const day = now.getDate();

  const isBirthdayToday = month === SEVINCH_BIRTH_MONTH && day === SEVINCH_BIRTH_DAY;

  let targetYear = year;
  if (month > SEVINCH_BIRTH_MONTH || (month === SEVINCH_BIRTH_MONTH && day > SEVINCH_BIRTH_DAY)) {
    targetYear = year + 1;
  }

  const targetDate = new Date(targetYear, SEVINCH_BIRTH_MONTH, SEVINCH_BIRTH_DAY, 0, 0, 0, 0);
  const diffMs = Math.max(0, targetDate.getTime() - now.getTime());

  const totalSeconds = Math.floor(diffMs / 1000);
  const days = isBirthdayToday ? 0 : Math.floor(totalSeconds / 86400);
  const hours = isBirthdayToday ? 0 : Math.floor((totalSeconds % 86400) / 3600);
  const minutes = isBirthdayToday ? 0 : Math.floor((totalSeconds % 3600) / 60);
  const seconds = isBirthdayToday ? 0 : totalSeconds % 60;

  return {
    days,
    hours,
    minutes,
    seconds,
    isBirthdayToday,
    targetYear,
    ageTurning: targetYear - SEVINCH_BIRTH_YEAR,
  };
}

export function canViewPrivateDashboard(role: UserRole | null | undefined): boolean {
  return role === 'owner';
}

export function getCategoryForRole(role: UserRole): WishCategory {
  return role === 'relative' ? 'Qarindosh' : 'Dugona';
}

export interface WishValidationResult {
  valid: boolean;
  errorKey?: 'empty_name' | 'name_too_long' | 'empty_message' | 'message_too_long';
  sanitizedName: string;
  sanitizedMessage: string;
}

export function validateWishInput(senderName: string, message: string): WishValidationResult {
  const sanitizedName = senderName.trim();
  const sanitizedMessage = message.trim();

  if (!sanitizedName) {
    return { valid: false, errorKey: 'empty_name', sanitizedName, sanitizedMessage };
  }
  if (sanitizedName.length > 80) {
    return { valid: false, errorKey: 'name_too_long', sanitizedName, sanitizedMessage };
  }
  if (!sanitizedMessage) {
    return { valid: false, errorKey: 'empty_message', sanitizedName, sanitizedMessage };
  }
  if (sanitizedMessage.length > 1200) {
    return { valid: false, errorKey: 'message_too_long', sanitizedName, sanitizedMessage };
  }

  return { valid: true, sanitizedName, sanitizedMessage };
}

export interface GiftValidationResult {
  valid: boolean;
  errorKey?: 'empty_name' | 'name_too_long' | 'empty_note' | 'note_too_long' | 'invalid_gift';
  sanitizedName: string;
  sanitizedNote: string;
}

export function validateGiftInput(
  senderName: string,
  giftKey: string,
  note: string,
): GiftValidationResult {
  const sanitizedName = senderName.trim();
  const sanitizedNote = note.trim();

  if (!sanitizedName) {
    return { valid: false, errorKey: 'empty_name', sanitizedName, sanitizedNote };
  }
  if (sanitizedName.length > 80) {
    return { valid: false, errorKey: 'name_too_long', sanitizedName, sanitizedNote };
  }
  if (!GIFT_KEYS.includes(giftKey as GiftKey)) {
    return { valid: false, errorKey: 'invalid_gift', sanitizedName, sanitizedNote };
  }
  if (!sanitizedNote) {
    return { valid: false, errorKey: 'empty_note', sanitizedName, sanitizedNote };
  }
  if (sanitizedNote.length > 400) {
    return { valid: false, errorKey: 'note_too_long', sanitizedName, sanitizedNote };
  }

  return { valid: true, sanitizedName, sanitizedNote };
}

function toTimestampMs(isoDate: string): number {
  const ms = new Date(isoDate).getTime();
  return Number.isFinite(ms) ? ms : 0;
}

export function filterAndSortWishes(
  wishes: WishRecord[],
  filter: 'all' | WishCategory,
  searchQuery: string,
): WishRecord[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  return wishes
    .filter((wish) => {
      if (filter !== 'all' && wish.category !== filter) {
        return false;
      }
      if (!normalizedQuery) {
        return true;
      }
      return (
        wish.senderName.toLowerCase().includes(normalizedQuery) ||
        wish.message.toLowerCase().includes(normalizedQuery)
      );
    })
    .slice()
    .sort((a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt));
}

export function filterAndSortGifts(
  gifts: GiftRecord[],
  filter: 'all' | WishCategory,
  searchQuery: string,
): GiftRecord[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  return gifts
    .filter((gift) => {
      if (filter !== 'all' && gift.category !== filter) {
        return false;
      }
      if (!normalizedQuery) {
        return true;
      }
      return (
        gift.senderName.toLowerCase().includes(normalizedQuery) ||
        gift.note.toLowerCase().includes(normalizedQuery)
      );
    })
    .slice()
    .sort((a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt));
}

export function upsertWishById(existing: WishRecord[], incoming: WishRecord): WishRecord[] {
  if (!incoming || !incoming.id) return existing;
  const idx = existing.findIndex((item) => item.id === incoming.id);
  if (idx >= 0) {
    const updated = existing.slice();
    updated[idx] = incoming;
    return updated.sort((a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt));
  }
  return [incoming, ...existing].sort(
    (a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt),
  );
}

export function upsertGiftById(existing: GiftRecord[], incoming: GiftRecord): GiftRecord[] {
  if (!incoming || !incoming.id) return existing;
  const idx = existing.findIndex((item) => item.id === incoming.id);
  if (idx >= 0) {
    const updated = existing.slice();
    updated[idx] = incoming;
    return updated.sort((a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt));
  }
  return [incoming, ...existing].sort(
    (a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt),
  );
}

const UZ_MONTHS = [
  'yanvar',
  'fevral',
  'mart',
  'aprel',
  'may',
  'iyun',
  'iyul',
  'avgust',
  'sentabr',
  'oktabr',
  'noyabr',
  'dekabr',
];

export function formatWishTimestamp(isoDate: string, lang: Language): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  if (lang === 'uz') {
    const day = parsed.getDate();
    const monthName = UZ_MONTHS[parsed.getMonth()] ?? '';
    const year = parsed.getFullYear();
    const hh = String(parsed.getHours()).padStart(2, '0');
    const mm = String(parsed.getMinutes()).padStart(2, '0');
    return `${day}-${monthName}, ${year} · ${hh}:${mm}`;
  }
  const localeMap: Record<Exclude<Language, 'uz'>, string> = {
    ru: 'ru-RU',
    en: 'en-US',
    it: 'it-IT',
    ar: 'ar-SA',
  };
  return new Intl.DateTimeFormat(localeMap[lang], {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(parsed);
}
