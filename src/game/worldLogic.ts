export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type ShopId = 'simitci' | 'kahveci' | 'plakci' | 'lokumcu';

export interface ShopItem {
  id: string;
  name: string;
  description: string;
  price: number;
  healHp: number;
  restoreStamina: number;
  clearHeat?: boolean;
  speedBoostSec?: number;
  missionTag?: string;
}

export interface ShopDef {
  id: ShopId;
  name: string;
  subtitle: string;
  x: number;
  z: number;
  accentColor: string;
  items: ShopItem[];
}

export interface MissionDef {
  id: string;
  stepNumber: number;
  title: string;
  objective: string;
  giverName: string;
  startX: number;
  startZ: number;
  targetX: number;
  targetZ: number;
  targetLabel: string;
  rewardCash: number;
  rewardRespect: number;
  requiresItemId?: string;
  spawnsCourier?: boolean;
  raisesHeatTo?: number;
}

export interface AabbObstacle {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface TramState {
  z: number;
  direction: 1 | -1;
  speed: number;
  stopTimer: number;
  doorsOpen: boolean;
}

export interface PlayerResources {
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  cash: number;
  respect: number;
  wantedStars: number;
  heatTimer: number;
  speedBoostTimer: number;
  inventory: string[];
}

export interface HudSnapshot {
  phase: GamePhase;
  outcome: 'none' | 'victory' | 'defeat';
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  cash: number;
  respect: number;
  wantedStars: number;
  speedBoostActive: boolean;
  onTram: boolean;
  missionIndex: number;
  missionStage: 'idle' | 'active' | 'completed_all';
  missionTitle: string;
  missionObjective: string;
  completedMissions: number;
  totalMissions: number;
  elapsedSeconds: number;
  activePrompt: {
    label: string;
    actionType: 'shop' | 'mission_start' | 'mission_complete' | 'tram' | 'fountain' | 'musician';
    targetId: string;
  } | null;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  tramZ: number;
  activeMarkerX: number | null;
  activeMarkerZ: number | null;
  toastMessage: string | null;
}

export const WORLD_BOUNDS = {
  minX: -18,
  maxX: 18,
  minZ: -96,
  maxZ: 96,
  avenueHalfWidth: 11.2,
  tramTrackHalfWidth: 1.5,
  tramStopNorthZ: -78,
  tramStopMidZ: 0,
  tramStopSouthZ: 78,
};

export const SHOPS: ShopDef[] = [
  {
    id: 'simitci',
    name: 'Taksim Simitçisi',
    subtitle: 'Sıcak Fırın & Çay Ocağı',
    x: -7.2,
    z: -66,
    accentColor: '#d97706',
    items: [
      {
        id: 'sicak_simit',
        name: 'Çıtır Susamlı Simit',
        description: '+35 Can yeniler · Görev için taze simit',
        price: 25,
        healHp: 35,
        restoreStamina: 15,
        missionTag: 'simit_delivery',
      },
      {
        id: 'demli_cay',
        name: 'İnce Belli Demli Çay',
        description: '+20 Can ve +35 Enerji verir',
        price: 15,
        healHp: 20,
        restoreStamina: 35,
      },
      {
        id: 'kasarli_acma',
        name: 'Kaşarlı Pera Açması',
        description: '+55 Enerji ve +25 Can',
        price: 35,
        healHp: 25,
        restoreStamina: 55,
      },
    ],
  },
  {
    id: 'kahveci',
    name: 'Mandabatmaz Kahvecisi',
    subtitle: 'Közde Türk Kahvesi',
    x: 8.0,
    z: -24,
    accentColor: '#92400e',
    items: [
      {
        id: 'turk_kahvesi',
        name: 'Közde Çifte Kavrulmuş Kahve',
        description: '+80 Enerji ve 15 sn Hız Desteği',
        price: 45,
        healHp: 15,
        restoreStamina: 80,
        speedBoostSec: 15,
      },
      {
        id: 'nane_limonata',
        name: 'Ev Yapımı Nane Limonata',
        description: '+45 Can yeniler',
        price: 30,
        healHp: 45,
        restoreStamina: 25,
      },
    ],
  },
  {
    id: 'plakci',
    name: 'Beyoğlu Plak & Antik',
    subtitle: 'Nadir 45likler & Tılsımlar',
    x: 8.0,
    z: 28,
    accentColor: '#be123c',
    items: [
      {
        id: 'anadolu_plak',
        name: 'Anadolu Rock 45lik Plak',
        description: 'Nadir Pera koleksiyon plağı',
        price: 60,
        healHp: 10,
        restoreStamina: 20,
        missionTag: 'vinyl_collect',
      },
      {
        id: 'pera_tilsim',
        name: 'Kehribar Pera Tılsımı',
        description: 'Aranmayı sıfırlar ve +50 Can verir',
        price: 110,
        healHp: 50,
        restoreStamina: 40,
        clearHeat: true,
      },
    ],
  },
  {
    id: 'lokumcu',
    name: 'Asmalı Lokum & Tatlı',
    subtitle: 'Güllü & Fıstıklı Çeşitler',
    x: -8.0,
    z: 60,
    accentColor: '#059669',
    items: [
      {
        id: 'fistikli_lokum',
        name: 'Antep Fıstıklı Lokum Kutusu',
        description: '+65 Can ve +65 Enerji yeniler',
        price: 60,
        healHp: 65,
        restoreStamina: 65,
      },
      {
        id: 'osmanli_serbeti',
        name: 'Buzlu Demirhindi Şerbeti',
        description: '+40 Can ve 12 sn Hız Desteği',
        price: 40,
        healHp: 40,
        restoreStamina: 40,
        speedBoostSec: 12,
      },
    ],
  },
];

export const MISSIONS: MissionDef[] = [
  {
    id: 'm1_simit_pasaj',
    stepNumber: 1,
    title: 'Çiçek Pasajı Siparişi',
    objective: 'Taksim Simitçisinden Sıcak Simit al ve Çiçek Pasajı girişine ulaştır.',
    giverName: 'Taksim Fırıncı Kemal',
    startX: -4.8,
    startZ: -71,
    targetX: -12.5,
    targetZ: -12,
    targetLabel: 'Çiçek Pasajı Ustası',
    rewardCash: 150,
    rewardRespect: 120,
    requiresItemId: 'sicak_simit',
  },
  {
    id: 'm2_kayip_plak',
    stepNumber: 2,
    title: 'Atlas Pasajında Kayıp Plak',
    objective: 'Atlas Pasajı avlusundan nadir plağı al ve Beyoğlu Plakçıya teslim et.',
    giverName: 'Plakçı Selim',
    startX: 5.5,
    startZ: 24,
    targetX: 13.0,
    targetZ: 18,
    targetLabel: 'Atlas Pasajı Kayıp Kutu',
    rewardCash: 220,
    rewardRespect: 180,
  },
  {
    id: 'm3_tramvay_takibi',
    stepNumber: 3,
    title: 'Nostaljik Tramvay Takibi',
    objective: 'Tramvayla veya koşarak Tünel Meydanındaki kaçak kuryeyi yakala!',
    giverName: 'Galatasaray Muhbiri',
    startX: -5.5,
    startZ: 2,
    targetX: 0,
    targetZ: 74,
    targetLabel: 'Kaçak Kurye (Tünel)',
    rewardCash: 300,
    rewardRespect: 260,
    spawnsCourier: true,
  },
  {
    id: 'm4_kule_mektubu',
    stepNumber: 4,
    title: 'Pera Ustasına Son Mektup',
    objective: 'Pera çetesinden sıyrılarak mühürlü mektubu Tünel Terasına ulaştır.',
    giverName: 'Asmalımescit Eskisi',
    startX: -12.5,
    startZ: 58,
    targetX: 0,
    targetZ: 88,
    targetLabel: 'Tünel Galata Terası',
    rewardCash: 500,
    rewardRespect: 440,
    raisesHeatTo: 2,
  },
];

// Side passage cutouts leave open corridors in the west/east facades:
// West facade blocks leave openings at Çiçek Pasajı (z: -17..-7) and Asmalımescit (z: 53..63)
// East facade blocks leave opening at Atlas Pasajı (z: 13..23)
export const BUILDING_COLLIDERS: AabbObstacle[] = [
  // West side facade segments (x: -24 to -11.4)
  { id: 'west_north', minX: -24, maxX: -11.4, minZ: -96, maxZ: -17 },
  { id: 'west_cicek_back', minX: -24, maxX: -16.5, minZ: -17, maxZ: -7 },
  { id: 'west_mid', minX: -24, maxX: -11.4, minZ: -7, maxZ: 53 },
  { id: 'west_asmali_back', minX: -24, maxX: -16.5, minZ: 53, maxZ: 63 },
  { id: 'west_south', minX: -24, maxX: -11.4, minZ: 63, maxZ: 96 },

  // East side facade segments (x: 11.4 to 24)
  { id: 'east_north', minX: 11.4, maxX: 24, minZ: -96, maxZ: 13 },
  { id: 'east_atlas_back', minX: 16.5, maxX: 24, minZ: 13, maxZ: 23 },
  { id: 'east_south', minX: 11.4, maxX: 24, minZ: 23, maxZ: 96 },

  // Taksim Republic Monument plinth at north end
  { id: 'taksim_monument', minX: -3.2, maxX: 3.2, minZ: -95.5, maxZ: -89.5 },
];

export function createInitialResources(): PlayerResources {
  return {
    hp: 100,
    maxHp: 100,
    stamina: 100,
    maxStamina: 100,
    cash: 120,
    respect: 0,
    wantedStars: 0,
    heatTimer: 0,
    speedBoostTimer: 0,
    inventory: [],
  };
}

export function createInitialTram(): TramState {
  return {
    z: -48,
    direction: 1,
    speed: 0,
    stopTimer: 0,
    doorsOpen: false,
  };
}

export function resolveCircleRectCollision(
  x: number,
  z: number,
  radius: number,
  rect: AabbObstacle,
): { x: number; z: number; collided: boolean } {
  const closestX = Math.max(rect.minX, Math.min(x, rect.maxX));
  const closestZ = Math.max(rect.minZ, Math.min(z, rect.maxZ));

  const dx = x - closestX;
  const dz = z - closestZ;
  const distSq = dx * dx + dz * dz;

  if (distSq >= radius * radius) {
    return { x, z, collided: false };
  }

  // Circle center is inside the rectangle
  if (distSq < 1e-6) {
    const leftPen = Math.abs(x - rect.minX);
    const rightPen = Math.abs(rect.maxX - x);
    const topPen = Math.abs(z - rect.minZ);
    const bottomPen = Math.abs(rect.maxZ - z);
    const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
    if (minPen === leftPen) return { x: rect.minX - radius, z, collided: true };
    if (minPen === rightPen) return { x: rect.maxX + radius, z, collided: true };
    if (minPen === topPen) return { x, z: rect.minZ - radius, collided: true };
    return { x, z: rect.maxZ + radius, collided: true };
  }

  const dist = Math.sqrt(distSq);
  const overlap = radius - dist;
  return {
    x: x + (dx / dist) * overlap,
    z: z + (dz / dist) * overlap,
    collided: true,
  };
}

export function clampAndSlidePosition(
  x: number,
  z: number,
  radius = 0.55,
  obstacles: AabbObstacle[] = BUILDING_COLLIDERS,
): { x: number; z: number } {
  let nx = Math.max(WORLD_BOUNDS.minX + radius, Math.min(WORLD_BOUNDS.maxX - radius, x));
  let nz = Math.max(WORLD_BOUNDS.minZ + radius, Math.min(WORLD_BOUNDS.maxZ - radius, z));

  for (let pass = 0; pass < 2; pass++) {
    for (const obs of obstacles) {
      const res = resolveCircleRectCollision(nx, nz, radius, obs);
      nx = res.x;
      nz = res.z;
    }
  }

  nx = Math.max(WORLD_BOUNDS.minX + radius, Math.min(WORLD_BOUNDS.maxX - radius, nx));
  nz = Math.max(WORLD_BOUNDS.minZ + radius, Math.min(WORLD_BOUNDS.maxZ - radius, nz));
  return { x: nx, z: nz };
}

export function updateTramState(tram: TramState, dt: number): TramState {
  const next = { ...tram };
  const maxSpeed = 8.2;

  if (next.stopTimer > 0) {
    next.stopTimer = Math.max(0, next.stopTimer - dt);
    next.speed = 0;
    next.doorsOpen = next.stopTimer > 0.2;
    return next;
  }

  next.doorsOpen = false;
  const stops = [
    WORLD_BOUNDS.tramStopNorthZ,
    WORLD_BOUNDS.tramStopMidZ,
    WORLD_BOUNDS.tramStopSouthZ,
  ];

  // Approach deceleration near stations
  let desiredSpeed = maxSpeed;
  for (const stopZ of stops) {
    const distAhead = (stopZ - next.z) * next.direction;
    if (distAhead > 0 && distAhead < 8) {
      desiredSpeed = Math.max(1.8, (distAhead / 8) * maxSpeed);
    }
  }

  const accel = 5.5;
  if (next.speed < desiredSpeed) {
    next.speed = Math.min(desiredSpeed, next.speed + accel * dt);
  } else {
    next.speed = Math.max(desiredSpeed, next.speed - accel * 1.4 * dt);
  }

  const prevZ = next.z;
  next.z += next.direction * next.speed * dt;

  // Trigger station stop when crossing a stop line
  for (const stopZ of stops) {
    const crossedForward = next.direction === 1 && prevZ < stopZ && next.z >= stopZ;
    const crossedBackward = next.direction === -1 && prevZ > stopZ && next.z <= stopZ;
    if (crossedForward || crossedBackward) {
      next.z = stopZ;
      next.speed = 0;
      next.stopTimer = 2.6;
      next.doorsOpen = true;
      break;
    }
  }

  if (next.z >= WORLD_BOUNDS.tramStopSouthZ) {
    next.z = WORLD_BOUNDS.tramStopSouthZ;
    next.direction = -1;
    next.stopTimer = 2.8;
    next.doorsOpen = true;
  } else if (next.z <= WORLD_BOUNDS.tramStopNorthZ) {
    next.z = WORLD_BOUNDS.tramStopNorthZ;
    next.direction = 1;
    next.stopTimer = 2.8;
    next.doorsOpen = true;
  }

  return next;
}

export function purchaseShopItem(
  resources: PlayerResources,
  item: ShopItem,
): { ok: boolean; resources: PlayerResources; reason?: string } {
  if (resources.cash < item.price) {
    return {
      ok: false,
      resources,
      reason: `Yetersiz bakiye (${item.price} ₺ gerekli).`,
    };
  }

  const next: PlayerResources = {
    ...resources,
    cash: resources.cash - item.price,
    hp: Math.min(resources.maxHp, resources.hp + item.healHp),
    stamina: Math.min(resources.maxStamina, resources.stamina + item.restoreStamina),
    speedBoostTimer: item.speedBoostSec
      ? Math.max(resources.speedBoostTimer, item.speedBoostSec)
      : resources.speedBoostTimer,
    wantedStars: item.clearHeat ? 0 : resources.wantedStars,
    heatTimer: item.clearHeat ? 0 : resources.heatTimer,
    inventory: resources.inventory.includes(item.id)
      ? resources.inventory
      : [...resources.inventory, item.id],
  };

  return { ok: true, resources: next };
}

export function applyHeatDecay(
  resources: PlayerResources,
  dt: number,
  inSafePassage: boolean,
): PlayerResources {
  if (resources.wantedStars <= 0) {
    return resources;
  }
  const decayRate = inSafePassage ? 2.6 : 1.0;
  const nextTimer = resources.heatTimer - dt * decayRate;
  if (nextTimer <= 0) {
    const nextStars = Math.max(0, resources.wantedStars - 1);
    return {
      ...resources,
      wantedStars: nextStars,
      heatTimer: nextStars > 0 ? 14 : 0,
    };
  }
  return {
    ...resources,
    heatTimer: nextTimer,
  };
}

export function isInsideSafePassage(x: number, z: number): boolean {
  const inCicek = x < -11.4 && z >= -17 && z <= -7;
  const inAsmali = x < -11.4 && z >= 53 && z <= 63;
  const inAtlas = x > 11.4 && z >= 13 && z <= 23;
  return inCicek || inAsmali || inAtlas;
}

export function canCompleteMission(
  mission: MissionDef,
  resources: PlayerResources,
): { ready: boolean; missingItemName?: string } {
  if (!mission.requiresItemId) {
    return { ready: true };
  }
  if (resources.inventory.includes(mission.requiresItemId)) {
    return { ready: true };
  }
  for (const shop of SHOPS) {
    const found = shop.items.find((i) => i.id === mission.requiresItemId);
    if (found) {
      return { ready: false, missingItemName: found.name };
    }
  }
  return { ready: false, missingItemName: mission.requiresItemId };
}
