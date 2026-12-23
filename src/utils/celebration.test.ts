import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canViewPrivateDashboard,
  computeBirthdayCountdown,
  filterAndSortGifts,
  filterAndSortWishes,
  formatWishTimestamp,
  getCategoryForRole,
  isRtlLanguage,
  upsertGiftById,
  upsertWishById,
  validateGiftInput,
  validateWishInput,
  type GiftRecord,
  type WishRecord,
} from './celebration';

test('computeBirthdayCountdown calculates days before December 25 accurately', () => {
  const dec7 = new Date(2026, 11, 7, 12, 0, 0, 0);
  const result = computeBirthdayCountdown(dec7);
  assert.equal(result.isBirthdayToday, false);
  assert.equal(result.targetYear, 2026);
  assert.equal(result.ageTurning, 17);
  assert.equal(result.days, 17);
  assert.equal(result.hours, 12);
});

test('computeBirthdayCountdown detects December 25 birthday and rolls over on Dec 26', () => {
  const dec25 = new Date(2026, 11, 25, 9, 30, 0, 0);
  const onDay = computeBirthdayCountdown(dec25);
  assert.equal(onDay.isBirthdayToday, true);
  assert.equal(onDay.days, 0);

  const dec26 = new Date(2026, 11, 26, 0, 0, 0, 0);
  const afterDay = computeBirthdayCountdown(dec26);
  assert.equal(afterDay.isBirthdayToday, false);
  assert.equal(afterDay.targetYear, 2027);
  assert.equal(afterDay.ageTurning, 18);
});

test('role permissions isolate private dashboard exclusively to owner', () => {
  assert.equal(canViewPrivateDashboard('owner'), true);
  assert.equal(canViewPrivateDashboard('friend'), false);
  assert.equal(canViewPrivateDashboard('relative'), false);
  assert.equal(canViewPrivateDashboard(null), false);

  assert.equal(getCategoryForRole('friend'), 'Dugona');
  assert.equal(getCategoryForRole('relative'), 'Qarindosh');
});

test('isRtlLanguage returns true only for Arabic', () => {
  assert.equal(isRtlLanguage('ar'), true);
  assert.equal(isRtlLanguage('uz'), false);
  assert.equal(isRtlLanguage('ru'), false);
  assert.equal(isRtlLanguage('en'), false);
  assert.equal(isRtlLanguage('it'), false);
});

test('validateWishInput rejects empty or oversized inputs', () => {
  assert.equal(validateWishInput('   ', 'Tugilgan kuningiz muborak!').errorKey, 'empty_name');
  assert.equal(validateWishInput('Madina', '   ').errorKey, 'empty_message');
  assert.equal(validateWishInput('A'.repeat(81), 'Salom').errorKey, 'name_too_long');
  assert.equal(validateWishInput('Madina', 'A'.repeat(1201)).errorKey, 'message_too_long');

  const ok = validateWishInput('  Madina  ', '  Baxtli boling!  ');
  assert.equal(ok.valid, true);
  assert.equal(ok.sanitizedName, 'Madina');
  assert.equal(ok.sanitizedMessage, 'Baxtli boling!');
});

test('validateGiftInput validates sender name, gift key, and note bounds', () => {
  assert.equal(validateGiftInput('', 'rose_bouquet', 'Happy birthday!').errorKey, 'empty_name');
  assert.equal(validateGiftInput('Madina', 'fake_gift', 'Happy birthday!').errorKey, 'invalid_gift');
  assert.equal(validateGiftInput('Madina', 'rose_bouquet', '  ').errorKey, 'empty_note');
  assert.equal(validateGiftInput('Madina', 'rose_bouquet', 'x'.repeat(401)).errorKey, 'note_too_long');
  assert.equal(validateGiftInput('Madina', 'rose_bouquet', 'Pushti atirgullar!').valid, true);
});

test('filterAndSortWishes and filterAndSortGifts filter by category/search and sort newest first', () => {
  const wishes: WishRecord[] = [
    {
      id: '1',
      senderName: 'Madina',
      category: 'Dugona',
      message: 'Sevinch, tugilgan kuningiz muborak!',
      createdAt: '2026-12-07T08:00:00.000Z',
      displayDate: '25 December',
    },
    {
      id: '2',
      senderName: 'Abdulaziz',
      category: 'Qarindosh',
      message: 'Sevinch opa, sizga uzoq umr tilaymiz!',
      createdAt: '2026-12-07T10:00:00.000Z',
      displayDate: '25 December',
    },
  ];

  assert.deepEqual(filterAndSortWishes(wishes, 'all', '').map((w) => w.id), ['2', '1']);
  assert.deepEqual(filterAndSortWishes(wishes, 'Dugona', '').map((w) => w.id), ['1']);

  const gifts: GiftRecord[] = [
    {
      id: 'g1',
      senderName: 'Madina',
      category: 'Dugona',
      giftKey: 'rose_bouquet',
      note: 'Pink roses',
      createdAt: '2026-12-07T08:00:00.000Z',
      displayDate: '25 December',
    },
    {
      id: 'g2',
      senderName: 'Dilshod',
      category: 'Qarindosh',
      giftKey: 'golden_tasbih',
      note: 'Blessings',
      createdAt: '2026-12-07T11:00:00.000Z',
      displayDate: '25 December',
    },
  ];

  assert.deepEqual(filterAndSortGifts(gifts, 'all', '').map((g) => g.id), ['g2', 'g1']);
  assert.deepEqual(filterAndSortGifts(gifts, 'Qarindosh', 'dilshod').map((g) => g.id), ['g2']);
});

test('formatWishTimestamp formats Uzbek, Italian, and Arabic dates cleanly', () => {
  const uz = formatWishTimestamp('2026-12-07T14:29:00.000Z', 'uz');
  assert.match(uz, /dekabr, 2026/);
  assert.doesNotMatch(uz, /M12/);

  const it = formatWishTimestamp('2026-12-07T14:29:00.000Z', 'it');
  assert.match(it, /2026/);

  const ar = formatWishTimestamp('2026-12-07T14:29:00.000Z', 'ar');
  assert.ok(ar.length > 5);
});

test('filterAndSortWishes handles invalid timestamps deterministically', () => {
  const wishes: WishRecord[] = [
    {
      id: 'bad',
      senderName: 'Test',
      category: 'Dugona',
      message: 'Invalid date record',
      createdAt: 'not-a-date',
      displayDate: '25 December',
    },
    {
      id: 'good',
      senderName: 'Madina',
      category: 'Dugona',
      message: 'Valid date record',
      createdAt: '2026-12-07T10:00:00.000Z',
      displayDate: '25 December',
    },
  ];
  assert.deepEqual(
    filterAndSortWishes(wishes, 'all', '').map((w) => w.id),
    ['good', 'bad'],
  );
  assert.equal(formatWishTimestamp('not-a-date', 'uz'), 'not-a-date');
});

test('upsertWishById and upsertGiftById are idempotent and sort newest first', () => {
  const olderWish: WishRecord = {
    id: 'w-1',
    senderName: 'Madina',
    category: 'Dugona',
    message: 'Old',
    createdAt: '2026-12-07T08:00:00.000Z',
    displayDate: '25 December',
  };
  const newerWish: WishRecord = {
    id: 'w-2',
    senderName: 'Abdullo',
    category: 'Qarindosh',
    message: 'New',
    createdAt: '2026-12-07T12:00:00.000Z',
    displayDate: '25 December',
  };

  const w1 = upsertWishById([olderWish], newerWish);
  const w2 = upsertWishById(w1, newerWish);
  assert.deepEqual(
    w2.map((w) => w.id),
    ['w-2', 'w-1'],
  );

  const g1: GiftRecord = {
    id: 'g-1',
    senderName: 'Madina',
    category: 'Dugona',
    giftKey: 'rose_bouquet',
    note: 'Roses',
    createdAt: '2026-12-07T08:00:00.000Z',
    displayDate: '25 December',
  };
  const g2: GiftRecord = {
    id: 'g-2',
    senderName: 'Abdullo',
    category: 'Qarindosh',
    giftKey: 'duas_keepsake',
    note: 'Duas',
    createdAt: '2026-12-07T12:00:00.000Z',
    displayDate: '25 December',
  };

  const giftsOnce = upsertGiftById([g1], g2);
  const giftsTwice = upsertGiftById(giftsOnce, g2);
  assert.deepEqual(
    giftsTwice.map((g) => g.id),
    ['g-2', 'g-1'],
  );
});
