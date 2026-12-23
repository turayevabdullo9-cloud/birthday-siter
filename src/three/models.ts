import * as THREE from 'three';
import type {ProceduralTextureSet} from './textures';

export interface GiftBoxRig {
  group: THREE.Group;
  boxBody: THREE.Group;
  lidPivot: THREE.Group;
  bowGroup: THREE.Group;
  ribbonTails: THREE.Mesh[];
  crossStraps: THREE.Mesh[];
  sealMesh: THREE.Mesh;
  innerLight: THREE.PointLight;
  innerGlowMesh: THREE.Mesh;
  contactShadow: THREE.Mesh;
  sunbeamMesh: THREE.Mesh;
}

export interface RoseWorldRig {
  group: THREE.Group;
  backdropRing: THREE.Mesh;
  innerRing: THREE.Mesh;
  photoPlane: THREE.Mesh;
  photoMaterial: THREE.MeshBasicMaterial;
  haloGlow: THREE.Mesh;
  accentRoses: THREE.Group[];
}

export interface SilkWaveState {
  mesh: THREE.Mesh;
  basePositions: Float32Array;
  phase: number;
  amp: number;
}

export interface IslamicSanctuaryRig {
  group: THREE.Group;
  crescentPivot: THREE.Group;
  stars: Array<{mesh: THREE.Mesh; speed: number; baseY: number; phase: number}>;
  silkDraperies: SilkWaveState[];
  courtyardMaterial: THREE.MeshBasicMaterial;
}

export interface CelebrationCakeRig {
  group: THREE.Group;
  flames: Array<{outer: THREE.Mesh; inner: THREE.Mesh; baseScaleY: number; phase: number}>;
  candleLight: THREE.PointLight;
  photoMaterial: THREE.MeshBasicMaterial;
  frameGroup: THREE.Group;
}

export interface FloatingPetalsRig {
  mesh: THREE.InstancedMesh;
  count: number;
  params: Array<{
    originX: number;
    originY: number;
    originZ: number;
    speedY: number;
    swayAmp: number;
    swayFreq: number;
    spinX: number;
    spinY: number;
    spinZ: number;
    scale: number;
    phase: number;
  }>;
}

function buildCurvedPetalGeometry(width = 0.24, length = 0.34, cup = 0.08): THREE.BufferGeometry {
  const segX = 6;
  const segY = 7;
  const geo = new THREE.PlaneGeometry(width, length, segX, segY);
  const pos = geo.attributes.position as THREE.BufferAttribute;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const v = (y + length * 0.5) / length;
    const u = x / (width * 0.5);

    const profile = Math.sin(Math.pow(Math.max(0, v), 0.68) * Math.PI);
    const heartDip = v > 0.85 ? -Math.pow(Math.max(0, 1 - Math.abs(u)), 2) * 0.02 : 0;
    const nx = x * (0.28 + 0.92 * profile);
    const ny = y + length * 0.5 + heartDip;

    const cupZ = u * u * cup * (0.35 + 0.65 * v);
    const curlBack = -Math.pow(Math.max(0, v - 0.58), 2) * (cup * 3.1);
    const ripple = Math.sin(u * Math.PI * 1.4) * 0.01 * v;

    pos.setXYZ(i, nx, ny, cupZ + curlBack + ripple);
  }
  geo.computeVertexNormals();
  return geo;
}

function enableShadows(root: THREE.Object3D, cast: boolean, receive: boolean) {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = cast;
      obj.receiveShadow = receive;
    }
  });
}

function createVelvetRoseMini(
  petalGeo: THREE.BufferGeometry,
  petalMatInner: THREE.Material,
  petalMatOuter: THREE.Material,
  stemMat: THREE.Material,
  petalCount = 14,
): THREE.Group {
  const blossom = new THREE.Group();
  const goldenAngle = 2.3999632;

  for (let i = 0; i < petalCount; i++) {
    const t = i / Math.max(1, petalCount - 1);
    const petal = new THREE.Mesh(petalGeo, t < 0.44 ? petalMatInner : petalMatOuter);
    const pivot = new THREE.Group();
    pivot.rotation.y = i * goldenAngle;
    pivot.position.y = (1 - t) * 0.055;
    petal.position.set(0, -0.02, 0.02 + Math.pow(t, 1.08) * 0.13);
    petal.rotation.x = 0.14 + Math.pow(t, 0.92) * 0.98;
    const s = 0.5 + t * 0.68;
    petal.scale.set(s, s * (0.94 + 0.14 * (1 - t)), s);
    pivot.add(petal);
    blossom.add(pivot);
  }

  for (let s = 0; s < 5; s++) {
    const sepal = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.2, 5), stemMat);
    const a = (s / 5) * Math.PI * 2;
    sepal.position.set(Math.sin(a) * 0.07, -0.04, Math.cos(a) * 0.07);
    sepal.rotation.z = -Math.sin(a) * 1.05;
    sepal.rotation.x = Math.cos(a) * 1.05;
    blossom.add(sepal);
  }

  return blossom;
}

/**
 * Scene 01 — The Art of Giving
 * Tactile matte burgundy velvet gift box (real sheen on desktop), satin 4-loop bow,
 * upright brushed-brass monogram "S" seal, hollow interior rose, warm emerging light & sunbeam shaft.
 */
export function createGiftBoxRig(
  textures: ProceduralTextureSet,
  sunbeamTexture: THREE.Texture,
  castShadows: boolean,
  usePhysicalSheen: boolean,
): GiftBoxRig {
  const group = new THREE.Group();
  const boxBody = new THREE.Group();

  const boxW = 2.08;
  const boxD = 1.88;
  const boxH = 1.02;
  const wall = 0.09;

  const velvetMat = usePhysicalSheen
    ? new THREE.MeshPhysicalMaterial({
        map: textures.burgundyVelvetMap,
        bumpMap: textures.burgundyVelvetBump,
        bumpScale: 0.02,
        roughness: 0.86,
        metalness: 0.02,
        sheen: 0.9,
        sheenRoughness: 0.62,
        sheenColor: new THREE.Color('#b04b69'),
      })
    : new THREE.MeshStandardMaterial({
        map: textures.burgundyVelvetMap,
        bumpMap: textures.burgundyVelvetBump,
        bumpScale: 0.018,
        roughness: 0.85,
        metalness: 0.03,
      });

  const interiorMat = new THREE.MeshStandardMaterial({
    color: 0x29121c,
    roughness: 0.92,
    metalness: 0.02,
  });

  const tissueMat = new THREE.MeshStandardMaterial({
    map: textures.ivorySilkMap,
    color: 0xfbf5ea,
    roughness: 0.74,
    metalness: 0.02,
  });

  const satinMat = usePhysicalSheen
    ? new THREE.MeshPhysicalMaterial({
        map: textures.silkWeaveMap,
        bumpMap: textures.silkWeaveBump,
        bumpScale: 0.008,
        color: 0xe6d3b1,
        roughness: 0.28,
        metalness: 0.2,
        sheen: 0.75,
        sheenRoughness: 0.35,
        sheenColor: new THREE.Color('#fff1d6'),
        clearcoat: 0.14,
        clearcoatRoughness: 0.35,
      })
    : new THREE.MeshStandardMaterial({
        map: textures.silkWeaveMap,
        bumpMap: textures.silkWeaveBump,
        bumpScale: 0.008,
        color: 0xe6d3b1,
        roughness: 0.34,
        metalness: 0.22,
      });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd2b37c,
    roughness: 0.26,
    metalness: 0.88,
  });

  const sealFaceMat = new THREE.MeshStandardMaterial({
    map: textures.brassSealMap,
    roughness: 0.32,
    metalness: 0.72,
  });

  // Grounded honed travertine pedestal plinth
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(2.38, 2.56, 0.22, 48),
    new THREE.MeshStandardMaterial({
      map: textures.travertineMap,
      bumpMap: textures.travertineBump,
      bumpScale: 0.016,
      roughness: 0.84,
      metalness: 0.02,
    }),
  );
  plinth.position.y = -0.26;
  plinth.receiveShadow = true;
  group.add(plinth);

  const inlay = new THREE.Mesh(new THREE.TorusGeometry(2.38, 0.014, 12, 64), brassMat);
  inlay.rotation.x = Math.PI / 2;
  inlay.position.y = -0.15;
  group.add(inlay);

  // Subtle architectural warm diagonal light beam shaft behind gift
  const sunbeamMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 7.2),
    new THREE.MeshBasicMaterial({
      map: sunbeamTexture,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  sunbeamMesh.position.set(1.4, 2.8, -2.5);
  sunbeamMesh.rotation.z = 0.28;
  group.add(sunbeamMesh);

  // Soft radial contact shadow decal
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 2.9),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.74,
    }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = -0.145;
  group.add(contactShadow);

  // Hollow velvet gift box walls
  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(boxW, wall, boxD), velvetMat);
  basePlate.position.y = wall * 0.5;
  boxBody.add(basePlate);

  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(boxW, boxH, wall), velvetMat);
  frontWall.position.set(0, boxH * 0.5, boxD * 0.5 - wall * 0.5);
  boxBody.add(frontWall);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(boxW, boxH, wall), velvetMat);
  backWall.position.set(0, boxH * 0.5, -boxD * 0.5 + wall * 0.5);
  boxBody.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wall, boxH, boxD - wall * 2), velvetMat);
  leftWall.position.set(-boxW * 0.5 + wall * 0.5, boxH * 0.5, 0);
  boxBody.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(wall, boxH, boxD - wall * 2), velvetMat);
  rightWall.position.set(boxW * 0.5 - wall * 0.5, boxH * 0.5, 0);
  boxBody.add(rightWall);

  const liner = new THREE.Mesh(
    new THREE.BoxGeometry(boxW - wall * 2.1, boxH * 0.36, boxD - wall * 2.1),
    interiorMat,
  );
  liner.position.y = wall + boxH * 0.18;
  boxBody.add(liner);

  const tissueLeft = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 1.48), tissueMat);
  tissueLeft.position.set(-0.28, boxH * 0.62, 0.02);
  tissueLeft.rotation.set(0.08, 0.06, -0.14);
  boxBody.add(tissueLeft);

  const tissueRight = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 1.48), tissueMat);
  tissueRight.position.set(0.28, boxH * 0.64, -0.02);
  tissueRight.rotation.set(-0.06, -0.05, 0.14);
  boxBody.add(tissueRight);

  // Hidden velvet burgundy rose nested inside tissue folds
  const innerRose = createVelvetRoseMini(
    buildCurvedPetalGeometry(0.18, 0.25, 0.06),
    new THREE.MeshStandardMaterial({
      color: 0x641b30,
      emissive: 0x240610,
      emissiveIntensity: 0.45,
      roughness: 0.68,
      side: THREE.DoubleSide,
    }),
    new THREE.MeshStandardMaterial({
      color: 0x992c49,
      emissive: 0x2e0914,
      emissiveIntensity: 0.35,
      roughness: 0.62,
      side: THREE.DoubleSide,
    }),
    new THREE.MeshStandardMaterial({color: 0x2d422c, roughness: 0.8}),
    15,
  );
  innerRose.position.set(0, boxH * 0.78, 0.04);
  innerRose.rotation.x = 0.22;
  innerRose.scale.setScalar(1.38);
  boxBody.add(innerRose);

  // Four exterior vertical satin straps leaving hollow interior completely open
  const strapW = 0.2;
  const strapThick = 0.024;
  const frontStrap = new THREE.Mesh(new THREE.BoxGeometry(strapW, boxH + 0.01, strapThick), satinMat);
  frontStrap.position.set(0, boxH * 0.5, boxD * 0.5 + strapThick * 0.5);
  boxBody.add(frontStrap);

  const backStrap = new THREE.Mesh(new THREE.BoxGeometry(strapW, boxH + 0.01, strapThick), satinMat);
  backStrap.position.set(0, boxH * 0.5, -boxD * 0.5 - strapThick * 0.5);
  boxBody.add(backStrap);

  const leftStrap = new THREE.Mesh(new THREE.BoxGeometry(strapThick, boxH + 0.01, strapW), satinMat);
  leftStrap.position.set(-boxW * 0.5 - strapThick * 0.5, boxH * 0.5, 0);
  boxBody.add(leftStrap);

  const rightStrap = new THREE.Mesh(new THREE.BoxGeometry(strapThick, boxH + 0.01, strapW), satinMat);
  rightStrap.position.set(boxW * 0.5 + strapThick * 0.5, boxH * 0.5, 0);
  boxBody.add(rightStrap);

  // Warm golden emerging light
  const innerLight = new THREE.PointLight(0xffd796, 0.0, 7.5, 1.8);
  innerLight.position.set(0, boxH + 0.25, 0);
  boxBody.add(innerLight);

  const innerGlowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 2.8),
    new THREE.MeshBasicMaterial({
      map: textures.glowHaloMap,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  innerGlowMesh.rotation.x = -Math.PI / 2;
  innerGlowMesh.position.y = boxH - 0.04;
  boxBody.add(innerGlowMesh);

  // Hinged beveled lid
  const lidW = boxW + 0.14;
  const lidD = boxD + 0.14;
  const lidH = 0.28;
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, boxH, -lidD * 0.5);

  const lidCenterOffset = new THREE.Group();
  lidCenterOffset.position.set(0, 0, lidD * 0.5);
  lidPivot.add(lidCenterOffset);

  const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(lidW, lidH, lidD), velvetMat);
  lidMesh.position.y = lidH * 0.5;
  lidCenterOffset.add(lidMesh);

  const lidTrim = new THREE.Mesh(new THREE.BoxGeometry(lidW + 0.012, 0.022, lidD + 0.012), brassMat);
  lidTrim.position.y = 0.04;
  lidCenterOffset.add(lidTrim);

  const lidStrapZ = new THREE.Mesh(new THREE.BoxGeometry(strapW, lidH + 0.022, lidD + 0.03), satinMat);
  lidStrapZ.position.y = lidH * 0.5 + 0.004;
  lidCenterOffset.add(lidStrapZ);

  const lidStrapX = new THREE.Mesh(new THREE.BoxGeometry(lidW + 0.03, lidH + 0.022, strapW), satinMat);
  lidStrapX.position.y = lidH * 0.5 + 0.004;
  lidCenterOffset.add(lidStrapX);

  // Sculpted 4-loop satin bow
  const bowGroup = new THREE.Group();
  bowGroup.position.set(0, lidH + 0.025, 0);

  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 14), satinMat);
  knot.scale.set(1.18, 0.72, 1.0);
  knot.position.y = 0.06;
  bowGroup.add(knot);

  const loopConfigs = [
    {rotY: 0.42, reach: 0.62, arch: 0.34, width: 0.24},
    {rotY: Math.PI - 0.42, reach: 0.62, arch: 0.34, width: 0.24},
    {rotY: -0.42, reach: 0.58, arch: 0.31, width: 0.22},
    {rotY: Math.PI + 0.42, reach: 0.58, arch: 0.31, width: 0.22},
  ];
  for (const cfg of loopConfigs) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.05, 0),
      new THREE.Vector3(cfg.reach * 0.52, cfg.arch, cfg.width * 0.22),
      new THREE.Vector3(cfg.reach, cfg.arch * 0.46, 0),
      new THREE.Vector3(cfg.reach * 0.52, 0.04, -cfg.width * 0.22),
      new THREE.Vector3(0, 0.04, 0),
    ]);
    const loop = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.048, 10, false), satinMat);
    loop.scale.set(1, 1, 1.65);
    loop.rotation.y = cfg.rotY;
    bowGroup.add(loop);
  }

  const ribbonTails: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.05, 0),
      new THREE.Vector3(side * 0.28, 0.08, 0.38),
      new THREE.Vector3(side * 0.42, 0.02, 0.78),
      new THREE.Vector3(side * 0.48, -0.05, 1.02),
    ]);
    const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 18, 0.042, 8, false), satinMat);
    tail.scale.set(1.25, 0.35, 1);
    bowGroup.add(tail);
    ribbonTails.push(tail);
  }

  // Upright brushed-brass monogram "S" seal disc
  const sealMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.032, 36), brassMat);
  sealMesh.rotation.x = Math.PI / 2;
  sealMesh.position.set(0, lidH * 0.5, lidD * 0.5 + 0.026);
  lidCenterOffset.add(sealMesh);

  const sealFace = new THREE.Mesh(new THREE.CircleGeometry(0.172, 36), sealFaceMat);
  sealFace.position.set(0, lidH * 0.5, lidD * 0.5 + 0.044);
  lidCenterOffset.add(sealFace);

  lidCenterOffset.add(bowGroup);
  boxBody.add(lidPivot);
  group.add(boxBody);

  enableShadows(group, castShadows, true);
  contactShadow.castShadow = false;
  innerGlowMesh.castShadow = false;
  sunbeamMesh.castShadow = false;

  return {
    group,
    boxBody,
    lidPivot,
    bowGroup,
    ribbonTails,
    crossStraps: [lidStrapZ, lidStrapX],
    sealMesh,
    innerLight,
    innerGlowMesh,
    contactShadow,
    sunbeamMesh,
  };
}

/**
 * Scene 02 — The World of Roses (Hybrid Photorealistic Editorial Diorama)
 * Real velvet burgundy rose campaign portrait suspended inside a monumental 3D brushed-brass
 * double halo frame, deep wine atmosphere, and swirling 3D rose petals passing in front & behind.
 */
export function createRoseWorldRig(
  textures: ProceduralTextureSet,
  ovalMask: THREE.Texture,
): RoseWorldRig {
  const group = new THREE.Group();

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd7c1a0,
    roughness: 0.28,
    metalness: 0.88,
  });

  // Soft warm ambient halo behind bouquet
  const haloGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(7.8, 7.8),
    new THREE.MeshBasicMaterial({
      map: textures.glowHaloMap,
      color: 0x993a54,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  haloGlow.position.set(0, 0.55, -1.6);
  group.add(haloGlow);

  // Outer monumental brushed-brass ring framing the portrait & wish
  const backdropRing = new THREE.Mesh(new THREE.TorusGeometry(2.92, 0.02, 14, 96), brassMat);
  backdropRing.position.set(0, 1.38, -0.55);
  group.add(backdropRing);

  // Delicate offset inner brass filament ring for depth parallax
  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.012, 12, 84), brassMat);
  innerRing.position.set(0, 0.22, 0.25);
  group.add(innerRing);

  // Photorealistic burgundy rose portrait softly feathered into deep wine space
  const photoMaterial = new THREE.MeshBasicMaterial({
    color: 0x4b1525, // seamless deep-wine tone before lazy WebP loads
    alphaMap: ovalMask,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  // Aspect ratio matches reveal_burgundy_roses.webp (896 x 1200 => ~0.75)
  const photoPlane = new THREE.Mesh(new THREE.PlaneGeometry(3.25, 4.1), photoMaterial);
  photoPlane.position.set(0, 0.08, -0.15);
  group.add(photoPlane);

  // Delicate brass accent stars flanking the rose halo
  const starGeo = new THREE.OctahedronGeometry(0.11, 0);
  const accentRoses: THREE.Group[] = [];
  const accentOffsets = [
    {x: -2.45, y: 1.15, z: 0.9},
    {x: 2.48, y: 0.95, z: 0.85},
  ];
  for (const off of accentOffsets) {
    const g = new THREE.Group();
    const s = new THREE.Mesh(starGeo, brassMat);
    s.scale.set(0.45, 1.4, 0.45);
    g.add(s);
    g.position.set(off.x, off.y, off.z);
    group.add(g);
    accentRoses.push(g);
  }

  return {group, backdropRing, innerRing, photoPlane, photoMaterial, haloGlow, accentRoses};
}

function createStar8Shape(outerR: number, innerR: number): THREE.Shape {
  const shape = new THREE.Shape();
  const points = 16;
  for (let i = 0; i < points; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i / points) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function createPointedArchShape(
  outerW: number,
  totalH: number,
  innerW: number,
  springH: number,
): THREE.Shape {
  const shape = new THREE.Shape();
  const hw = outerW * 0.5;
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, totalH);
  shape.lineTo(-hw, totalH);
  shape.closePath();

  const hole = new THREE.Path();
  const ihw = innerW * 0.5;
  hole.moveTo(-ihw, 0);
  hole.lineTo(ihw, 0);
  hole.lineTo(ihw, springH);
  hole.quadraticCurveTo(ihw * 0.92, springH + 1.05, 0, totalH - 0.58);
  hole.quadraticCurveTo(-ihw * 0.92, springH + 1.05, -ihw, springH);
  hole.closePath();
  shape.holes.push(hole);

  return shape;
}

/**
 * Scene 03 — A Special Sister (Modest Islamic Sanctuary)
 * Extruded travertine pointed Islamic arch opening onto a sunlit mashrabiya photograph,
 * animated hijab-inspired champagne silk chiffon drapery, brass crescent moon & 8-pointed stars.
 */
export function createIslamicSanctuaryRig(
  textures: ProceduralTextureSet,
  castShadows: boolean,
  usePhysicalSheen: boolean,
): IslamicSanctuaryRig {
  const group = new THREE.Group();

  const travertineMat = new THREE.MeshStandardMaterial({
    map: textures.travertineMap,
    bumpMap: textures.travertineBump,
    bumpScale: 0.018,
    roughness: 0.85,
    metalness: 0.02,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd1b37c,
    roughness: 0.26,
    metalness: 0.88,
  });

  const silkChampagneMat = usePhysicalSheen
    ? new THREE.MeshPhysicalMaterial({
        map: textures.silkWeaveMap,
        color: 0xe6d3b4,
        roughness: 0.44,
        metalness: 0.08,
        sheen: 0.72,
        sheenRoughness: 0.4,
        sheenColor: new THREE.Color('#fff5e4'),
        side: THREE.DoubleSide,
      })
    : new THREE.MeshStandardMaterial({
        map: textures.silkWeaveMap,
        color: 0xe6d3b4,
        roughness: 0.48,
        metalness: 0.08,
        side: THREE.DoubleSide,
      });

  // Stepped circular travertine plinth
  const step1 = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.0, 0.22, 48), travertineMat);
  step1.position.y = -0.11;
  group.add(step1);

  const step2 = new THREE.Mesh(new THREE.CylinderGeometry(3.15, 3.28, 0.18, 48), travertineMat);
  step2.position.y = 0.09;
  group.add(step2);

  // Photorealistic modest courtyard window & burgundy roses filling the entire pointed arch opening
  const courtyardMaterial = new THREE.MeshBasicMaterial({
    color: 0xeee4d6,
    transparent: true,
    opacity: 0.0,
  });
  const courtyardPlane = new THREE.Mesh(new THREE.PlaneGeometry(4.15, 4.15), courtyardMaterial);
  courtyardPlane.position.set(0, 2.25, -0.45);
  group.add(courtyardPlane);

  // Extruded pointed Islamic ogee arch frame
  const archShape = createPointedArchShape(4.4, 4.55, 2.75, 2.45);
  const archGeo = new THREE.ExtrudeGeometry(archShape, {
    depth: 0.42,
    bevelEnabled: true,
    bevelThickness: 0.055,
    bevelSize: 0.045,
    bevelSegments: 3,
    curveSegments: 24,
  });
  archGeo.translate(0, 0, -0.21);
  const archMesh = new THREE.Mesh(archGeo, travertineMat);
  archMesh.position.y = 0.18;
  group.add(archMesh);

  // Delicate brass rim arc inside the arch
  const trimTorus = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.018, 12, 48, Math.PI), brassMat);
  trimTorus.position.set(0, 2.65, 0.24);
  trimTorus.scale.set(0.92, 1.0, 1);
  group.add(trimTorus);

  // Suspended brushed-brass crescent moon inside peak
  const crescentPivot = new THREE.Group();
  crescentPivot.position.set(0, 3.85, 0.18);

  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.72, 8), brassMat);
  cord.position.y = 0.18;
  crescentPivot.add(cord);

  const crescentShape = new THREE.Shape();
  crescentShape.absarc(0, 0, 0.36, 0.22 * Math.PI, 1.78 * Math.PI, false);
  crescentShape.absarc(0.13, 0.02, 0.29, 1.66 * Math.PI, 0.34 * Math.PI, true);
  crescentShape.closePath();
  const crescentGeo = new THREE.ExtrudeGeometry(crescentShape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 28,
  });
  crescentGeo.translate(0, 0, -0.02);
  const crescentMesh = new THREE.Mesh(crescentGeo, brassMat);
  crescentMesh.position.y = -0.34;
  crescentPivot.add(crescentMesh);
  group.add(crescentPivot);

  // Extruded 8-pointed Rub el Hizb stars
  const starGeo = new THREE.ExtrudeGeometry(createStar8Shape(0.26, 0.13), {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  starGeo.translate(0, 0, -0.014);

  const starConfigs = [
    {x: -2.45, y: 2.95, z: 0.65, s: 1.0, speed: 0.22, phase: 0.2},
    {x: 2.52, y: 2.8, z: 0.58, s: 0.92, speed: -0.19, phase: 1.7},
    {x: -1.85, y: 1.45, z: 0.92, s: 0.62, speed: 0.28, phase: 3.0},
    {x: 1.9, y: 1.35, z: 0.88, s: 0.65, speed: -0.24, phase: 4.1},
  ];
  const stars: IslamicSanctuaryRig['stars'] = [];
  for (const cfg of starConfigs) {
    const m = new THREE.Mesh(starGeo, brassMat);
    m.position.set(cfg.x, cfg.y, cfg.z);
    m.scale.setScalar(cfg.s);
    group.add(m);
    stars.push({mesh: m, speed: cfg.speed, baseY: cfg.y, phase: cfg.phase});
  }

  // Flowing hijab-inspired champagne silk chiffon side draperies
  const silkDraperies: SilkWaveState[] = [];
  const silkSpecs = [
    {x: -2.85, y: 2.05, z: -0.52, w: 1.55, h: 3.7, rotY: 0.36, phase: 0.0, amp: 0.14},
    {x: 2.85, y: 2.05, z: -0.52, w: 1.55, h: 3.7, rotY: -0.36, phase: 1.8, amp: 0.14},
  ];
  for (const spec of silkSpecs) {
    const geo = new THREE.PlaneGeometry(spec.w, spec.h, 14, 22);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const fold = Math.sin(x * 3.8) * 0.12 * (1 - (y / spec.h) * 0.35);
      pos.setZ(i, fold);
    }
    geo.computeVertexNormals();
    const basePositions = new Float32Array(pos.array as Float32Array);
    const mesh = new THREE.Mesh(geo, silkChampagneMat);
    mesh.position.set(spec.x, spec.y, spec.z);
    mesh.rotation.y = spec.rotY;
    group.add(mesh);
    silkDraperies.push({mesh, basePositions, phase: spec.phase, amp: spec.amp});
  }

  enableShadows(group, castShadows, true);
  courtyardPlane.castShadow = false;
  return {group, crescentPivot, stars, silkDraperies, courtyardMaterial};
}

/**
 * Scene 04 — The Final Celebration (Hybrid Photorealistic Cake Diorama)
 * Frames our real sunlit cake & burgundy roses photograph inside a chamfered brushed-brass
 * gallery frame resting on a honed travertine plinth, flanked by live glowing 3D brass taper candles.
 */
export function createCelebrationCakeRig(
  textures: ProceduralTextureSet,
  castShadows: boolean,
): CelebrationCakeRig {
  const group = new THREE.Group();
  const frameGroup = new THREE.Group();
  group.add(frameGroup);

  const travertineMat = new THREE.MeshStandardMaterial({
    map: textures.travertineMap,
    bumpMap: textures.travertineBump,
    bumpScale: 0.015,
    roughness: 0.84,
    metalness: 0.02,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd1b17b,
    roughness: 0.24,
    metalness: 0.88,
  });

  // Grounded circular travertine display plinth
  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(3.85, 4.05, 0.24, 56), travertineMat);
  tableTop.position.y = -0.12;
  tableTop.receiveShadow = true;
  group.add(tableTop);

  const tableInlay = new THREE.Mesh(new THREE.TorusGeometry(3.85, 0.015, 12, 72), brassMat);
  tableInlay.rotation.x = Math.PI / 2;
  tableInlay.position.y = 0.0;
  group.add(tableInlay);

  // Subtle brass-framed gallery diorama panel displaying modest_finale_cake_roses.webp (1376x768)
  const panelW = 4.28;
  const panelH = 2.38;
  const panelY = 1.28;

  const backing = new THREE.Mesh(new THREE.BoxGeometry(panelW + 0.14, panelH + 0.14, 0.14), brassMat);
  backing.position.set(0, panelY, -0.36);
  frameGroup.add(backing);

  const innerMatBorder = new THREE.Mesh(
    new THREE.BoxGeometry(panelW + 0.06, panelH + 0.06, 0.16),
    new THREE.MeshStandardMaterial({color: 0xf6f0e6, roughness: 0.9}),
  );
  innerMatBorder.position.set(0, panelY, -0.35);
  frameGroup.add(innerMatBorder);

  const photoMaterial = new THREE.MeshBasicMaterial({
    color: 0xe9ded0,
    transparent: true,
    opacity: 0.0,
  });
  const photoPlane = new THREE.Mesh(new THREE.PlaneGeometry(panelW, panelH), photoMaterial);
  photoPlane.position.set(0, panelY, -0.26);
  frameGroup.add(photoPlane);

  // Subtle brass base rail resting flush on plinth
  const baseRail = new THREE.Mesh(new THREE.BoxGeometry(panelW + 0.24, 0.08, 0.34), brassMat);
  baseRail.position.set(0, 0.04, -0.36);
  frameGroup.add(baseRail);

  // Two real 3D turned brass taper candle holders with glowing beeswax candles flanking the diorama
  const holderPoints = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.24, 0.06),
    new THREE.Vector2(0.075, 0.18),
    new THREE.Vector2(0.052, 0.62),
    new THREE.Vector2(0.12, 0.72),
    new THREE.Vector2(0.085, 0.78),
    new THREE.Vector2(0.0, 0.78),
  ];
  const holderGeo = new THREE.LatheGeometry(holderPoints, 28);
  const waxMat = new THREE.MeshStandardMaterial({color: 0xf4e8d2, roughness: 0.56});
  const flameOuterMat = new THREE.MeshBasicMaterial({color: 0xffb347, transparent: true, opacity: 0.92});
  const flameInnerMat = new THREE.MeshBasicMaterial({color: 0xfff5cf});

  const flames: CelebrationCakeRig['flames'] = [];
  const candleOffsets = [
    {x: -2.82, y: 0.0, z: 0.35, waxH: 1.05, phase: 0.0},
    {x: 2.82, y: 0.0, z: 0.35, waxH: 0.86, phase: 2.1},
  ];
  for (const c of candleOffsets) {
    const cg = new THREE.Group();
    cg.position.set(c.x, c.y, c.z);

    const holder = new THREE.Mesh(holderGeo, brassMat);
    cg.add(holder);

    const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.048, c.waxH, 16), waxMat);
    wax.position.y = 0.76 + c.waxH * 0.5;
    cg.add(wax);

    const flameY = 0.76 + c.waxH + 0.12;
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.24, 14), flameOuterMat);
    outer.position.y = flameY;
    cg.add(outer);

    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.13, 12), flameInnerMat);
    inner.position.y = flameY - 0.02;
    cg.add(inner);

    // Subtle soft glow halo around each candle flame
    const halo = new THREE.Mesh(
      new THREE.PlaneGeometry(0.75, 0.75),
      new THREE.MeshBasicMaterial({
        map: textures.glowHaloMap,
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    halo.position.y = flameY;
    cg.add(halo);

    group.add(cg);
    flames.push({outer, inner, baseScaleY: 1, phase: c.phase});
  }

  const candleLight = new THREE.PointLight(0xffcb80, 2.2, 9.0, 1.8);
  candleLight.position.set(0, 2.4, 1.2);
  group.add(candleLight);

  enableShadows(group, castShadows, true);
  photoPlane.castShadow = false;
  return {group, flames, candleLight, photoMaterial, frameGroup};
}

/**
 * Instanced floating 3D velvet rose petals drifting continuously along the 4-scene rail.
 */
export function createFloatingPetalsRig(count: number): FloatingPetalsRig {
  const petalGeo = buildCurvedPetalGeometry(0.24, 0.32, 0.075);
  petalGeo.translate(0, -0.16, 0);

  const petalMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.64,
    metalness: 0.03,
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.InstancedMesh(petalGeo, petalMat, count);
  mesh.frustumCulled = false;

  const palette = [
    new THREE.Color('#641b30'),
    new THREE.Color('#80243e'),
    new THREE.Color('#9e3653'),
    new THREE.Color('#d7c1a0'),
  ];

  let s = 20091225;
  const rng = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  const params: FloatingPetalsRig['params'] = [];
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const z = 4.0 - t * 92.0 + (rng() - 0.5) * 6.0;
    const xBase =
      t < 0.33
        ? -t * 42.0
        : t < 0.67
          ? -14.0 + (t - 0.33) * 41.2
          : (t - 0.67) * 42.4;
    const originX = xBase + (rng() - 0.5) * 12.5;
    const originY = -1.2 + rng() * 6.6;

    mesh.setColorAt(i, palette[Math.floor(rng() * palette.length)]);
    params.push({
      originX,
      originY,
      originZ: z,
      speedY: 0.22 + rng() * 0.34,
      swayAmp: 0.28 + rng() * 0.56,
      swayFreq: 0.45 + rng() * 0.62,
      spinX: 0.4 + rng() * 0.68,
      spinY: 0.3 + rng() * 0.58,
      spinZ: 0.25 + rng() * 0.52,
      scale: 0.55 + rng() * 0.68,
      phase: rng() * Math.PI * 2,
    });
  }
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

  return {mesh, count, params};
}
