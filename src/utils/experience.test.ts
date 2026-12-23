import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildYouTubeEmbedUrl,
  calculateCompletedAge,
  clampParallaxOffset,
  getNextSlideIndex,
  getPrevSlideIndex,
  parseIsoDateParts,
  parseYouTubeLink,
  resolveInitialLanguage,
} from './experience';

test('resolveInitialLanguage defaults to uz and accepts ar', () => {
  assert.equal(resolveInitialLanguage(null), 'uz');
  assert.equal(resolveInitialLanguage(undefined), 'uz');
  assert.equal(resolveInitialLanguage('en'), 'uz');
  assert.equal(resolveInitialLanguage('ar'), 'ar');
  assert.equal(resolveInitialLanguage('uz'), 'uz');
});

test('parseYouTubeLink extracts ID and start time from user source link', () => {
  const parsed = parseYouTubeLink('https://youtu.be/2RQWehJD4ac?t=9');
  assert.equal(parsed.videoId, '2RQWehJD4ac');
  assert.equal(parsed.startSeconds, 9);
});

test('buildYouTubeEmbedUrl preserves video ID, start=9, and disables autoplay', () => {
  const url = buildYouTubeEmbedUrl('2RQWehJD4ac', 9, 'https://example.com');
  const parsed = new URL(url);
  assert.equal(parsed.pathname, '/embed/2RQWehJD4ac');
  assert.equal(parsed.searchParams.get('start'), '9');
  assert.equal(parsed.searchParams.get('enablejsapi'), '1');
  assert.equal(parsed.searchParams.get('autoplay'), '0');
  assert.equal(parsed.searchParams.get('origin'), 'https://example.com');
});

test('gallery slide helpers wrap cleanly in both directions', () => {
  assert.equal(getNextSlideIndex(0, 3), 1);
  assert.equal(getNextSlideIndex(2, 3), 0);
  assert.equal(getPrevSlideIndex(0, 3), 2);
  assert.equal(getPrevSlideIndex(1, 3), 0);
  assert.equal(getNextSlideIndex(0, 0), 0);
  assert.equal(getPrevSlideIndex(0, 0), 0);
});

test('parseIsoDateParts and calculateCompletedAge handle birthday boundary accurately', () => {
  assert.deepEqual(parseIsoDateParts('2009-12-25'), {
    year: 2009,
    month: 12,
    day: 25,
  });
  assert.equal(
    calculateCompletedAge('2009-12-25', {year: 2026, month: 12, day: 24}),
    16,
  );
  assert.equal(
    calculateCompletedAge('2009-12-25', {year: 2026, month: 12, day: 25}),
    17,
  );
});

test('clampParallaxOffset bounds displacement within symmetric max shift', () => {
  assert.equal(clampParallaxOffset(2, 24), 24);
  assert.equal(clampParallaxOffset(-3, 24), -24);
  assert.equal(clampParallaxOffset(0.5, 20), 10);
});
