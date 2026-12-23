import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {MEDIA_ASSETS} from '../i18n/translations';
import {
  SCENE_ANCHORS,
  clamp01,
  computeAdaptiveQuality,
  computeGiftOpenAmount,
  computeGiftSubStages,
  interpolateCameraState,
  interpolateEnvironmentColors,
  type AdaptiveQualityProfile,
} from './experienceMath';
import {
  createCelebrationCakeRig,
  createFloatingPetalsRig,
  createGiftBoxRig,
  createIslamicSanctuaryRig,
  createRoseWorldRig,
  type CelebrationCakeRig,
  type FloatingPetalsRig,
  type GiftBoxRig,
  type IslamicSanctuaryRig,
  type RoseWorldRig,
} from './models';
import {
  createLightBeamTexture,
  createProceduralTextures,
  createSoftOvalAlphaMask,
  loadEditorialTexture,
  type ProceduralTextureSet,
} from './textures';

export interface CinemaSceneOptions {
  container: HTMLElement;
  reducedMotion: boolean;
  isRtl?: boolean;
  onReady?: () => void;
  onProgress?: (fraction: number) => void;
  onThemeChange?: (theme: 'light' | 'dark') => void;
  onGiftClick?: () => void;
  onContextLost?: () => void;
}

const SOFTWARE_GL_REGEX = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i;

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl =
      (probeCanvas.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (probeCanvas.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) return false;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = ext
      ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '')
      : String(gl.getParameter(gl.RENDERER) || '');
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    return SOFTWARE_GL_REGEX.test(renderer);
  } catch {
    return false;
  }
}

export function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return false;
    const ext = gl.getExtension('WEBGL_lose_context');
    if (ext) ext.loseContext();
    return true;
  } catch {
    return false;
  }
}

// Reusable module-scope scratch objects (zero GC churn inside render loop)
const _dummy = new THREE.Object3D();
const _targetLook = new THREE.Vector3();
const _colorBg = new THREE.Color();
const _colorFog = new THREE.Color();
const _colorKey = new THREE.Color();
const _colorHemiSky = new THREE.Color();
const _colorHemiGround = new THREE.Color();
const _colorRim = new THREE.Color();
const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();

export class CinemaScene {
  private readonly container: HTMLElement;
  private readonly reducedMotion: boolean;
  private readonly onContextLost?: () => void;
  private readonly onThemeChange?: (theme: 'light' | 'dark') => void;
  private readonly onGiftClick?: () => void;
  private readonly isSoftwareGl: boolean;
  private readonly quality: AdaptiveQualityProfile;
  private lastTheme: 'light' | 'dark' = 'light';
  private isRtl = false;

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly fog: THREE.FogExp2;
  private readonly pmremGenerator: THREE.PMREMGenerator;
  private readonly envRT: THREE.WebGLRenderTarget;
  private readonly textures: ProceduralTextureSet;
  private readonly extraTextures: THREE.Texture[] = [];

  private readonly keyLight: THREE.DirectionalLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly rimLight: THREE.DirectionalLight;

  private readonly giftRig: GiftBoxRig;
  private readonly roseRig: RoseWorldRig;
  private readonly sanctuaryRig: IslamicSanctuaryRig;
  private readonly cakeRig: CelebrationCakeRig;
  private readonly petalsRig: FloatingPetalsRig;

  private rosePhotoReady = false;
  private courtyardPhotoReady = false;
  private cakePhotoReady = false;
  private rosePhotoFade = 0;
  private courtyardPhotoFade = 0;
  private cakePhotoFade = 0;

  private targetProgress = 0;
  private smoothProgress = 0;
  private manualGiftOpen = false;
  private smoothGiftOpen = 0;
  private pointerX = 0;
  private pointerY = 0;
  private smoothPointerX = 0;
  private smoothPointerY = 0;

  private disposed = false;
  private pageHidden = false;
  private rafId = 0;
  private timeoutId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private isMobile = false;
  private resizeObserver: ResizeObserver;

  private readonly handlePointerMove: (e: PointerEvent) => void;
  private readonly handlePointerClick: (e: MouseEvent) => void;
  private readonly handleResize: () => void;
  private readonly handleVisibilityChange: () => void;
  private readonly handleContextLostEvent: (e: Event) => void;
  private readonly handleContextRestoredEvent: () => void;

  constructor(options: CinemaSceneOptions) {
    this.container = options.container;
    this.reducedMotion = options.reducedMotion;
    this.isRtl = Boolean(options.isRtl);
    this.onContextLost = options.onContextLost;
    this.onThemeChange = options.onThemeChange;
    this.onGiftClick = options.onGiftClick;
    this.isSoftwareGl = detectSoftwareWebGL();
    options.onProgress?.(0.18);

    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.isMobile = width < 768;
    this.quality = computeAdaptiveQuality(width, this.isSoftwareGl);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    this.renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, this.quality.pixelRatioCap),
    );
    this.renderer.setSize(width, height);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.shadowMap.enabled = this.quality.shadows;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.container.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.setAttribute('aria-hidden', 'true');

    this.scene = new THREE.Scene();
    const initialEnv = interpolateEnvironmentColors(0);
    _colorBg.setRGB(
      initialEnv.background.r,
      initialEnv.background.g,
      initialEnv.background.b,
      THREE.SRGBColorSpace,
    );
    this.scene.background = _colorBg.clone();

    _colorFog.setRGB(
      initialEnv.fog.r,
      initialEnv.fog.g,
      initialEnv.fog.b,
      THREE.SRGBColorSpace,
    );
    this.fog = new THREE.FogExp2(_colorFog.getHex(), initialEnv.fogDensity);
    this.scene.fog = this.fog;

    // Studio IBL environment map for authentic brass, silk & velvet highlights
    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRT = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.74;
    options.onProgress?.(0.36);

    const initCam = interpolateCameraState(0, this.isMobile, this.isRtl);
    this.camera = new THREE.PerspectiveCamera(initCam.fov, width / height, 0.12, 130);
    this.camera.position.set(initCam.position.x, initCam.position.y, initCam.position.z);
    this.camera.lookAt(initCam.target.x, initCam.target.y, initCam.target.z);

    // 3-point editorial lighting rig
    this.hemiLight = new THREE.HemisphereLight(0xfffbf4, 0xc8b49b, initialEnv.hemiIntensity);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff6e8, initialEnv.keyIntensity);
    this.keyLight.position.set(7.5, 11.5, 9.0);
    if (this.quality.shadows) {
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.set(1024, 1024);
      this.keyLight.shadow.camera.near = 1;
      this.keyLight.shadow.camera.far = 36;
      const d = 10;
      this.keyLight.shadow.camera.left = -d;
      this.keyLight.shadow.camera.right = d;
      this.keyLight.shadow.camera.top = d;
      this.keyLight.shadow.camera.bottom = -d;
      this.keyLight.shadow.bias = -0.0005;
    }
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0xebd7b7, initialEnv.rimIntensity);
    this.rimLight.position.set(-7.0, 5.2, -9.5);
    this.scene.add(this.rimLight);

    // Build procedural PBR textures + feathered portrait mask + sunbeam texture
    this.textures = createProceduralTextures(this.renderer);
    const ovalMask = createSoftOvalAlphaMask();
    const sunbeamTex = createLightBeamTexture();
    this.extraTextures.push(ovalMask, sunbeamTex);
    options.onProgress?.(0.58);

    // Scene 01 — The Art of Giving
    this.giftRig = createGiftBoxRig(
      this.textures,
      sunbeamTex,
      this.quality.shadows,
      this.quality.usePhysicalSheen,
    );
    this.giftRig.group.scale.setScalar(0.84);
    this.giftRig.group.position.set(
      SCENE_ANCHORS[0].worldPos.x,
      SCENE_ANCHORS[0].worldPos.y,
      SCENE_ANCHORS[0].worldPos.z,
    );
    this.scene.add(this.giftRig.group);

    // Scene 02 — The World of Roses (hybrid photographic diorama)
    this.roseRig = createRoseWorldRig(this.textures, ovalMask);
    this.roseRig.group.position.set(
      SCENE_ANCHORS[1].worldPos.x,
      SCENE_ANCHORS[1].worldPos.y,
      SCENE_ANCHORS[1].worldPos.z,
    );
    this.scene.add(this.roseRig.group);
    options.onProgress?.(0.76);

    // Scene 03 — Modest Islamic Sanctuary (arch + sunlit mashrabiya photograph + waving silk)
    this.sanctuaryRig = createIslamicSanctuaryRig(
      this.textures,
      this.quality.shadows,
      this.quality.usePhysicalSheen,
    );
    this.sanctuaryRig.group.position.set(
      SCENE_ANCHORS[2].worldPos.x,
      SCENE_ANCHORS[2].worldPos.y,
      SCENE_ANCHORS[2].worldPos.z,
    );
    this.scene.add(this.sanctuaryRig.group);

    // Scene 04 — The Final Celebration (real cake & burgundy roses diorama + glowing 3D tapers)
    this.cakeRig = createCelebrationCakeRig(this.textures, this.quality.shadows);
    this.cakeRig.group.position.set(
      SCENE_ANCHORS[3].worldPos.x,
      SCENE_ANCHORS[3].worldPos.y,
      SCENE_ANCHORS[3].worldPos.z,
    );
    this.scene.add(this.cakeRig.group);

    // Adaptive instanced 3D rose petals
    this.petalsRig = createFloatingPetalsRig(this.quality.petalCount);
    this.scene.add(this.petalsRig.mesh);

    options.onProgress?.(0.92);

    // Event listeners
    this.handlePointerMove = (e: PointerEvent) => {
      if (this.reducedMotion || this.isMobile) return;
      this.pointerX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      this.pointerY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };
    window.addEventListener('pointermove', this.handlePointerMove, {passive: true});

    // Direct raycast click/tap on the 3D burgundy gift box (Scene 01)
    this.handlePointerClick = (e: MouseEvent) => {
      if (this.disposed || this.smoothProgress > 0.22 || !this.onGiftClick) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('button, a, nav, aside, header, [role="dialog"]')) return;
      const rect = this.renderer.domElement.getBoundingClientRect();
      _ndc.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      _ndc.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
      _raycaster.setFromCamera(_ndc, this.camera);
      const hits = _raycaster.intersectObject(this.giftRig.boxBody, true);
      if (hits.length > 0) {
        this.onGiftClick();
      }
    };
    window.addEventListener('click', this.handlePointerClick);

    this.handleResize = () => {
      if (this.disposed) return;
      const w = Math.max(1, this.container.clientWidth || window.innerWidth);
      const h = Math.max(1, this.container.clientHeight || window.innerHeight);
      this.isMobile = w < 768;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };
    this.resizeObserver = new ResizeObserver(this.handleResize);
    this.resizeObserver.observe(this.container);
    window.addEventListener('resize', this.handleResize, {passive: true});

    // Pause loop cleanly when browser tab is hidden (battery & GPU friendly)
    this.handleVisibilityChange = () => {
      this.pageHidden = document.hidden;
      if (!this.pageHidden && !this.disposed) {
        this.lastTime = performance.now();
        this.scheduleNextTick();
      } else {
        window.cancelAnimationFrame(this.rafId);
        window.clearTimeout(this.timeoutId);
      }
    };
    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    this.handleContextLostEvent = (e: Event) => {
      e.preventDefault();
      this.onContextLost?.();
    };
    this.handleContextRestoredEvent = () => {
      if (!this.disposed) {
        this.applyState(this.elapsed, 0.016);
        this.renderer.render(this.scene, this.camera);
      }
    };
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLostEvent);
    this.renderer.domElement.addEventListener(
      'webglcontextrestored',
      this.handleContextRestoredEvent,
    );

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // First frame renders immediately so loading curtain lifts fast
    this.applyState(0, 0.016);
    this.renderer.render(this.scene, this.camera);
    options.onProgress?.(1.0);
    options.onReady?.();

    // Progressively lazy-load high-res editorial photographs for Scenes 02, 03, 04
    this.loadSecondaryDioramaTextures();

    this.lastTime = performance.now();
    this.scheduleNextTick();
  }

  private loadSecondaryDioramaTextures(): void {
    loadEditorialTexture(
      MEDIA_ASSETS.revealRoses.webp,
      MEDIA_ASSETS.revealRoses.fallback,
      this.renderer,
      (tex) => {
        if (this.disposed) {
          tex.dispose();
          return;
        }
        this.extraTextures.push(tex);
        this.roseRig.photoMaterial.color.setHex(0xffffff);
        this.roseRig.photoMaterial.map = tex;
        this.roseRig.photoMaterial.needsUpdate = true;
        this.rosePhotoReady = true;
      },
    );

    loadEditorialTexture(
      MEDIA_ASSETS.galleryArchShadows.webp,
      MEDIA_ASSETS.galleryArchShadows.fallback,
      this.renderer,
      (tex) => {
        if (this.disposed) {
          tex.dispose();
          return;
        }
        this.extraTextures.push(tex);
        this.sanctuaryRig.courtyardMaterial.color.setHex(0xffffff);
        this.sanctuaryRig.courtyardMaterial.map = tex;
        this.sanctuaryRig.courtyardMaterial.needsUpdate = true;
        this.courtyardPhotoReady = true;
      },
    );

    loadEditorialTexture(
      MEDIA_ASSETS.finaleCake.webp,
      MEDIA_ASSETS.finaleCake.fallback,
      this.renderer,
      (tex) => {
        if (this.disposed) {
          tex.dispose();
          return;
        }
        this.extraTextures.push(tex);
        this.cakeRig.photoMaterial.color.setHex(0xffffff);
        this.cakeRig.photoMaterial.map = tex;
        this.cakeRig.photoMaterial.needsUpdate = true;
        this.cakePhotoReady = true;
      },
    );
  }

  public setTargetProgress(progress: number): void {
    this.targetProgress = clamp01(progress);
  }

  public setManualGiftOpen(open: boolean): void {
    this.manualGiftOpen = open;
  }

  public setRtl(isRtl: boolean): void {
    if (this.isRtl === isRtl) return;
    this.isRtl = isRtl;
  }

  public snapToProgress(progress: number): void {
    const p = clamp01(progress);
    this.targetProgress = p;
    this.smoothProgress = p;
    this.smoothGiftOpen = computeGiftOpenAmount(p, this.manualGiftOpen);
    this.applyState(this.elapsed, 0.016);
    this.renderer.render(this.scene, this.camera);
  }

  private scheduleNextTick(): void {
    if (this.disposed || this.pageHidden) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => {
        if (!this.disposed && !this.pageHidden) this.tick();
      });
    } else {
      this.rafId = window.requestAnimationFrame(() => this.tick());
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed || this.pageHidden) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync
          ? gl.clientWaitSync(sync, 0, 0)
          : gl.ALREADY_SIGNALED;
        if (status === gl.ALREADY_SIGNALED || status === gl.CONDITION_SATISFIED) {
          if (sync) gl.deleteSync(sync);
          this.timeoutId = window.setTimeout(cb, 80);
        } else if (status === gl.TIMEOUT_EXPIRED) {
          this.timeoutId = window.setTimeout(poll, 16);
        } else {
          if (sync) gl.deleteSync(sync);
          this.timeoutId = window.setTimeout(cb, 80);
        }
      };
      this.timeoutId = window.setTimeout(poll, 8);
    } else {
      this.timeoutId = window.setTimeout(cb, 80);
    }
  }

  private tick(): void {
    if (this.disposed || this.pageHidden) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    if (!this.reducedMotion) {
      this.elapsed += dt;
    }

    const dampLambda = this.reducedMotion ? 18 : 8.8;
    this.smoothProgress = THREE.MathUtils.damp(
      this.smoothProgress,
      this.targetProgress,
      dampLambda,
      dt,
    );
    const goalOpen = computeGiftOpenAmount(this.smoothProgress, this.manualGiftOpen);
    this.smoothGiftOpen = THREE.MathUtils.damp(this.smoothGiftOpen, goalOpen, 5.2, dt);

    this.smoothPointerX = THREE.MathUtils.damp(this.smoothPointerX, this.pointerX, 3.2, dt);
    this.smoothPointerY = THREE.MathUtils.damp(this.smoothPointerY, this.pointerY, 3.2, dt);

    this.applyState(this.elapsed, dt);
    this.renderer.render(this.scene, this.camera);
    this.scheduleNextTick();
  }

  private applyState(t: number, dt: number): void {
    const p = this.smoothProgress;

    // 1. Curved camera rail + subtle desktop cursor breathing
    const camState = interpolateCameraState(p, this.isMobile, this.isRtl);
    const swayAmt = this.reducedMotion ? 0 : 1;
    const camX =
      camState.position.x +
      this.smoothPointerX * 0.22 * swayAmt +
      Math.sin(t * 0.3) * 0.06 * swayAmt;
    const camY =
      camState.position.y -
      this.smoothPointerY * 0.12 * swayAmt +
      Math.cos(t * 0.26) * 0.05 * swayAmt;

    this.camera.position.set(camX, camY, camState.position.z);
    if (Math.abs(this.camera.fov - camState.fov) > 0.05) {
      this.camera.fov = camState.fov;
      this.camera.updateProjectionMatrix();
    }
    _targetLook.set(camState.target.x, camState.target.y, camState.target.z);
    this.camera.lookAt(_targetLook);

    // 2. Environment, fog & 3-point lighting transitions
    const env = interpolateEnvironmentColors(p);
    if (env.theme !== this.lastTheme) {
      this.lastTheme = env.theme;
      this.onThemeChange?.(env.theme);
    }

    // Distance-gate scene sets so neighboring dioramas never bleed through
    this.giftRig.group.visible = p < 0.28;
    this.roseRig.group.visible = p > 0.14 && p < 0.61;
    this.sanctuaryRig.group.visible = p > 0.48 && p < 0.88;
    this.cakeRig.group.visible = p > 0.72;

    _colorBg.setRGB(
      env.background.r,
      env.background.g,
      env.background.b,
      THREE.SRGBColorSpace,
    );
    (this.scene.background as THREE.Color).copy(_colorBg);

    _colorFog.setRGB(env.fog.r, env.fog.g, env.fog.b, THREE.SRGBColorSpace);
    this.fog.color.copy(_colorFog);
    this.fog.density = env.fogDensity;

    _colorKey.setRGB(
      env.keyColor.r,
      env.keyColor.g,
      env.keyColor.b,
      THREE.SRGBColorSpace,
    );
    this.keyLight.color.copy(_colorKey);
    this.keyLight.intensity = env.keyIntensity;
    this.keyLight.position.set(camState.target.x + 7.5, 11.2, camState.target.z + 8.5);

    _colorHemiSky.setRGB(
      env.hemiSky.r,
      env.hemiSky.g,
      env.hemiSky.b,
      THREE.SRGBColorSpace,
    );
    _colorHemiGround.setRGB(
      env.hemiGround.r,
      env.hemiGround.g,
      env.hemiGround.b,
      THREE.SRGBColorSpace,
    );
    this.hemiLight.color.copy(_colorHemiSky);
    this.hemiLight.groundColor.copy(_colorHemiGround);
    this.hemiLight.intensity = env.hemiIntensity;

    _colorRim.setRGB(
      env.rimColor.r,
      env.rimColor.g,
      env.rimColor.b,
      THREE.SRGBColorSpace,
    );
    this.rimLight.color.copy(_colorRim);
    this.rimLight.intensity = env.rimIntensity;
    this.rimLight.position.set(camState.target.x - 6.8, 5.4, camState.target.z - 8.5);

    // Smooth fade-in of lazily decoded editorial photographs
    if (this.rosePhotoReady && this.rosePhotoFade < 1) {
      this.rosePhotoFade = Math.min(1, this.rosePhotoFade + dt * 3.5);
      this.roseRig.photoMaterial.opacity = this.rosePhotoFade;
    }
    if (this.courtyardPhotoReady && this.courtyardPhotoFade < 1) {
      this.courtyardPhotoFade = Math.min(1, this.courtyardPhotoFade + dt * 3.5);
      this.sanctuaryRig.courtyardMaterial.opacity = this.courtyardPhotoFade * 0.96;
    }
    if (this.cakePhotoReady && this.cakePhotoFade < 1) {
      this.cakePhotoFade = Math.min(1, this.cakePhotoFade + dt * 3.5);
      this.cakeRig.photoMaterial.opacity = this.cakePhotoFade;
    }

    // 3. Scene 01 — Gift box float, ribbon untie, lid lift, emerging light & sunbeam drift
    const giftStages = computeGiftSubStages(this.smoothGiftOpen);
    const hoverY = Math.sin(t * 1.15) * 0.045 * (1 - giftStages.lidProgress * 0.65) * swayAmt;
    this.giftRig.boxBody.position.y = 0.06 + hoverY;
    this.giftRig.boxBody.rotation.y = Math.sin(t * 0.35) * 0.05 * swayAmt - 0.14;
    this.giftRig.contactShadow.scale.setScalar(1 - hoverY * 0.6);
    (this.giftRig.sunbeamMesh.material as THREE.MeshBasicMaterial).opacity =
      0.32 + Math.sin(t * 0.5) * 0.06 * swayAmt;

    this.giftRig.lidPivot.rotation.x = -giftStages.lidProgress * 1.54;
    this.giftRig.bowGroup.scale.setScalar(1 + giftStages.ribbonProgress * 0.08);
    this.giftRig.bowGroup.position.y = 0.305 + giftStages.ribbonProgress * 0.06;
    this.giftRig.bowGroup.rotation.y = giftStages.ribbonProgress * 0.24;
    for (let i = 0; i < this.giftRig.ribbonTails.length; i++) {
      const side = i === 0 ? -1 : 1;
      const tail = this.giftRig.ribbonTails[i];
      tail.rotation.y = side * giftStages.ribbonProgress * 0.32;
      tail.rotation.x = giftStages.ribbonProgress * 0.18;
    }

    this.giftRig.innerLight.intensity = giftStages.lightGlow * 3.8;
    (this.giftRig.innerGlowMesh.material as THREE.MeshBasicMaterial).opacity =
      giftStages.lightGlow * 0.68;
    this.giftRig.innerGlowMesh.position.y = 0.96 + giftStages.lightGlow * 0.28;
    this.giftRig.innerGlowMesh.scale.setScalar(0.85 + giftStages.lightGlow * 0.45);

    // 4. Scene 02 — Photorealistic burgundy rose portrait floating inside brass double halo
    this.roseRig.backdropRing.rotation.z = t * 0.045 * swayAmt;
    this.roseRig.innerRing.rotation.z = -t * 0.032 * swayAmt;
    this.roseRig.photoPlane.position.y = 0.08 + Math.sin(t * 0.65) * 0.05 * swayAmt;
    this.roseRig.photoPlane.rotation.y = this.smoothPointerX * 0.05 * swayAmt;
    for (let i = 0; i < this.roseRig.accentRoses.length; i++) {
      const s = this.roseRig.accentRoses[i];
      s.rotation.y = t * 0.45 * swayAmt + i * 1.4;
      s.position.y = (i === 0 ? 1.15 : 0.95) + Math.sin(t * 0.8 + i * 2) * 0.08 * swayAmt;
    }

    // 5. Scene 03 — Islamic arch courtyard, crescent sway, star orbit & silk chiffon breeze
    this.sanctuaryRig.crescentPivot.rotation.z = Math.sin(t * 0.65) * 0.06 * swayAmt;
    this.sanctuaryRig.crescentPivot.rotation.y = Math.sin(t * 0.38) * 0.2 * swayAmt;
    for (const st of this.sanctuaryRig.stars) {
      st.mesh.rotation.z = t * st.speed * swayAmt;
      st.mesh.position.y = st.baseY + Math.sin(t * 0.85 + st.phase) * 0.06 * swayAmt;
    }
    if (!this.reducedMotion) {
      for (const drape of this.sanctuaryRig.silkDraperies) {
        const pos = drape.mesh.geometry.attributes.position as THREE.BufferAttribute;
        const arr = pos.array as Float32Array;
        const base = drape.basePositions;
        for (let i = 0; i < pos.count; i++) {
          const ix = i * 3;
          const bx = base[ix];
          const by = base[ix + 1];
          const bz = base[ix + 2];
          const pinFactor = Math.max(0, 1 - (by + 1.85) / 3.7);
          arr[ix + 2] =
            bz +
            Math.sin(t * 1.15 + by * 1.2 + bx * 0.85 + drape.phase) *
              drape.amp *
              (0.2 + 0.8 * pinFactor);
        }
        pos.needsUpdate = true;
      }
    }

    // 6. Scene 04 — Celebration cake framed gallery diorama & warm flickering taper candles
    this.cakeRig.frameGroup.rotation.y = this.smoothPointerX * 0.035 * swayAmt;
    const flicker = 1 + Math.sin(t * 8.4) * 0.07 * swayAmt + Math.cos(t * 13.7) * 0.04 * swayAmt;
    this.cakeRig.candleLight.intensity = 2.0 * flicker;
    for (const f of this.cakeRig.flames) {
      const fy = f.baseScaleY + Math.sin(t * 9.2 + f.phase) * 0.11 * swayAmt;
      const fx = 1 - Math.cos(t * 11.4 + f.phase) * 0.05 * swayAmt;
      f.outer.scale.set(fx, fy, fx);
      f.inner.scale.set(fx, 0.96 + (fy - 1) * 0.5, fx);
    }

    // 7. Continuous floating instanced rose petals
    const mesh = this.petalsRig.mesh;
    for (let i = 0; i < this.petalsRig.count; i++) {
      const pr = this.petalsRig.params[i];
      const cycle = ((t * pr.speedY + pr.phase * 1.4) % 7.2) / 7.2;
      const y = pr.originY + (0.5 - cycle) * 4.8;
      const x = pr.originX + Math.sin(t * pr.swayFreq + pr.phase) * pr.swayAmp;
      const z = pr.originZ + Math.cos(t * pr.swayFreq * 0.72 + pr.phase) * pr.swayAmp * 0.65;

      _dummy.position.set(x, y, z);
      _dummy.rotation.set(
        pr.phase + t * pr.spinX * swayAmt,
        pr.phase * 1.3 + t * pr.spinY * swayAmt,
        pr.phase * 0.7 + t * pr.spinZ * swayAmt,
      );
      _dummy.scale.setScalar(pr.scale);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    window.cancelAnimationFrame(this.rafId);
    window.clearTimeout(this.timeoutId);
    this.resizeObserver.disconnect();
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('click', this.handlePointerClick);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.renderer.domElement.removeEventListener(
      'webglcontextlost',
      this.handleContextLostEvent,
    );
    this.renderer.domElement.removeEventListener(
      'webglcontextrestored',
      this.handleContextRestoredEvent,
    );

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) m?.dispose();
      }
    });

    for (const tex of this.extraTextures) tex.dispose();
    this.textures.dispose();
    this.envRT.dispose();
    this.pmremGenerator.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
