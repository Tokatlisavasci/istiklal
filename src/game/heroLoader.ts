import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';

export interface HeroFbxRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  shadowDisc: THREE.Mesh;
  hitFlashMats: THREE.MeshStandardMaterial[];
  updatePose: (params: {
    walkPhase: number;
    moveBlend: number;
    airborne: boolean;
    timeSeconds: number;
    squashX: number;
    squashY: number;
  }) => void;
  dispose: () => void;
}

const _axisX = new THREE.Vector3(1, 0, 0);
const _axisY = new THREE.Vector3(0, 1, 0);
const _axisZ = new THREE.Vector3(0, 0, 1);
const _qSwing = new THREE.Quaternion();
const _qDown = new THREE.Quaternion();
const _qExtra = new THREE.Quaternion();

function upgradeMaterialToPbr(
  sourceMat: THREE.Material,
  maxAnisotropy: number,
): THREE.MeshStandardMaterial {
  const anyMat = sourceMat as THREE.MeshPhongMaterial & {
    map?: THREE.Texture | null;
    normalMap?: THREE.Texture | null;
    color?: THREE.Color;
  };
  const map = anyMat.map ?? null;
  if (map) {
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = Math.min(8, maxAnisotropy);
    map.needsUpdate = true;
  }
  const normalMap = anyMat.normalMap ?? null;
  if (normalMap) {
    normalMap.colorSpace = THREE.NoColorSpace;
  }

  const name = (sourceMat.name || '').toLowerCase();
  const isEye = name.includes('eye');

  const pbr = new THREE.MeshStandardMaterial({
    name: sourceMat.name,
    map,
    normalMap,
    color: map ? 0xffffff : (anyMat.color ?? new THREE.Color(0xd8cfc4)),
    roughness: isEye ? 0.16 : 0.72,
    metalness: 0.04,
    transparent: sourceMat.transparent,
    opacity: sourceMat.opacity,
    alphaTest: isEye ? 0 : 0.12,
    side: sourceMat.side,
  });

  sourceMat.dispose();
  return pbr;
}

export async function loadHeroFbxModel(options: {
  url: string;
  contactShadowMap: THREE.Texture;
  maxAnisotropy: number;
  isSoftwareGl: boolean;
}): Promise<HeroFbxRig> {
  const loader = new FBXLoader();
  const rawModel = await loader.loadAsync(options.url);

  const rootGroup = new THREE.Group();
  const bodyPivot = new THREE.Group();
  rootGroup.add(bodyPivot);

  const hitFlashMats: THREE.MeshStandardMaterial[] = [];
  const matCache = new Map<THREE.Material, THREE.MeshStandardMaterial>();
  const bones: Record<string, THREE.Bone> = {};
  const restQuats: Record<string, THREE.Quaternion> = {};

  rawModel.traverse((child) => {
    if ((child as THREE.Bone).isBone) {
      const bone = child as THREE.Bone;
      if (!bones[bone.name]) {
        bones[bone.name] = bone;
        restQuats[bone.name] = bone.quaternion.clone();
      }
    }

    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      mesh.frustumCulled = false;
      mesh.castShadow = !options.isSoftwareGl;
      mesh.receiveShadow = !options.isSoftwareGl;

      if (Array.isArray(mesh.material)) {
        mesh.material = mesh.material.map((m) => {
          let next = matCache.get(m);
          if (!next) {
            next = upgradeMaterialToPbr(m, options.maxAnisotropy);
            matCache.set(m, next);
            hitFlashMats.push(next);
          }
          return next;
        });
      } else if (mesh.material) {
        let next = matCache.get(mesh.material);
        if (!next) {
          next = upgradeMaterialToPbr(mesh.material, options.maxAnisotropy);
          matCache.set(mesh.material, next);
          hitFlashMats.push(next);
        }
        mesh.material = next;
      }
    }
  });

  const getBone = (exact: string): THREE.Bone | undefined =>
    bones[exact] ||
    Object.values(bones).find((b) =>
      b.name.toLowerCase().endsWith(exact.toLowerCase()),
    );

  const bHips = getBone('mixamorigHips');
  const bSpine = getBone('mixamorigSpine');
  const bSpine1 = getBone('mixamorigSpine1');
  const bHead = getBone('mixamorigHead');
  const bLeftArm = getBone('mixamorigLeftArm');
  const bLeftForeArm = getBone('mixamorigLeftForeArm');
  const bRightArm = getBone('mixamorigRightArm');
  const bRightForeArm = getBone('mixamorigRightForeArm');
  const bLeftUpLeg = getBone('mixamorigLeftUpLeg');
  const bLeftLeg = getBone('mixamorigLeftLeg');
  const bRightUpLeg = getBone('mixamorigRightUpLeg');
  const bRightLeg = getBone('mixamorigRightLeg');

  const setArmPose = (
    bone: THREE.Bone | undefined,
    downRad: number,
    swingZ: number,
  ) => {
    if (!bone) return;
    const rest = restQuats[bone.name];
    if (!rest) return;
    _qSwing.setFromAxisAngle(_axisZ, swingZ);
    _qDown.setFromAxisAngle(_axisX, downRad);
    bone.quaternion.copy(rest).multiply(_qSwing).multiply(_qDown);
  };

  const setBoneAxisRot = (
    bone: THREE.Bone | undefined,
    axis: THREE.Vector3,
    angle: number,
  ) => {
    if (!bone) return;
    const rest = restQuats[bone.name];
    if (!rest) return;
    _qExtra.setFromAxisAngle(axis, angle);
    bone.quaternion.copy(rest).multiply(_qExtra);
  };

  // Apply natural relaxed arms-down idle pose BEFORE computing world scale & ground offset
  setArmPose(bLeftArm, 1.24, 0.06);
  setArmPose(bRightArm, 1.24, -0.06);
  setBoneAxisRot(bLeftForeArm, _axisZ, 0.24);
  setBoneAxisRot(bRightForeArm, _axisZ, -0.24);

  bodyPivot.add(rawModel);
  rawModel.updateMatrixWorld(true);

  const bounds = new THREE.Box3().setFromObject(rawModel);
  const height = Math.max(0.1, bounds.max.y - bounds.min.y);
  const centerX = (bounds.min.x + bounds.max.x) * 0.5;
  const centerZ = (bounds.min.z + bounds.max.z) * 0.5;
  const targetHeight = 1.82;
  const uniformScale = targetHeight / height;

  rawModel.scale.setScalar(uniformScale);
  rawModel.position.set(
    -centerX * uniformScale,
    -bounds.min.y * uniformScale,
    -centerZ * uniformScale,
  );

  // Soft radial contact shadow disc grounded under hero's feet
  const shadowGeo = new THREE.CircleGeometry(0.46, 20);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: options.contactShadowMap,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
  });
  const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
  shadowDisc.position.y = 0.02;
  rootGroup.add(shadowDisc);

  const updatePose: HeroFbxRig['updatePose'] = ({
    walkPhase,
    moveBlend,
    airborne,
    timeSeconds,
    squashX,
    squashY,
  }) => {
    bodyPivot.scale.set(squashX, squashY, squashX);

    const idleBreath = Math.sin(timeSeconds * 2.1) * 0.02;
    const stride = Math.sin(walkPhase) * moveBlend;
    const armSwing = Math.sin(walkPhase) * 0.48 * moveBlend;
    const thighSwing = Math.sin(walkPhase) * 0.58 * moveBlend;

    if (airborne) {
      setArmPose(bLeftArm, 0.92, 0.35);
      setArmPose(bRightArm, 0.92, -0.35);
      setBoneAxisRot(bLeftForeArm, _axisZ, 0.55);
      setBoneAxisRot(bRightForeArm, _axisZ, -0.55);

      setBoneAxisRot(bLeftUpLeg, _axisX, 0.42);
      setBoneAxisRot(bLeftLeg, _axisX, -0.68);
      setBoneAxisRot(bRightUpLeg, _axisX, -0.18);
      setBoneAxisRot(bRightLeg, _axisX, -0.35);

      setBoneAxisRot(bSpine, _axisX, 0.08);
      setBoneAxisRot(bSpine1, _axisX, 0.04);
      setBoneAxisRot(bHead, _axisX, -0.05);
      return;
    }

    // Arms: relaxed idle at sides -> opposite swing with curled elbows during stride
    setArmPose(bLeftArm, 1.24 - moveBlend * 0.05, 0.06 - armSwing);
    setArmPose(bRightArm, 1.24 - moveBlend * 0.05, -0.06 - armSwing);
    setBoneAxisRot(
      bLeftForeArm,
      _axisZ,
      0.24 + Math.max(0, -armSwing) * 0.42 + idleBreath * 0.6,
    );
    setBoneAxisRot(
      bRightForeArm,
      _axisZ,
      -0.24 - Math.max(0, armSwing) * 0.42 - idleBreath * 0.6,
    );

    // Legs: natural thigh swing + anatomically backward knee bend during recovery
    const leftKnee = -Math.max(0, Math.sin(walkPhase - 0.55)) * 0.68 * moveBlend;
    const rightKnee =
      -Math.max(0, -Math.sin(walkPhase - 0.55)) * 0.68 * moveBlend;
    setBoneAxisRot(bLeftUpLeg, _axisX, thighSwing);
    setBoneAxisRot(bRightUpLeg, _axisX, -thighSwing);
    setBoneAxisRot(bLeftLeg, _axisX, leftKnee);
    setBoneAxisRot(bRightLeg, _axisX, rightKnee);

    // Subtle counter-twist in hips & chest + gentle idle breathing
    setBoneAxisRot(bHips, _axisY, stride * 0.06);
    setBoneAxisRot(bSpine, _axisY, -stride * 0.05);
    setBoneAxisRot(bSpine1, _axisX, idleBreath + moveBlend * 0.04);
    setBoneAxisRot(bHead, _axisY, Math.sin(timeSeconds * 0.8) * 0.04 * (1 - moveBlend));
  };

  const dispose = () => {
    shadowGeo.dispose();
    shadowMat.dispose();
    rawModel.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        (child as THREE.Mesh).geometry?.dispose();
      }
    });
    for (const m of hitFlashMats) {
      m.map?.dispose();
      m.normalMap?.dispose();
      m.dispose();
    }
  };

  return {
    group: rootGroup,
    bodyPivot,
    shadowDisc,
    hitFlashMats,
    updatePose,
    dispose,
  };
}
