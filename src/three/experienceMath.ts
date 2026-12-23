export type SceneId = 'gift' | 'rose' | 'sister' | 'finale';
export type QualityTier = 'software' | 'mobile' | 'desktop';

export interface AdaptiveQualityProfile {
  tier: QualityTier;
  pixelRatioCap: number;
  petalCount: number;
  shadows: boolean;
  usePhysicalSheen: boolean;
}

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface SceneWeights {
  gift: number;
  rose: number;
  sister: number;
  finale: number;
}

export interface CameraKeyframeState {
  position: Vec3Tuple;
  target: Vec3Tuple;
  fov: number;
}

export interface EnvironmentState {
  background: RGB;
  backgroundHex: string;
  fog: RGB;
  fogDensity: number;
  keyColor: RGB;
  keyIntensity: number;
  hemiSky: RGB;
  hemiGround: RGB;
  hemiIntensity: number;
  rimColor: RGB;
  rimIntensity: number;
  theme: 'light' | 'dark';
}

export interface SceneAnchor {
  id: SceneId;
  progress: number;
  worldPos: Vec3Tuple;
}

// Wide spatial separation prevents neighboring film sets from bleeding through.
export const SCENE_ANCHORS: readonly SceneAnchor[] = [
  {id: 'gift', progress: 0.0, worldPos: {x: 0, y: -0.18, z: 0}},
  {id: 'rose', progress: 0.37, worldPos: {x: -14.0, y: -0.22, z: -28.0}},
  {id: 'sister', progress: 0.69, worldPos: {x: 0.0, y: -0.45, z: -56.0}},
  {id: 'finale', progress: 1.0, worldPos: {x: 14.0, y: -0.52, z: -84.0}},
] as const;

export function computeAdaptiveQuality(
  viewportWidth: number,
  isSoftwareGl: boolean,
): AdaptiveQualityProfile {
  if (isSoftwareGl) {
    return {
      tier: 'software',
      pixelRatioCap: 1,
      petalCount: 54,
      shadows: false,
      usePhysicalSheen: false,
    };
  }
  if (viewportWidth < 768) {
    return {
      tier: 'mobile',
      pixelRatioCap: 1.5,
      petalCount: 34,
      shadows: false,
      usePhysicalSheen: false,
    };
  }
  return {
    tier: 'desktop',
    pixelRatioCap: 2,
    petalCount: 88,
    shadows: true,
    usePhysicalSheen: true,
  };
}

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge0 === edge1) return x < edge0 ? 0 : 1;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function lerpVec3(a: Vec3Tuple, b: Vec3Tuple, t: number): Vec3Tuple {
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    z: lerp(a.z, b.z, t),
  };
}

export function hexToRgb(hex: string): RGB {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = Number.parseInt(full, 16);
  return {
    r: ((num >> 16) & 255) / 255,
    g: ((num >> 8) & 255) / 255,
    b: (num & 255) / 255,
  };
}

export function rgbToHex(rgb: RGB): string {
  const toByte = (v: number) =>
    Math.min(255, Math.max(0, Math.round(v * 255)))
      .toString(16)
      .padStart(2, '0');
  return `#${toByte(rgb.r)}${toByte(rgb.g)}${toByte(rgb.b)}`;
}

export function lerpRgb(a: RGB, b: RGB, t: number): RGB {
  return {
    r: lerp(a.r, b.r, t),
    g: lerp(a.g, b.g, t),
    b: lerp(a.b, b.b, t),
  };
}

function catmullRom1D(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

interface CameraStop {
  p: number;
  position: Vec3Tuple;
  target: Vec3Tuple;
  fov: number;
}

const CAMERA_STOPS: readonly CameraStop[] = [
  // Scene 01 — The Art of Giving (editorial asymmetry: gift rests opposite headline negative space)
  {
    p: 0.0,
    position: {x: -1.15, y: 2.38, z: 7.45},
    target: {x: -0.92, y: 0.78, z: 0.0},
    fov: 37,
  },
  // Scene 01b — Gentle approach as satin ribbon unties & lid hinges open
  {
    p: 0.14,
    position: {x: -0.25, y: 2.8, z: 5.95},
    target: {x: -0.22, y: 0.9, z: 0.0},
    fov: 36,
  },
  // Transition glide into deep wine floral world
  {
    p: 0.25,
    position: {x: -8.8, y: 2.15, z: -16.8},
    target: {x: -14.0, y: 1.0, z: -28.0},
    fov: 40,
  },
  // Scene 02 — The World of Roses (Message I alone in deep wine floral halo, slight editorial offset)
  {
    p: 0.35,
    position: {x: -12.6, y: 1.5, z: -18.5},
    target: {x: -14.85, y: 1.15, z: -28.0},
    fov: 37,
  },
  // Scene 02b — Gentle slow drift past foreground petals into sanctuary
  {
    p: 0.45,
    position: {x: -13.1, y: 1.65, z: -19.2},
    target: {x: -14.55, y: 1.18, z: -28.0},
    fov: 37,
  },
  // Transition out of deep wine into luminous ivory sanctuary
  {
    p: 0.54,
    position: {x: -5.2, y: 2.55, z: -41.8},
    target: {x: 0.0, y: 2.55, z: -56.0},
    fov: 40,
  },
  // Scene 03a — A Special Sister (Wish II appears over sunlit mashrabiya arch)
  {
    p: 0.62,
    position: {x: 0.48, y: 2.6, z: -43.0},
    target: {x: 0.0, y: 2.94, z: -56.0},
    fov: 39,
  },
  // Scene 03b — Subtle intimate shift for Wish III culmination
  {
    p: 0.74,
    position: {x: -0.52, y: 2.64, z: -42.4},
    target: {x: 0.0, y: 2.96, z: -56.0},
    fov: 38,
  },
  // Transition arc toward candlelit celebration diorama
  {
    p: 0.84,
    position: {x: 8.6, y: 2.38, z: -70.6},
    target: {x: 14.0, y: 1.85, z: -84.0},
    fov: 39,
  },
  // Scene 04 — The Final Celebration (real cake & burgundy roses + 3D brass tapers)
  {
    p: 0.94,
    position: {x: 14.15, y: 2.32, z: -73.4},
    target: {x: 14.0, y: 2.28, z: -84.0},
    fov: 38,
  },
  // Scene 04b — Slow majestic closing angle
  {
    p: 1.0,
    position: {x: 13.15, y: 2.36, z: -73.9},
    target: {x: 14.0, y: 2.3, z: -84.0},
    fov: 37,
  },
];

export function interpolateCameraState(
  rawProgress: number,
  isMobile = false,
  isRtl = false,
): CameraKeyframeState {
  const p = clamp01(rawProgress);
  const stops = CAMERA_STOPS;

  let seg = 0;
  for (let i = 0; i < stops.length - 1; i++) {
    if (p >= stops[i].p && p <= stops[i + 1].p) {
      seg = i;
      break;
    }
    if (p > stops[i + 1].p) seg = i;
  }

  const s0 = stops[Math.max(0, seg - 1)];
  const s1 = stops[seg];
  const s2 = stops[Math.min(stops.length - 1, seg + 1)];
  const s3 = stops[Math.min(stops.length - 1, seg + 2)];

  const span = Math.max(1e-5, s2.p - s1.p);
  const localT = clamp01((p - s1.p) / span);

  const pos: Vec3Tuple = {
    x: catmullRom1D(s0.position.x, s1.position.x, s2.position.x, s3.position.x, localT),
    y: catmullRom1D(s0.position.y, s1.position.y, s2.position.y, s3.position.y, localT),
    z: catmullRom1D(s0.position.z, s1.position.z, s2.position.z, s3.position.z, localT),
  };

  const target: Vec3Tuple = {
    x: catmullRom1D(s0.target.x, s1.target.x, s2.target.x, s3.target.x, localT),
    y: catmullRom1D(s0.target.y, s1.target.y, s2.target.y, s3.target.y, localT),
    z: catmullRom1D(s0.target.z, s1.target.z, s2.target.z, s3.target.z, localT),
  };

  let fov = lerp(s1.fov, s2.fov, smoothstep(0, 1, localT));

  // Mirror horizontal editorial offset on Scene 01 & Scene 02 when Arabic RTL is active
  if (!isMobile && isRtl) {
    if (p < 0.24) {
      const m = 1 - smoothstep(0.16, 0.24, p);
      pos.x = lerp(pos.x, -pos.x, m);
      target.x = lerp(target.x, -target.x, m);
    } else if (p < 0.54) {
      const anchorX = SCENE_ANCHORS[1].worldPos.x;
      const m = smoothstep(0.24, 0.31, p) * (1 - smoothstep(0.46, 0.54, p));
      const relPos = pos.x - anchorX;
      const relTarget = target.x - anchorX;
      pos.x = anchorX + lerp(relPos, -relPos, m);
      target.x = anchorX + lerp(relTarget, -relTarget, m);
    }
  }

  // On narrow mobile screens gently center Scene 01 & Scene 02 horizontal offset so framing stays balanced
  if (isMobile) {
    if (p < 0.24) {
      const c = 1 - smoothstep(0.14, 0.24, p);
      pos.x = lerp(pos.x, 0.12, c);
      target.x = lerp(target.x, 0.0, c);
      target.y = lerp(target.y, 0.92, c);
    } else if (p < 0.54) {
      const anchorX = SCENE_ANCHORS[1].worldPos.x;
      const c = smoothstep(0.24, 0.31, p) * (1 - smoothstep(0.46, 0.54, p));
      pos.x = lerp(pos.x, anchorX, c);
      target.x = lerp(target.x, anchorX, c);
      target.y = lerp(target.y, 1.32, c);
    }
    const dirX = pos.x - target.x;
    const dirY = pos.y - target.y;
    const dirZ = pos.z - target.z;
    pos.x = target.x + dirX * 1.18;
    pos.y = target.y + dirY * 1.15;
    pos.z = target.z + dirZ * 1.24;
    fov += 6;
  }

  return {position: pos, target, fov};
}

export function evaluateSceneWeights(rawProgress: number): SceneWeights {
  const p = clamp01(rawProgress);

  const gift = 1 - smoothstep(0.14, 0.23, p);
  const rose = smoothstep(0.23, 0.3, p) * (1 - smoothstep(0.43, 0.5, p));
  const sister = smoothstep(0.51, 0.58, p) * (1 - smoothstep(0.77, 0.84, p));
  const finale = smoothstep(0.84, 0.91, p);

  return {gift, rose, sister, finale};
}

// Scene 02 displays Wish I alone as a single monumental moment
export function evaluateRoseWishOpacities(rawProgress: number): {
  wish1: number;
  wish2: number;
} {
  const p = clamp01(rawProgress);
  const base = evaluateSceneWeights(p).rose;
  return {
    wish1: base,
    wish2: 0,
  };
}

// Scene 03 displays Wish II and Wish III as strictly non-overlapping sequential moments
export function evaluateSisterWishOpacities(rawProgress: number): {
  wish2: number;
  wish3: number;
} {
  const p = clamp01(rawProgress);
  const base = evaluateSceneWeights(p).sister;
  const w2 = smoothstep(0.51, 0.57, p) * (1 - smoothstep(0.64, 0.67, p));
  const w3 = smoothstep(0.68, 0.72, p) * (1 - smoothstep(0.77, 0.84, p));
  return {
    wish2: base * w2,
    wish3: base * w3,
  };
}

export function getActiveSceneId(rawProgress: number): SceneId {
  const w = evaluateSceneWeights(rawProgress);
  if (w.finale >= w.sister && w.finale >= w.rose && w.finale >= w.gift) return 'finale';
  if (w.sister >= w.rose && w.sister >= w.gift) return 'sister';
  if (w.rose >= w.gift) return 'rose';
  return 'gift';
}

export function computeGiftOpenAmount(
  scrollProgress: number,
  manualOpen: boolean,
): number {
  const p = clamp01(scrollProgress);
  const scrollOpen = smoothstep(0.035, 0.165, p);
  if (manualOpen) return Math.max(scrollOpen, 1);
  return scrollOpen;
}

export function computeGiftSubStages(openAmount: number): {
  ribbonProgress: number;
  lidProgress: number;
  lightGlow: number;
} {
  const a = clamp01(openAmount);
  return {
    ribbonProgress: smoothstep(0.0, 0.48, a),
    lidProgress: smoothstep(0.22, 1.0, a),
    lightGlow: smoothstep(0.28, 0.92, a),
  };
}

interface EnvStop {
  p: number;
  bg: RGB;
  fog: RGB;
  fogDensity: number;
  keyColor: RGB;
  keyIntensity: number;
  hemiSky: RGB;
  hemiGround: RGB;
  hemiIntensity: number;
  rimColor: RGB;
  rimIntensity: number;
}

// Exact Master Palette: Warm Ivory #F5F0E9, Deep Wine #29121C, Soft Beige #E9DED0, Champagne #D7C1A0
const ENV_STOPS: readonly EnvStop[] = [
  {
    p: 0.0,
    bg: hexToRgb('#F5F0E9'),
    fog: hexToRgb('#F5F0E9'),
    fogDensity: 0.028,
    keyColor: hexToRgb('#FFF6E8'),
    keyIntensity: 2.4,
    hemiSky: hexToRgb('#FFFBF4'),
    hemiGround: hexToRgb('#C8B49B'),
    hemiIntensity: 1.05,
    rimColor: hexToRgb('#EBD7B7'),
    rimIntensity: 1.0,
  },
  {
    p: 0.37,
    bg: hexToRgb('#29121C'),
    fog: hexToRgb('#29121C'),
    fogDensity: 0.032,
    keyColor: hexToRgb('#FFE1CE'),
    keyIntensity: 2.45,
    hemiSky: hexToRgb('#C98696'),
    hemiGround: hexToRgb('#1C0A12'),
    hemiIntensity: 0.72,
    rimColor: hexToRgb('#F3C89A'),
    rimIntensity: 1.55,
  },
  {
    p: 0.43,
    bg: hexToRgb('#29121C'),
    fog: hexToRgb('#29121C'),
    fogDensity: 0.032,
    keyColor: hexToRgb('#FFE1CE'),
    keyIntensity: 2.45,
    hemiSky: hexToRgb('#C98696'),
    hemiGround: hexToRgb('#1C0A12'),
    hemiIntensity: 0.72,
    rimColor: hexToRgb('#F3C89A'),
    rimIntensity: 1.55,
  },
  {
    p: 0.58,
    bg: hexToRgb('#EFE6DA'),
    fog: hexToRgb('#ECE2D4'),
    fogDensity: 0.028,
    keyColor: hexToRgb('#FFF3DE'),
    keyIntensity: 2.25,
    hemiSky: hexToRgb('#FFFBF4'),
    hemiGround: hexToRgb('#C9B496'),
    hemiIntensity: 1.02,
    rimColor: hexToRgb('#E8CE9C'),
    rimIntensity: 1.05,
  },
  {
    p: 0.77,
    bg: hexToRgb('#EFE6DA'),
    fog: hexToRgb('#ECE2D4'),
    fogDensity: 0.028,
    keyColor: hexToRgb('#FFF3DE'),
    keyIntensity: 2.25,
    hemiSky: hexToRgb('#FFFBF4'),
    hemiGround: hexToRgb('#C9B496'),
    hemiIntensity: 1.02,
    rimColor: hexToRgb('#E8CE9C'),
    rimIntensity: 1.05,
  },
  {
    p: 1.0,
    bg: hexToRgb('#E9DED0'),
    fog: hexToRgb('#E6DACB'),
    fogDensity: 0.028,
    keyColor: hexToRgb('#FFE8C4'),
    keyIntensity: 2.2,
    hemiSky: hexToRgb('#FFF4E2'),
    hemiGround: hexToRgb('#B89A78'),
    hemiIntensity: 0.94,
    rimColor: hexToRgb('#F4C993'),
    rimIntensity: 1.2,
  },
];

export function interpolateEnvironmentColors(rawProgress: number): EnvironmentState {
  const p = clamp01(rawProgress);

  let i = 0;
  for (; i < ENV_STOPS.length - 1; i++) {
    if (p <= ENV_STOPS[i + 1].p) break;
  }
  const a = ENV_STOPS[i];
  const b = ENV_STOPS[Math.min(ENV_STOPS.length - 1, i + 1)];
  const t = smoothstep(a.p, b.p, p);

  const background = lerpRgb(a.bg, b.bg, t);
  const luminance = 0.2126 * background.r + 0.7152 * background.g + 0.0722 * background.b;

  return {
    background,
    backgroundHex: rgbToHex(background),
    fog: lerpRgb(a.fog, b.fog, t),
    fogDensity: lerp(a.fogDensity, b.fogDensity, t),
    keyColor: lerpRgb(a.keyColor, b.keyColor, t),
    keyIntensity: lerp(a.keyIntensity, b.keyIntensity, t),
    hemiSky: lerpRgb(a.hemiSky, b.hemiSky, t),
    hemiGround: lerpRgb(a.hemiGround, b.hemiGround, t),
    hemiIntensity: lerp(a.hemiIntensity, b.hemiIntensity, t),
    rimColor: lerpRgb(a.rimColor, b.rimColor, t),
    rimIntensity: lerp(a.rimIntensity, b.rimIntensity, t),
    theme: luminance < 0.36 ? 'dark' : 'light',
  };
}

export function getSceneJumpProgress(sceneId: SceneId): number {
  switch (sceneId) {
    case 'gift':
      return 0.0;
    case 'rose':
      return 0.36;
    case 'sister':
      return 0.62;
    case 'finale':
      return 0.96;
  }
}
