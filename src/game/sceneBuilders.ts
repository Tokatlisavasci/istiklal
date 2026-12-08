import * as THREE from 'three';
import { ProceduralTextureSet } from './textures';
import { SHOPS, ShopId } from './worldLogic';

export interface CharacterRig {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  head: THREE.Group;
  hitFlashMats: THREE.MeshStandardMaterial[];
  telegraphRing?: THREE.Mesh;
}

export interface TramRig {
  group: THREE.Group;
  wheels: THREE.Mesh[];
  headlightFront: THREE.Mesh;
  headlightRear: THREE.Mesh;
}

export interface CrateEntity {
  id: number;
  group: THREE.Group;
  x: number;
  z: number;
  vx: number;
  vz: number;
  rotY: number;
  hitFlashTimer: number;
  mat: THREE.MeshStandardMaterial;
}

export interface PigeonEntity {
  group: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
  baseX: number;
  baseZ: number;
  x: number;
  y: number;
  z: number;
  vy: number;
  yaw: number;
  phase: number;
  flightTimer: number;
}

export interface CatEntity {
  group: THREE.Group;
  head: THREE.Group;
  tail: THREE.Group;
  legs: THREE.Group[];
  mode: 'sitting' | 'strolling';
  baseX: number;
  baseZ: number;
  x: number;
  z: number;
  yaw: number;
  walkPhase: number;
  patrolSpan: number;
  meowCooldown: number;
}

export interface SeagullEntity {
  group: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
  centerX: number;
  centerZ: number;
  radiusX: number;
  radiusZ: number;
  altitude: number;
  angle: number;
  angularSpeed: number;
  flapPhase: number;
}

export interface NpcEntity {
  id: number;
  role: 'pedestrian' | 'seated' | 'courier' | 'rival';
  rig: CharacterRig;
  x: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  walkPhase: number;
  patrolDir: number;
  windupTimer: number;
  attackCooldown: number;
  chatCooldown: number;
  active: boolean;
}

interface SharedCharGeos {
  shadowDisc: THREE.BufferGeometry;
  torso: THREE.BufferGeometry;
  coatHem: THREE.BufferGeometry;
  coatCollar: THREE.BufferGeometry;
  coatButton: THREE.BufferGeometry;
  belt: THREE.BufferGeometry;
  buckle: THREE.BufferGeometry;
  shirtInsert: THREE.BufferGeometry;
  lapel: THREE.BufferGeometry;
  collarRing: THREE.BufferGeometry;
  scarfDrape: THREE.BufferGeometry;
  thigh: THREE.BufferGeometry;
  knee: THREE.BufferGeometry;
  calf: THREE.BufferGeometry;
  shoeSole: THREE.BufferGeometry;
  shoeHeel: THREE.BufferGeometry;
  shoeUpper: THREE.BufferGeometry;
  deltoid: THREE.BufferGeometry;
  upperArm: THREE.BufferGeometry;
  forearm: THREE.BufferGeometry;
  hand: THREE.BufferGeometry;
  neck: THREE.BufferGeometry;
  cranium: THREE.BufferGeometry;
  jaw: THREE.BufferGeometry;
  ear: THREE.BufferGeometry;
  nose: THREE.BufferGeometry;
  eye: THREE.BufferGeometry;
  brow: THREE.BufferGeometry;
  mustache: THREE.BufferGeometry;
  hairCap: THREE.BufferGeometry;
  hairBangs: THREE.BufferGeometry;
  hairBun: THREE.BufferGeometry;
  sunglassesLens: THREE.BufferGeometry;
  sunglassesBridge: THREE.BufferGeometry;
  sunglassesTemple: THREE.BufferGeometry;
  fedoraBrim: THREE.BufferGeometry;
  fedoraCrown: THREE.BufferGeometry;
  kasketCap: THREE.BufferGeometry;
  kasketVisor: THREE.BufferGeometry;
  beanie: THREE.BufferGeometry;
  hijabCrown: THREE.BufferGeometry;
  hijabShoulder: THREE.BufferGeometry;
  satchelBag: THREE.BufferGeometry;
  satchelFlap: THREE.BufferGeometry;
  satchelBuckle: THREE.BufferGeometry;
  satchelStrap: THREE.BufferGeometry;
  toteBag: THREE.BufferGeometry;
}

let _charGeos: SharedCharGeos | null = null;

function getCharGeos(): SharedCharGeos {
  if (_charGeos) return _charGeos;

  const shadowDisc = new THREE.CircleGeometry(0.46, 20);
  shadowDisc.rotateX(-Math.PI / 2);

  // Anatomical human torso profile: pelvis -> hip -> tapered waist -> ribcage -> broad shoulders
  const torsoProfile = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.175, 0.02),
    new THREE.Vector2(0.205, 0.14),
    new THREE.Vector2(0.18, 0.34),
    new THREE.Vector2(0.224, 0.56),
    new THREE.Vector2(0.25, 0.67),
    new THREE.Vector2(0.15, 0.74),
    new THREE.Vector2(0.085, 0.76),
  ];
  const torso = new THREE.LatheGeometry(torsoProfile, 16);

  const coatHem = new THREE.CylinderGeometry(0.21, 0.245, 0.23, 16);
  const coatCollar = new THREE.TorusGeometry(0.112, 0.028, 8, 16, Math.PI * 1.45);
  coatCollar.rotateX(Math.PI / 2);
  coatCollar.rotateY(Math.PI * 0.78);
  const coatButton = new THREE.CylinderGeometry(0.013, 0.013, 0.01, 8);
  coatButton.rotateX(Math.PI / 2);

  const belt = new THREE.CylinderGeometry(0.195, 0.2, 0.048, 16);
  const buckle = new THREE.BoxGeometry(0.06, 0.055, 0.025);

  const vShape = new THREE.Shape();
  vShape.moveTo(-0.065, 0.22);
  vShape.lineTo(0.065, 0.22);
  vShape.lineTo(0, -0.06);
  vShape.closePath();
  const shirtInsert = new THREE.ExtrudeGeometry(vShape, {
    depth: 0.03,
    bevelEnabled: false,
  });

  const lapelShape = new THREE.Shape();
  lapelShape.moveTo(-0.024, -0.125);
  lapelShape.lineTo(0.024, -0.125);
  lapelShape.lineTo(0.032, 0.125);
  lapelShape.lineTo(-0.016, 0.125);
  lapelShape.closePath();
  const lapel = new THREE.ExtrudeGeometry(lapelShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 1,
  });

  const collarRing = new THREE.TorusGeometry(0.098, 0.026, 8, 16);
  collarRing.rotateX(Math.PI / 2);
  const scarfDrape = new THREE.BoxGeometry(0.072, 0.27, 0.03);

  // Sculpted Lathe thigh & calf for natural leg silhouette
  const thigh = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.065, -0.2),
      new THREE.Vector2(0.078, -0.05),
      new THREE.Vector2(0.092, 0.12),
      new THREE.Vector2(0.088, 0.2),
    ],
    12,
  );
  const knee = new THREE.SphereGeometry(0.068, 8, 8);
  const calf = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.044, -0.19),
      new THREE.Vector2(0.056, -0.08),
      new THREE.Vector2(0.074, 0.06),
      new THREE.Vector2(0.068, 0.19),
    ],
    12,
  );
  const shoeSole = new THREE.BoxGeometry(0.135, 0.032, 0.265);
  const shoeHeel = new THREE.BoxGeometry(0.12, 0.024, 0.085);
  const shoeUpper = new THREE.CapsuleGeometry(0.058, 0.115, 5, 10);
  shoeUpper.rotateX(Math.PI / 2);

  const deltoid = new THREE.SphereGeometry(0.068, 10, 8);
  const upperArm = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.048, -0.13),
      new THREE.Vector2(0.059, 0.0),
      new THREE.Vector2(0.064, 0.13),
    ],
    10,
  );
  const forearm = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.035, -0.12),
      new THREE.Vector2(0.046, 0.03),
      new THREE.Vector2(0.052, 0.12),
    ],
    10,
  );
  const hand = new THREE.SphereGeometry(0.043, 8, 8);

  const neck = new THREE.CylinderGeometry(0.052, 0.068, 0.14, 12);
  const cranium = new THREE.SphereGeometry(0.15, 16, 14);
  const jaw = new THREE.SphereGeometry(0.106, 12, 10);
  const ear = new THREE.SphereGeometry(0.024, 8, 6);
  const nose = new THREE.CylinderGeometry(0.006, 0.011, 0.032, 8);
  const eye = new THREE.SphereGeometry(0.015, 6, 6);
  const brow = new THREE.BoxGeometry(0.038, 0.01, 0.014);

  const stacheShape = new THREE.Shape();
  stacheShape.moveTo(-0.048, -0.01);
  stacheShape.quadraticCurveTo(0, 0.018, 0.048, -0.01);
  stacheShape.quadraticCurveTo(0, 0.002, -0.048, -0.01);
  const mustache = new THREE.ExtrudeGeometry(stacheShape, {
    depth: 0.014,
    bevelEnabled: false,
  });

  const hairCap = new THREE.SphereGeometry(
    0.16,
    14,
    12,
    0,
    Math.PI * 2,
    0,
    Math.PI * 0.56,
  );
  const hairBangs = new THREE.SphereGeometry(
    0.145,
    12,
    8,
    0,
    Math.PI * 2,
    0,
    Math.PI * 0.34,
  );
  const hairBun = new THREE.SphereGeometry(0.075, 10, 8);

  const sunglassesLens = new THREE.BoxGeometry(0.074, 0.036, 0.024);
  const sunglassesBridge = new THREE.BoxGeometry(0.185, 0.012, 0.02);
  const sunglassesTemple = new THREE.BoxGeometry(0.012, 0.012, 0.13);

  const fedoraBrim = new THREE.CylinderGeometry(0.24, 0.25, 0.022, 18);
  const fedoraCrown = new THREE.CylinderGeometry(0.135, 0.165, 0.11, 18);
  const kasketCap = new THREE.SphereGeometry(
    0.152,
    12,
    10,
    0,
    Math.PI * 2,
    0,
    Math.PI * 0.41,
  );
  const kasketVisor = new THREE.CylinderGeometry(
    0.15,
    0.15,
    0.018,
    12,
    1,
    false,
    -0.75,
    1.5,
  );
  const beanie = new THREE.SphereGeometry(
    0.148,
    14,
    10,
    0,
    Math.PI * 2,
    0,
    Math.PI * 0.42,
  );
  const hijabCrown = new THREE.SphereGeometry(0.158, 14, 12);
  const hijabShoulder = new THREE.CylinderGeometry(0.125, 0.195, 0.14, 14);

  const satchelBag = new THREE.BoxGeometry(0.09, 0.24, 0.22);
  const satchelFlap = new THREE.BoxGeometry(0.098, 0.11, 0.23);
  const satchelBuckle = new THREE.BoxGeometry(0.025, 0.035, 0.035);
  const satchelStrap = new THREE.BoxGeometry(0.028, 0.52, 0.195);
  const toteBag = new THREE.BoxGeometry(0.08, 0.25, 0.23);

  _charGeos = {
    shadowDisc,
    torso,
    coatHem,
    coatCollar,
    coatButton,
    belt,
    buckle,
    shirtInsert,
    lapel,
    collarRing,
    scarfDrape,
    thigh,
    knee,
    calf,
    shoeSole,
    shoeHeel,
    shoeUpper,
    deltoid,
    upperArm,
    forearm,
    hand,
    neck,
    cranium,
    jaw,
    ear,
    nose,
    eye,
    brow,
    mustache,
    hairCap,
    hairBangs,
    hairBun,
    sunglassesLens,
    sunglassesBridge,
    sunglassesTemple,
    fedoraBrim,
    fedoraCrown,
    kasketCap,
    kasketVisor,
    beanie,
    hijabCrown,
    hijabShoulder,
    satchelBag,
    satchelFlap,
    satchelBuckle,
    satchelStrap,
    toteBag,
  };
  return _charGeos;
}

export function buildCharacterRig(options: {
  coatColor: number;
  pantsColor: number;
  accentColor: number;
  skinColor?: number;
  hairColor?: number;
  hasHat?: boolean;
  hatStyle?: 'fedora' | 'kasket' | 'beanie' | 'hijab';
  hairStyle?: 'short' | 'parted' | 'bun';
  hasMustache?: boolean;
  hasSunglasses?: boolean;
  hasSatchel?: boolean;
  hasToteBag?: boolean;
  hasScarf?: boolean;
  heightScale?: number;
  seated?: boolean;
  withTelegraphRing?: boolean;
  contactShadowMap: THREE.Texture;
}): CharacterRig {
  const g = getCharGeos();
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  if (options.heightScale) {
    bodyGroup.scale.setScalar(options.heightScale);
  }
  group.add(bodyGroup);

  const hitFlashMats: THREE.MeshStandardMaterial[] = [];

  const coatMat = new THREE.MeshStandardMaterial({
    color: options.coatColor,
    roughness: 0.78,
    metalness: 0.04,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: 0xe6dfd3,
    roughness: 0.84,
    metalness: 0.02,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: options.pantsColor,
    roughness: 0.86,
    metalness: 0.02,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x201612,
    roughness: 0.34,
    metalness: 0.16,
  });
  const soleMat = new THREE.MeshStandardMaterial({
    color: 0xd4cfc7,
    roughness: 0.72,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a44a,
    roughness: 0.22,
    metalness: 0.88,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: options.accentColor,
    roughness: 0.56,
    metalness: 0.1,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: options.skinColor ?? 0xe2b494,
    roughness: 0.58,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: options.hairColor ?? 0x221a16,
    roughness: 0.88,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x1b1512,
    roughness: 0.22,
  });
  hitFlashMats.push(coatMat, accentMat);

  // Contact shadow disc grounded flush on cobblestone
  const shadowMat = new THREE.MeshBasicMaterial({
    map: options.contactShadowMap,
    transparent: true,
    opacity: options.seated ? 0.34 : 0.54,
    depthWrite: false,
  });
  const shadowDisc = new THREE.Mesh(g.shadowDisc, shadowMat);
  shadowDisc.position.y = 0.02;
  group.add(shadowDisc);

  // Articulated 2-part Legs with Multi-part Footwear (hip pivot y = 0.84)
  const buildLeg = (offsetX: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(offsetX, 0.84, 0);

    const thighMesh = new THREE.Mesh(g.thigh, pantsMat);
    thighMesh.position.y = -0.2;
    thighMesh.castShadow = true;

    const kneeMesh = new THREE.Mesh(g.knee, pantsMat);
    kneeMesh.position.y = -0.4;

    const calfMesh = new THREE.Mesh(g.calf, pantsMat);
    calfMesh.position.y = -0.59;
    calfMesh.castShadow = true;

    const soleMesh = new THREE.Mesh(
      g.shoeSole,
      options.hasHat || options.hasSatchel ? leatherMat : soleMat,
    );
    soleMesh.position.set(0, -0.815, 0.045);

    const heelMesh = new THREE.Mesh(g.shoeHeel, leatherMat);
    heelMesh.position.set(0, -0.81, -0.05);

    const upperShoe = new THREE.Mesh(g.shoeUpper, leatherMat);
    upperShoe.position.set(0, -0.77, 0.04);
    upperShoe.scale.set(1.05, 0.72, 1.0);
    upperShoe.castShadow = true;

    legPivot.add(thighMesh, kneeMesh, calfMesh, soleMesh, heelMesh, upperShoe);
    return legPivot;
  };
  const leftLeg = buildLeg(-0.115);
  const rightLeg = buildLeg(0.115);

  // Sculpted Anatomical Torso + Tailored Coat Hem + Standing Collar + Brass Buttons + Lapels
  const torso = new THREE.Mesh(g.torso, coatMat);
  torso.scale.set(1.06, 1.0, 0.66);
  torso.position.y = 0.82;
  torso.castShadow = true;

  const coatHem = new THREE.Mesh(g.coatHem, coatMat);
  coatHem.scale.set(1.05, 1.0, 0.68);
  coatHem.position.y = 0.83;

  const coatCollar = new THREE.Mesh(g.coatCollar, coatMat);
  coatCollar.position.set(0, 1.54, -0.01);

  const belt = new THREE.Mesh(g.belt, leatherMat);
  belt.scale.set(1.06, 1.0, 0.68);
  belt.position.y = 0.96;

  const buckle = new THREE.Mesh(g.buckle, brassMat);
  buckle.position.set(0, 0.96, 0.138);

  const shirtV = new THREE.Mesh(g.shirtInsert, shirtMat);
  shirtV.position.set(0, 1.32, 0.118);

  const leftLapel = new THREE.Mesh(g.lapel, coatMat);
  leftLapel.position.set(-0.055, 1.4, 0.145);
  leftLapel.rotation.z = 0.24;

  const rightLapel = new THREE.Mesh(g.lapel, coatMat);
  rightLapel.position.set(0.055, 1.4, 0.145);
  rightLapel.rotation.z = -0.24;

  bodyGroup.add(
    leftLeg,
    rightLeg,
    torso,
    coatHem,
    coatCollar,
    belt,
    buckle,
    shirtV,
    leftLapel,
    rightLapel,
  );

  // Double-breasted coat buttons
  for (const by of [1.1, 1.22]) {
    for (const bx of [-0.045, 0.045]) {
      const btn = new THREE.Mesh(g.coatButton, brassMat);
      btn.position.set(bx, by, 0.146);
      bodyGroup.add(btn);
    }
  }

  if (options.hasScarf) {
    const scarfRing = new THREE.Mesh(g.collarRing, accentMat);
    scarfRing.position.set(0, 1.545, 0.005);
    scarfRing.scale.set(0.92, 0.85, 0.85);
    const scarfEnd = new THREE.Mesh(g.scarfDrape, accentMat);
    scarfEnd.position.set(-0.04, 1.38, 0.136);
    scarfEnd.rotation.z = 0.07;
    bodyGroup.add(scarfRing, scarfEnd);
  }

  // Articulated 2-part Arms with Seamless Shoulders (shoulder pivot y = 1.44)
  const buildArm = (offsetX: number, carryBag: boolean) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(offsetX, 1.44, 0);
    armPivot.rotation.z = offsetX < 0 ? 0.07 : -0.07;

    const shoulder = new THREE.Mesh(g.deltoid, coatMat);
    const upper = new THREE.Mesh(g.upperArm, coatMat);
    upper.position.y = -0.14;
    upper.castShadow = true;

    const fore = new THREE.Mesh(g.forearm, coatMat);
    fore.position.set(0, -0.37, 0.02);
    fore.rotation.x = -0.14;
    fore.castShadow = true;

    const hand = new THREE.Mesh(g.hand, skinMat);
    hand.position.set(0, -0.5, 0.045);
    hand.scale.set(0.85, 1.15, 0.65);

    armPivot.add(shoulder, upper, fore, hand);
    if (carryBag) {
      const tote = new THREE.Mesh(g.toteBag, accentMat);
      tote.position.set(offsetX < 0 ? -0.05 : 0.05, -0.62, 0.04);
      armPivot.add(tote);
    }
    return armPivot;
  };
  const leftArm = buildArm(-0.235, Boolean(options.hasToteBag));
  const rightArm = buildArm(0.235, false);
  bodyGroup.add(leftArm, rightArm);

  // Sculpted Realistic Head, Jawline, Ears, Nose, Optional Mustache, Eyes & Hair/Headwear
  const head = new THREE.Group();
  head.position.y = 1.69;

  const neck = new THREE.Mesh(g.neck, skinMat);
  neck.position.y = -0.12;

  const cranium = new THREE.Mesh(g.cranium, skinMat);
  cranium.scale.set(0.88, 1.02, 0.94);
  cranium.castShadow = true;

  const jaw = new THREE.Mesh(g.jaw, skinMat);
  jaw.scale.set(0.86, 0.92, 0.9);
  jaw.position.set(0, -0.055, 0.025);

  const nose = new THREE.Mesh(g.nose, skinMat);
  nose.position.set(0, -0.006, 0.132);
  nose.rotation.x = -0.18;

  head.add(neck, cranium, jaw, nose);

  // Ears
  if (options.hatStyle !== 'hijab') {
    for (const exSign of [-1, 1]) {
      const ear = new THREE.Mesh(g.ear, skinMat);
      ear.scale.set(0.55, 1.3, 0.85);
      ear.position.set(exSign * 0.132, -0.004, 0.0);
      head.add(ear);
    }
  }

  if (options.hasMustache) {
    const stache = new THREE.Mesh(g.mustache, hairMat);
    stache.position.set(0, -0.042, 0.124);
    head.add(stache);
  }

  if (options.hasSunglasses) {
    const bridge = new THREE.Mesh(g.sunglassesBridge, leatherMat);
    bridge.position.set(0, 0.032, 0.132);
    const lensL = new THREE.Mesh(g.sunglassesLens, leatherMat);
    lensL.position.set(-0.048, 0.026, 0.138);
    const lensR = new THREE.Mesh(g.sunglassesLens, leatherMat);
    lensR.position.set(0.048, 0.026, 0.138);
    const armL = new THREE.Mesh(g.sunglassesTemple, leatherMat);
    armL.position.set(-0.092, 0.03, 0.068);
    const armR = new THREE.Mesh(g.sunglassesTemple, leatherMat);
    armR.position.set(0.092, 0.03, 0.068);
    head.add(bridge, lensL, lensR, armL, armR);
  } else {
    for (const ex of [-0.045, 0.045]) {
      const eyeMesh = new THREE.Mesh(g.eye, eyeMat);
      eyeMesh.position.set(ex, 0.022, 0.128);
      const browMesh = new THREE.Mesh(g.brow, hairMat);
      browMesh.position.set(ex, 0.046, 0.13);
      head.add(eyeMesh, browMesh);
    }
  }

  const hatMode = options.hatStyle ?? (options.hasHat ? 'fedora' : undefined);
  if (hatMode === 'fedora') {
    const brim = new THREE.Mesh(g.fedoraBrim, accentMat);
    brim.position.y = 0.095;
    const crown = new THREE.Mesh(g.fedoraCrown, accentMat);
    crown.position.y = 0.16;
    const hairBack = new THREE.Mesh(g.hairCap, hairMat);
    hairBack.scale.set(0.9, 0.95, 0.96);
    hairBack.position.set(0, 0.015, -0.02);
    head.add(hairBack, brim, crown);
  } else if (hatMode === 'kasket') {
    const hairBack = new THREE.Mesh(g.hairCap, hairMat);
    hairBack.scale.set(0.9, 0.96, 0.96);
    hairBack.position.set(0, 0.015, -0.02);
    const cap = new THREE.Mesh(g.kasketCap, accentMat);
    cap.scale.set(0.9, 0.86, 0.96);
    cap.position.set(0, 0.055, -0.01);
    const visor = new THREE.Mesh(g.kasketVisor, accentMat);
    visor.position.set(0, 0.068, 0.075);
    head.add(hairBack, cap, visor);
  } else if (hatMode === 'beanie') {
    const hairBack = new THREE.Mesh(g.hairCap, hairMat);
    hairBack.scale.set(0.9, 0.96, 0.96);
    hairBack.position.set(0, 0.015, -0.02);
    const cap = new THREE.Mesh(g.beanie, accentMat);
    cap.scale.set(0.9, 0.85, 0.96);
    cap.position.set(0, 0.056, -0.014);
    head.add(hairBack, cap);
  } else if (hatMode === 'hijab') {
    const crown = new THREE.Mesh(g.hijabCrown, accentMat);
    crown.scale.set(0.93, 1.0, 0.97);
    crown.position.set(0, 0.018, -0.025);
    const drape = new THREE.Mesh(g.hijabShoulder, accentMat);
    drape.position.set(0, -0.11, -0.012);
    head.add(crown, drape);
  } else {
    const hair = new THREE.Mesh(g.hairCap, hairMat);
    hair.scale.set(0.92, 1.04, 0.99);
    hair.position.set(0, 0.02, -0.018);
    head.add(hair);

    if (options.hairStyle === 'bun') {
      const bun = new THREE.Mesh(g.hairBun, hairMat);
      bun.position.set(0, 0.03, -0.175);
      head.add(bun);
    } else if (options.hairStyle === 'parted') {
      const bangs = new THREE.Mesh(g.hairBangs, hairMat);
      bangs.position.set(0.015, 0.058, 0.032);
      bangs.rotation.x = 0.35;
      head.add(bangs);
    }
  }
  bodyGroup.add(head);

  if (options.hasSatchel) {
    const bag = new THREE.Mesh(g.satchelBag, leatherMat);
    bag.position.set(0.21, 0.94, -0.02);
    bag.castShadow = true;
    const flap = new THREE.Mesh(g.satchelFlap, leatherMat);
    flap.position.set(0.215, 1.01, -0.02);
    const bagBuckle = new THREE.Mesh(g.satchelBuckle, brassMat);
    bagBuckle.position.set(0.26, 0.97, -0.02);
    const strap = new THREE.Mesh(g.satchelStrap, leatherMat);
    strap.position.set(0.03, 1.24, 0.0);
    strap.rotation.z = 0.42;
    bodyGroup.add(bag, flap, bagBuckle, strap);
  }

  if (options.seated) {
    bodyGroup.position.y = -0.34;
    leftLeg.rotation.x = -Math.PI / 2.25;
    rightLeg.rotation.x = -Math.PI / 2.25;
    leftArm.rotation.x = -0.45;
    rightArm.rotation.x = -0.45;
  }

  let telegraphRing: THREE.Mesh | undefined;
  if (options.withTelegraphRing) {
    const ringGeo = new THREE.RingGeometry(0.72, 0.98, 24);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    telegraphRing = new THREE.Mesh(ringGeo, ringMat);
    telegraphRing.position.y = 0.04;
    group.add(telegraphRing);
  }

  return {
    group,
    bodyGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    head,
    hitFlashMats,
    telegraphRing,
  };
}

function buildOudInstrument(): THREE.Group {
  const oud = new THREE.Group();
  const bowlMat = new THREE.MeshPhysicalMaterial({
    color: 0x6b2f16,
    roughness: 0.28,
    metalness: 0.06,
    clearcoat: 0.72,
    clearcoatRoughness: 0.2,
  });
  const topMat = new THREE.MeshStandardMaterial({
    color: 0xe2b878,
    roughness: 0.55,
  });
  const ebonyMat = new THREE.MeshStandardMaterial({
    color: 0x1a1410,
    roughness: 0.42,
  });

  // Pear-shaped sculpted bowl back
  const bowl = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, -0.22),
        new THREE.Vector2(0.14, -0.14),
        new THREE.Vector2(0.18, 0.0),
        new THREE.Vector2(0.12, 0.16),
        new THREE.Vector2(0.04, 0.22),
      ],
      14,
    ),
    bowlMat,
  );
  bowl.scale.set(1.0, 1.0, 0.55);

  const soundboard = new THREE.Mesh(
    new THREE.CylinderGeometry(0.165, 0.165, 0.02, 16),
    topMat,
  );
  soundboard.rotation.x = Math.PI / 2;
  soundboard.scale.set(0.92, 1, 1.2);
  soundboard.position.z = 0.065;

  const rosette = new THREE.Mesh(
    new THREE.RingGeometry(0.025, 0.048, 12),
    ebonyMat,
  );
  rosette.position.set(0, 0.03, 0.08);

  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.26, 0.025), ebonyMat);
  neck.position.set(0, 0.32, 0.045);

  const pegbox = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.03), bowlMat);
  pegbox.position.set(0, 0.48, 0.0);
  pegbox.rotation.x = -0.65;

  oud.add(bowl, soundboard, rosette, neck, pegbox);
  return oud;
}

export function buildNostalgicTram(textures: ProceduralTextureSet): TramRig {
  const group = new THREE.Group();

  const redBodyMat = new THREE.MeshPhysicalMaterial({
    map: textures.tramSideMap,
    color: 0xffffff,
    roughness: 0.24,
    metalness: 0.22,
    clearcoat: 0.92,
    clearcoatRoughness: 0.14,
  });
  const crimsonTrimMat = new THREE.MeshPhysicalMaterial({
    color: 0x991616,
    roughness: 0.24,
    metalness: 0.25,
    clearcoat: 0.9,
    clearcoatRoughness: 0.14,
  });
  const creamRoofMat = new THREE.MeshStandardMaterial({
    color: 0xf4ead5,
    roughness: 0.48,
    metalness: 0.06,
  });
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9a441,
    roughness: 0.18,
    metalness: 0.92,
    anisotropy: 0.78,
  });
  const darkIronMat = new THREE.MeshStandardMaterial({
    color: 0x1d1b1a,
    roughness: 0.64,
    metalness: 0.72,
  });
  const mahoganyMat = new THREE.MeshPhysicalMaterial({
    color: 0x4c2714,
    roughness: 0.34,
    metalness: 0.05,
    clearcoat: 0.55,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x9ab8cf,
    roughness: 0.06,
    metalness: 0.28,
    clearcoat: 0.9,
    emissive: 0xffd284,
    emissiveIntensity: 0.58,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfff7dc,
    emissive: 0xffc864,
    emissiveIntensity: 2.3,
    roughness: 0.12,
  });

  // 1. Multi-part Undercarriage Bogie Frame, Leaf Springs, Slatted Cowcatchers & Couplers
  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(2.08, 0.4, 7.45),
    darkIronMat,
  );
  chassis.position.y = 0.56;
  chassis.castShadow = true;
  group.add(chassis);

  // Side bogie frames & coil springs
  for (const bx of [-0.98, 0.98]) {
    const bogieBeam = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.24, 5.4),
      darkIronMat,
    );
    bogieBeam.position.set(bx, 0.42, 0);
    group.add(bogieBeam);
    for (const sz of [-2.25, 2.25]) {
      const spring = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 0.26, 8),
        brassMat,
      );
      spring.position.set(bx * 0.94, 0.58, sz);
      group.add(spring);
    }
  }

  // Slatted wooden life-guard cowcatchers + brass bumpers + central couplers
  const bumperGeo = new THREE.BoxGeometry(2.38, 0.22, 0.3);
  const slatGeo = new THREE.BoxGeometry(1.88, 0.045, 0.045);
  for (const zSign of [1, -1]) {
    const bumper = new THREE.Mesh(bumperGeo, brassMat);
    bumper.position.set(0, 0.54, zSign * 4.02);
    const coupler = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.07, 0.42, 8).rotateX(Math.PI / 2),
      darkIronMat,
    );
    coupler.position.set(0, 0.52, zSign * 4.22);
    group.add(bumper, coupler);

    for (let s = 0; s < 3; s++) {
      const slat = new THREE.Mesh(slatGeo, mahoganyMat);
      slat.position.set(0, 0.24 + s * 0.08, zSign * (3.72 + s * 0.08));
      group.add(slat);
    }
  }

  // 2. Main Cabin + Beveled Corner Pillars + Recessed Folding Doors + Brass Grab Rails
  const sideMaterials = [
    redBodyMat,
    redBodyMat,
    creamRoofMat,
    darkIronMat,
    crimsonTrimMat,
    crimsonTrimMat,
  ];
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(2.26, 2.25, 7.8),
    sideMaterials,
  );
  cabin.position.y = 1.92;
  cabin.castShadow = true;
  cabin.receiveShadow = true;
  group.add(cabin);

  // Beveled corner pillars & entry stepwells
  const pillarGeo = new THREE.CylinderGeometry(0.11, 0.11, 2.26, 8);
  for (const px of [-1.06, 1.06]) {
    for (const pz of [-3.84, 3.84]) {
      const cPillar = new THREE.Mesh(pillarGeo, crimsonTrimMat);
      cPillar.position.set(px, 1.92, pz);
      group.add(cPillar);
    }
  }

  for (const xSign of [-1.15, 1.15]) {
    for (const zDoor of [-2.95, 2.95]) {
      const rail = new THREE.Mesh(
        new THREE.CylinderGeometry(0.024, 0.024, 1.55, 8),
        brassMat,
      );
      rail.position.set(xSign, 1.65, zDoor);
      const step = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.06, 0.85),
        darkIronMat,
      );
      step.position.set(xSign * 0.96, 0.44, zDoor);
      const doorFrame = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 1.82, 0.72),
        mahoganyMat,
      );
      doorFrame.position.set(xSign * 0.98, 1.66, zDoor);
      group.add(rail, step, doorFrame);
    }
  }

  // 3. Curved Front/Rear Ends + Triple Mullioned Windshields + Illuminated Destination Plaques
  for (const zSign of [1, -1]) {
    const endUpper = new THREE.Mesh(
      new THREE.BoxGeometry(2.22, 1.05, 0.14),
      creamRoofMat,
    );
    endUpper.position.set(0, 2.48, zSign * 3.92);
    const windshield = new THREE.Mesh(
      new THREE.BoxGeometry(1.74, 0.88, 0.09),
      glassMat,
    );
    windshield.position.set(0, 2.38, zSign * 3.96);
    group.add(endUpper, windshield);

    // 3 mahogany window mullions across front/rear glass
    for (const mx of [-0.56, 0.56]) {
      const mullion = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.9, 0.11),
        mahoganyMat,
      );
      mullion.position.set(mx, 2.38, zSign * 3.97);
      group.add(mullion);
    }

    const destSign = new THREE.Mesh(
      new THREE.BoxGeometry(1.22, 0.25, 0.11),
      new THREE.MeshStandardMaterial({
        color: 0x16110e,
        emissive: 0xf5c469,
        emissiveIntensity: 0.72,
      }),
    );
    destSign.position.set(0, 3.04, zSign * 3.96);
    const destFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.28, 0.29, 0.06),
      brassMat,
    );
    destFrame.position.set(0, 3.04, zSign * 3.94);
    group.add(destFrame, destSign);
  }

  // 4. Barrel-Vaulted Clerestory Roof + Glazed Clerestory Transom Vents + Molded Drip Rails
  const mainRoof = new THREE.Mesh(
    new THREE.CylinderGeometry(1.14, 1.14, 7.9, 16, 1, false, 0, Math.PI),
    creamRoofMat,
  );
  mainRoof.rotation.z = Math.PI / 2;
  mainRoof.rotation.y = Math.PI / 2;
  mainRoof.scale.set(1, 0.28, 1);
  mainRoof.position.y = 3.04;
  group.add(mainRoof);

  const clerestory = new THREE.Mesh(
    new THREE.BoxGeometry(1.28, 0.28, 6.2),
    crimsonTrimMat,
  );
  clerestory.position.y = 3.36;
  const clerestoryGlass = new THREE.Mesh(
    new THREE.BoxGeometry(1.32, 0.14, 5.4),
    glassMat,
  );
  clerestoryGlass.position.y = 3.34;
  group.add(clerestory, clerestoryGlass);

  // 5. Tall Porcelain-Insulated Brass Pantograph Diamond reaching up to 5.55m Catenary Wire
  const pantoBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.98, 0.08, 0.98),
    darkIronMat,
  );
  pantoBase.position.y = 3.54;
  for (const ix of [-0.38, 0.38]) {
    for (const iz of [-0.38, 0.38]) {
      const insulator = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.075, 0.14, 8),
        creamRoofMat,
      );
      insulator.position.set(ix, 3.6, iz);
      group.add(insulator);
    }
  }
  const pantoArmA = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.028, 2.15, 8),
    brassMat,
  );
  pantoArmA.position.set(0, 4.5, 0.36);
  pantoArmA.rotation.x = 0.38;
  const pantoArmB = pantoArmA.clone();
  pantoArmB.position.set(0, 4.5, -0.36);
  pantoArmB.rotation.x = -0.38;
  const pantoCross = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 0.9, 8).rotateZ(Math.PI / 2),
    brassMat,
  );
  pantoCross.position.y = 4.6;
  const pantoBow = new THREE.Mesh(
    new THREE.BoxGeometry(1.42, 0.05, 0.18),
    brassMat,
  );
  pantoBow.position.y = 5.48;
  group.add(pantoBase, pantoArmA, pantoArmB, pantoCross, pantoBow);

  // 6. Brass-Bezeled Headlight Housings + Soft Glow Halos
  const hlBezelGeo = new THREE.CylinderGeometry(0.24, 0.25, 0.12, 16);
  hlBezelGeo.rotateX(Math.PI / 2);
  const hlGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.14, 16);
  hlGeo.rotateX(Math.PI / 2);
  const headlightFront = new THREE.Mesh(hlGeo, headlightMat);
  headlightFront.position.set(0, 1.24, 3.98);
  const bezelF = new THREE.Mesh(hlBezelGeo, brassMat);
  bezelF.position.set(0, 1.24, 3.94);

  const headlightRear = new THREE.Mesh(hlGeo, headlightMat);
  headlightRear.position.set(0, 1.24, -3.98);
  const bezelR = new THREE.Mesh(hlBezelGeo, brassMat);
  bezelR.position.set(0, 1.24, -3.94);

  const haloMat = new THREE.MeshBasicMaterial({
    map: textures.lampHaloMap,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const hlGlowF = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), haloMat);
  hlGlowF.position.set(0, 1.24, 4.1);
  const hlGlowR = hlGlowF.clone();
  hlGlowR.position.z = -4.1;
  group.add(
    bezelF,
    bezelR,
    headlightFront,
    headlightRear,
    hlGlowF,
    hlGlowR,
  );

  // 7. 4 Flanged Steel Bogie Wheels with Hubcaps
  const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.18, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.22, 10);
  hubGeo.rotateZ(Math.PI / 2);
  const wheels: THREE.Mesh[] = [];
  const wheelCoords: [number, number][] = [
    [-0.86, 2.25],
    [0.86, 2.25],
    [-0.86, -2.25],
    [0.86, -2.25],
  ];
  for (const [wx, wz] of wheelCoords) {
    const w = new THREE.Mesh(wheelGeo, darkIronMat);
    w.position.set(wx, 0.35, wz);
    const hub = new THREE.Mesh(hubGeo, brassMat);
    w.add(hub);
    group.add(w);
    wheels.push(w);
  }

  return { group, wheels, headlightFront, headlightRear };
}

export function buildShopBooth(
  shopId: ShopId,
  accentHex: string,
  textures: ProceduralTextureSet,
): THREE.Group {
  const group = new THREE.Group();
  const accentColor = new THREE.Color(accentHex);

  const woodMat = new THREE.MeshPhysicalMaterial({
    color: 0x4e301a,
    roughness: 0.58,
    metalness: 0.05,
    clearcoat: 0.22,
  });
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9a441,
    roughness: 0.18,
    metalness: 0.9,
    anisotropy: 0.72,
  });
  const copperMat = new THREE.MeshPhysicalMaterial({
    color: 0xc86d3b,
    roughness: 0.22,
    metalness: 0.88,
    anisotropy: 0.65,
  });
  const fabricMat = new THREE.MeshStandardMaterial({
    map: textures.awningStripeMap,
    color: accentColor,
    roughness: 0.88,
    metalness: 0.02,
  });
  const creamMat = new THREE.MeshStandardMaterial({
    color: 0xf4ead2,
    roughness: 0.52,
  });
  const darkSlateMat = new THREE.MeshStandardMaterial({
    color: 0x1a1715,
    roughness: 0.72,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffe4b8,
    roughness: 0.06,
    metalness: 0.15,
    clearcoat: 0.85,
    transparent: true,
    opacity: 0.38,
  });

  const sh = new THREE.Mesh(
    new THREE.CircleGeometry(2.15, 22).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  sh.position.y = 0.02;
  group.add(sh);

  if (shopId === 'simitci' || shopId === 'kestaneci') {
    const cartColor = shopId === 'simitci' ? 0xa61919 : 0x8a1818;
    const cartBody = new THREE.Mesh(
      new THREE.BoxGeometry(2.05, 0.94, 1.22),
      new THREE.MeshPhysicalMaterial({
        color: cartColor,
        roughness: 0.32,
        metalness: 0.18,
        clearcoat: 0.82,
        clearcoatRoughness: 0.16,
      }),
    );
    cartBody.position.y = 0.72;
    cartBody.castShadow = true;

    const trimBand = new THREE.Mesh(
      new THREE.BoxGeometry(2.12, 0.08, 1.28),
      brassMat,
    );
    trimBand.position.y = 1.18;

    // Curved Brass Push-Cart Handlebar (TubeGeometry)
    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.02, 1.05, -0.4),
      new THREE.Vector3(-1.38, 1.12, -0.35),
      new THREE.Vector3(-1.42, 1.12, 0.35),
      new THREE.Vector3(-1.02, 1.05, 0.4),
    ]);
    const pushHandle = new THREE.Mesh(
      new THREE.TubeGeometry(handleCurve, 16, 0.026, 8, false),
      brassMat,
    );
    group.add(cartBody, trimBand, pushHandle);

    const glassCase = new THREE.Mesh(
      new THREE.BoxGeometry(1.76, 0.72, 1.02),
      glassMat,
    );
    glassCase.position.y = 1.56;
    group.add(glassCase);

    // Brass structural frame corners around glass vitrine
    for (const [fx, fz] of [
      [-0.86, -0.49],
      [0.86, -0.49],
      [-0.86, 0.49],
      [0.86, 0.49],
    ]) {
      const fPost = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.018, 0.74, 6),
        brassMat,
      );
      fPost.position.set(fx, 1.56, fz);
      group.add(fPost);
    }

    if (shopId === 'simitci') {
      const simitMat = new THREE.MeshStandardMaterial({
        color: 0xd98a2b,
        roughness: 0.72,
      });
      const simitGeo = new THREE.TorusGeometry(0.125, 0.042, 8, 16);
      for (let col = 0; col < 3; col++) {
        const rodX = -0.5 + col * 0.42;
        const rod = new THREE.Mesh(
          new THREE.CylinderGeometry(0.015, 0.015, 0.65, 6),
          brassMat,
        );
        rod.position.set(rodX, 1.54, 0.06);
        group.add(rod);
        for (let row = 0; row < 4; row++) {
          const s = new THREE.Mesh(simitGeo, simitMat);
          s.position.set(rodX, 1.3 + row * 0.095, 0.06);
          s.rotation.x = Math.PI / 2;
          group.add(s);
        }
      }
      // Sculpted Lathe Copper Samovar Urn + Tea Saucer + Tulip Tea Glasses + Side Simit Basket
      const samovar = new THREE.Mesh(
        new THREE.LatheGeometry(
          [
            new THREE.Vector2(0.11, 0),
            new THREE.Vector2(0.07, 0.08),
            new THREE.Vector2(0.16, 0.22),
            new THREE.Vector2(0.12, 0.36),
            new THREE.Vector2(0.15, 0.42),
            new THREE.Vector2(0.05, 0.48),
          ],
          14,
        ),
        copperMat,
      );
      samovar.position.set(0.66, 1.22, -0.1);
      group.add(samovar);

      const tray = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.22, 0.02, 16),
        brassMat,
      );
      tray.position.set(0.58, 1.21, 0.26);
      group.add(tray);

      const tulipGeo = new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.032, 0),
          new THREE.Vector2(0.042, 0.04),
          new THREE.Vector2(0.026, 0.08),
          new THREE.Vector2(0.038, 0.12),
        ],
        10,
      );
      const teaMat = new THREE.MeshPhysicalMaterial({
        color: 0x991b1b,
        roughness: 0.12,
        clearcoat: 0.8,
      });
      for (const gx of [0.5, 0.65]) {
        const glass = new THREE.Mesh(tulipGeo, teaMat);
        glass.position.set(gx, 1.22, 0.28);
        group.add(glass);
      }

      const basket = new THREE.Mesh(
        new THREE.CylinderGeometry(0.26, 0.18, 0.28, 12),
        woodMat,
      );
      basket.position.set(1.22, 0.24, 0.25);
      const basketSimit = new THREE.Mesh(simitGeo, simitMat);
      basketSimit.position.set(1.22, 0.4, 0.25);
      basketSimit.rotation.x = Math.PI / 2;
      group.add(basket, basketSimit);
    } else {
      // Kestaneci: glowing charcoal brazier + perforated cylindrical roaster + corn pan + copper chimney
      const brazier = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.36, 0.14, 14),
        new THREE.MeshStandardMaterial({
          color: 0xff5a1f,
          emissive: 0xea3c0c,
          emissiveIntensity: 1.45,
          roughness: 0.45,
        }),
      );
      brazier.position.set(-0.34, 1.25, 0);
      const roasterDrum = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 0.48, 12).rotateZ(Math.PI / 2),
        darkSlateMat,
      );
      roasterDrum.position.set(-0.34, 1.42, 0);
      const chestnutMound = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.22, 1),
        new THREE.MeshStandardMaterial({ color: 0x3b1f12, roughness: 0.52 }),
      );
      chestnutMound.scale.set(1.2, 0.55, 1.0);
      chestnutMound.position.set(-0.34, 1.32, 0.22);

      const cornPan = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.25, 0.18, 12),
        copperMat,
      );
      cornPan.position.set(0.32, 1.3, 0.05);
      const corn = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.055, 0.14, 4, 8),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.42 }),
      );
      corn.rotation.z = Math.PI / 2;
      corn.position.set(0.32, 1.4, 0.05);

      const chimney = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.11, 1.2, 10),
        copperMat,
      );
      chimney.position.set(0.62, 1.78, -0.22);
      const chimneyCap = new THREE.Mesh(
        new THREE.ConeGeometry(0.15, 0.12, 10),
        copperMat,
      );
      chimneyCap.position.set(0.62, 2.45, -0.22);
      const bagStack = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.12, 0.18),
        creamMat,
      );
      bagStack.position.set(0.62, 1.26, 0.24);
      group.add(brazier, roasterDrum, chestnutMound, cornPan, corn, chimney, chimneyCap, bagStack);
    }

    // Spoked Brass Carriage Wheels
    const wheelRimGeo = new THREE.TorusGeometry(0.34, 0.045, 8, 18);
    const spokeGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.64, 6);
    for (const wx of [-1.05, 1.05]) {
      const wheelGroup = new THREE.Group();
      wheelGroup.position.set(wx, 0.35, 0);
      wheelGroup.rotation.y = Math.PI / 2;
      const rim = new THREE.Mesh(wheelRimGeo, brassMat);
      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.12, 10).rotateX(Math.PI / 2),
        darkSlateMat,
      );
      wheelGroup.add(rim, hub);
      for (let sp = 0; sp < 4; sp++) {
        const spoke = new THREE.Mesh(spokeGeo, brassMat);
        spoke.rotation.z = (sp / 4) * Math.PI;
        wheelGroup.add(spoke);
      }
      group.add(wheelGroup);
    }

    const postGeo = new THREE.CylinderGeometry(0.032, 0.032, 1.42, 8);
    for (const [px, pz] of [
      [-0.9, -0.5],
      [0.9, -0.5],
      [-0.9, 0.5],
      [0.9, 0.5],
    ]) {
      const post = new THREE.Mesh(postGeo, brassMat);
      post.position.set(px, 1.88, pz);
      group.add(post);
    }
    const canopy = new THREE.Mesh(
      new THREE.ConeGeometry(1.56, 0.62, 4),
      fabricMat,
    );
    canopy.position.y = 2.82;
    canopy.rotation.y = Math.PI / 4;
    canopy.castShadow = true;
    const canopyFinial = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 10, 8),
      brassMat,
    );
    canopyFinial.position.y = 3.16;
    group.add(canopy, canopyFinial);

    // Crisp Readable Illuminated Wooden/Brass Shop Signboard cleanly outside cart canopy + perpendicular street tabela
    const signTex = textures.shopSignMaps[shopId];
    const cartSignMat = new THREE.MeshStandardMaterial({
      map: signTex,
      emissiveMap: signTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.52,
      roughness: 0.28,
    });
    const cartSignFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.94, 0.44, 0.07),
      brassMat,
    );
    cartSignFrame.position.set(0, 2.48, 1.14);
    const cartSignFace = new THREE.Mesh(
      new THREE.PlaneGeometry(1.86, 0.37),
      cartSignMat,
    );
    cartSignFace.position.set(0, 2.48, 1.18);

    const topStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.032, 0.32, 8),
      brassMat,
    );
    topStem.position.set(0, 3.24, 0);
    const bladeFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.42, 1.72),
      brassMat,
    );
    bladeFrame.position.set(0, 3.45, 0);
    const bladeSideL = new THREE.Mesh(
      new THREE.PlaneGeometry(1.64, 0.35),
      cartSignMat,
    );
    bladeSideL.position.set(-0.045, 3.45, 0);
    bladeSideL.rotation.y = -Math.PI / 2;
    const bladeSideR = new THREE.Mesh(
      new THREE.PlaneGeometry(1.64, 0.35),
      cartSignMat,
    );
    bladeSideR.position.set(0.045, 3.45, 0);
    bladeSideR.rotation.y = Math.PI / 2;
    group.add(cartSignFrame, cartSignFace, topStem, bladeFrame, bladeSideL, bladeSideR);
  } else {
    // Rich Architectural Sidewalk Kiosk / Storefront Booth
    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(2.96, 1.06, 1.5),
      woodMat,
    );
    counter.position.y = 0.53;
    counter.castShadow = true;
    counter.receiveShadow = true;
    group.add(counter);

    // Ornamental lower apron (Iznik tile mosaic for lokumcu/kahveci, carved slate molding otherwise)
    const frontTrim = new THREE.Mesh(
      new THREE.BoxGeometry(2.68, 0.76, 0.08),
      shopId === 'lokumcu' || shopId === 'kahveci'
        ? new THREE.MeshStandardMaterial({
            map: textures.iznikTileMap,
            roughness: 0.38,
          })
        : darkSlateMat,
    );
    frontTrim.position.set(0, 0.52, 0.75);
    group.add(frontTrim);

    // Side brass molding & stone plinth
    const boothPlinth = new THREE.Mesh(
      new THREE.BoxGeometry(3.08, 0.14, 1.6),
      darkSlateMat,
    );
    boothPlinth.position.y = 0.07;
    group.add(boothPlinth);

    const marbleTop = new THREE.Mesh(
      new THREE.BoxGeometry(3.1, 0.1, 1.64),
      creamMat,
    );
    marbleTop.position.y = 1.1;
    group.add(marbleTop);

    // Front corner brass columns + back posts + rear wooden wainscot panel
    for (const [px, pz] of [
      [-1.36, -0.62],
      [1.36, -0.62],
      [-1.36, 0.62],
      [1.36, 0.62],
    ]) {
      const p = new THREE.Mesh(
        new THREE.CylinderGeometry(0.052, 0.058, 2.55, 8),
        brassMat,
      );
      p.position.set(px, 1.28, pz);
      group.add(p);
    }

    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(2.74, 1.45, 0.12),
      woodMat,
    );
    backWall.position.set(0, 1.82, -0.64);
    group.add(backWall);

    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(3.26, 0.18, 1.92),
      fabricMat,
    );
    awning.position.set(0, 2.56, 0.1);
    awning.rotation.x = 0.22;
    awning.castShadow = true;
    const awningValance = new THREE.Mesh(
      new THREE.BoxGeometry(3.26, 0.22, 0.08),
      fabricMat,
    );
    awningValance.position.set(0, 2.34, 1.02);
    group.add(awning, awningValance);

    // Warm Hanging Turkish Lantern under awning
    const hangLantern = new THREE.Mesh(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.02, 0),
          new THREE.Vector2(0.09, 0.08),
          new THREE.Vector2(0.09, 0.18),
          new THREE.Vector2(0.02, 0.24),
        ],
        8,
      ),
      new THREE.MeshStandardMaterial({
        color: 0xffd27d,
        emissive: 0xff9f2e,
        emissiveIntensity: 1.5,
        roughness: 0.2,
      }),
    );
    hangLantern.position.set(0, 2.15, 0.72);
    group.add(hangLantern);

    // Readable Illuminated Brass-Framed Signboard + Projecting Street Tabela on every storefront booth
    const signTex = textures.shopSignMaps[shopId];
    const signMat = new THREE.MeshStandardMaterial({
      map: signTex,
      emissiveMap: signTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.56,
      roughness: 0.28,
    });
    const signBacking = new THREE.Mesh(
      new THREE.BoxGeometry(2.58, 0.58, 0.14),
      brassMat,
    );
    signBacking.position.set(0, 2.94, 0.18);
    const signFront = new THREE.Mesh(
      new THREE.PlaneGeometry(2.48, 0.5),
      signMat,
    );
    signFront.position.set(0, 2.94, 0.255);
    const signBack = new THREE.Mesh(
      new THREE.PlaneGeometry(2.48, 0.5),
      signMat,
    );
    signBack.position.set(0, 2.94, 0.105);
    signBack.rotation.y = Math.PI;

    const tabelaArm = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.05, 0.72),
      brassMat,
    );
    tabelaArm.position.set(1.42, 2.55, 0.84);
    const tabelaFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.44, 1.32),
      brassMat,
    );
    tabelaFrame.position.set(1.42, 2.28, 0.92);
    const tabelaLeft = new THREE.Mesh(
      new THREE.PlaneGeometry(1.24, 0.37),
      signMat,
    );
    tabelaLeft.position.set(1.375, 2.28, 0.92);
    tabelaLeft.rotation.y = -Math.PI / 2;
    const tabelaRight = new THREE.Mesh(
      new THREE.PlaneGeometry(1.24, 0.37),
      signMat,
    );
    tabelaRight.position.set(1.465, 2.28, 0.92);
    tabelaRight.rotation.y = Math.PI / 2;
    group.add(
      signBacking,
      signFront,
      signBack,
      tabelaArm,
      tabelaFrame,
      tabelaLeft,
      tabelaRight,
    );

    if (shopId === 'kitapci') {
      const shelfBack = new THREE.Mesh(
        new THREE.BoxGeometry(2.3, 0.9, 0.32),
        woodMat,
      );
      shelfBack.position.set(0, 1.58, -0.35);
      group.add(shelfBack);
      const bookColors = [0x991b1b, 0x1e40af, 0x065f46, 0xb45309, 0x4c1d95];
      for (let tier = 0; tier < 2; tier++) {
        for (let b = 0; b < 9; b++) {
          const bk = new THREE.Mesh(
            new THREE.BoxGeometry(0.14, 0.25 + (b % 3) * 0.04, 0.2),
            new THREE.MeshStandardMaterial({
              color: bookColors[(b + tier * 2) % bookColors.length],
              roughness: 0.78,
            }),
          );
          bk.position.set(
            -0.92 + b * 0.22,
            1.28 + tier * 0.38,
            tier === 0 ? 0.15 : -0.25,
          );
          bk.rotation.z = b % 4 === 0 ? 0.14 : 0;
          group.add(bk);
        }
      }
      // Open leather-bound manuscript on slanted brass lectern
      const openBook = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.04, 0.32),
        creamMat,
      );
      openBook.position.set(-0.95, 1.24, 0.38);
      openBook.rotation.x = 0.28;
      const lampStem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.06, 0.35, 8),
        brassMat,
      );
      lampStem.position.set(1.05, 1.32, 0.18);
      const lampShade = new THREE.Mesh(
        new THREE.ConeGeometry(0.16, 0.14, 10),
        new THREE.MeshStandardMaterial({
          color: 0x059669,
          emissive: 0x34d399,
          emissiveIntensity: 0.75,
        }),
      );
      lampShade.position.set(1.05, 1.48, 0.18);
      // Vintage brass terrestrial globe on counter corner
      const globeStand = new THREE.Mesh(
        new THREE.TorusGeometry(0.14, 0.015, 6, 16, Math.PI * 1.2),
        brassMat,
      );
      globeStand.position.set(0.65, 1.34, 0.38);
      const globeOrb = new THREE.Mesh(
        new THREE.SphereGeometry(0.115, 12, 10),
        new THREE.MeshStandardMaterial({ color: 0xd9c298, roughness: 0.65 }),
      );
      globeOrb.position.set(0.65, 1.34, 0.38);
      group.add(openBook, lampStem, lampShade, globeStand, globeOrb);
    } else if (shopId === 'kahveci') {
      const sandTray = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.18, 0.75),
        copperMat,
      );
      sandTray.position.set(-0.4, 1.22, 0.12);
      const sandBed = new THREE.Mesh(
        new THREE.BoxGeometry(1.05, 0.12, 0.66),
        new THREE.MeshStandardMaterial({
          color: 0xd6b888,
          emissive: 0xb45309,
          emissiveIntensity: 0.38,
          roughness: 0.9,
        }),
      );
      sandBed.position.set(-0.4, 1.28, 0.12);
      group.add(sandTray, sandBed);

      const cezveGeo = new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.075, 0),
          new THREE.Vector2(0.055, 0.1),
          new THREE.Vector2(0.065, 0.16),
        ],
        10,
      );
      for (const cx of [-0.65, -0.35, -0.1]) {
        const cezve = new THREE.Mesh(cezveGeo, copperMat);
        cezve.position.set(cx, 1.32, 0.12);
        const cHandle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.01, 0.01, 0.24, 6),
          brassMat,
        );
        cHandle.rotation.z = -1.1;
        cHandle.position.set(cx + 0.12, 1.42, 0.12);
        group.add(cezve, cHandle);
      }
      // Tall brass Ottoman coffee grinder & urn + porcelain fincan saucer cups
      const grinder = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.09, 0.34, 10),
        brassMat,
      );
      grinder.position.set(0.32, 1.32, 0.24);
      const urn = new THREE.Mesh(
        new THREE.LatheGeometry(
          [
            new THREE.Vector2(0.14, 0),
            new THREE.Vector2(0.1, 0.1),
            new THREE.Vector2(0.2, 0.26),
            new THREE.Vector2(0.11, 0.44),
            new THREE.Vector2(0.14, 0.5),
          ],
          12,
        ),
        copperMat,
      );
      urn.position.set(0.76, 1.15, 0.06);
      for (const fx of [0.98, 1.18]) {
        const saucer = new THREE.Mesh(
          new THREE.CylinderGeometry(0.065, 0.045, 0.015, 10),
          creamMat,
        );
        saucer.position.set(fx, 1.16, 0.34);
        const cup = new THREE.Mesh(
          new THREE.CylinderGeometry(0.036, 0.025, 0.055, 10),
          creamMat,
        );
        cup.position.set(fx, 1.19, 0.34);
        group.add(saucer, cup);
      }
      group.add(grinder, urn);
    } else if (shopId === 'plakci') {
      const deck = new THREE.Mesh(
        new THREE.BoxGeometry(0.78, 0.14, 0.62),
        woodMat,
      );
      deck.position.set(-0.45, 1.2, 0.14);
      const platter = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.22, 0.03, 20),
        new THREE.MeshPhysicalMaterial({
          color: 0x0f0f10,
          roughness: 0.2,
          clearcoat: 0.85,
        }),
      );
      platter.position.set(-0.5, 1.29, 0.14);
      const centerLabel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.034, 14),
        new THREE.MeshStandardMaterial({ color: 0xe11d48 }),
      );
      centerLabel.position.set(-0.5, 1.29, 0.14);
      // Iconic Curved Brass Gramophone Horn + Swan Neck + Vintage Tube Radio
      const swanCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.22, 1.28, 0.0),
        new THREE.Vector3(-0.18, 1.56, -0.04),
        new THREE.Vector3(-0.34, 1.66, 0.06),
      ]);
      const gramNeck = new THREE.Mesh(
        new THREE.TubeGeometry(swanCurve, 12, 0.025, 8, false),
        brassMat,
      );
      const gramBell = new THREE.Mesh(
        new THREE.LatheGeometry(
          [
            new THREE.Vector2(0.03, 0),
            new THREE.Vector2(0.09, 0.14),
            new THREE.Vector2(0.24, 0.28),
          ],
          14,
        ),
        brassMat,
      );
      gramBell.position.set(-0.34, 1.66, 0.06);
      gramBell.rotation.x = Math.PI / 2.6;
      gramBell.rotation.z = 0.45;

      const radioBody = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, 0.28, 0.24),
        woodMat,
      );
      radioBody.position.set(-1.05, 1.29, 0.06);
      const radioDial = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.1, 0.02),
        new THREE.MeshStandardMaterial({
          color: 0xffd799,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.85,
        }),
      );
      radioDial.position.set(-1.05, 1.29, 0.185);

      const lpCrate = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.3, 0.52),
        woodMat,
      );
      lpCrate.position.set(0.55, 1.28, 0.15);
      group.add(deck, platter, centerLabel, gramNeck, gramBell, radioBody, radioDial, lpCrate);
      const sleeveCols = [0xe11d48, 0xf59e0b, 0x38bdf8, 0xfef3c7];
      for (let r = 0; r < 5; r++) {
        const sleeve = new THREE.Mesh(
          new THREE.BoxGeometry(0.03, 0.34, 0.42),
          new THREE.MeshStandardMaterial({ color: sleeveCols[r % 4] }),
        );
        sleeve.position.set(0.34 + r * 0.1, 1.34, 0.15);
        sleeve.rotation.z = 0.1;
        group.add(sleeve);
      }
    } else {
      // Lokumcu: glass Turkish delight vitrine + pistachio/rose trays + sherbet urn + brass twin-pan scales
      const vitrine = new THREE.Mesh(
        new THREE.BoxGeometry(1.55, 0.46, 0.72),
        glassMat,
      );
      vitrine.position.set(-0.35, 1.38, 0.12);
      group.add(vitrine);
      const trayCols = [0x86efac, 0xfda4af, 0xfde68a];
      for (let t = 0; t < 3; t++) {
        const tray = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 0.14, 0.52),
          new THREE.MeshStandardMaterial({ color: trayCols[t], roughness: 0.45 }),
        );
        tray.position.set(-0.82 + t * 0.48, 1.23, 0.12);
        const topRow = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.09, 0.34),
          new THREE.MeshStandardMaterial({ color: trayCols[t], roughness: 0.4 }),
        );
        topRow.position.set(-0.82 + t * 0.48, 1.34, 0.12);
        group.add(tray, topRow);
      }
      const scalePost = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.08, 0.45, 8),
        brassMat,
      );
      scalePost.position.set(0.78, 1.36, 0.12);
      const scaleBeam = new THREE.Mesh(
        new THREE.BoxGeometry(0.44, 0.025, 0.025),
        brassMat,
      );
      scaleBeam.position.set(0.78, 1.56, 0.12);
      for (const px of [0.58, 0.98]) {
        const pan = new THREE.Mesh(
          new THREE.CylinderGeometry(0.09, 0.06, 0.03, 12),
          brassMat,
        );
        pan.position.set(px, 1.34, 0.12);
        group.add(pan);
      }
      const sherbetCarafe = new THREE.Mesh(
        new THREE.LatheGeometry(
          [
            new THREE.Vector2(0.08, 0),
            new THREE.Vector2(0.14, 0.18),
            new THREE.Vector2(0.05, 0.34),
            new THREE.Vector2(0.09, 0.42),
          ],
          12,
        ),
        new THREE.MeshPhysicalMaterial({
          color: 0xe11d48,
          roughness: 0.12,
          clearcoat: 0.9,
        }),
      );
      sherbetCarafe.position.set(1.18, 1.15, 0.16);
      group.add(scalePost, scaleBeam, sherbetCarafe);
    }
  }

  const keeper = buildCharacterRig({
    coatColor: accentColor.getHex(),
    pantsColor: 0x262626,
    accentColor: 0xf4ead2,
    hatStyle: shopId === 'simitci' || shopId === 'kestaneci' ? 'kasket' : undefined,
    hairStyle: shopId === 'lokumcu' ? 'bun' : 'short',
    hasMustache: shopId === 'simitci' || shopId === 'kestaneci' || shopId === 'kahveci',
    hasScarf: shopId === 'kahveci' || shopId === 'kitapci',
    contactShadowMap: textures.contactShadowMap,
  });
  keeper.group.position.set(0, 0, -0.95);
  group.add(keeper.group);

  return group;
}

function buildPeraBench(
  ironMat: THREE.Material,
  woodMat: THREE.Material,
): THREE.Group {
  const bench = new THREE.Group();

  // Contoured wooden slats (3 seat + 2 backrest slats)
  for (let s = 0; s < 3; s++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.055, 0.15), woodMat);
    slat.position.set(0, 0.46, -0.16 + s * 0.18);
    bench.add(slat);
  }
  for (let b = 0; b < 2; b++) {
    const backSlat = new THREE.Mesh(
      new THREE.BoxGeometry(2.15, 0.16, 0.055),
      woodMat,
    );
    backSlat.position.set(0, 0.66 + b * 0.2, -0.26 - b * 0.03);
    backSlat.rotation.x = -0.16;
    bench.add(backSlat);
  }

  // Curved cast-iron end frames & scrolled armrests
  const armShape = new THREE.Shape();
  armShape.moveTo(-0.28, 0);
  armShape.lineTo(0.26, 0);
  armShape.lineTo(0.28, 0.56);
  armShape.quadraticCurveTo(0.26, 0.68, 0.08, 0.66);
  armShape.lineTo(-0.22, 0.64);
  armShape.lineTo(-0.3, 0.92);
  armShape.lineTo(-0.36, 0.92);
  armShape.lineTo(-0.28, 0.44);
  armShape.closePath();

  const armGeo = new THREE.ExtrudeGeometry(armShape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 1,
  });
  armGeo.rotateY(Math.PI / 2);

  for (const lx of [-0.95, 0.9]) {
    const sideFrame = new THREE.Mesh(armGeo, ironMat);
    sideFrame.position.set(lx, 0, 0);
    bench.add(sideFrame);
  }

  return bench;
}

function buildCafeBistroSet(
  ironMat: THREE.Material,
  marbleMat: THREE.Material,
  woodMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();

  // Lathe pedestal table
  const pedProfile = [
    new THREE.Vector2(0.28, 0),
    new THREE.Vector2(0.18, 0.06),
    new THREE.Vector2(0.06, 0.14),
    new THREE.Vector2(0.045, 0.68),
    new THREE.Vector2(0.24, 0.72),
  ];
  const pedestal = new THREE.Mesh(new THREE.LatheGeometry(pedProfile, 12), ironMat);
  const top = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 0.045, 16),
    marbleMat,
  );
  top.position.y = 0.74;
  const cup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.045, 0.09, 10),
    marbleMat,
  );
  cup.position.set(0.12, 0.8, 0.08);
  g.add(pedestal, top, cup);

  // Two small sidewalk bistro chairs
  for (const cx of [-0.72, 0.72]) {
    const chair = new THREE.Group();
    chair.position.set(cx, 0, 0);
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 12), woodMat);
    seat.position.y = 0.46;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.14, 0.46, 8), ironMat);
    post.position.y = 0.23;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.36), ironMat);
    back.position.set(cx < 0 ? -0.19 : 0.19, 0.68, 0);
    chair.add(seat, post, back);
    g.add(chair);
  }
  return g;
}

export function buildIstiklalEnvironment(
  scene: THREE.Scene,
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): {
  crates: CrateEntity[];
  pigeons: PigeonEntity[];
  cats: CatEntity[];
  seagulls: SeagullEntity[];
  missionBeacon: THREE.Group;
} {
  // 1. Extended Urban Ground Plane + 480m Granite Cobblestone Avenue + Raised Sidewalks
  const groundOuter = new THREE.Mesh(
    new THREE.PlaneGeometry(340, 620),
    new THREE.MeshStandardMaterial({
      color: 0x1c1715,
      roughness: 0.92,
      metalness: 0.04,
    }),
  );
  groundOuter.rotation.x = -Math.PI / 2;
  groundOuter.position.y = -0.04;
  groundOuter.receiveShadow = !isSoftwareGl;
  scene.add(groundOuter);

  const avenueFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(24.5, 492),
    new THREE.MeshStandardMaterial({
      map: textures.cobbleMap,
      roughnessMap: textures.cobbleRoughnessMap,
      roughness: 0.95,
      bumpMap: textures.cobbleBump,
      bumpScale: 0.08,
      color: 0xffffff,
      metalness: 0.08,
    }),
  );
  avenueFloor.rotation.x = -Math.PI / 2;
  avenueFloor.position.y = 0;
  avenueFloor.receiveShadow = !isSoftwareGl;
  scene.add(avenueFloor);

  // Flanking Travertine/Stone Sidewalks (East & West up to Tünel / Galata Square entrance z=228)
  const sidewalkMat = new THREE.MeshStandardMaterial({
    map: textures.sidewalkMap,
    color: 0xffffff,
    roughness: 0.72,
    metalness: 0.04,
  });
  for (const sx of [-9.2, 9.2]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.06, 468), sidewalkMat);
    sw.position.set(sx, 0.03, -6);
    sw.receiveShadow = !isSoftwareGl;
    scene.add(sw);
  }

  // Galata Kulesi Meydanı Wide Cobblestone & Travertine Plaza Floor (z = 228..298)
  const plazaCobbleMap = textures.cobbleMap.clone();
  plazaCobbleMap.needsUpdate = true;
  plazaCobbleMap.repeat.set(6, 9);
  const plazaCobbleBump = textures.cobbleBump.clone();
  plazaCobbleBump.needsUpdate = true;
  plazaCobbleBump.repeat.set(6, 9);

  const galataPlazaFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 72),
    new THREE.MeshStandardMaterial({
      map: plazaCobbleMap,
      roughness: 0.88,
      bumpMap: plazaCobbleBump,
      bumpScale: 0.07,
      color: 0xffffff,
    }),
  );
  galataPlazaFloor.rotation.x = -Math.PI / 2;
  galataPlazaFloor.position.set(0, 0.01, 264);
  galataPlazaFloor.receiveShadow = !isSoftwareGl;
  scene.add(galataPlazaFloor);

  const plazaRing = new THREE.Mesh(
    new THREE.RingGeometry(8.2, 13.5, 32).rotateX(-Math.PI / 2),
    sidewalkMat,
  );
  plazaRing.position.set(2.5, 0.025, 276);
  scene.add(plazaRing);

  // Side Passage & Courtyard Floors (Çiçek Pasajı, Atlas Pasajı, St. Antuan, Asmalımescit)
  const passageFloorMat = new THREE.MeshStandardMaterial({
    color: 0x766959,
    roughness: 0.45,
    metalness: 0.08,
  });
  for (const [px, pz, pw, pd] of [
    [-14.5, -62, 7, 12],
    [14.5, 36, 7, 12],
    [15.0, 72, 8, 12],
    [-14.5, 148, 7, 12],
  ]) {
    const pFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(pw, pd),
      passageFloorMat,
    );
    pFloor.rotation.x = -Math.PI / 2;
    pFloor.position.set(px, 0.02, pz);
    pFloor.receiveShadow = !isSoftwareGl;
    scene.add(pFloor);
  }

  // 2. Central Steel Tram Rails + Sleepers + High Overhead Catenary Wires (444m route)
  const railMat = new THREE.MeshStandardMaterial({
    color: 0xaab4bf,
    roughness: 0.22,
    metalness: 0.92,
  });
  const railGeo = new THREE.BoxGeometry(0.11, 0.05, 444);
  for (const rx of [-0.72, 0.72]) {
    const rail = new THREE.Mesh(railGeo, railMat);
    rail.position.set(rx, 0.025, 0);
    scene.add(rail);
  }

  const sleeperCount = 260;
  const sleeperGeo = new THREE.BoxGeometry(1.9, 0.03, 0.22);
  const sleeperMat = new THREE.MeshStandardMaterial({
    color: 0x3b332c,
    roughness: 0.88,
  });
  const sleepers = new THREE.InstancedMesh(
    sleeperGeo,
    sleeperMat,
    sleeperCount,
  );
  const dummy = new THREE.Object3D();
  for (let i = 0; i < sleeperCount; i++) {
    dummy.position.set(0, 0.012, -220 + i * 1.7);
    dummy.updateMatrix();
    sleepers.setMatrixAt(i, dummy.matrix);
  }
  sleepers.instanceMatrix.needsUpdate = true;
  sleepers.computeBoundingSphere();
  scene.add(sleepers);

  const wireMat = new THREE.MeshStandardMaterial({
    color: 0x22201e,
    roughness: 0.4,
    metalness: 0.8,
  });
  const mainContactWire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 448, 6).rotateX(Math.PI / 2),
    wireMat,
  );
  mainContactWire.position.set(0, 5.85, 0);
  scene.add(mainContactWire);

  for (let wz = -210; wz <= 210; wz += 35) {
    const crossCable = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.011, 23, 6).rotateZ(Math.PI / 2),
      wireMat,
    );
    crossCable.position.set(0, 6.05, wz);
    scene.add(crossCable);
  }

  // 3. Pera Historic Buildings (with Neo-Gothic Brick Variant, Cornices, Open Balconies & Awnings)
  const warmMat = new THREE.MeshStandardMaterial({
    map: textures.facadeWarmMap,
    bumpMap: textures.facadeBump,
    bumpScale: 0.08,
    color: 0xffffff,
    roughness: 0.84,
    metalness: 0.03,
  });
  const ochreMat = new THREE.MeshStandardMaterial({
    map: textures.facadeOchreMap,
    bumpMap: textures.facadeBump,
    bumpScale: 0.08,
    color: 0xffffff,
    roughness: 0.82,
    metalness: 0.03,
  });
  const brickMat = new THREE.MeshStandardMaterial({
    map: textures.facadeBrickMap,
    bumpMap: textures.facadeBump,
    bumpScale: 0.08,
    color: 0xffffff,
    roughness: 0.85,
    metalness: 0.04,
  });
  const stoneTrimMat = new THREE.MeshStandardMaterial({
    color: 0xb9aa94,
    roughness: 0.72,
    metalness: 0.05,
  });
  const mansardSlateMat = new THREE.MeshStandardMaterial({
    color: 0x353c45,
    roughness: 0.65,
    metalness: 0.18,
  });
  const ironBalconyMat = new THREE.MeshStandardMaterial({
    color: 0x1a1918,
    roughness: 0.34,
    metalness: 0.82,
  });

  const shopWindowGlowMat = new THREE.MeshPhysicalMaterial({
    map: textures.storefrontGlassMap,
    emissiveMap: textures.storefrontGlassMap,
    color: 0xffffff,
    emissive: 0xffd18c,
    emissiveIntensity: 0.72,
    roughness: 0.08,
    metalness: 0.16,
    clearcoat: 0.85,
  });
  const cumbaWindowMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9a86c,
    emissive: 0xb86d24,
    emissiveIntensity: 0.42,
    roughness: 0.14,
    metalness: 0.28,
    clearcoat: 0.85,
  });
  const shopFrameMat = new THREE.MeshStandardMaterial({
    color: 0x1d1713,
    roughness: 0.42,
    metalness: 0.65,
  });
  const chimneyBrickMat = new THREE.MeshStandardMaterial({
    color: 0x7c3626,
    roughness: 0.88,
  });
  const brassAccentMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9a441,
    roughness: 0.22,
    metalness: 0.88,
    anisotropy: 0.65,
  });

  const buildFacadeBlock = (
    x: number,
    zStart: number,
    zEnd: number,
    seed: number,
  ) => {
    let cursor = zStart;
    let idx = 0;
    const mats = [warmMat, ochreMat, brickMat];
    while (cursor < zEnd - 1) {
      const segLen = Math.min(13 + ((seed + idx * 7) % 6), zEnd - cursor);
      const height = 13.8 + ((seed * 3 + idx * 5) % 6);
      const depth = 11.5;
      const centerZ = cursor + segLen * 0.5;
      const mat = mats[(idx + seed) % 3 === 2 ? 2 : (idx + seed) % 2];
      const inwardSign = x < 0 ? 1 : -1;
      const faceX = inwardSign * (depth * 0.5);

      const bGroup = new THREE.Group();
      bGroup.position.set(x, 0, centerZ);

      const mainBlock = new THREE.Mesh(
        new THREE.BoxGeometry(depth, height, segLen - 0.16),
        mat,
      );
      mainBlock.position.y = height * 0.5;
      mainBlock.castShadow = !isSoftwareGl;
      mainBlock.receiveShadow = !isSoftwareGl;
      bGroup.add(mainBlock);

      // Ground-floor dark-bronze framed Beyoğlu storefront vitrines with interior shelf/pendant lighting
      const vitrine = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 2.55, segLen * 0.72),
        shopWindowGlowMat,
      );
      vitrine.position.set(faceX + inwardSign * 0.04, 1.85, 0);
      const transom = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.14, segLen * 0.74),
        shopFrameMat,
      );
      transom.position.set(faceX + inwardSign * 0.08, 2.55, 0);
      const shopSill = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, 0.55, segLen * 0.76),
        stoneTrimMat,
      );
      shopSill.position.set(faceX + inwardSign * 0.08, 0.3, 0);
      bGroup.add(vitrine, transom, shopSill);

      for (let m = -2; m <= 2; m++) {
        const mullion = new THREE.Mesh(
          new THREE.BoxGeometry(0.22, 2.75, 0.16),
          shopFrameMat,
        );
        mullion.position.set(faceX + inwardSign * 0.08, 1.9, m * (segLen * 0.17));
        bGroup.add(mullion);
      }

      for (const pzSign of [-1, 0, 1]) {
        const pilaster = new THREE.Mesh(
          new THREE.BoxGeometry(0.4, height, 0.64),
          stoneTrimMat,
        );
        pilaster.position.set(
          faceX + inwardSign * 0.06,
          height * 0.5,
          pzSign * (segLen * 0.44),
        );
        const cap = new THREE.Mesh(
          new THREE.BoxGeometry(0.54, 0.34, 0.8),
          stoneTrimMat,
        );
        cap.position.set(
          faceX + inwardSign * 0.1,
          height - 0.2,
          pzSign * (segLen * 0.44),
        );
        bGroup.add(pilaster, cap);
      }

      // Traditional Istanbul projecting 3D "Cumba" (oriel bay window) with pediment & brackets
      if ((idx + seed) % 2 === 0 && segLen >= 10) {
        const cumbaLen = segLen * 0.42;
        const cumbaBox = new THREE.Mesh(
          new THREE.BoxGeometry(0.95, 5.4, cumbaLen),
          mat,
        );
        cumbaBox.position.set(faceX + inwardSign * 0.46, 9.4, 0);
        const cumbaWin = new THREE.Mesh(
          new THREE.BoxGeometry(0.12, 3.3, cumbaLen * 0.72),
          cumbaWindowMat,
        );
        cumbaWin.position.set(faceX + inwardSign * 0.92, 9.5, 0);
        for (const mz of [-0.24, 0, 0.24]) {
          const cMullion = new THREE.Mesh(
            new THREE.BoxGeometry(0.18, 3.45, 0.12),
            shopFrameMat,
          );
          cMullion.position.set(
            faceX + inwardSign * 0.94,
            9.5,
            mz * cumbaLen,
          );
          bGroup.add(cMullion);
        }
        const cTransom = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 0.13, cumbaLen * 0.76),
          shopFrameMat,
        );
        cTransom.position.set(faceX + inwardSign * 0.94, 9.7, 0);
        bGroup.add(cTransom);
        const cumbaCrown = new THREE.Mesh(
          new THREE.BoxGeometry(1.22, 0.36, cumbaLen + 0.32),
          stoneTrimMat,
        );
        cumbaCrown.position.set(faceX + inwardSign * 0.52, 12.22, 0);
        const cumbaCorbel = new THREE.Mesh(
          new THREE.BoxGeometry(0.85, 0.36, cumbaLen * 0.88),
          stoneTrimMat,
        );
        cumbaCorbel.position.set(faceX + inwardSign * 0.38, 6.56, 0);
        bGroup.add(cumbaBox, cumbaWin, cumbaCrown, cumbaCorbel);
      }

      const cornice = new THREE.Mesh(
        new THREE.BoxGeometry(depth + 0.82, 0.6, segLen + 0.14),
        stoneTrimMat,
      );
      cornice.position.y = height + 0.25;
      bGroup.add(cornice);

      const mansard = new THREE.Mesh(
        new THREE.CylinderGeometry(
          (segLen - 0.8) * 0.5,
          (segLen - 0.2) * 0.55,
          2.25,
          4,
        ),
        mansardSlateMat,
      );
      mansard.rotation.y = Math.PI / 4;
      mansard.scale.set((depth / Math.max(1, segLen)) * 1.15, 1, 1.15);
      mansard.position.y = height + 1.55;
      bGroup.add(mansard);

      const dormer = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 1.35, 1.9),
        stoneTrimMat,
      );
      dormer.position.set(faceX * 0.72, height + 1.4, -segLen * 0.18);
      const chimney = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 1.85, 0.95),
        chimneyBrickMat,
      );
      chimney.position.set(-faceX * 0.25, height + 2.4, segLen * 0.22);
      bGroup.add(dormer, chimney);

      // Projecting Pera balcony with carved stone console brackets + wrought-iron rails
      const balcX = inwardSign * (depth * 0.5 + 0.45);
      const balcLen = segLen * 0.48;
      const balcSlab = new THREE.Mesh(
        new THREE.BoxGeometry(1.02, 0.16, balcLen),
        stoneTrimMat,
      );
      balcSlab.position.set(balcX, 5.1, 0);
      for (const bz of [-balcLen * 0.36, balcLen * 0.36]) {
        const bracket = new THREE.Mesh(
          new THREE.BoxGeometry(0.7, 0.42, 0.22),
          stoneTrimMat,
        );
        bracket.position.set(balcX - inwardSign * 0.14, 4.82, bz);
        bGroup.add(bracket);
      }
      const balcRailTop = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.07, balcLen),
        ironBalconyMat,
      );
      balcRailTop.position.set(balcX + inwardSign * 0.46, 5.82, 0);
      const balcRailMid = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.04, balcLen),
        ironBalconyMat,
      );
      balcRailMid.position.set(balcX + inwardSign * 0.46, 5.45, 0);
      bGroup.add(balcSlab, balcRailTop, balcRailMid);

      for (let p = 0; p < 7; p++) {
        const pz = -balcLen * 0.45 + (p / 6) * (balcLen * 0.9);
        const baluster = new THREE.Mesh(
          new THREE.BoxGeometry(0.045, 0.68, 0.045),
          ironBalconyMat,
        );
        baluster.position.set(balcX + inwardSign * 0.46, 5.48, pz);
        bGroup.add(baluster);
      }

      // Striped Beyoğlu fabric café awning + drop valance fringe
      const awningColor =
        (idx + seed) % 3 === 0
          ? 0xa12828
          : (idx + seed) % 3 === 1
            ? 0x245943
            : 0x334766;
      const awningMat = new THREE.MeshStandardMaterial({
        map: textures.awningStripeMap,
        color: awningColor,
        roughness: 0.86,
      });
      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.12, segLen * 0.78),
        awningMat,
      );
      awning.position.set(inwardSign * (depth * 0.5 + 0.65), 3.74, 0);
      awning.rotation.z = inwardSign * -0.28;
      const valance = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.24, segLen * 0.78),
        awningMat,
      );
      valance.position.set(inwardSign * (depth * 0.5 + 1.32), 3.44, 0);
      bGroup.add(awning, valance);

      scene.add(bGroup);
      cursor += segLen;
      idx++;
    }
  };

  // West Facade Blocks (opening into Galata Meydanı past z=228; passage cutouts at Çiçek & Asmalımescit)
  buildFacadeBlock(-17.2, -240, -68, 1);
  buildFacadeBlock(-17.2, -56, 142, 2);
  buildFacadeBlock(-17.2, 154, 228, 3);

  // East Facade Blocks (opening into Galata Meydanı past z=228; passage cutouts at Atlas & St. Antuan)
  buildFacadeBlock(17.2, -240, 30, 4);
  buildFacadeBlock(17.2, 42, 66, 5);
  buildFacadeBlock(17.2, 78, 228, 6);

  // Galata Kulesi Meydanı Framing Historic Perimeter Buildings (x = ±24.8, z = 232..290)
  buildFacadeBlock(-24.8, 230, 292, 7);
  buildFacadeBlock(24.8, 230, 292, 8);

  const buildPassageArch = (
    x: number,
    z: number,
    glowHex: number,
    isGothicChurch = false,
  ) => {
    const archGroup = new THREE.Group();
    archGroup.position.set(x, 0, z);
    const dir = x < 0 ? -1 : 1;

    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(6, isGothicChurch ? 18 : 13, 12),
      isGothicChurch ? brickMat : warmMat,
    );
    backWall.position.set(dir * 8.2, isGothicChurch ? 9 : 6.5, 0);

    const portalHeader = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 2.8, 10.6),
      stoneTrimMat,
    );
    portalHeader.position.set(0, 6.2, 0);

    // Sculpted flanking archway piers
    for (const pz of [-4.8, 4.8]) {
      const pier = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 6.2, 1.0),
        stoneTrimMat,
      );
      pier.position.set(0, 3.1, pz);
      archGroup.add(pier);
    }

    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 1.15, 6.4),
      new THREE.MeshStandardMaterial({
        color: 0x191410,
        emissive: glowHex,
        emissiveIntensity: 0.95,
      }),
    );
    signBoard.position.set(0, 5.0, 0);

    const vaultRoof = new THREE.Mesh(
      new THREE.CylinderGeometry(4.8, 4.8, 7.2, 12, 1, false, 0, Math.PI),
      new THREE.MeshStandardMaterial({
        color: 0xffdf9e,
        emissive: 0xffb347,
        emissiveIntensity: 0.28,
        transparent: true,
        opacity: 0.52,
      }),
    );
    vaultRoof.rotation.z = Math.PI / 2;
    vaultRoof.position.set(dir * 3.8, 7.8, 0);
    archGroup.add(backWall, portalHeader, signBoard, vaultRoof);

    // St. Antuan Neo-Gothic Basilica: Pointed Gothic portal, radial rose-window tracery, buttresses & belfry lanterns
    if (isGothicChurch) {
      const roseOuter = new THREE.Mesh(
        new THREE.TorusGeometry(1.45, 0.14, 8, 20),
        stoneTrimMat,
      );
      roseOuter.rotation.y = Math.PI / 2;
      roseOuter.position.set(dir * 5.0, 12.2, 0);
      const roseRing = new THREE.Mesh(
        new THREE.CircleGeometry(1.4, 18),
        new THREE.MeshStandardMaterial({
          color: 0xffcb78,
          emissive: 0xff9a3c,
          emissiveIntensity: 0.85,
          side: THREE.DoubleSide,
        }),
      );
      roseRing.rotation.y = Math.PI / 2;
      roseRing.position.set(dir * 4.95, 12.2, 0);

      for (let sp = 0; sp < 4; sp++) {
        const spoke = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 2.75, 0.12),
          stoneTrimMat,
        );
        spoke.position.set(dir * 5.02, 12.2, 0);
        spoke.rotation.x = (sp / 4) * Math.PI;
        archGroup.add(spoke);
      }

      const gothicGable = new THREE.Mesh(
        new THREE.ConeGeometry(4.4, 3.8, 4),
        brickMat,
      );
      gothicGable.position.set(dir * 5.2, 18.2, 0);
      gothicGable.rotation.y = Math.PI / 4;
      archGroup.add(roseOuter, roseRing, gothicGable);

      const spireMat = new THREE.MeshStandardMaterial({
        color: 0x3b3532,
        roughness: 0.65,
      });
      for (const sz of [-3.8, 3.8]) {
        const belfry = new THREE.Mesh(
          new THREE.BoxGeometry(2.1, 4.2, 2.1),
          brickMat,
        );
        belfry.position.set(dir * 6.5, 17.5, sz);
        const spire = new THREE.Mesh(new THREE.ConeGeometry(1.25, 6.0, 4), spireMat);
        spire.position.set(dir * 6.5, 22.4, sz);
        spire.rotation.y = Math.PI / 4;
        const finial = new THREE.Mesh(
          new THREE.CylinderGeometry(0.05, 0.08, 1.1, 6),
          brassAccentMat,
        );
        finial.position.set(dir * 6.5, 25.8, sz);
        archGroup.add(belfry, spire, finial);
      }
    }

    scene.add(archGroup);
  };

  buildPassageArch(-11.6, -62, 0xf59e0b, false); // Çiçek Pasajı
  buildPassageArch(11.6, 36, 0xe11d48, false); // Atlas Pasajı
  buildPassageArch(11.6, 72, 0xffaa44, true); // St. Antuan Katolik Kilisesi
  buildPassageArch(-11.6, 148, 0x10b981, false); // Asmalımescit

  // 4. Real Beyoğlu Landmarks (Taksim Monument, Ağa Camii, Galatasaray Gate, Tünel Station, Galata Tower)
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0xd0c4b0,
    roughness: 0.56,
  });
  const bronzeMat = new THREE.MeshPhysicalMaterial({
    color: 0x4b3b2d,
    roughness: 0.3,
    metalness: 0.84,
    clearcoat: 0.25,
  });

  // 4a. Taksim Republic Monument (Multi-tiered Plinth, Beveled Limestone Arch, Bronze Friezes & 5 Sculpted Figures)
  const monument = new THREE.Group();
  monument.position.set(0, 0, -232);
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.65, 8.2), plinthMat);
  step1.position.y = 0.32;
  const step2 = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.95, 6.2), plinthMat);
  step2.position.y = 1.12;
  const step3 = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.55, 4.2), plinthMat);
  step3.position.y = 1.86;

  // Twin beveled limestone arch piers + vaulted arch crown + side bronze reliefs
  for (const px of [-1.7, 1.7]) {
    const pier = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 6.4, 2.9),
      plinthMat,
    );
    pier.position.set(px, 5.2, 0);
    const relief = new THREE.Mesh(
      new THREE.BoxGeometry(1.22, 2.2, 1.8),
      bronzeMat,
    );
    relief.position.set(px, 4.1, 0);
    monument.add(pier, relief);
  }
  const archCore = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 4.6, 2.3),
    plinthMat,
  );
  archCore.position.y = 4.3;
  const archLintel = new THREE.Mesh(
    new THREE.BoxGeometry(4.7, 1.5, 3.15),
    plinthMat,
  );
  archLintel.position.y = 8.4;
  const archTop = new THREE.Mesh(
    new THREE.CylinderGeometry(2.25, 2.25, 3.05, 24, 1, false, 0, Math.PI),
    plinthMat,
  );
  archTop.rotation.z = Math.PI / 2;
  archTop.rotation.y = Math.PI / 2;
  archTop.position.y = 9.0;
  monument.add(step1, step2, step3, archCore, archLintel, archTop);

  // Sculpted 5-figure bronze ensemble facing İstiklal (south) & Taksim (north)
  const buildBronzeStatue = (hScale: number, hasCape: boolean) => {
    const st = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.35, 10), bronzeMat);
    const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 1.1, 10), bronzeMat);
    legs.position.y = 0.7;
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.21, 1.05, 12), bronzeMat);
    torso.position.y = 1.65;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), bronzeMat);
    head.position.y = 2.36;
    st.add(base, legs, torso, head);
    if (hasCape) {
      const cape = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.42, 1.55, 12, 1, false, Math.PI * 0.65, Math.PI * 0.7),
        bronzeMat,
      );
      cape.position.set(0, 1.35, -0.06);
      st.add(cape);
    }
    st.scale.setScalar(hScale);
    return st;
  };
  for (const zFace of [1.65, -1.65]) {
    const centerLeader = buildBronzeStatue(1.05, true);
    centerLeader.position.set(0, 2.15, zFace);
    if (zFace < 0) centerLeader.rotation.y = Math.PI;
    const flankL = buildBronzeStatue(0.88, false);
    flankL.position.set(-0.78, 2.15, zFace * 0.92);
    const flankR = buildBronzeStatue(0.88, false);
    flankR.position.set(0.78, 2.15, zFace * 0.92);
    monument.add(centerLeader, flankL, flankR);
  }
  scene.add(monument);

  // 4b. Ağa Camii Drum, Ribbed Lead Dome, Crescent Alem & Carved Minaret Şerefe (z = -158)
  const agaMosque = new THREE.Group();
  agaMosque.position.set(16.5, 13.5, -158);
  const drum = new THREE.Mesh(
    new THREE.CylinderGeometry(4.35, 4.45, 1.5, 12),
    plinthMat,
  );
  drum.position.y = -0.35;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(4.2, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
    mansardSlateMat,
  );
  dome.position.y = 0.35;
  const domeAlem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.14, 1.6, 8),
    brassAccentMat,
  );
  domeAlem.position.y = 5.2;
  const crescent = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.05, 8, 14, Math.PI * 1.4),
    brassAccentMat,
  );
  crescent.position.y = 6.1;
  crescent.rotation.z = 0.4;

  const minaretBase = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 2.5, 1.9),
    plinthMat,
  );
  minaretBase.position.set(-3.2, 0.5, -3.5);
  const minaretShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.84, 12.5, 14),
    plinthMat,
  );
  minaretShaft.position.set(-3.2, 6.2, -3.5);
  const serefeCorbel = new THREE.Mesh(
    new THREE.CylinderGeometry(1.08, 0.65, 0.7, 14),
    plinthMat,
  );
  serefeCorbel.position.set(-3.2, 9.6, -3.5);
  const serefeRail = new THREE.Mesh(
    new THREE.CylinderGeometry(1.06, 1.06, 0.55, 14, 1, true),
    plinthMat,
  );
  serefeRail.position.set(-3.2, 10.2, -3.5);
  const minaretCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.72, 3.8, 14),
    mansardSlateMat,
  );
  minaretCone.position.set(-3.2, 14.3, -3.5);
  const minaretAlem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.09, 1.2, 8),
    brassAccentMat,
  );
  minaretAlem.position.set(-3.2, 16.6, -3.5);
  agaMosque.add(
    drum,
    dome,
    domeAlem,
    crescent,
    minaretBase,
    minaretShaft,
    serefeCorbel,
    serefeRail,
    minaretCone,
    minaretAlem,
  );
  scene.add(agaMosque);

  // 4c. Galatasaray High School Neo-Classical Imperial Gate (Fluted Columns, Pediment, Medallion & Gilded Spears)
  const gateGroup = new THREE.Group();
  gateGroup.position.set(11.1, 0, -2);
  const gPedestalGeo = new THREE.BoxGeometry(1.3, 1.1, 1.3);
  const gColGeo = new THREE.CylinderGeometry(0.28, 0.34, 4.9, 14);
  for (const gz of [-3.2, -2.2, 2.2, 3.2]) {
    const ped = new THREE.Mesh(gPedestalGeo, plinthMat);
    ped.position.set(0, 0.55, gz);
    const col = new THREE.Mesh(gColGeo, plinthMat);
    col.position.set(0, 3.55, gz);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.45, 0.9), plinthMat);
    cap.position.set(0, 6.1, gz);
    gateGroup.add(ped, col, cap);
  }
  const gateBeam = new THREE.Mesh(
    new THREE.BoxGeometry(1.35, 1.15, 7.6),
    plinthMat,
  );
  gateBeam.position.set(0, 6.8, 0);
  const gatePediment = new THREE.Mesh(
    new THREE.ConeGeometry(3.8, 1.45, 4),
    plinthMat,
  );
  gatePediment.scale.set(0.32, 1, 1.45);
  gatePediment.rotation.y = Math.PI / 4;
  gatePediment.position.set(0, 8.05, 0);
  const crest = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.55, 0.2, 16).rotateZ(Math.PI / 2),
    brassAccentMat,
  );
  crest.position.set(-0.66, 6.9, 0);
  gateGroup.add(gateBeam, gatePediment, crest);

  // Individual wrought-iron gate bars with gilded spearheads
  const barGeo = new THREE.CylinderGeometry(0.032, 0.032, 4.8, 6);
  const spearGeo = new THREE.ConeGeometry(0.065, 0.24, 6);
  for (let b = -6; b <= 6; b++) {
    const bz = b * 0.3;
    const bar = new THREE.Mesh(barGeo, ironBalconyMat);
    bar.position.set(0, 2.45, bz);
    const spear = new THREE.Mesh(spearGeo, brassAccentMat);
    spear.position.set(0, 4.95, bz);
    gateGroup.add(bar, spear);
  }
  for (const ry of [1.2, 4.2]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 3.9), ironBalconyMat);
    rail.position.set(0, ry, 0);
    gateGroup.add(rail);
  }
  scene.add(gateGroup);

  // 4d. İETT Historic Tünel Funicular Terminal Facade (South end z = +224, west side)
  const tunelBuilding = new THREE.Group();
  tunelBuilding.position.set(-8.5, 0, 224);
  const tunelBody = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 10.6, 8.2),
    new THREE.MeshStandardMaterial({ color: 0xd9a84e, roughness: 0.72 }),
  );
  tunelBody.position.y = 5.3;
  const tunelCornice = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 0.55, 8.6),
    plinthMat,
  );
  tunelCornice.position.y = 10.75;
  const tunelPortal = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 3.6, 4.2),
    new THREE.MeshStandardMaterial({
      map: textures.storefrontGlassMap,
      emissiveMap: textures.storefrontGlassMap,
      emissive: 0xffd080,
      emissiveIntensity: 0.65,
      roughness: 0.2,
    }),
  );
  tunelPortal.position.set(3.42, 1.85, 0);
  const tunelClockBezel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.92, 0.92, 0.22, 18).rotateZ(Math.PI / 2),
    brassAccentMat,
  );
  tunelClockBezel.position.set(3.42, 8.2, 0);
  const tunelClock = new THREE.Mesh(
    new THREE.CylinderGeometry(0.8, 0.8, 0.26, 20).rotateZ(Math.PI / 2),
    new THREE.MeshStandardMaterial({
      map: textures.clockFaceMap,
      emissiveMap: textures.clockFaceMap,
      emissive: 0xffe4a8,
      emissiveIntensity: 0.55,
      roughness: 0.3,
    }),
  );
  tunelClock.position.set(3.45, 8.2, 0);
  tunelBuilding.add(tunelBody, tunelCornice, tunelPortal, tunelClockBezel, tunelClock);
  scene.add(tunelBuilding);

  // 4e. Galata Tower (Stone Masonry + Bump + 10 Recessed Spiral Windows + Arched Colonnade + Ottoman Finial)
  const galata = new THREE.Group();
  galata.position.set(2.5, 0, 276);
  const galataStoneMat = new THREE.MeshStandardMaterial({
    map: textures.galataStoneMap,
    bumpMap: textures.galataBump,
    bumpScale: 0.14,
    color: 0xffffff,
    roughness: 0.86,
  });
  const towerPlinth = new THREE.Mesh(
    new THREE.CylinderGeometry(8.1, 8.5, 2.2, 24),
    plinthMat,
  );
  towerPlinth.position.y = 1.1;

  const towerBase = new THREE.Mesh(
    new THREE.CylinderGeometry(6.7, 7.75, 32, 24),
    galataStoneMat,
  );
  towerBase.position.y = 18.2;

  // Projecting 3D stone window embrasures spiraling up the historic masonry shaft
  const winGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffd184,
    emissive: 0xff9d3b,
    emissiveIntensity: 0.95,
    roughness: 0.25,
  });
  for (let w = 0; w < 10; w++) {
    const wa = (w / 5) * Math.PI * 2 + 0.4;
    const wy = 7.5 + w * 2.4;
    const wr = 7.55 - (wy / 34) * 0.95;
    const embrasure = new THREE.Group();
    embrasure.position.set(Math.cos(wa) * wr, wy, Math.sin(wa) * wr);
    embrasure.rotation.y = -wa + Math.PI / 2;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.9, 0.35), plinthMat);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.35, 0.42), winGlowMat);
    embrasure.add(frame, pane);
    galata.add(embrasure);
  }

  const corbelRing = new THREE.Mesh(
    new THREE.CylinderGeometry(7.7, 6.75, 1.35, 24),
    plinthMat,
  );
  corbelRing.position.y = 34.4;

  const towerGlowBand = new THREE.Mesh(
    new THREE.CylinderGeometry(6.95, 6.95, 3.6, 24),
    new THREE.MeshStandardMaterial({
      color: 0xffd894,
      emissive: 0xffa73b,
      emissiveIntensity: 1.25,
      roughness: 0.28,
    }),
  );
  towerGlowBand.position.y = 36.8;

  for (let col = 0; col < 12; col++) {
    const a = (col / 12) * Math.PI * 2;
    const pillar = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 3.8, 0.7),
      plinthMat,
    );
    pillar.position.set(Math.cos(a) * 7.55, 36.8, Math.sin(a) * 7.55);
    pillar.rotation.y = -a;
    // Arched stone spandrel connecting adjacent colonnade pillars
    const nextA = ((col + 0.5) / 12) * Math.PI * 2;
    const spandrel = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.85, 3.35),
      plinthMat,
    );
    spandrel.position.set(Math.cos(nextA) * 7.5, 38.25, Math.sin(nextA) * 7.5);
    spandrel.rotation.y = -nextA;
    galata.add(pillar, spandrel);
  }

  const galleryRail = new THREE.Mesh(
    new THREE.TorusGeometry(7.72, 0.14, 8, 28).rotateX(Math.PI / 2),
    ironBalconyMat,
  );
  galleryRail.position.y = 35.85;

  const galleryCornice = new THREE.Mesh(
    new THREE.CylinderGeometry(7.75, 7.85, 0.9, 24),
    plinthMat,
  );
  galleryCornice.position.y = 39.1;

  const towerCone = new THREE.Mesh(
    new THREE.ConeGeometry(7.2, 15.2, 24),
    mansardSlateMat,
  );
  towerCone.position.y = 47.0;

  for (let d = 0; d < 4; d++) {
    const da = (d / 4) * Math.PI * 2 + Math.PI / 4;
    const dormer = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 1.8, 1.6),
      plinthMat,
    );
    dormer.position.set(Math.cos(da) * 4.9, 43.2, Math.sin(da) * 4.9);
    dormer.rotation.y = -da;
    galata.add(dormer);
  }

  // Sculpted Golden Ottoman Crescent Alem Finial (spire + 3 spheres + crescent)
  const towerFinial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.38, 4.4, 12),
    brassAccentMat,
  );
  towerFinial.position.y = 56.2;
  for (const [fy, fr] of [
    [55.3, 0.42],
    [56.4, 0.3],
    [57.4, 0.2],
  ]) {
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(fr, 10, 8), brassAccentMat);
    sphere.position.y = fy;
    galata.add(sphere);
  }
  const galataCrescent = new THREE.Mesh(
    new THREE.TorusGeometry(0.45, 0.08, 8, 16, Math.PI * 1.4),
    brassAccentMat,
  );
  galataCrescent.position.y = 58.6;
  galataCrescent.rotation.z = 0.5;

  const portalFrame = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 4.4, 1.2),
    plinthMat,
  );
  portalFrame.position.set(0, 3.0, -7.85);
  const oakDoor = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 3.4, 0.4),
    new THREE.MeshStandardMaterial({ color: 0x3b2212, roughness: 0.72 }),
  );
  oakDoor.position.set(0, 2.5, -8.35);

  galata.add(
    towerPlinth,
    towerBase,
    corbelRing,
    towerGlowBand,
    galleryRail,
    galleryCornice,
    towerCone,
    towerFinial,
    galataCrescent,
    portalFrame,
    oakDoor,
  );
  scene.add(galata);

  // South Galata Terrace Balustrade, Stone Piers, Corner Townhouses, Cypresses & Bosphorus Skyline
  const terraceWall = new THREE.Mesh(
    new THREE.BoxGeometry(42, 1.08, 0.65),
    plinthMat,
  );
  terraceWall.position.set(0, 0.54, 294);
  scene.add(terraceWall);

  for (let px = -18; px <= 18; px += 6) {
    const pier = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 1.48, 0.95),
      plinthMat,
    );
    pier.position.set(px, 0.74, 294);
    const finial = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 10, 8),
      stoneTrimMat,
    );
    finial.position.set(px, 1.62, 294);
    scene.add(pier, finial);
  }

  // Flanking historic Galata stone terrace houses & Mediterranean cypresses framing the tower
  for (const [hx, hz, hh, hMat] of [
    [-15.2, 292, 12.2, brickMat],
    [16.0, 292, 11.4, ochreMat],
  ] as [number, number, number, THREE.Material][]) {
    const cornerHouse = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(8.5, hh, 7.2), hMat);
    body.position.y = hh * 0.5;
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(5.6, 2.8, 4),
      mansardSlateMat,
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = hh + 1.4;
    const cornice = new THREE.Mesh(
      new THREE.BoxGeometry(8.9, 0.5, 7.6),
      stoneTrimMat,
    );
    cornice.position.y = hh + 0.15;
    cornerHouse.add(body, cornice, roof);
    cornerHouse.position.set(hx, 0, hz);
    scene.add(cornerHouse);
  }

  const cypressMat = new THREE.MeshStandardMaterial({
    map: textures.foliageLeafMap,
    color: 0x35693c,
    roughness: 0.88,
  });
  const cypressTrunkMat = new THREE.MeshStandardMaterial({
    map: textures.barkMap,
    bumpMap: textures.barkBump,
    bumpScale: 0.05,
    color: 0xffffff,
    roughness: 0.9,
  });
  const cypressCanopyGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.25, 0),
      new THREE.Vector2(0.88, 0.7),
      new THREE.Vector2(0.78, 1.8),
      new THREE.Vector2(0.85, 2.3),
      new THREE.Vector2(0.56, 4.1),
      new THREE.Vector2(0.24, 5.8),
      new THREE.Vector2(0.02, 6.8),
    ],
    12,
  );
  for (const [cx, cz, ch] of [
    [-9.6, 290.5, 1.08],
    [-11.4, 288.2, 0.92],
    [12.2, 290.5, 1.14],
    [10.2, 287.5, 0.95],
  ]) {
    const cTrunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.22, 1.6, 8),
      cypressTrunkMat,
    );
    cTrunk.position.set(cx, 0.8, cz);
    const cFoliage = new THREE.Mesh(cypressCanopyGeo, cypressMat);
    cFoliage.position.set(cx, 1.3, cz);
    cFoliage.scale.set(ch, ch, ch);
    scene.add(cTrunk, cFoliage);
  }

  // Distant Bosphorus / Golden Horn twilight water & Istanbul historic peninsula silhouette
  const bosphorusWater = new THREE.Mesh(
    new THREE.PlaneGeometry(360, 140),
    new THREE.MeshStandardMaterial({
      color: 0x1b2d44,
      roughness: 0.3,
      metalness: 0.65,
    }),
  );
  bosphorusWater.rotation.x = -Math.PI / 2;
  bosphorusWater.position.set(0, -3.5, 368);
  scene.add(bosphorusWater);

  const skylineMat = new THREE.MeshBasicMaterial({
    color: 0x2a1e24,
    fog: true,
  });
  for (let s = -4; s <= 4; s++) {
    const hill = new THREE.Mesh(
      new THREE.CylinderGeometry(18, 28, 7 + (Math.abs(s) % 3) * 3.5, 10),
      skylineMat,
    );
    hill.position.set(s * 24, 0.5, 412 + (Math.abs(s) % 2) * 10);
    scene.add(hill);
  }
  const distantDome = new THREE.Mesh(
    new THREE.SphereGeometry(6.5, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    skylineMat,
  );
  distantDome.position.set(-22, 4.2, 405);
  scene.add(distantDome);
  for (const mx of [-30, -14]) {
    const minaret = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.65, 16, 8),
      skylineMat,
    );
    minaret.position.set(mx, 9, 404);
    scene.add(minaret);
  }

  // 5. Ornate Beyoğlu Swan-Neck Cast-Iron Streetlamps + Hex Lanterns + Halos (InstancedMesh)
  const lampCount = 48;
  const baseGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.26, 0),
      new THREE.Vector2(0.24, 0.25),
      new THREE.Vector2(0.18, 0.55),
      new THREE.Vector2(0.12, 0.95),
      new THREE.Vector2(0.16, 1.05),
      new THREE.Vector2(0.11, 1.15),
    ],
    10,
  );
  const poleGeo = new THREE.CylinderGeometry(0.06, 0.1, 3.25, 10);
  const swanCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 4.35, 0),
    new THREE.Vector3(0.08, 4.95, 0),
    new THREE.Vector3(0.45, 5.2, 0),
    new THREE.Vector3(0.75, 4.88, 0),
  ]);
  const armGeo = new THREE.TubeGeometry(swanCurve, 10, 0.042, 6, false);
  const lanternCapGeo = new THREE.ConeGeometry(0.28, 0.28, 6);
  const globeGeo = new THREE.CylinderGeometry(0.18, 0.12, 0.34, 6);
  const haloGeo = new THREE.PlaneGeometry(2.7, 2.7);

  const baseMesh = new THREE.InstancedMesh(baseGeo, ironBalconyMat, lampCount);
  const poleMesh = new THREE.InstancedMesh(poleGeo, ironBalconyMat, lampCount);
  const armMesh = new THREE.InstancedMesh(armGeo, ironBalconyMat, lampCount);
  const capMesh = new THREE.InstancedMesh(lanternCapGeo, ironBalconyMat, lampCount);
  const globeMat = new THREE.MeshStandardMaterial({
    color: 0xfff3cf,
    emissive: 0xffb347,
    emissiveIntensity: 2.35,
    roughness: 0.15,
  });
  const globeMesh = new THREE.InstancedMesh(globeGeo, globeMat, lampCount);
  const haloMat = new THREE.MeshBasicMaterial({
    map: textures.lampHaloMap,
    transparent: true,
    opacity: 0.54,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const haloMesh = new THREE.InstancedMesh(haloGeo, haloMat, lampCount);

  let lampIdx = 0;
  for (let i = 0; i < 24; i++) {
    const z = -224 + i * 19;
    for (const lx of [-10.2, 10.2]) {
      const inward = lx < 0 ? 1 : -1;
      const rotY = inward > 0 ? 0 : Math.PI;
      const tipX = lx + inward * 0.75;

      dummy.position.set(lx, 0, z);
      dummy.rotation.set(0, rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      baseMesh.setMatrixAt(lampIdx, dummy.matrix);
      armMesh.setMatrixAt(lampIdx, dummy.matrix);

      dummy.position.set(lx, 2.75, z);
      dummy.updateMatrix();
      poleMesh.setMatrixAt(lampIdx, dummy.matrix);

      dummy.position.set(tipX, 4.92, z);
      dummy.updateMatrix();
      capMesh.setMatrixAt(lampIdx, dummy.matrix);

      dummy.position.set(tipX, 4.68, z);
      dummy.updateMatrix();
      globeMesh.setMatrixAt(lampIdx, dummy.matrix);

      dummy.position.set(tipX, 4.68, z);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      haloMesh.setMatrixAt(lampIdx, dummy.matrix);
      lampIdx++;
    }
  }
  baseMesh.instanceMatrix.needsUpdate = true;
  poleMesh.instanceMatrix.needsUpdate = true;
  armMesh.instanceMatrix.needsUpdate = true;
  capMesh.instanceMatrix.needsUpdate = true;
  globeMesh.instanceMatrix.needsUpdate = true;
  haloMesh.instanceMatrix.needsUpdate = true;
  baseMesh.computeBoundingSphere();
  poleMesh.computeBoundingSphere();
  armMesh.computeBoundingSphere();
  capMesh.computeBoundingSphere();
  globeMesh.computeBoundingSphere();
  haloMesh.computeBoundingSphere();
  scene.add(baseMesh, poleMesh, armMesh, capMesh, globeMesh, haloMesh);

  // 6. Cast-Iron Sidewalk Bollards & Beyoğlu Green Cast-Iron Trash Bins (InstancedMesh)
  const bollardCount = 48;
  const bollardGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.12, 0),
      new THREE.Vector2(0.1, 0.14),
      new THREE.Vector2(0.085, 0.72),
      new THREE.Vector2(0.11, 0.78),
      new THREE.Vector2(0.0, 0.88),
    ],
    10,
  );
  const bollardMesh = new THREE.InstancedMesh(
    bollardGeo,
    ironBalconyMat,
    bollardCount,
  );
  let bIdx = 0;
  for (let i = 0; i < 24; i++) {
    const bz = -220 + i * 18.8;
    for (const bx of [-3.1, 3.1]) {
      dummy.position.set(bx, 0, bz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      bollardMesh.setMatrixAt(bIdx++, dummy.matrix);
    }
  }
  bollardMesh.instanceMatrix.needsUpdate = true;
  bollardMesh.computeBoundingSphere();
  scene.add(bollardMesh);

  const binCount = 18;
  const binMat = new THREE.MeshStandardMaterial({
    color: 0x1e4d3b,
    roughness: 0.45,
    metalness: 0.45,
  });
  const binMesh = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.24, 0.2, 0.92, 10),
    binMat,
    binCount,
  );
  for (let i = 0; i < binCount; i++) {
    const side = i % 2 === 0 ? -9.9 : 9.9;
    const z = -205 + i * 24;
    dummy.position.set(side, 0.48, z);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    binMesh.setMatrixAt(i, dummy.matrix);
  }
  binMesh.instanceMatrix.needsUpdate = true;
  binMesh.computeBoundingSphere();
  scene.add(binMesh);

  // 7. 14 Realistic Scrolled Cast-Iron & Wood Pera Benches + Bistro Café Tables
  const benchWoodMat = new THREE.MeshStandardMaterial({
    color: 0x6b3e1f,
    roughness: 0.72,
  });
  const benchCoords: [number, number, number][] = [
    [-8.9, -208, Math.PI / 2],
    [8.9, -192, -Math.PI / 2],
    [-8.9, -148, Math.PI / 2],
    [8.9, -104, -Math.PI / 2],
    [-8.9, -82, Math.PI / 2],
    [8.9, -46, -Math.PI / 2],
    [-8.9, -14, Math.PI / 2],
    [8.9, 14, -Math.PI / 2],
    [-8.9, 54, Math.PI / 2],
    [8.9, 86, -Math.PI / 2],
    [-8.9, 126, Math.PI / 2],
    [8.9, 134, -Math.PI / 2],
    [-8.9, 184, Math.PI / 2],
    [8.9, 198, -Math.PI / 2],
  ];
  for (const [bx, bz, rot] of benchCoords) {
    const bench = buildPeraBench(ironBalconyMat, benchWoodMat);
    bench.position.set(bx, 0.06, bz);
    bench.rotation.y = rot;
    scene.add(bench);
  }

  for (const [tx, tz] of [
    [-9.2, -55],
    [-9.2, -51],
    [9.2, -16],
    [9.2, -12],
    [-9.2, 141],
    [-14.2, 246],
    [-14.2, 252],
    [-14.2, 258],
    [14.5, 248],
    [14.5, 255],
  ]) {
    const bistro = buildCafeBistroSet(ironBalconyMat, plinthMat, benchWoodMat);
    bistro.position.set(tx, 0.06, tz);
    scene.add(bistro);
  }

  // 8. Realistic Multi-Limb Çınar (Istanbul Plane) Trees with Curved Tube Branches & Organic Sculpted Leaf Canopies
  const treeCoords: [number, number][] = [
    [-9.2, -216],
    [9.2, -216],
    [-9.2, -162],
    [9.2, -142],
    [-9.2, -88],
    [-9.2, -8],
    [-9.2, 6],
    [9.2, 22],
    [9.2, 92],
    [-9.2, 136],
    [9.2, 176],
    [9.2, 212],
    [-9.2, 212],
  ];
  const trunkGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.46, 0),
      new THREE.Vector2(0.34, 0.45),
      new THREE.Vector2(0.26, 1.5),
      new THREE.Vector2(0.22, 2.7),
      new THREE.Vector2(0.18, 3.35),
    ],
    12,
  );
  const trunkMat = new THREE.MeshStandardMaterial({
    map: textures.barkMap,
    bumpMap: textures.barkBump,
    bumpScale: 0.06,
    color: 0xffffff,
    roughness: 0.9,
  });

  // Seamless curved TubeGeometry branches radiating smoothly from the upper trunk collar
  const branchSpecs: {
    pts: [number, number, number][];
    radius: number;
    canopyPos: [number, number, number];
    canopyScale: [number, number, number];
    shade: number;
  }[] = [
    {
      pts: [
        [0, 2.75, 0],
        [0.42, 3.45, 0.28],
        [1.05, 4.15, 0.58],
      ],
      radius: 0.1,
      canopyPos: [1.15, 4.35, 0.65],
      canopyScale: [1.45, 0.88, 1.32],
      shade: 1,
    },
    {
      pts: [
        [0, 2.85, 0],
        [-0.45, 3.55, 0.25],
        [-1.08, 4.28, 0.48],
      ],
      radius: 0.095,
      canopyPos: [-1.18, 4.45, 0.55],
      canopyScale: [1.38, 0.85, 1.28],
      shade: 0,
    },
    {
      pts: [
        [0, 2.9, 0],
        [0.12, 3.65, -0.45],
        [0.28, 4.35, -1.05],
      ],
      radius: 0.095,
      canopyPos: [0.32, 4.55, -1.12],
      canopyScale: [1.4, 0.86, 1.3],
      shade: 2,
    },
    {
      pts: [
        [0, 3.1, 0],
        [-0.08, 3.95, 0.08],
        [0.04, 4.85, 0.0],
      ],
      radius: 0.11,
      canopyPos: [0.04, 5.15, 0.0],
      canopyScale: [1.65, 1.02, 1.55],
      shade: 1,
    },
  ];
  const branchGeos = branchSpecs.map(
    (b) =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(b.pts.map(([x, y, z]) => new THREE.Vector3(x, y, z))),
        10,
        b.radius,
        7,
        false,
      ),
  );

  // Deformed multi-lobe organic leaf canopy (never looks like a plain faceted sphere)
  const leafGeo = new THREE.IcosahedronGeometry(1.0, 2);
  const posAttr = leafGeo.attributes.position;
  for (let v = 0; v < posAttr.count; v++) {
    const vx = posAttr.getX(v);
    const vy = posAttr.getY(v);
    const vz = posAttr.getZ(v);
    const ruffle =
      1.0 +
      0.16 * Math.sin(vx * 3.7 + vy * 2.9) +
      0.14 * Math.cos(vz * 4.1 - vx * 2.3);
    posAttr.setXYZ(v, vx * ruffle, vy * ruffle * 0.78, vz * ruffle);
  }
  leafGeo.computeVertexNormals();

  const crownMats = [
    new THREE.MeshStandardMaterial({
      map: textures.foliageLeafMap,
      color: 0xa4d098,
      roughness: 0.86,
    }),
    new THREE.MeshStandardMaterial({
      map: textures.foliageLeafMap,
      color: 0xc8e4a8,
      roughness: 0.82,
    }),
    new THREE.MeshStandardMaterial({
      map: textures.foliageLeafMap,
      color: 0x89b884,
      roughness: 0.88,
    }),
  ];
  const grateGeo = new THREE.BoxGeometry(1.65, 0.04, 1.65);
  const grateRingGeo = new THREE.RingGeometry(0.48, 0.72, 16).rotateX(-Math.PI / 2);

  for (let i = 0; i < treeCoords.length; i++) {
    const [tx, tz] = treeCoords[i];
    const tGroup = new THREE.Group();
    tGroup.position.set(tx, 0.06, tz);
    tGroup.rotation.y = i * 1.15;

    const grate = new THREE.Mesh(grateGeo, ironBalconyMat);
    grate.position.y = 0.02;
    const grateRing = new THREE.Mesh(grateRingGeo, plinthMat);
    grateRing.position.y = 0.045;
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.castShadow = !isSoftwareGl;
    tGroup.add(grate, grateRing, trunk);

    // 4 sculpted root buttresses grounding trunk seamlessly into grate
    for (let r = 0; r < 4; r++) {
      const ra = (r / 4) * Math.PI * 2 + 0.4;
      const root = new THREE.Mesh(
        new THREE.ConeGeometry(0.14, 0.55, 6),
        trunkMat,
      );
      root.position.set(Math.cos(ra) * 0.28, 0.16, Math.sin(ra) * 0.28);
      root.rotation.z = Math.cos(ra) * 0.55;
      root.rotation.x = -Math.sin(ra) * 0.55;
      tGroup.add(root);
    }

    branchSpecs.forEach((b, bIdx) => {
      const limb = new THREE.Mesh(branchGeos[bIdx], trunkMat);
      limb.castShadow = !isSoftwareGl;
      const bough = new THREE.Mesh(leafGeo, crownMats[b.shade]);
      bough.position.set(...b.canopyPos);
      bough.scale.set(...b.canopyScale);
      bough.rotation.y = bIdx * 0.9;
      bough.castShadow = !isSoftwareGl;
      tGroup.add(limb, bough);
    });

    // Extra lower-mid dappled leaf accent cushion for natural plane-tree silhouette
    const subBough = new THREE.Mesh(leafGeo, crownMats[0]);
    subBough.position.set(-0.35, 3.85, -0.45);
    subBough.scale.set(1.18, 0.72, 1.12);
    subBough.rotation.y = 0.7;
    tGroup.add(subBough);

    scene.add(tGroup);
  }

  // 9. Interactive Shops along İstiklal (All 6 Authentic Venues)
  for (const shop of SHOPS) {
    const booth = buildShopBooth(shop.id, shop.accentColor, textures);
    booth.position.set(shop.x, 0.05, shop.z);
    booth.rotation.y = shop.x < 0 ? Math.PI / 2 : -Math.PI / 2;
    scene.add(booth);
  }

  // Çiçekçi Floral Stalls outside Çiçek Pasajı
  const flowerColors = [0xe11d48, 0xf59e0b, 0xa855f7, 0xf43f5e];
  for (let f = 0; f < 4; f++) {
    const bucket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.14, 0.36, 10),
      ironBalconyMat,
    );
    const blossom = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.24, 0),
      new THREE.MeshStandardMaterial({
        color: flowerColors[f],
        roughness: 0.75,
      }),
    );
    blossom.position.y = 0.34;
    bucket.position.set(-11.1, 0.2, -57 - f * 1.1);
    bucket.add(blossom);
    scene.add(bucket);
  }

  // 10. Street Musician (Ud Çalan Müzisyen) holding Sculpted Ottoman Oud near Galatasaray Square
  const musician = buildCharacterRig({
    coatColor: 0x7c2d12,
    pantsColor: 0x1c1917,
    accentColor: 0xf59e0b,
    hatStyle: 'fedora',
    hasMustache: true,
    contactShadowMap: textures.contactShadowMap,
  });
  musician.group.position.set(-8.0, 0.06, 8.0);
  musician.group.rotation.y = Math.PI / 2;
  musician.leftArm.rotation.set(-0.65, 0, 0.22);
  musician.rightArm.rotation.set(-0.58, 0, -0.25);

  const oud = buildOudInstrument();
  oud.position.set(0.02, 1.14, 0.24);
  oud.rotation.set(0.12, 0.1, -1.15);
  musician.bodyGroup.add(oud);

  const guitarCase = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.12, 0.45),
    new THREE.MeshStandardMaterial({ color: 0x2b1d14, roughness: 0.72 }),
  );
  guitarCase.position.set(-7.1, 0.12, 8.0);
  scene.add(musician.group, guitarCase);

  // 11. Galatasaray Ornate Ottoman Marble Fountain (Lathe Kurna Urn + Brass Spouts + Water Jets)
  const fountain = new THREE.Group();
  fountain.position.set(6.8, 0, -2);
  const fBasin = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(2.15, 0),
        new THREE.Vector2(2.05, 0.55),
        new THREE.Vector2(2.18, 0.65),
        new THREE.Vector2(1.85, 0.65),
        new THREE.Vector2(1.75, 0.22),
        new THREE.Vector2(0.0, 0.22),
      ],
      20,
    ),
    plinthMat,
  );
  const fWaterMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    roughness: 0.08,
    metalness: 0.15,
    clearcoat: 0.92,
    transparent: true,
    opacity: 0.85,
  });
  const fWater = new THREE.Mesh(
    new THREE.CylinderGeometry(1.76, 1.76, 0.28, 20),
    fWaterMat,
  );
  fWater.position.y = 0.36;
  const fSpire = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.55, 0.2),
        new THREE.Vector2(0.32, 0.65),
        new THREE.Vector2(0.65, 1.05),
        new THREE.Vector2(0.28, 1.2),
        new THREE.Vector2(0.22, 1.75),
        new THREE.Vector2(0.45, 1.95),
        new THREE.Vector2(0.0, 2.35),
      ],
      16,
    ),
    plinthMat,
  );
  for (let s = 0; s < 4; s++) {
    const sa = (s / 4) * Math.PI * 2;
    const spoutCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(sa) * 0.28, 1.45, Math.sin(sa) * 0.28),
      new THREE.Vector3(Math.cos(sa) * 0.68, 1.52, Math.sin(sa) * 0.68),
      new THREE.Vector3(Math.cos(sa) * 0.84, 1.25, Math.sin(sa) * 0.84),
    ]);
    const spout = new THREE.Mesh(
      new THREE.TubeGeometry(spoutCurve, 8, 0.032, 6, false),
      brassAccentMat,
    );
    const jet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.045, 0.82, 6),
      fWaterMat,
    );
    jet.position.set(Math.cos(sa) * 0.86, 0.84, Math.sin(sa) * 0.86);
    fountain.add(spout, jet);
  }
  fountain.add(fBasin, fWater, fSpire);
  scene.add(fountain);

  // 12. Articulated 6-Part Flapping Pigeons (Güvercinler)
  const pigeons: PigeonEntity[] = [];
  const pBodyMat = new THREE.MeshStandardMaterial({
    color: 0x738294,
    roughness: 0.78,
  });
  const pWingMat = new THREE.MeshStandardMaterial({
    color: 0x3b495c,
    roughness: 0.76,
  });
  const pNeckMat = new THREE.MeshPhysicalMaterial({
    color: 0x3d5a58,
    roughness: 0.35,
    iridescence: 0.85,
  });
  const pBeakMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.5,
  });
  const pBodyGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, -0.14),
      new THREE.Vector2(0.075, -0.04),
      new THREE.Vector2(0.088, 0.06),
      new THREE.Vector2(0.055, 0.14),
      new THREE.Vector2(0.0, 0.16),
    ],
    10,
  );
  const pWingShape = new THREE.Shape();
  pWingShape.moveTo(0, 0.06);
  pWingShape.lineTo(0.22, 0.02);
  pWingShape.lineTo(0.18, -0.12);
  pWingShape.lineTo(0, -0.08);
  pWingShape.closePath();
  const pWingGeo = new THREE.ExtrudeGeometry(pWingShape, {
    depth: 0.015,
    bevelEnabled: false,
  });
  pWingGeo.rotateX(Math.PI / 2);

  const pFlockRoots: [number, number][] = [
    [-3.6, -214],
    [-2.8, -212],
    [3.4, -215],
    [4.2, -212],
    [4.6, -5],
    [5.2, -6],
    [4.0, -7],
  ];
  pFlockRoots.forEach(([px, pz], idx) => {
    const pg = new THREE.Group();
    const pBody = new THREE.Mesh(pBodyGeo, pBodyMat);
    pBody.rotation.x = Math.PI / 2.6;
    pBody.position.y = 0.14;
    const pNeck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.052, 0.06, 8),
      pNeckMat,
    );
    pNeck.position.set(0, 0.2, 0.09);
    const pHead = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), pWingMat);
    pHead.position.set(0, 0.25, 0.12);
    const pBeak = new THREE.Mesh(
      new THREE.ConeGeometry(0.016, 0.045, 6).rotateX(Math.PI / 2),
      pBeakMat,
    );
    pBeak.position.set(0, 0.24, 0.175);
    const pTail = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.024, 0.16),
      pWingMat,
    );
    pTail.position.set(0, 0.1, -0.16);
    pTail.rotation.x = 0.2;

    const leftWing = new THREE.Group();
    leftWing.position.set(-0.06, 0.16, 0.03);
    const lwMesh = new THREE.Mesh(pWingGeo, pWingMat);
    lwMesh.scale.x = -1;
    leftWing.add(lwMesh);

    const rightWing = new THREE.Group();
    rightWing.position.set(0.06, 0.16, 0.03);
    const rwMesh = new THREE.Mesh(pWingGeo, pWingMat);
    rightWing.add(rwMesh);

    pg.add(pBody, pNeck, pHead, pBeak, pTail, leftWing, rightWing);
    pg.position.set(px, 0, pz);
    pg.rotation.y = idx * 1.1;
    scene.add(pg);
    pigeons.push({
      group: pg,
      leftWing,
      rightWing,
      baseX: px,
      baseZ: pz,
      x: px,
      y: 0,
      z: pz,
      vy: 0,
      yaw: idx * 1.1,
      phase: idx * 0.9,
      flightTimer: 0,
    });
  });

  // 13. Wood-Grain Kickable Crates along the 480m avenue
  const cratePositions: [number, number][] = [
    [-5.8, -172],
    [-6.5, -171.2],
    [6.0, -138],
    [-5.8, -78],
    [6.4, -40],
    [-5.8, -14],
    [6.4, 24],
    [-6.2, 86],
    [5.8, 128],
    [-5.5, 178],
    [5.5, 194],
  ];
  const crateGeo = new THREE.BoxGeometry(0.86, 0.86, 0.86);
  const crates: CrateEntity[] = cratePositions.map(([cx, cz], idx) => {
    const cMat = new THREE.MeshStandardMaterial({
      map: textures.woodCrateMap,
      color: 0xffffff,
      roughness: 0.78,
      metalness: 0.05,
    });
    const cGroup = new THREE.Group();
    const box = new THREE.Mesh(crateGeo, cMat);
    box.position.y = 0.43;
    box.castShadow = !isSoftwareGl;
    const strap = new THREE.Mesh(
      new THREE.BoxGeometry(0.89, 0.09, 0.89),
      ironBalconyMat,
    );
    strap.position.y = 0.43;
    cGroup.add(box, strap);
    cGroup.position.set(cx, 0, cz);
    scene.add(cGroup);
    return {
      id: idx,
      group: cGroup,
      x: cx,
      z: cz,
      vx: 0,
      vz: 0,
      rotY: (idx * 0.4) % Math.PI,
      hitFlashTimer: 0,
      mat: cMat,
    };
  });

  // 14. Mission Beacon Marker
  const missionBeacon = new THREE.Group();
  const beaconRing = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.25, 26).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    }),
  );
  beaconRing.position.y = 0.06;
  const beaconCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.42, 0),
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.4,
      roughness: 0.18,
    }),
  );
  beaconCrystal.position.y = 2.4;
  missionBeacon.add(beaconRing, beaconCrystal);
  scene.add(missionBeacon);

  // 15. Articulated Istanbul Street Cats (Sarman, Tekir, Smokin, Van) along benches, shops & Galata Plaza
  const cats: CatEntity[] = [];
  const catFurPalette = [
    { body: 0xd97724, belly: 0xf7e6cf, ear: 0xe69f90, eye: 0x6ee7b7 }, // Sarman (ginger)
    { body: 0x6b7280, belly: 0xd1d5db, ear: 0xd1a39e, eye: 0xfbbf24 }, // Tekir (grey tabby)
    { body: 0x18181b, belly: 0xfafafa, ear: 0x9ca3af, eye: 0x34d399 }, // Smokin (tuxedo)
    { body: 0xf5f2eb, belly: 0xffffff, ear: 0xf4b6c2, eye: 0x38bdf8 }, // Beyaz/Van
  ];
  const catBodyGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, -0.2),
      new THREE.Vector2(0.105, -0.1),
      new THREE.Vector2(0.115, 0.05),
      new THREE.Vector2(0.095, 0.16),
      new THREE.Vector2(0.0, 0.2),
    ],
    10,
  ).rotateX(Math.PI / 2);
  const catTailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.09, -0.14),
    new THREE.Vector3(0, 0.22, -0.2),
    new THREE.Vector3(0, 0.29, -0.14),
  ]);
  const catTailGeo = new THREE.TubeGeometry(catTailCurve, 10, 0.022, 6, false);
  const catLegGeo = new THREE.CylinderGeometry(0.026, 0.02, 0.17, 6);
  const catEarGeo = new THREE.ConeGeometry(0.036, 0.075, 4);
  const catShadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadowMap,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  });

  const catPlacements: {
    x: number;
    z: number;
    y: number;
    yaw: number;
    mode: 'sitting' | 'strolling';
  }[] = [
    { x: -6.2, z: -194, y: 0.04, yaw: 1.2, mode: 'sitting' },
    { x: 6.4, z: -128, y: 0.04, yaw: -1.4, mode: 'sitting' },
    { x: -7.8, z: -60, y: 0.04, yaw: 0.4, mode: 'strolling' },
    { x: 6.8, z: -28, y: 0.04, yaw: -2.1, mode: 'sitting' },
    { x: 8.8, z: -14, y: 0.48, yaw: -1.6, mode: 'sitting' }, // Sitting on Pera bench!
    { x: -7.2, z: 18, y: 0.04, yaw: 0.2, mode: 'strolling' },
    { x: 7.4, z: 66, y: 0.04, yaw: -1.1, mode: 'sitting' },
    { x: -7.0, z: 115, y: 0.04, yaw: 1.4, mode: 'strolling' },
    { x: -12.6, z: 245, y: 0.04, yaw: 0.6, mode: 'sitting' },
    { x: 11.8, z: 254, y: 0.04, yaw: -0.9, mode: 'strolling' },
  ];

  catPlacements.forEach((cp, idx) => {
    const pal = catFurPalette[idx % catFurPalette.length];
    const furMat = new THREE.MeshStandardMaterial({
      color: pal.body,
      roughness: 0.88,
    });
    const bellyMat = new THREE.MeshStandardMaterial({
      color: pal.belly,
      roughness: 0.85,
    });
    const earInnerMat = new THREE.MeshStandardMaterial({
      color: pal.ear,
      roughness: 0.72,
    });
    const eyeMat = new THREE.MeshStandardMaterial({
      color: pal.eye,
      emissive: pal.eye,
      emissiveIntensity: 0.35,
      roughness: 0.2,
    });

    const catGroup = new THREE.Group();
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.56, 0.56).rotateX(-Math.PI / 2),
      catShadowMat,
    );
    shadow.position.y = 0.01;
    catGroup.add(shadow);

    const body = new THREE.Mesh(catBodyGeo, furMat);
    body.position.set(0, 0.2, 0);
    body.castShadow = !isSoftwareGl;
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), bellyMat);
    chest.position.set(0, 0.18, 0.14);
    catGroup.add(body, chest);

    const head = new THREE.Group();
    head.position.set(0, 0.31, 0.18);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), furMat);
    const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.045, 0.05), bellyMat);
    muzzle.position.set(0, -0.02, 0.068);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), earInnerMat);
    nose.position.set(0, -0.008, 0.095);
    head.add(skull, muzzle, nose);
    for (const ex of [-0.048, 0.048]) {
      const ear = new THREE.Mesh(catEarGeo, furMat);
      ear.position.set(ex, 0.095, -0.005);
      ear.rotation.z = ex < 0 ? 0.22 : -0.22;
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), eyeMat);
      eye.position.set(ex * 0.68, 0.018, 0.075);
      head.add(ear, eye);
    }
    catGroup.add(head);

    const legs: THREE.Group[] = [];
    for (const [lx, lz] of [
      [-0.055, 0.12],
      [0.055, 0.12],
      [-0.055, -0.12],
      [0.055, -0.12],
    ]) {
      const legPivot = new THREE.Group();
      legPivot.position.set(lx, 0.16, lz);
      const legMesh = new THREE.Mesh(catLegGeo, bellyMat);
      legMesh.position.y = -0.075;
      legPivot.add(legMesh);
      catGroup.add(legPivot);
      legs.push(legPivot);
    }

    const tail = new THREE.Group();
    tail.position.set(0, 0.22, -0.18);
    const tailMesh = new THREE.Mesh(catTailGeo, furMat);
    tail.add(tailMesh);
    catGroup.add(tail);

    catGroup.position.set(cp.x, cp.y, cp.z);
    catGroup.rotation.y = cp.yaw;
    scene.add(catGroup);

    cats.push({
      group: catGroup,
      head,
      tail,
      legs,
      mode: cp.mode,
      baseX: cp.x,
      baseZ: cp.z,
      x: cp.x,
      z: cp.z,
      yaw: cp.yaw,
      walkPhase: idx * 1.1,
      patrolSpan: 6.5,
      meowCooldown: 0,
    });
  });

  // 16. Soaring Bosphorus Seagulls (Martılar) wheeling high above İstiklal & Galata Tower
  const seagulls: SeagullEntity[] = [];
  const gullWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.62,
  });
  const gullSlateMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.65,
  });
  const gullTipMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.72,
  });
  const gullBeakMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.45,
  });
  const gullBodyGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, -0.26),
      new THREE.Vector2(0.07, -0.12),
      new THREE.Vector2(0.095, 0.04),
      new THREE.Vector2(0.06, 0.2),
      new THREE.Vector2(0.0, 0.26),
    ],
    10,
  ).rotateX(Math.PI / 2);

  // Swept gull airfoil wing via ExtrudeGeometry
  const gullWingShape = new THREE.Shape();
  gullWingShape.moveTo(0, 0.09);
  gullWingShape.lineTo(0.32, 0.08);
  gullWingShape.lineTo(0.64, -0.06);
  gullWingShape.lineTo(0.54, -0.18);
  gullWingShape.lineTo(0.24, -0.11);
  gullWingShape.lineTo(0, -0.1);
  gullWingShape.closePath();
  const gullWingGeo = new THREE.ExtrudeGeometry(gullWingShape, {
    depth: 0.018,
    bevelEnabled: false,
  });
  gullWingGeo.rotateX(Math.PI / 2);

  const gullRoutes: {
    cx: number;
    cz: number;
    rx: number;
    rz: number;
    alt: number;
    spd: number;
  }[] = [
    { cx: 0, cz: -170, rx: 14, rz: 24, alt: 16.5, spd: 0.46 },
    { cx: -3, cz: -110, rx: 12, rz: 26, alt: 18.2, spd: -0.42 },
    { cx: 2, cz: -45, rx: 13, rz: 22, alt: 17.0, spd: 0.5 },
    { cx: 0, cz: 20, rx: 15, rz: 28, alt: 19.5, spd: -0.38 },
    { cx: -2, cz: 95, rx: 12, rz: 25, alt: 17.8, spd: 0.44 },
    { cx: 2, cz: 165, rx: 14, rz: 24, alt: 18.8, spd: -0.45 },
    // Flock of seagulls circling dramatically around Galata Tower!
    { cx: 2.5, cz: 274, rx: 18, rz: 18, alt: 24.0, spd: 0.52 },
    { cx: 2.5, cz: 274, rx: 21, rz: 21, alt: 27.5, spd: -0.45 },
    { cx: 2.5, cz: 274, rx: 15, rz: 15, alt: 32.0, spd: 0.58 },
    { cx: 2.5, cz: 274, rx: 24, rz: 22, alt: 21.5, spd: -0.48 },
    { cx: 0, cz: 225, rx: 16, rz: 20, alt: 20.5, spd: 0.41 },
    { cx: 1, cz: -210, rx: 15, rz: 20, alt: 19.2, spd: -0.43 },
  ];

  gullRoutes.forEach((gr, idx) => {
    const gg = new THREE.Group();
    const gBody = new THREE.Mesh(gullBodyGeo, gullWhiteMat);
    const gBeak = new THREE.Mesh(
      new THREE.ConeGeometry(0.022, 0.1, 6).rotateX(Math.PI / 2),
      gullBeakMat,
    );
    gBeak.position.set(0, 0.01, 0.29);
    const gTail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.18), gullWhiteMat);
    gTail.position.set(0, 0.02, -0.26);

    const leftWing = new THREE.Group();
    leftWing.position.set(-0.06, 0.04, 0.02);
    const lwInner = new THREE.Mesh(gullWingGeo, gullSlateMat);
    lwInner.scale.x = -1;
    const lwTip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.016, 0.11), gullTipMat);
    lwTip.position.set(-0.52, 0, -0.1);
    leftWing.add(lwInner, lwTip);

    const rightWing = new THREE.Group();
    rightWing.position.set(0.06, 0.04, 0.02);
    const rwInner = new THREE.Mesh(gullWingGeo, gullSlateMat);
    const rwTip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.016, 0.11), gullTipMat);
    rwTip.position.set(0.52, 0, -0.1);
    rightWing.add(rwInner, rwTip);

    gg.add(gBody, gBeak, gTail, leftWing, rightWing);
    gg.scale.setScalar(1.35);
    scene.add(gg);

    seagulls.push({
      group: gg,
      leftWing,
      rightWing,
      centerX: gr.cx,
      centerZ: gr.cz,
      radiusX: gr.rx,
      radiusZ: gr.rz,
      altitude: gr.alt,
      angle: idx * 0.9,
      angularSpeed: gr.spd,
      flapPhase: idx * 1.4,
    });
  });

  // Warm streetlamp bounce lights across key plazas including Galata Kulesi Meydanı (capped at 5 unshadowed PointLights)
  const lightZones: [number, number][] = [
    [-205, 0xffaa44],
    [-62, 0xffbe66],
    [0, 0xffb347],
    [72, 0xff9e75],
    [256, 0xffb85c],
  ];
  for (const [lz, lcol] of lightZones) {
    const pLight = new THREE.PointLight(lcol, 5.8, 38, 1.35);
    pLight.position.set(0, 6.4, lz);
    scene.add(pLight);
  }

  return {
    crates,
    pigeons,
    cats,
    seagulls,
    missionBeacon,
  };
}
