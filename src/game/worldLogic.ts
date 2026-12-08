export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type ShopId =
  | 'simitci'
  | 'kestaneci'
  | 'kahveci'
  | 'plakci'
  | 'kitapci'
  | 'lokumcu';

export interface ShopItem {
  id: string;
  name: string;
  description: string;
  price: number;
  healHp: number;
  restoreStamina: number;
  clearHeat?: boolean;
  speedBoostSec?: number;
  respectBonus?: number;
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
    actionType:
      | 'shop'
      | 'mission_start'
      | 'mission_complete'
      | 'tram'
      | 'fountain'
      | 'musician';
    targetId: string;
  } | null;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  cameraYaw: number;
  districtName: string;
  tramZ: number;
  activeMarkerX: number | null;
  activeMarkerZ: number | null;
  toastMessage: string | null;
  npcSpeech: { speaker: string; text: string } | null;
}

export const NPC_CHATTER_LINES: { speaker: string; text: string }[] = [
  { speaker: 'Beyoğlulu', text: 'Taze simit kokusu ta Taksim Meydanı’na kadar geliyor!' },
  { speaker: 'Müzisyen', text: 'Akşam olunca İstiklal’in ışıkları bir başka parlıyor.' },
  { speaker: 'Kitap Kurdu', text: 'Pera Sahaf’ta yeni eski baskı Beyoğlu rehberleri gelmiş.' },
  { speaker: 'Tarih Sever', text: 'Galata Kulesi gün batımında ne heybetli görünüyor.' },
  { speaker: 'Esnaf', text: 'Kırmızı tramvay yine kalabalığı yarıp geçiyor, dikkat et!' },
  { speaker: 'Gezgin', text: 'Mandabatmaz’da bir fincan közde Türk kahvesi şart oldu.' },
  { speaker: 'Pera Sakini', text: 'Şu caddenin kedileri bile Beyoğlu’nun gerçek sahipleri.' },
  { speaker: 'Koleksiyoner', text: 'Beyoğlu Plak’ta nadir 45’likler varmış, mutlaka uğra.' },
  { speaker: 'Öğrenci', text: 'Çiçek Pasajı tarafı bu saatte hem güvenli hem cıvıl cıvıl.' },
  { speaker: 'Fotoğrafçı', text: 'Martılar Galata’nın tepesinde harika süzülüyor.' },
  { speaker: 'Tatlıcı', text: 'Asmalı’da fıstıklı lokum ve demirhindi şerbeti yeni çıktı!' },
  { speaker: 'Tünel Yolcusu', text: 'Kestane kokusu soğuk akşamda insanın içini ısıtıyor.' },
];

export function getNpcChatterLine(index: number): {
  speaker: string;
  text: string;
} {
  const safeIdx = Math.abs(index) % NPC_CHATTER_LINES.length;
  return NPC_CHATTER_LINES[safeIdx];
}

// ~500m realistic Beyoğlu / İstiklal Caddesi corridor from Taksim Meydanı to Galata Meydanı
export const WORLD_BOUNDS = {
  minX: -19,
  maxX: 19,
  minZ: -240,
  maxZ: 264,
  avenueHalfWidth: 11.4,
  tramTrackHalfWidth: 1.5,
  tramStopNorthZ: -214,
  tramStopMidZ: 0,
  tramStopSouthZ: 214,
};

export const SHOPS: ShopDef[] = [
  {
    id: 'simitci',
    name: 'Taksim Simitçisi',
    subtitle: 'Sıcak Fırın & Çay Ocağı',
    x: -7.5,
    z: -190,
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
    id: 'kestaneci',
    name: 'Beyoğlu Kestanecisi',
    subtitle: 'Közde Kestane & Süt Mısır',
    x: 7.5,
    z: -124,
    accentColor: '#b91c1c',
    items: [
      {
        id: 'koz_kestane',
        name: 'Közde Kestane Kebap',
        description: '+45 Can ve +45 Enerji yeniler',
        price: 35,
        healHp: 45,
        restoreStamina: 45,
      },
      {
        id: 'sut_misir',
        name: 'Tereyağlı Haşlama Mısır',
        description: '+30 Enerji ve 10 sn Hız Desteği',
        price: 25,
        healHp: 20,
        restoreStamina: 30,
        speedBoostSec: 10,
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
    z: 48,
    accentColor: '#be123c',
    items: [
      {
        id: 'anadolu_plak',
        name: 'Anadolu Rock 45lik Plak',
        description: 'Nadir Pera koleksiyon plağı (+40 Saygınlık)',
        price: 60,
        healHp: 10,
        restoreStamina: 20,
        respectBonus: 40,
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
    id: 'kitapci',
    name: 'Pera Sahaf & Kitabevi',
    subtitle: 'Eski Baskılar & Beyoğlu Haritaları',
    x: -8.0,
    z: 108,
    accentColor: '#1d4ed8',
    items: [
      {
        id: 'beyoglu_rehberi',
        name: 'Tarihi Beyoğlu Rehberi',
        description: '+65 Saygınlık ve tam Enerji yeniler',
        price: 50,
        healHp: 10,
        restoreStamina: 100,
        respectBonus: 65,
      },
      {
        id: 'pera_romani',
        name: 'İlk Baskı Pera Romanı',
        description: '+110 Saygınlık kazandırır',
        price: 85,
        healHp: 20,
        restoreStamina: 30,
        respectBonus: 110,
      },
    ],
  },
  {
    id: 'lokumcu',
    name: 'Asmalı Lokum & Tatlı',
    subtitle: 'Güllü & Fıstıklı Çeşitler',
    x: -8.0,
    z: 164,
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
    objective:
      'Taksim Simitçisinden Sıcak Simit al ve Çiçek Pasajı girişine ulaştır.',
    giverName: 'Taksim Fırıncı Kemal',
    startX: -4.8,
    startZ: -196,
    targetX: -12.8,
    targetZ: -62,
    targetLabel: 'Çiçek Pasajı Ustası',
    rewardCash: 150,
    rewardRespect: 120,
    requiresItemId: 'sicak_simit',
  },
  {
    id: 'm2_kayip_plak',
    stepNumber: 2,
    title: 'St. Antuan & Atlas Plakları',
    objective:
      'Atlas Pasajı avlusundan nadir plağı al ve St. Antuan avlusundaki koleksiyonere götür.',
    giverName: 'Plakçı Selim',
    startX: 5.8,
    startZ: 44,
    targetX: 13.5,
    targetZ: 72,
    targetLabel: 'St. Antuan Koleksiyoneri',
    rewardCash: 240,
    rewardRespect: 200,
  },
  {
    id: 'm3_tramvay_takibi',
    stepNumber: 3,
    title: 'Nostaljik Tramvay Takibi',
    objective:
      'Tramvayla veya koşarak Tünel yönündeki kaçak kuryeyi yakala!',
    giverName: 'Galatasaray Muhbiri',
    startX: -5.5,
    startZ: 4,
    targetX: 0,
    targetZ: 206,
    targetLabel: 'Kaçak Kurye (Tünel)',
    rewardCash: 320,
    rewardRespect: 280,
    spawnsCourier: true,
  },
  {
    id: 'm4_kule_mektubu',
    stepNumber: 4,
    title: 'Tünel & Galata Emaneti',
    objective:
      'Pera çetesinden sıyrılarak mühürlü mektubu Tünel Meydanına ulaştır.',
    giverName: 'Asmalımescit Eskisi',
    startX: -12.8,
    startZ: 148,
    targetX: 0,
    targetZ: 222,
    targetLabel: 'Tünel Füniküler Terası',
    rewardCash: 550,
    rewardRespect: 480,
    raisesHeatTo: 2,
  },
];

// Side passage & courtyard cutouts along the 480m Istiklal corridor:
// West passages: Çiçek Pasajı (z: -68..-56), Asmalımescit (z: 142..154)
// East passages: Atlas Pasajı (z: 30..42), St. Antuan Kilisesi Avlusu (z: 66..78)
export const BUILDING_COLLIDERS: AabbObstacle[] = [
  // West facade segments (x: -25 to -11.4), opening into Galata Meydanı past z = 228
  { id: 'west_north', minX: -25, maxX: -11.4, minZ: -240, maxZ: -68 },
  { id: 'west_cicek_back', minX: -25, maxX: -17.0, minZ: -68, maxZ: -56 },
  { id: 'west_mid', minX: -25, maxX: -11.4, minZ: -56, maxZ: 142 },
  { id: 'west_asmali_back', minX: -25, maxX: -17.0, minZ: 142, maxZ: 154 },
  { id: 'west_south', minX: -25, maxX: -11.4, minZ: 154, maxZ: 228 },

  // East facade segments (x: 11.4 to 25), opening into Galata Meydanı past z = 228
  { id: 'east_north', minX: 11.4, maxX: 25, minZ: -240, maxZ: 30 },
  { id: 'east_atlas_back', minX: 17.0, maxX: 25, minZ: 30, maxZ: 42 },
  { id: 'east_mid', minX: 11.4, maxX: 25, minZ: 42, maxZ: 66 },
  { id: 'east_antuan_back', minX: 17.5, maxX: 25, minZ: 66, maxZ: 78 },
  { id: 'east_south', minX: 11.4, maxX: 25, minZ: 78, maxZ: 228 },

  // Taksim Republic Monument plinth at north end
  { id: 'taksim_monument', minX: -3.8, maxX: 3.8, minZ: -236, maxZ: -228 },
  // Galata Tower stone base perimeter at south plaza
  { id: 'galata_tower_base', minX: -6.5, maxX: 11.5, minZ: 263, maxZ: 282 },
];

export function createInitialResources(): PlayerResources {
  return {
    hp: 100,
    maxHp: 100,
    stamina: 100,
    maxStamina: 100,
    cash: 140,
    respect: 0,
    wantedStars: 0,
    heatTimer: 0,
    speedBoostTimer: 0,
    inventory: [],
  };
}

export function createInitialTram(): TramState {
  return {
    z: -168,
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
  let nx = Math.max(
    WORLD_BOUNDS.minX + radius,
    Math.min(WORLD_BOUNDS.maxX - radius, x),
  );
  let nz = Math.max(
    WORLD_BOUNDS.minZ + radius,
    Math.min(WORLD_BOUNDS.maxZ - radius, z),
  );

  for (let pass = 0; pass < 2; pass++) {
    for (const obs of obstacles) {
      const res = resolveCircleRectCollision(nx, nz, radius, obs);
      nx = res.x;
      nz = res.z;
    }
  }

  nx = Math.max(
    WORLD_BOUNDS.minX + radius,
    Math.min(WORLD_BOUNDS.maxX - radius, nx),
  );
  nz = Math.max(
    WORLD_BOUNDS.minZ + radius,
    Math.min(WORLD_BOUNDS.maxZ - radius, nz),
  );
  return { x: nx, z: nz };
}

export function updateTramState(tram: TramState, dt: number): TramState {
  const next = { ...tram };
  const maxSpeed = 10.5;

  if (next.stopTimer > 0) {
    next.stopTimer = Math.max(0, next.stopTimer - dt);
    next.speed = 0;
    next.doorsOpen = next.stopTimer > 0.2;
    return next;
  }

  next.doorsOpen = false;
  const stops = [
    WORLD_BOUNDS.tramStopNorthZ,
    -110, // Ağa Camii / Demirören Stop
    WORLD_BOUNDS.tramStopMidZ,
    105, // Odakule / St. Antuan Stop
    WORLD_BOUNDS.tramStopSouthZ,
  ];

  let desiredSpeed = maxSpeed;
  for (const stopZ of stops) {
    const distAhead = (stopZ - next.z) * next.direction;
    if (distAhead > 0 && distAhead < 10) {
      desiredSpeed = Math.max(2.0, (distAhead / 10) * maxSpeed);
    }
  }

  const accel = 6.2;
  if (next.speed < desiredSpeed) {
    next.speed = Math.min(desiredSpeed, next.speed + accel * dt);
  } else {
    next.speed = Math.max(desiredSpeed, next.speed - accel * 1.4 * dt);
  }

  const prevZ = next.z;
  next.z += next.direction * next.speed * dt;

  for (const stopZ of stops) {
    const crossedForward =
      next.direction === 1 && prevZ < stopZ && next.z >= stopZ;
    const crossedBackward =
      next.direction === -1 && prevZ > stopZ && next.z <= stopZ;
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
    stamina: Math.min(
      resources.maxStamina,
      resources.stamina + item.restoreStamina,
    ),
    respect: resources.respect + (item.respectBonus ?? 0),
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
  const inCicek = x < -11.4 && z >= -68 && z <= -56;
  const inAsmali = x < -11.4 && z >= 142 && z <= 154;
  const inAtlas = x > 11.4 && z >= 30 && z <= 42;
  const inAntuan = x > 11.4 && z >= 66 && z <= 78;
  return inCicek || inAsmali || inAtlas || inAntuan;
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

export function getIstiklalDistrict(z: number): string {
  if (z < -175) return 'Taksim Meydanı';
  if (z < -95) return 'Ağa Camii & Demirören';
  if (z < -30) return 'Çiçek Pasajı & Balık Pazarı';
  if (z < 25) return 'Galatasaray Meydanı';
  if (z < 98) return 'Atlas Pasajı & St. Antuan';
  if (z < 185) return 'Asmalımescit & Odakule';
  if (z < 230) return 'Tünel Meydanı';
  return 'Galata Kulesi Meydanı';
}

