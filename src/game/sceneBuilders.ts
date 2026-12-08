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

export interface NpcEntity {
  id: number;
  role: 'pedestrian' | 'courier' | 'rival';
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
  active: boolean;
}

export function buildCharacterRig(options: {
  coatColor: number;
  pantsColor: number;
  accentColor: number;
  skinColor?: number;
  hasHat?: boolean;
  hasSatchel?: boolean;
  withTelegraphRing?: boolean;
  contactShadowMap: THREE.Texture;
}): CharacterRig {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const hitFlashMats: THREE.MeshStandardMaterial[] = [];

  const coatMat = new THREE.MeshStandardMaterial({
    color: options.coatColor,
    roughness: 0.78,
    metalness: 0.04,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: 0xe6ddd0,
    roughness: 0.82,
    metalness: 0.02,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: options.pantsColor,
    roughness: 0.86,
    metalness: 0.02,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x221712,
    roughness: 0.34,
    metalness: 0.14,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: options.accentColor,
    roughness: 0.45,
    metalness: 0.22,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: options.skinColor ?? 0xe4b898,
    roughness: 0.62,
    metalness: 0.02,
  });
  hitFlashMats.push(coatMat, accentMat);

  // Contact shadow disc grounded flush on cobblestone
  const shadowGeo = new THREE.CircleGeometry(0.58, 22);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: options.contactShadowMap,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  });
  const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
  shadowDisc.position.y = 0.02;
  group.add(shadowDisc);

  // Articulated Legs with Leather Shoes (pivot at hip y = 0.82)
  const buildLeg = (offsetX: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(offsetX, 0.82, 0);

    const thigh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.1, 0.48, 6, 10),
      pantsMat,
    );
    thigh.position.y = -0.34;
    thigh.castShadow = true;

    const shoe = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.11, 0.28),
      leatherMat,
    );
    shoe.position.set(0, -0.75, 0.05);
    shoe.castShadow = true;

    legPivot.add(thigh, shoe);
    return legPivot;
  };
  const leftLeg = buildLeg(-0.14);
  const rightLeg = buildLeg(0.14);

  // Tailored Torso Coat + Shirt V-Panel + Belt
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.23, 0.68, 12),
    coatMat,
  );
  torso.scale.set(1.08, 1, 0.68);
  torso.position.y = 1.15;
  torso.castShadow = true;

  const coatTail = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.27, 0.22, 12),
    coatMat,
  );
  coatTail.scale.set(1.08, 1, 0.72);
  coatTail.position.y = 0.82;

  const shirtPanel = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.36, 0.05),
    shirtMat,
  );
  shirtPanel.position.set(0, 1.28, 0.155);

  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.245, 0.245, 0.07, 12),
    leatherMat,
  );
  belt.scale.set(1.08, 1, 0.7);
  belt.position.y = 0.92;

  // Collar / Scarf Accent
  const scarf = new THREE.Mesh(
    new THREE.TorusGeometry(0.14, 0.055, 8, 14),
    accentMat,
  );
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.5;

  // Articulated Arms with Hands (pivot at shoulder y = 1.44)
  const buildArm = (offsetX: number) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(offsetX, 1.44, 0);

    const shoulder = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 10, 8),
      coatMat,
    );
    const sleeve = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.075, 0.36, 5, 10),
      coatMat,
    );
    sleeve.position.y = -0.22;
    sleeve.castShadow = true;

    const hand = new THREE.Mesh(
      new THREE.SphereGeometry(0.068, 8, 8),
      skinMat,
    );
    hand.position.y = -0.46;

    armPivot.add(shoulder, sleeve, hand);
    return armPivot;
  };
  const leftArm = buildArm(-0.29);
  const rightArm = buildArm(0.29);

  // Sculpted Neck + Head + Hair/Hat
  const head = new THREE.Group();
  head.position.y = 1.68;

  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.085, 0.12, 10),
    skinMat,
  );
  neck.position.y = -0.14;

  const skull = new THREE.Mesh(
    new THREE.SphereGeometry(0.185, 16, 14),
    skinMat,
  );
  skull.scale.set(0.92, 1.06, 0.96);
  skull.castShadow = true;
  head.add(neck, skull);

  if (options.hasHat) {
    const brim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.27, 0.28, 0.03, 18),
      accentMat,
    );
    brim.position.y = 0.11;
    const crown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.2, 0.13, 18),
      accentMat,
    );
    crown.position.y = 0.19;
    head.add(brim, crown);
  } else {
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(
        0.195,
        14,
        12,
        0,
        Math.PI * 2,
        0,
        Math.PI * 0.56,
      ),
      new THREE.MeshStandardMaterial({ color: 0x201916, roughness: 0.88 }),
    );
    hair.scale.set(0.95, 1.05, 1.0);
    hair.position.set(0, 0.02, -0.02);
    head.add(hair);
  }

  // Leather Messenger Satchel with Brass Buckle
  if (options.hasSatchel) {
    const bag = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.28, 0.26),
      leatherMat,
    );
    bag.position.set(0.28, 0.98, -0.06);
    bag.castShadow = true;
    const strap = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.5, 0.28),
      accentMat,
    );
    strap.position.set(0.14, 1.24, -0.02);
    strap.rotation.z = 0.45;
    bodyGroup.add(bag, strap);
  }

  bodyGroup.add(
    leftLeg,
    rightLeg,
    torso,
    coatTail,
    shirtPanel,
    belt,
    scarf,
    leftArm,
    rightArm,
    head,
  );

  let telegraphRing: THREE.Mesh | undefined;
  if (options.withTelegraphRing) {
    const ringGeo = new THREE.RingGeometry(0.75, 1.02, 26);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    telegraphRing = new THREE.Mesh(ringGeo, ringMat);
    telegraphRing.position.y = 0.05;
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

export function buildNostalgicTram(textures: ProceduralTextureSet): TramRig {
  const group = new THREE.Group();

  const redBodyMat = new THREE.MeshStandardMaterial({
    map: textures.tramSideMap,
    color: 0xffffff,
    roughness: 0.24,
    metalness: 0.28,
  });
  const crimsonTrimMat = new THREE.MeshStandardMaterial({
    color: 0x991616,
    roughness: 0.26,
    metalness: 0.3,
  });
  const creamRoofMat = new THREE.MeshStandardMaterial({
    color: 0xf4ead5,
    roughness: 0.46,
    metalness: 0.08,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9a441,
    roughness: 0.2,
    metalness: 0.9,
  });
  const darkIronMat = new THREE.MeshStandardMaterial({
    color: 0x1d1b1a,
    roughness: 0.58,
    metalness: 0.65,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x9ab8cf,
    roughness: 0.08,
    metalness: 0.35,
    emissive: 0xffd284,
    emissiveIntensity: 0.45,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfff7dc,
    emissive: 0xffc864,
    emissiveIntensity: 2.2,
    roughness: 0.12,
  });

  // Undercarriage bogie frame
  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.44, 7.5),
    darkIronMat,
  );
  chassis.position.y = 0.56;
  chassis.castShadow = true;
  group.add(chassis);

  // Main cabin body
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

  // Curved front/rear end pilasters & cream upper fascia
  for (const zSign of [1, -1]) {
    const endUpper = new THREE.Mesh(
      new THREE.BoxGeometry(2.22, 1.05, 0.14),
      creamRoofMat,
    );
    endUpper.position.set(0, 2.48, zSign * 3.92);
    group.add(endUpper);

    const windshield = new THREE.Mesh(
      new THREE.BoxGeometry(1.74, 0.88, 0.09),
      glassMat,
    );
    windshield.position.set(0, 2.38, zSign * 3.96);
    group.add(windshield);

    const destSign = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 0.24, 0.1),
      new THREE.MeshStandardMaterial({
        color: 0x16110e,
        emissive: 0xf5c469,
        emissiveIntensity: 0.55,
      }),
    );
    destSign.position.set(0, 3.04, zSign * 3.96);
    group.add(destSign);
  }

  // Barrel-vaulted clerestory roof
  const mainRoof = new THREE.Mesh(
    new THREE.CylinderGeometry(1.14, 1.14, 7.9, 14, 1, false, 0, Math.PI),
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
  group.add(clerestory);

  // Brass pantograph diamond on roof
  const pantoBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.08, 0.95),
    darkIronMat,
  );
  pantoBase.position.y = 3.54;
  const pantoArmA = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 1.15, 8),
    brassMat,
  );
  pantoArmA.position.set(0, 3.98, 0.26);
  pantoArmA.rotation.x = 0.5;
  const pantoArmB = pantoArmA.clone();
  pantoArmB.position.set(0, 3.98, -0.26);
  pantoArmB.rotation.x = -0.5;
  const pantoBow = new THREE.Mesh(
    new THREE.BoxGeometry(1.36, 0.05, 0.16),
    brassMat,
  );
  pantoBow.position.y = 4.46;
  group.add(pantoBase, pantoArmA, pantoArmB, pantoBow);

  // Bumpers / Cowcatchers
  const bumperGeo = new THREE.BoxGeometry(2.38, 0.24, 0.32);
  const frontBumper = new THREE.Mesh(bumperGeo, brassMat);
  frontBumper.position.set(0, 0.54, 4.02);
  const rearBumper = new THREE.Mesh(bumperGeo, brassMat);
  rearBumper.position.set(0, 0.54, -4.02);
  group.add(frontBumper, rearBumper);

  // Brass Headlight Housings + Soft Volumetric Cone
  const hlGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.14, 16);
  hlGeo.rotateX(Math.PI / 2);
  const headlightFront = new THREE.Mesh(hlGeo, headlightMat);
  headlightFront.position.set(0, 1.24, 3.97);
  const headlightRear = new THREE.Mesh(hlGeo, headlightMat);
  headlightRear.position.set(0, 1.24, -3.97);

  const haloMat = new THREE.MeshBasicMaterial({
    map: textures.lampHaloMap,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const hlGlowF = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), haloMat);
  hlGlowF.position.set(0, 1.24, 4.08);
  const hlGlowR = hlGlowF.clone();
  hlGlowR.position.z = -4.08;
  group.add(headlightFront, headlightRear, hlGlowF, hlGlowR);

  // 4 Bogie Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.18, 16);
  wheelGeo.rotateZ(Math.PI / 2);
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

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x52331c,
    roughness: 0.68,
    metalness: 0.06,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9a441,
    roughness: 0.22,
    metalness: 0.88,
  });
  const fabricMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: 0.86,
    metalness: 0.02,
  });
  const creamMat = new THREE.MeshStandardMaterial({
    color: 0xf4ead2,
    roughness: 0.55,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xffe4b8,
    roughness: 0.08,
    metalness: 0.22,
    transparent: true,
    opacity: 0.42,
  });

  // Ground shadow
  const sh = new THREE.Mesh(
    new THREE.CircleGeometry(2.05, 22).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  sh.position.y = 0.02;
  group.add(sh);

  if (shopId === 'simitci') {
    const cartBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.85, 0.92, 1.12),
      new THREE.MeshStandardMaterial({
        color: 0xa61919,
        roughness: 0.34,
        metalness: 0.15,
      }),
    );
    cartBody.position.y = 0.72;
    cartBody.castShadow = true;
    group.add(cartBody);

    const glassCase = new THREE.Mesh(
      new THREE.BoxGeometry(1.68, 0.68, 0.98),
      glassMat,
    );
    glassCase.position.y = 1.52;
    group.add(glassCase);

    const simitMat = new THREE.MeshStandardMaterial({
      color: 0xd98a2b,
      roughness: 0.72,
    });
    const simitGeo = new THREE.TorusGeometry(0.13, 0.045, 8, 16);
    for (let i = 0; i < 6; i++) {
      const s = new THREE.Mesh(simitGeo, simitMat);
      s.position.set(
        -0.45 + (i % 3) * 0.42,
        1.32 + Math.floor(i / 3) * 0.18,
        0,
      );
      s.rotation.x = Math.PI / 2.4;
      group.add(s);
    }

    const wheelGeo = new THREE.TorusGeometry(0.34, 0.045, 8, 18);
    for (const wx of [-0.96, 0.96]) {
      const wheel = new THREE.Mesh(wheelGeo, brassMat);
      wheel.position.set(wx, 0.35, 0);
      wheel.rotation.y = Math.PI / 2;
      group.add(wheel);
    }

    const postGeo = new THREE.CylinderGeometry(0.035, 0.035, 1.38, 8);
    for (const [px, pz] of [
      [-0.84, -0.48],
      [0.84, -0.48],
      [-0.84, 0.48],
      [0.84, 0.48],
    ]) {
      const post = new THREE.Mesh(postGeo, brassMat);
      post.position.set(px, 1.85, pz);
      group.add(post);
    }
    const canopy = new THREE.Mesh(
      new THREE.ConeGeometry(1.48, 0.56, 4),
      fabricMat,
    );
    canopy.position.y = 2.78;
    canopy.rotation.y = Math.PI / 4;
    canopy.castShadow = true;
    group.add(canopy);
  } else {
    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(2.55, 1.05, 1.38),
      woodMat,
    );
    counter.position.y = 0.525;
    counter.castShadow = true;
    counter.receiveShadow = true;
    group.add(counter);

    const marbleTop = new THREE.Mesh(
      new THREE.BoxGeometry(2.7, 0.1, 1.5),
      creamMat,
    );
    marbleTop.position.y = 1.08;
    group.add(marbleTop);

    for (const px of [-1.18, 1.18]) {
      const p = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.05, 2.45, 8),
        brassMat,
      );
      p.position.set(px, 1.22, -0.55);
      group.add(p);
    }
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(2.85, 0.18, 1.7),
      fabricMat,
    );
    awning.position.set(0, 2.48, 0.08);
    awning.rotation.x = 0.22;
    awning.castShadow = true;
    group.add(awning);

    const signBox = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 0.34, 0.14),
      new THREE.MeshStandardMaterial({
        color: 0x1a1410,
        emissive: accentColor,
        emissiveIntensity: 0.72,
        roughness: 0.32,
      }),
    );
    signBox.position.set(0, 2.78, 0.1);
    group.add(signBox);

    const prop = new THREE.Mesh(
      shopId === 'kahveci'
        ? new THREE.CylinderGeometry(0.18, 0.26, 0.55, 14)
        : shopId === 'plakci'
          ? new THREE.CylinderGeometry(0.32, 0.32, 0.08, 20)
          : new THREE.ConeGeometry(0.32, 0.48, 4),
      brassMat,
    );
    prop.position.set(0, 1.38, 0.15);
    group.add(prop);
  }

  const keeper = buildCharacterRig({
    coatColor: accentColor.getHex(),
    pantsColor: 0x262626,
    accentColor: 0xf4ead2,
    hasHat: shopId === 'simitci',
    contactShadowMap: textures.contactShadowMap,
  });
  keeper.group.position.set(0, 0, -0.95);
  group.add(keeper.group);

  return group;
}

export function buildIstiklalEnvironment(
  scene: THREE.Scene,
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): {
  crates: CrateEntity[];
  fountainParticles: THREE.Points | null;
  missionBeacon: THREE.Group;
} {
  // 1. Cobblestone Avenue (with wetness roughness map & bump relief) + Extended Ground
  const groundOuter = new THREE.Mesh(
    new THREE.PlaneGeometry(260, 340),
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
    new THREE.PlaneGeometry(24.5, 200),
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

  // Side Passage Floors
  const passageFloorMat = new THREE.MeshStandardMaterial({
    color: 0x766959,
    roughness: 0.45,
    metalness: 0.08,
  });
  for (const [px, pz, pw, pd] of [
    [-14.2, -12, 6, 10],
    [14.2, 18, 6, 10],
    [-14.2, 58, 6, 10],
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

  // 2. Central Steel Tram Rails + Sleepers + Overhead Tram Catenary Wires!
  const railMat = new THREE.MeshStandardMaterial({
    color: 0xaab4bf,
    roughness: 0.22,
    metalness: 0.92,
  });
  const railGeo = new THREE.BoxGeometry(0.11, 0.05, 176);
  for (const rx of [-0.72, 0.72]) {
    const rail = new THREE.Mesh(railGeo, railMat);
    rail.position.set(rx, 0.025, 0);
    scene.add(rail);
  }

  const sleeperCount = 110;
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
    dummy.position.set(0, 0.012, -87 + i * 1.6);
    dummy.updateMatrix();
    sleepers.setMatrixAt(i, dummy.matrix);
  }
  sleepers.instanceMatrix.needsUpdate = true;
  sleepers.computeBoundingSphere();
  scene.add(sleepers);

  // Overhead Tram Catenary Wire + Cross-Span Cables (positioned cleanly above camera line of sight)
  const wireMat = new THREE.MeshStandardMaterial({
    color: 0x22201e,
    roughness: 0.4,
    metalness: 0.8,
  });
  const mainContactWire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 176, 6).rotateX(Math.PI / 2),
    wireMat,
  );
  mainContactWire.position.set(0, 5.55, 0);
  scene.add(mainContactWire);

  for (let wz = -78; wz <= 78; wz += 26) {
    const crossCable = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.011, 23, 6).rotateZ(Math.PI / 2),
      wireMat,
    );
    crossCable.position.set(0, 5.75, wz);
    scene.add(crossCable);
  }

  // 3. Pera Historic Buildings (with 3D Cornices, Ornate Balconies, Mansard Roofs & Awnings)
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

  const buildFacadeBlock = (
    x: number,
    zStart: number,
    zEnd: number,
    seed: number,
  ) => {
    let cursor = zStart;
    let idx = 0;
    while (cursor < zEnd - 1) {
      const segLen = Math.min(12 + ((seed + idx * 7) % 5), zEnd - cursor);
      const height = 13.5 + ((seed * 3 + idx * 5) % 6);
      const depth = 11.5;
      const centerZ = cursor + segLen * 0.5;
      const mat = (idx + seed) % 2 === 0 ? warmMat : ochreMat;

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

      // Molded stone cornice + sloped mansard slate roof
      const cornice = new THREE.Mesh(
        new THREE.BoxGeometry(depth + 0.65, 0.55, segLen + 0.12),
        stoneTrimMat,
      );
      cornice.position.y = height + 0.25;
      bGroup.add(cornice);

      const mansard = new THREE.Mesh(
        new THREE.CylinderGeometry(
          (segLen - 0.8) * 0.5,
          (segLen - 0.2) * 0.55,
          2.2,
          4,
        ),
        mansardSlateMat,
      );
      mansard.rotation.y = Math.PI / 4;
      mansard.scale.set(depth / Math.max(1, segLen) * 1.15, 1, 1.15);
      mansard.position.y = height + 1.55;
      bGroup.add(mansard);

      // Projecting Pera balcony with stone slab + open wrought-iron rails & balusters
      const inwardSign = x < 0 ? 1 : -1;
      const balcX = inwardSign * (depth * 0.5 + 0.45);
      const balcLen = segLen * 0.48;
      const balcSlab = new THREE.Mesh(
        new THREE.BoxGeometry(1.0, 0.16, balcLen),
        stoneTrimMat,
      );
      balcSlab.position.set(balcX, 5.1, 0);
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

      const postCount = 5;
      for (let p = 0; p < postCount; p++) {
        const pz = -balcLen * 0.44 + (p / (postCount - 1)) * (balcLen * 0.88);
        const baluster = new THREE.Mesh(
          new THREE.BoxGeometry(0.045, 0.68, 0.045),
          ironBalconyMat,
        );
        baluster.position.set(balcX + inwardSign * 0.46, 5.48, pz);
        bGroup.add(baluster);
      }

      // 3D Projecting Ground-Floor Shop Awning
      const awningColor = (idx + seed) % 2 === 0 ? 0x8b2323 : 0x1e4a38;
      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(1.45, 0.16, segLen * 0.78),
        new THREE.MeshStandardMaterial({
          color: awningColor,
          roughness: 0.85,
        }),
      );
      awning.position.set(inwardSign * (depth * 0.5 + 0.62), 3.72, 0);
      awning.rotation.z = inwardSign * -0.26;
      bGroup.add(awning);

      scene.add(bGroup);
      cursor += segLen;
      idx++;
    }
  };

  buildFacadeBlock(-17.2, -96, -17, 1);
  buildFacadeBlock(-17.2, -7, 53, 2);
  buildFacadeBlock(-17.2, 63, 96, 3);

  const buildPassageArch = (x: number, z: number, glowHex: number) => {
    const archGroup = new THREE.Group();
    archGroup.position.set(x, 0, z);
    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(6, 12.5, 10),
      warmMat,
    );
    backWall.position.set(x < 0 ? -7.8 : 7.8, 6.25, 0);

    // Arched stone portal surround + warm glowing passage lantern sign
    const portalHeader = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 2.8, 8.2),
      stoneTrimMat,
    );
    portalHeader.position.set(0, 6.2, 0);

    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 1.15, 5.8),
      new THREE.MeshStandardMaterial({
        color: 0x191410,
        emissive: glowHex,
        emissiveIntensity: 0.95,
      }),
    );
    signBoard.position.set(0, 5.0, 0);
    archGroup.add(backWall, portalHeader, signBoard);
    scene.add(archGroup);
  };
  buildPassageArch(-11.6, -12, 0xf59e0b); // Çiçek Pasajı
  buildPassageArch(11.6, 18, 0xe11d48); // Atlas Pasajı
  buildPassageArch(-11.6, 58, 0x10b981); // Asmalımescit

  buildFacadeBlock(17.2, -96, 13, 4);
  buildFacadeBlock(17.2, 23, 96, 5);

  // 4. Landmarks (Taksim Monument, Galata Tower & Beyoğlu Hillside, Galatasaray Gate)
  const monument = new THREE.Group();
  monument.position.set(0, 0, -92);
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0xd0c4b0,
    roughness: 0.58,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0x5c4734,
    roughness: 0.34,
    metalness: 0.78,
  });
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.7, 7.2), plinthMat);
  step1.position.y = 0.35;
  const step2 = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.1, 5.4), plinthMat);
  step2.position.y = 1.25;
  const archBase = new THREE.Mesh(
    new THREE.BoxGeometry(3.9, 6.4, 2.9),
    plinthMat,
  );
  archBase.position.y = 5.0;
  const archTop = new THREE.Mesh(
    new THREE.CylinderGeometry(1.95, 1.95, 2.9, 22, 1, false, 0, Math.PI),
    plinthMat,
  );
  archTop.rotation.z = Math.PI / 2;
  archTop.rotation.y = Math.PI / 2;
  archTop.position.y = 8.2;
  const statueGroup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.2, 3.0, 14),
    bronzeMat,
  );
  statueGroup.position.set(0, 3.3, 1.6);
  monument.add(step1, step2, archBase, archTop, statueGroup);
  scene.add(monument);

  // Galata Tower Skyline Landmark (Genoese stone cylinder + lit observation gallery + conical roof)
  const galata = new THREE.Group();
  galata.position.set(-3.5, 0, 122);
  const galataStoneMat = new THREE.MeshStandardMaterial({
    map: textures.galataStoneMap,
    color: 0xffffff,
    roughness: 0.86,
  });
  const galataRoofMat = new THREE.MeshStandardMaterial({
    color: 0x36404a,
    roughness: 0.55,
    metalness: 0.22,
  });
  const towerBase = new THREE.Mesh(
    new THREE.CylinderGeometry(5.6, 6.4, 26, 22),
    galataStoneMat,
  );
  towerBase.position.y = 13;
  const towerGallery = new THREE.Mesh(
    new THREE.CylinderGeometry(6.3, 5.9, 3.4, 22),
    galataStoneMat,
  );
  towerGallery.position.y = 27.7;

  // Warm illuminated observation ring windows
  const towerGlowBand = new THREE.Mesh(
    new THREE.CylinderGeometry(6.35, 6.35, 1.35, 22),
    new THREE.MeshStandardMaterial({
      color: 0xffd284,
      emissive: 0xffaa44,
      emissiveIntensity: 1.15,
      roughness: 0.3,
    }),
  );
  towerGlowBand.position.y = 27.6;

  const towerCone = new THREE.Mesh(
    new THREE.ConeGeometry(5.8, 12, 22),
    galataRoofMat,
  );
  towerCone.position.y = 35.4;
  const towerFinial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.35, 3.4, 10),
    new THREE.MeshStandardMaterial({
      color: 0xe8bc5e,
      roughness: 0.2,
      metalness: 0.92,
    }),
  );
  towerFinial.position.y = 42.6;
  galata.add(
    towerBase,
    towerGallery,
    towerGlowBand,
    towerCone,
    towerFinial,
  );
  scene.add(galata);

  // Galatasaray High School Wrought-Iron & Stone Gate
  const gateGroup = new THREE.Group();
  gateGroup.position.set(11.1, 0, -2);
  const gatePillarGeo = new THREE.BoxGeometry(0.95, 6.0, 0.95);
  const gp1 = new THREE.Mesh(gatePillarGeo, plinthMat);
  gp1.position.set(0, 3.0, -2.6);
  const gp2 = new THREE.Mesh(gatePillarGeo, plinthMat);
  gp2.position.set(0, 3.0, 2.6);
  const gateBeam = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 1.25, 6.4),
    plinthMat,
  );
  gateBeam.position.set(0, 6.3, 0);
  const gateBars = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 4.6, 4.4),
    ironBalconyMat,
  );
  gateBars.position.set(0, 2.3, 0);
  gateGroup.add(gp1, gp2, gateBeam, gateBars);
  scene.add(gateGroup);

  // 5. Ornate Cast-Iron Streetlamps + Additive Warm Halos (Instanced)
  const lampCount = 24;
  const baseGeo = new THREE.CylinderGeometry(0.14, 0.24, 0.9, 10);
  const poleGeo = new THREE.CylinderGeometry(0.065, 0.11, 3.9, 10);
  const globeGeo = new THREE.SphereGeometry(0.28, 12, 10);
  const haloGeo = new THREE.PlaneGeometry(2.6, 2.6);

  const baseMesh = new THREE.InstancedMesh(baseGeo, ironBalconyMat, lampCount);
  const poleMesh = new THREE.InstancedMesh(poleGeo, ironBalconyMat, lampCount);
  const globeMat = new THREE.MeshStandardMaterial({
    color: 0xfff3cf,
    emissive: 0xffb347,
    emissiveIntensity: 2.2,
    roughness: 0.15,
  });
  const globeMesh = new THREE.InstancedMesh(globeGeo, globeMat, lampCount);
  const haloMat = new THREE.MeshBasicMaterial({
    map: textures.lampHaloMap,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const haloMesh = new THREE.InstancedMesh(haloGeo, haloMat, lampCount);

  let lampIdx = 0;
  for (let i = 0; i < 12; i++) {
    const z = -80 + i * 14.5;
    for (const lx of [-10.1, 10.1]) {
      dummy.position.set(lx, 0.45, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      baseMesh.setMatrixAt(lampIdx, dummy.matrix);

      dummy.position.set(lx, 2.85, z);
      dummy.updateMatrix();
      poleMesh.setMatrixAt(lampIdx, dummy.matrix);

      dummy.position.set(lx, 4.95, z);
      dummy.updateMatrix();
      globeMesh.setMatrixAt(lampIdx, dummy.matrix);

      dummy.position.set(lx, 4.95, z);
      dummy.updateMatrix();
      haloMesh.setMatrixAt(lampIdx, dummy.matrix);
      lampIdx++;
    }
  }
  baseMesh.instanceMatrix.needsUpdate = true;
  poleMesh.instanceMatrix.needsUpdate = true;
  globeMesh.instanceMatrix.needsUpdate = true;
  haloMesh.instanceMatrix.needsUpdate = true;
  baseMesh.computeBoundingSphere();
  poleMesh.computeBoundingSphere();
  globeMesh.computeBoundingSphere();
  haloMesh.computeBoundingSphere();
  scene.add(baseMesh, poleMesh, globeMesh, haloMesh);

  // 6. Cast-Iron Sidewalk Bollards & Wooden Pera Benches
  const bollardCount = 24;
  const bollardMesh = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.08, 0.11, 0.82, 8),
    ironBalconyMat,
    bollardCount,
  );
  let bIdx = 0;
  for (let i = 0; i < 12; i++) {
    const bz = -76 + i * 14;
    for (const bx of [-3.1, 3.1]) {
      dummy.position.set(bx, 0.41, bz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      bollardMesh.setMatrixAt(bIdx++, dummy.matrix);
    }
  }
  bollardMesh.instanceMatrix.needsUpdate = true;
  bollardMesh.computeBoundingSphere();
  scene.add(bollardMesh);

  // Wrought-iron + slatted wood benches along plazas
  const benchWoodMat = new THREE.MeshStandardMaterial({
    color: 0x6b3e1f,
    roughness: 0.72,
  });
  for (const [bx, bz, rot] of [
    [-8.8, -56, Math.PI / 2],
    [8.8, -44, -Math.PI / 2],
    [-8.8, 22, Math.PI / 2],
    [8.8, 52, -Math.PI / 2],
  ]) {
    const bench = new THREE.Group();
    bench.position.set(bx, 0, bz);
    bench.rotation.y = rot;
    const seat = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.08, 0.56),
      benchWoodMat,
    );
    seat.position.y = 0.45;
    const back = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.44, 0.08),
      benchWoodMat,
    );
    back.position.set(0, 0.76, -0.24);
    back.rotation.x = -0.15;
    for (const lx of [-0.88, 0.88]) {
      const leg = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.45, 0.5),
        ironBalconyMat,
      );
      leg.position.set(lx, 0.225, 0);
      bench.add(leg);
    }
    bench.add(seat, back);
    scene.add(bench);
  }

  // 7. Plane Trees (Çınar Ağaçları) with multi-clustered organic foliage
  const treeCoords: [number, number][] = [
    [-8.8, -80],
    [8.8, -80],
    [-9.2, -6],
    [-9.2, 4],
    [9.2, 76],
    [-9.2, 76],
  ];
  const trunkGeo = new THREE.CylinderGeometry(0.2, 0.36, 3.4, 10);
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x543e2e,
    roughness: 0.92,
  });
  const crownGeo = new THREE.DodecahedronGeometry(1.5, 1);
  const crownMat = new THREE.MeshStandardMaterial({
    color: 0x355e36,
    roughness: 0.88,
  });
  for (let i = 0; i < treeCoords.length; i++) {
    const [tx, tz] = treeCoords[i];
    const tGroup = new THREE.Group();
    tGroup.position.set(tx, 0, tz);
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 1.7;

    const c1 = new THREE.Mesh(crownGeo, crownMat);
    c1.position.set(0, 4.2, 0);
    const c2 = new THREE.Mesh(crownGeo, crownMat);
    c2.scale.setScalar(0.75);
    c2.position.set(0.8, 3.6, 0.5);
    const c3 = new THREE.Mesh(crownGeo, crownMat);
    c3.scale.setScalar(0.78);
    c3.position.set(-0.75, 3.8, -0.4);
    c1.castShadow = !isSoftwareGl;
    tGroup.add(trunk, c1, c2, c3);
    scene.add(tGroup);
  }

  // 8. Interactive Shops along Istiklal
  for (const shop of SHOPS) {
    const booth = buildShopBooth(shop.id, shop.accentColor, textures);
    booth.position.set(shop.x, 0, shop.z);
    booth.rotation.y = shop.x < 0 ? Math.PI / 2 : -Math.PI / 2;
    scene.add(booth);
  }

  // 9. Street Musician (Ud Çalan Müzisyen) near Galatasaray Square
  const musician = buildCharacterRig({
    coatColor: 0x7c2d12,
    pantsColor: 0x1c1917,
    accentColor: 0xf59e0b,
    hasHat: true,
    contactShadowMap: textures.contactShadowMap,
  });
  musician.group.position.set(-8.0, 0, 8.0);
  musician.group.rotation.y = Math.PI / 2;
  const guitarCase = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.12, 0.45),
    new THREE.MeshStandardMaterial({ color: 0x2b1d14, roughness: 0.72 }),
  );
  guitarCase.position.set(-7.1, 0.06, 8.0);
  scene.add(musician.group, guitarCase);

  // 10. Galatasaray Decorative Marble Fountain
  const fountain = new THREE.Group();
  fountain.position.set(6.8, 0, -2);
  const fBasin = new THREE.Mesh(
    new THREE.CylinderGeometry(1.95, 2.15, 0.6, 20),
    plinthMat,
  );
  fBasin.position.y = 0.3;
  const fWater = new THREE.Mesh(
    new THREE.CylinderGeometry(1.7, 1.7, 0.55, 20),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.1,
      metalness: 0.3,
    }),
  );
  fWater.position.y = 0.35;
  const fSpire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.48, 1.55, 14),
    plinthMat,
  );
  fSpire.position.y = 1.0;
  fountain.add(fBasin, fWater, fSpire);
  scene.add(fountain);

  // 11. Wood-Grain Kickable Crates
  const cratePositions: [number, number][] = [
    [-5.5, -52],
    [-6.2, -51.2],
    [6.0, -40],
    [-5.8, -14],
    [6.4, 8],
    [-6.2, 34],
    [5.8, 46],
    [-5.5, 72],
    [5.5, 74],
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

  // 12. Mission Beacon Marker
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

  // Warm streetlamp bounce lights (capped at 4 PointLights)
  const lightZones: [number, number][] = [
    [-70, 0xffaa44],
    [-12, 0xffbe66],
    [18, 0xff9e75],
    [72, 0xffb347],
  ];
  for (const [lz, lcol] of lightZones) {
    const pLight = new THREE.PointLight(lcol, 5.2, 30, 1.45);
    pLight.position.set(0, 6.2, lz);
    scene.add(pLight);
  }

  return {
    crates,
    fountainParticles: null,
    missionBeacon,
  };
}
