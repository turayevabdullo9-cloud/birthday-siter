import * as THREE from 'three';

export interface ProceduralTextureSet {
  burgundyVelvetMap: THREE.CanvasTexture;
  burgundyVelvetBump: THREE.CanvasTexture;
  silkWeaveMap: THREE.CanvasTexture;
  silkWeaveBump: THREE.CanvasTexture;
  ivorySilkMap: THREE.CanvasTexture;
  travertineMap: THREE.CanvasTexture;
  travertineBump: THREE.CanvasTexture;
  buttercreamMap: THREE.CanvasTexture;
  buttercreamBump: THREE.CanvasTexture;
  brassSealMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  glowHaloMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D context for procedural texture.');
  }
  return [canvas, ctx];
}

// Deterministic pseudo-random helper so textures are crisp and reproducible
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function configureTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.min(8, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

function createBurgundyVelvet(anisotropy: number): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 256;
  const [cColor, ctxC] = makeCanvas(size, size);
  const [cBump, ctxB] = makeCanvas(size, size);
  const rng = seeded(104729);

  // Subtle vertical paper/velvet undertone
  const grad = ctxC.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#5a172b');
  grad.addColorStop(0.5, '#641b30');
  grad.addColorStop(1, '#4e1425');
  ctxC.fillStyle = grad;
  ctxC.fillRect(0, 0, size, size);

  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, size, size);

  // Fine matte linen/suede grain fibers
  for (let i = 0; i < 6500; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const w = 1 + rng() * 3.2;
    const h = 0.8 + rng() * 1.4;
    const dark = rng() > 0.45;
    ctxC.fillStyle = dark ? 'rgba(42, 8, 18, 0.16)' : 'rgba(138, 52, 74, 0.11)';
    ctxC.fillRect(x, y, w, h);

    const g = dark ? 110 : 148;
    ctxB.fillStyle = `rgb(${g},${g},${g})`;
    ctxB.fillRect(x, y, w, h);
  }

  return {
    map: configureTexture(cColor, true, anisotropy, 2, 2),
    bump: configureTexture(cBump, false, anisotropy, 2, 2),
  };
}

function createSilkWeave(
  anisotropy: number,
  baseHexA: string,
  baseHexB: string,
  lineDark: string,
  lineLight: string,
  withBump = true,
): {map: THREE.CanvasTexture; bump?: THREE.CanvasTexture} {
  const size = 256;
  const [cColor, ctxC] = makeCanvas(size, size);
  const grad = ctxC.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, baseHexA);
  grad.addColorStop(0.5, baseHexB);
  grad.addColorStop(1, baseHexA);
  ctxC.fillStyle = grad;
  ctxC.fillRect(0, 0, size, size);

  let cBump: HTMLCanvasElement | undefined;
  let ctxB: CanvasRenderingContext2D | undefined;
  if (withBump) {
    [cBump, ctxB] = makeCanvas(size, size);
    ctxB.fillStyle = '#808080';
    ctxB.fillRect(0, 0, size, size);
  }

  // Diagonal silk twill sheen threads
  for (let y = 0; y < size; y += 3) {
    ctxC.fillStyle = y % 6 === 0 ? lineLight : lineDark;
    ctxC.fillRect(0, y, size, 1.2);
    if (ctxB) {
      ctxB.fillStyle = y % 6 === 0 ? '#9c9c9c' : '#6e6e6e';
      ctxB.fillRect(0, y, size, 1.2);
    }
  }
  const rng = seeded(29813);
  for (let x = 0; x < size; x += 4) {
    ctxC.fillStyle = rng() > 0.5 ? lineLight : lineDark;
    ctxC.fillRect(x, 0, 1, size);
  }

  return {
    map: configureTexture(cColor, true, anisotropy, 3, 1),
    bump: cBump ? configureTexture(cBump, false, anisotropy, 3, 1) : undefined,
  };
}

function createTravertine(anisotropy: number): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 512;
  const [cColor, ctxC] = makeCanvas(size, size);
  const [cBump, ctxB] = makeCanvas(size, size);
  const rng = seeded(55109);

  ctxC.fillStyle = '#eae1d4';
  ctxC.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#888888';
  ctxB.fillRect(0, 0, size, size);

  // Horizontal sedimentary veining bands
  for (let i = 0; i < 64; i++) {
    const y = rng() * size;
    const h = 2 + rng() * 14;
    const shade = rng();
    ctxC.fillStyle =
      shade < 0.35
        ? 'rgba(198, 181, 158, 0.28)'
        : shade < 0.72
          ? 'rgba(248, 243, 235, 0.35)'
          : 'rgba(176, 157, 134, 0.16)';
    ctxC.fillRect(0, y, size, h);

    const g = Math.round(118 + shade * 28);
    ctxB.fillStyle = `rgba(${g},${g},${g},0.35)`;
    ctxB.fillRect(0, y, size, h);
  }

  // Subtle natural mineral pores
  for (let i = 0; i < 1600; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const w = 1 + rng() * 8;
    const h = 0.8 + rng() * 2;
    ctxC.fillStyle = 'rgba(146, 128, 108, 0.13)';
    ctxC.fillRect(x, y, w, h);
    ctxB.fillStyle = 'rgba(65, 65, 65, 0.25)';
    ctxB.fillRect(x, y, w, h);
  }

  return {
    map: configureTexture(cColor, true, anisotropy, 2, 2),
    bump: configureTexture(cBump, false, anisotropy, 2, 2),
  };
}

function createButtercream(anisotropy: number): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 256;
  const [cColor, ctxC] = makeCanvas(size, size);
  const [cBump, ctxB] = makeCanvas(size, size);
  const rng = seeded(88412);

  ctxC.fillStyle = '#f6efe4';
  ctxC.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, size, size);

  // Horizontal spatula-smoothed buttercream ridges
  for (let y = 0; y < size; y += 6) {
    const wave = Math.sin(y * 0.14) * 18;
    const shade = 236 + Math.round(Math.sin(y * 0.21) * 10);
    ctxC.fillStyle = `rgb(${shade}, ${shade - 8}, ${shade - 19})`;
    ctxC.fillRect(0, y, size, 4);

    const b = Math.round(128 + wave);
    ctxB.fillStyle = `rgb(${b},${b},${b})`;
    ctxB.fillRect(0, y, size, 4);
  }

  // Tiny soft vanilla-bean flecks
  for (let i = 0; i < 420; i++) {
    const x = rng() * size;
    const y = rng() * size;
    ctxC.fillStyle = 'rgba(130, 102, 74, 0.22)';
    ctxC.fillRect(x, y, 1.3, 1.3);
  }

  return {
    map: configureTexture(cColor, true, anisotropy, 2, 1),
    bump: configureTexture(cBump, false, anisotropy, 2, 1),
  };
}

function createBrassSealMap(anisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);
  const cx = size / 2;
  const cy = size / 2;

  const grad = ctx.createRadialGradient(cx * 0.78, cy * 0.72, 12, cx, cy, cx);
  grad.addColorStop(0, '#f3e1b9');
  grad.addColorStop(0.55, '#cbb082');
  grad.addColorStop(1, '#9c7f52');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Inner embossed rim
  ctx.strokeStyle = 'rgba(92, 68, 36, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.41, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 244, 214, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.37, 0, Math.PI * 2);
  ctx.stroke();

  // Elegant serif monogram "S"
  ctx.fillStyle = '#5c3c1e';
  ctx.font = 'italic 500 128px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('S', cx, cy + 6);

  return configureTexture(canvas, true, anisotropy, 1, 1);
}

function createRadialTexture(
  stops: Array<[number, string]>,
  anisotropy: number,
): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);
  const c = size / 2;
  const grad = ctx.createRadialGradient(c, c, 4, c, c, c);
  for (const [offset, color] of stops) {
    grad.addColorStop(offset, color);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(renderer: THREE.WebGLRenderer): ProceduralTextureSet {
  const anisotropy = renderer.capabilities.getMaxAnisotropy();

  const velvet = createBurgundyVelvet(anisotropy);
  const champagneSilk = createSilkWeave(
    anisotropy,
    '#d8c3a0',
    '#eadac0',
    'rgba(148, 120, 82, 0.13)',
    'rgba(255, 248, 232, 0.22)',
    true,
  );
  const ivorySilk = createSilkWeave(
    anisotropy,
    '#f2ebe0',
    '#f9f5ee',
    'rgba(196, 180, 156, 0.10)',
    'rgba(255, 255, 255, 0.25)',
    false,
  );
  const travertine = createTravertine(anisotropy);
  const buttercream = createButtercream(anisotropy);
  const brassSealMap = createBrassSealMap(anisotropy);

  const contactShadowMap = createRadialTexture(
    [
      [0, 'rgba(38, 16, 22, 0.42)'],
      [0.45, 'rgba(38, 16, 22, 0.18)'],
      [1, 'rgba(38, 16, 22, 0.0)'],
    ],
    anisotropy,
  );

  const glowHaloMap = createRadialTexture(
    [
      [0, 'rgba(255, 226, 168, 0.92)'],
      [0.32, 'rgba(255, 200, 120, 0.36)'],
      [0.7, 'rgba(255, 180, 100, 0.08)'],
      [1, 'rgba(255, 180, 100, 0.0)'],
    ],
    anisotropy,
  );

  const all: THREE.Texture[] = [
    velvet.map,
    velvet.bump,
    champagneSilk.map,
    champagneSilk.bump!,
    ivorySilk.map,
    travertine.map,
    travertine.bump,
    buttercream.map,
    buttercream.bump,
    brassSealMap,
    contactShadowMap,
    glowHaloMap,
  ];

  return {
    burgundyVelvetMap: velvet.map,
    burgundyVelvetBump: velvet.bump,
    silkWeaveMap: champagneSilk.map,
    silkWeaveBump: champagneSilk.bump!,
    ivorySilkMap: ivorySilk.map,
    travertineMap: travertine.map,
    travertineBump: travertine.bump,
    buttercreamMap: buttercream.map,
    buttercreamBump: buttercream.bump,
    brassSealMap,
    contactShadowMap,
    glowHaloMap,
    dispose: () => {
      for (const t of all) t.dispose();
    },
  };
}

/**
 * Generates a soft feathered circular/oval alpha mask so photographic plates
 * blend organically into 3D space with zero sharp sticker edges.
 */
export function createSoftOvalAlphaMask(): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);
  const c = size / 2;
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, size, size);

  const grad = ctx.createRadialGradient(c, c, size * 0.22, c, c, size * 0.49);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.72, '#f0f0f0');
  grad.addColorStop(0.92, '#404040');
  grad.addColorStop(1, '#000000');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a clean subtle architectural light-beam texture for soft diagonal sunbeams.
 */
export function createLightBeamTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const [canvas, ctx] = makeCanvas(w, h);
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, 'rgba(255, 242, 214, 0.34)');
  grad.addColorStop(0.55, 'rgba(255, 232, 194, 0.12)');
  grad.addColorStop(1, 'rgba(255, 232, 194, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Soft side feather
  ctx.globalCompositeOperation = 'destination-in';
  const sideGrad = ctx.createLinearGradient(0, 0, w, 0);
  sideGrad.addColorStop(0, 'rgba(255,255,255,0)');
  sideGrad.addColorStop(0.28, 'rgba(255,255,255,1)');
  sideGrad.addColorStop(0.72, 'rgba(255,255,255,1)');
  sideGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sideGrad;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Lazy-loads an optimized WebP editorial image (with graceful JPEG fallback)
 * into a properly color-managed Three.js texture.
 */
export function loadEditorialTexture(
  webpUrl: string,
  fallbackUrl: string,
  renderer: THREE.WebGLRenderer,
  onLoad: (texture: THREE.Texture) => void,
): void {
  const loader = new THREE.TextureLoader();
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const finalize = (tex: THREE.Texture) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    onLoad(tex);
  };

  loader.load(
    webpUrl,
    finalize,
    undefined,
    () => {
      loader.load(fallbackUrl, finalize, undefined, () => {
        // Keep graceful solid placeholder color if offline/unavailable
      });
    },
  );
}

