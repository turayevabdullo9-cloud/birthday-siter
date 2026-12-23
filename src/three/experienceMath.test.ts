import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clamp01,
  computeAdaptiveQuality,
  computeGiftOpenAmount,
  computeGiftSubStages,
  evaluateRoseWishOpacities,
  evaluateSceneWeights,
  evaluateSisterWishOpacities,
  getActiveSceneId,
  getSceneJumpProgress,
  interpolateCameraState,
  interpolateEnvironmentColors,
} from './experienceMath.ts';

test('computeAdaptiveQuality throttles pixel ratio and particles on mobile and software GL', () => {
  const sw = computeAdaptiveQuality(1440, true);
  assert.equal(sw.tier, 'software');
  assert.equal(sw.pixelRatioCap, 1);
  assert.equal(sw.shadows, false);

  const mobile = computeAdaptiveQuality(390, false);
  assert.equal(mobile.tier, 'mobile');
  assert.ok(mobile.petalCount < 45);
  assert.equal(mobile.shadows, false);

  const desktop = computeAdaptiveQuality(1440, false);
  assert.equal(desktop.tier, 'desktop');
  assert.equal(desktop.shadows, true);
  assert.ok(desktop.petalCount > mobile.petalCount);
});

test('clamp01 clamps out-of-range and non-finite values', () => {
  assert.equal(clamp01(-0.5), 0);
  assert.equal(clamp01(1.4), 1);
  assert.equal(clamp01(Number.NaN), 0);
  assert.equal(clamp01(0.42), 0.42);
});

test('evaluateSceneWeights peaks cleanly at each canonical scene window', () => {
  const w0 = evaluateSceneWeights(0.0);
  assert.ok(w0.gift > 0.95 && w0.rose < 0.05 && w0.sister < 0.05 && w0.finale < 0.05);

  const w1 = evaluateSceneWeights(0.36);
  assert.ok(w1.rose > 0.95 && w1.gift < 0.05 && w1.sister < 0.05);

  const w2 = evaluateSceneWeights(0.68);
  assert.ok(w2.sister > 0.95 && w2.rose < 0.05 && w2.finale < 0.05);

  const w3 = evaluateSceneWeights(0.98);
  assert.ok(w3.finale > 0.95 && w3.sister < 0.05);
});

test('evaluateRoseWishOpacities displays Wish I alone in Scene 02', () => {
  assert.ok(evaluateRoseWishOpacities(0.36).wish1 > 0.95);
  assert.equal(evaluateRoseWishOpacities(0.36).wish2, 0);
});

test('evaluateSisterWishOpacities never overlaps Wish II and Wish III', () => {
  for (let i = 0; i <= 100; i++) {
    const p = i / 100;
    const {wish2, wish3} = evaluateSisterWishOpacities(p);
    assert.ok(
      !(wish2 > 0.01 && wish3 > 0.01),
      `Wishes overlapped at p=${p}: wish2=${wish2}, wish3=${wish3}`,
    );
  }
  assert.ok(evaluateSisterWishOpacities(0.61).wish2 > 0.95);
  assert.ok(evaluateSisterWishOpacities(0.74).wish3 > 0.95);
});

test('getActiveSceneId tracks scene jumps accurately', () => {
  assert.equal(getActiveSceneId(getSceneJumpProgress('gift')), 'gift');
  assert.equal(getActiveSceneId(getSceneJumpProgress('rose')), 'rose');
  assert.equal(getActiveSceneId(getSceneJumpProgress('sister')), 'sister');
  assert.equal(getActiveSceneId(getSceneJumpProgress('finale')), 'finale');
});

test('interpolateCameraState moves continuously, mirrors on RTL, and adjusts framing on mobile', () => {
  const start = interpolateCameraState(0.0, false, false);
  const startRtl = interpolateCameraState(0.0, false, true);
  const mid = interpolateCameraState(0.5, false, false);
  const end = interpolateCameraState(1.0, false, false);

  assert.ok(mid.position.z < start.position.z);
  assert.ok(end.position.z < mid.position.z);
  assert.ok(end.position.x > 0 && mid.position.x < 0);
  assert.equal(startRtl.position.x, -start.position.x);

  const desktop = interpolateCameraState(0.0, false);
  const mobile = interpolateCameraState(0.0, true);
  assert.ok(mobile.fov > desktop.fov);
  assert.ok(mobile.position.z > desktop.position.z);
});

test('computeGiftOpenAmount and substages untie ribbon before lifting lid', () => {
  assert.equal(computeGiftOpenAmount(0, false), 0);
  assert.equal(computeGiftOpenAmount(0, true), 1);
  assert.ok(computeGiftOpenAmount(0.18, false) > 0.99);

  const early = computeGiftSubStages(0.2);
  assert.ok(early.ribbonProgress > 0.2);
  assert.equal(early.lidProgress, 0);

  const late = computeGiftSubStages(1.0);
  assert.equal(late.ribbonProgress, 1);
  assert.equal(late.lidProgress, 1);
  assert.equal(late.lightGlow, 1);
});

test('interpolateEnvironmentColors switches theme cleanly between ivory and burgundy', () => {
  const giftEnv = interpolateEnvironmentColors(0.0);
  const roseEnv = interpolateEnvironmentColors(0.36);
  const sisterEnv = interpolateEnvironmentColors(0.68);
  const finaleEnv = interpolateEnvironmentColors(1.0);

  assert.equal(giftEnv.theme, 'light');
  assert.equal(roseEnv.theme, 'dark');
  assert.equal(sisterEnv.theme, 'light');
  assert.equal(finaleEnv.theme, 'light');
  assert.match(roseEnv.backgroundHex, /^#[0-9a-f]{6}$/);
});
