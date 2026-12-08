import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { IstiklalAudio } from './audio';
import { HeroFbxRig, loadHeroFbxModel } from './heroLoader';
import {
  CatEntity,
  CharacterRig,
  CrateEntity,
  NpcEntity,
  PigeonEntity,
  SeagullEntity,
  TramRig,
  buildCharacterRig,
  buildIstiklalEnvironment,
  buildNostalgicTram,
} from './sceneBuilders';
import { ProceduralTextureSet, createProceduralTextures } from './textures';
import {
  BUILDING_COLLIDERS,
  GamePhase,
  HudSnapshot,
  MISSIONS,
  PlayerResources,
  SHOPS,
  ShopId,
  ShopItem,
  TramState,
  WORLD_BOUNDS,
  applyHeatDecay,
  canCompleteMission,
  clampAndSlidePosition,
  createInitialResources,
  createInitialTram,
  getIstiklalDistrict,
  getNpcChatterLine,
  isInsideSafePassage,
  purchaseShopItem,
  updateTramState,
} from './worldLogic';

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  color: number;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onOpenShop: (shopId: ShopId) => void;
  onMuteChange: (muted: boolean) => void;
}

export class IstiklalEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private audio = new IstiklalAudio();

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private skyDome!: THREE.Mesh;
  private textures!: ProceduralTextureSet;
  private isSoftwareGl = false;

  private frameId = 0;
  private disposed = false;
  private lastTimestamp = 0;
  private hudEmitAccum = 0;

  // Game state
  private phase: GamePhase = 'title';
  private outcome: 'none' | 'victory' | 'defeat' = 'none';
  private elapsedSeconds = 0;
  private hitstopTimer = 0;
  private trauma = 0;
  private toastMessage: string | null = null;
  private toastTimer = 0;
  private npcSpeech: { speaker: string; text: string } | null = null;
  private npcSpeechTimer = 0;
  private npcChatGlobalCooldown = 0;

  // World entities
  private playerRig!: CharacterRig;
  private heroFbxRig: HeroFbxRig | null = null;
  private playerX = -3.2;
  private playerY = 0;
  private playerVy = 0;
  private playerZ = -204;
  private playerYaw = 0; // 0 = facing +Z (south toward Galatasaray & Galata Tower)
  private playerWalkPhase = 0;
  private playerMoveBlend = 0;
  private playerSquashX = 1;
  private playerSquashY = 1;
  private stepSoundAccum = 0;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private invulnTimer = 0;
  private onTram = false;

  private resources: PlayerResources = createInitialResources();
  private tramState: TramState = createInitialTram();
  private tramRig!: TramRig;
  private tramBellCooldown = 0;

  private crates: CrateEntity[] = [];
  private pigeons: PigeonEntity[] = [];
  private cats: CatEntity[] = [];
  private seagulls: SeagullEntity[] = [];
  private npcs: NpcEntity[] = [];
  private missionBeacon!: THREE.Group;

  // Mission progression
  private missionIndex = 0;
  private missionStage: 'idle' | 'active' | 'completed_all' = 'idle';
  private crateKickCount = 0;

  // Pooled InstancedMesh particles
  private particleCount = 120;
  private particleMesh!: THREE.InstancedMesh;
  private particles: ParticleSlot[] = [];
  private particleCursor = 0;

  // Input state
  private keysHeld = new Set<string>();
  private touchMoveX = 0;
  private touchMoveZ = 0;
  private interactQueued = false;
  private lookPointerId: number | null = null;
  private lookLastX = 0;
  private lookLastY = 0;
  private tapStartX = 0;
  private tapStartY = 0;
  private tapMoved = false;
  private lastTapTime = 0;
  private lastTapX = 0;
  private lastTapY = 0;

  // Camera state
  private cameraYaw = 0;
  private cameraPitch = 0.24;
  private camPos = new THREE.Vector3(-4, 4.5, -214);
  private camLook = new THREE.Vector3(0, 1.5, -180);
  private titleTourTime = 0;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.initRendererAndScene();
    this.bindEvents();
    this.resetWorldState('title');
    this.lastTimestamp = performance.now();
    this.startLoop();
  }

  private detectSoftwareGl(): boolean {
    try {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return true;
    }
  }

  private initRendererAndScene(): void {
    this.isSoftwareGl = this.detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      preserveDrawingBuffer: this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(
      1,
      this.container.clientHeight || window.innerHeight,
    );
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const horizonColor = new THREE.Color(0x3a2a38);
    this.scene.background = horizonColor;
    this.scene.fog = new THREE.FogExp2(0x3a2a38, 0.0042);

    this.camera = new THREE.PerspectiveCamera(58, width / height, 0.2, 680);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    // Procedural Istanbul Golden-Hour / Twilight Sky Dome
    const skyGeo = new THREE.SphereGeometry(360, 28, 18);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uZenith: { value: new THREE.Color(0x161a2e) },
        uMid: { value: new THREE.Color(0x33253b) },
        uHorizon: { value: new THREE.Color(0xc96f4b) },
        uSunDir: { value: new THREE.Vector3(-0.14, 0.14, 0.98).normalize() },
      },
      vertexShader: `
        varying vec3 vLocalDir;
        void main() {
          vLocalDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uZenith;
        uniform vec3 uMid;
        uniform vec3 uHorizon;
        uniform vec3 uSunDir;
        varying vec3 vLocalDir;
        void main() {
          vec3 dir = normalize(vLocalDir);
          float h = clamp(dir.y, 0.0, 1.0);
          vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.24, h));
          col = mix(col, uZenith, smoothstep(0.18, 0.72, h));

          // Warm Bosphorus sunset glow behind Galata Tower
          float sunDot = max(dot(dir, uSunDir), 0.0);
          col += vec3(1.0, 0.62, 0.34) * pow(sunDot, 7.0) * 0.45;
          col += vec3(1.0, 0.85, 0.62) * pow(sunDot, 48.0) * 0.45;

          // Subtle wispy twilight clouds along mid-sky
          float cloudBand = smoothstep(0.04, 0.22, h) * (1.0 - smoothstep(0.22, 0.55, h));
          float wisp = sin(dir.x * 11.0 + dir.z * 7.0) * cos(dir.z * 13.0 - dir.y * 18.0);
          col += vec3(0.42, 0.22, 0.25) * max(wisp, 0.0) * cloudBand * 0.22;

          // Blend lower hemisphere seamlessly into twilight haze
          float lowerBlend = smoothstep(-0.08, 0.03, dir.y);
          col = mix(vec3(0.227, 0.165, 0.220), col, lowerBlend);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.skyDome.frustumCulled = false;
    this.scene.add(this.skyDome);

    // Studio environment map balanced for twilight PBR brass & wet cobblestones
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(
      new RoomEnvironment(),
      0.04,
    ).texture;
    this.scene.environmentIntensity = 0.68;
    pmrem.dispose();

    // Warm Golden-Hour Key Light + Cool Twilight Hemisphere Fill + Bosphorus Rim
    const hemi = new THREE.HemisphereLight(0x7c98d4, 0x5c3e26, 0.95);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffb874, 2.4);
    keyLight.position.set(34, 58, 46);
    if (!this.isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 10;
      keyLight.shadow.camera.far = 180;
      const d = 55;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xff9a62, 0.78);
    rimLight.position.set(-28, 22, 85);
    this.scene.add(rimLight);

    // Procedural Textures
    this.textures = createProceduralTextures(
      this.renderer.capabilities.getMaxAnisotropy(),
    );

    // Build Istiklal Environment
    const envResult = buildIstiklalEnvironment(
      this.scene,
      this.textures,
      this.isSoftwareGl,
    );
    this.crates = envResult.crates;
    this.pigeons = envResult.pigeons;
    this.cats = envResult.cats;
    this.seagulls = envResult.seagulls;
    this.missionBeacon = envResult.missionBeacon;

    // Build Nostalgic Tram
    this.tramRig = buildNostalgicTram(this.textures);
    this.scene.add(this.tramRig.group);

    // Build Protagonist (procedural fallback immediately + async textured rigged Aj.fbx)
    this.playerRig = buildCharacterRig({
      coatColor: 0x29384d,
      pantsColor: 0x1e2024,
      accentColor: 0xeab308,
      hairStyle: 'parted',
      hasScarf: true,
      hasSatchel: true,
      contactShadowMap: this.textures.contactShadowMap,
    });
    this.scene.add(this.playerRig.group);

    document.body.dataset.heroModel = 'loading';
    void loadHeroFbxModel({
      url: '/models/Aj.fbx',
      contactShadowMap: this.textures.contactShadowMap,
      maxAnisotropy: this.renderer.capabilities.getMaxAnisotropy(),
      isSoftwareGl: this.isSoftwareGl,
    })
      .then((heroRig) => {
        if (this.disposed) {
          heroRig.dispose();
          return;
        }
        this.heroFbxRig = heroRig;
        this.playerRig.group.visible = false;
        heroRig.group.position.copy(this.playerRig.group.position);
        heroRig.group.rotation.y = this.playerYaw;
        this.scene.add(heroRig.group);
        document.body.dataset.heroModel = 'fbx';
      })
      .catch((err) => {
        console.warn('Hero FBX load fallback to procedural rig:', err);
        document.body.dataset.heroModel = 'procedural';
      });

    // Build lively İstiklal crowd (64 strolling pedestrians, 16 seated cafe/bench NPCs, courier & rivals)
    this.spawnNpcs();

    // Build Pooled Particle Ring Buffer
    const pGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleMesh = new THREE.InstancedMesh(
      pGeo,
      pMat,
      this.particleCount,
    );
    this.particleMesh.frustumCulled = false;
    for (let i = 0; i < this.particleCount; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        scale: 0,
        color: 0xfbbf24,
      });
      _dummy.position.set(0, -50, 0);
      _dummy.scale.setScalar(0.001);
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummy.matrix);
      this.particleMesh.setColorAt(i, _color.setHex(0xfbbf24));
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    if (this.particleMesh.instanceColor) {
      this.particleMesh.instanceColor.needsUpdate = true;
    }
    this.scene.add(this.particleMesh);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private spawnNpcs(): void {
    const pedPalette = [
      0x3b4859, 0x6d3020, 0x1f4e3d, 0x4c2d5e, 0x7c5a32, 0x1f3654, 0x5c2334,
      0x3a4236, 0x8c735b, 0x26262a,
    ];
    const scarfPalette = [0xc2410c, 0xd97706, 0x0f766e, 0xe2e8f0, 0x991b1b];
    const skinPalette = [0xe4b898, 0xdcb08e, 0xebc5a8, 0xc99672];
    const hairPalette = [0x1c1512, 0x38251a, 0x523928, 0x141416, 0x6b5a4d];
    const hatModes: ('fedora' | 'kasket' | 'beanie' | 'hijab' | undefined)[] = [
      undefined,
      'kasket',
      'hijab',
      undefined,
      'beanie',
      undefined,
      'hijab',
      'fedora',
      undefined,
    ];
    const hairStyles: ('short' | 'parted' | 'bun')[] = ['short', 'parted', 'bun'];

    // 64 Diverse Strolling İstiklal Pedestrians from Taksim (-222) to Galata Meydanı (+258)
    for (let i = 0; i < 64; i++) {
      const rig = buildCharacterRig({
        coatColor: pedPalette[i % pedPalette.length],
        pantsColor: i % 3 === 0 ? 0x232326 : i % 3 === 1 ? 0x1e293b : 0x332b24,
        accentColor: scarfPalette[i % scarfPalette.length],
        skinColor: skinPalette[i % skinPalette.length],
        hairColor: hairPalette[i % hairPalette.length],
        hatStyle: hatModes[i % hatModes.length],
        hairStyle: hairStyles[i % hairStyles.length],
        hasScarf: i % 5 === 0,
        hasSunglasses: i % 6 === 1,
        hasToteBag: i % 4 === 2,
        hasMustache: i % 4 === 1,
        heightScale: 0.94 + (i % 5) * 0.025,
        contactShadowMap: this.textures.contactShadowMap,
      });
      const side = i % 2 === 0 ? -1 : 1;
      const lane = i % 5 === 0 ? 2.1 : 3.4 + (i % 4) * 1.25;
      const x = side * lane;
      const z = -222 + i * 7.45;
      rig.group.position.set(x, 0, z);
      this.scene.add(rig.group);
      this.npcs.push({
        id: i,
        role: 'pedestrian',
        rig,
        x,
        z,
        vx: 0,
        vz: 0,
        yaw: side > 0 ? 0 : Math.PI,
        walkPhase: i * 0.9,
        patrolDir: side > 0 ? 1 : -1,
        windupTimer: 0,
        attackCooldown: 0,
        chatCooldown: 0,
        active: true,
      });
    }

    // 16 Seated NPCs on İstiklal Benches & Galata Kulesi Meydanı Bistro Cafés
    const benchSitters: [number, number, number][] = [
      [-8.75, -208, Math.PI / 2],
      [8.75, -192, -Math.PI / 2],
      [-8.75, -148, Math.PI / 2],
      [8.75, -104, -Math.PI / 2],
      [-8.75, -82, Math.PI / 2],
      [8.75, -46, -Math.PI / 2],
      [-8.75, -14, Math.PI / 2],
      [8.75, 14, -Math.PI / 2],
      [-8.75, 54, Math.PI / 2],
      [8.75, 86, -Math.PI / 2],
      [-8.75, 126, Math.PI / 2],
      [8.75, 134, -Math.PI / 2],
      [8.75, 198, -Math.PI / 2],
      [-14.9, 246, Math.PI / 2],
      [-13.5, 252, -Math.PI / 2],
      [13.8, 248, Math.PI / 2],
    ];
    benchSitters.forEach(([sx, sz, syaw], idx) => {
      const rig = buildCharacterRig({
        coatColor: pedPalette[(idx + 2) % pedPalette.length],
        pantsColor: 0x1e293b,
        accentColor: scarfPalette[(idx + 1) % scarfPalette.length],
        skinColor: skinPalette[(idx + 1) % skinPalette.length],
        hairColor: hairPalette[(idx + 2) % hairPalette.length],
        hatStyle: idx % 4 === 0 ? 'kasket' : idx % 4 === 1 ? 'hijab' : undefined,
        hairStyle: hairStyles[(idx + 1) % hairStyles.length],
        hasScarf: idx % 3 === 0,
        hasMustache: idx % 5 === 0,
        seated: true,
        contactShadowMap: this.textures.contactShadowMap,
      });
      rig.group.position.set(sx, 0.06, sz);
      rig.group.rotation.y = syaw;
      this.scene.add(rig.group);
      this.npcs.push({
        id: 70 + idx,
        role: 'seated',
        rig,
        x: sx,
        z: sz,
        vx: 0,
        vz: 0,
        yaw: syaw,
        walkPhase: idx * 0.7,
        patrolDir: 1,
        windupTimer: 0,
        attackCooldown: 0,
        chatCooldown: 0,
        active: true,
      });
    });

    // Fleeing Courier (Mission 3)
    const courierRig = buildCharacterRig({
      coatColor: 0xd97706,
      pantsColor: 0x111827,
      accentColor: 0xfef08a,
      hasHat: true,
      hasSatchel: true,
      contactShadowMap: this.textures.contactShadowMap,
    });
    courierRig.group.visible = false;
    this.scene.add(courierRig.group);
    this.npcs.push({
      id: 100,
      role: 'courier',
      rig: courierRig,
      x: 2.5,
      z: 22,
      vx: 0,
      vz: 0,
      yaw: 0,
      walkPhase: 0,
      patrolDir: 1,
      windupTimer: 0,
      attackCooldown: 0,
      chatCooldown: 999,
      active: false,
    });

    // 3 Pera Rival Patrollers (chase when wantedStars > 0)
    const rivalCoords: [number, number][] = [
      [-5.2, -110],
      [5.2, 24],
      [-5.2, 160],
    ];
    rivalCoords.forEach(([rx, rz], idx) => {
      const rivalRig = buildCharacterRig({
        coatColor: 0x7f1d1d,
        pantsColor: 0x18181b,
        accentColor: 0xef4444,
        hasSunglasses: true,
        withTelegraphRing: true,
        contactShadowMap: this.textures.contactShadowMap,
      });
      rivalRig.group.position.set(rx, 0, rz);
      this.scene.add(rivalRig.group);
      this.npcs.push({
        id: 200 + idx,
        role: 'rival',
        rig: rivalRig,
        x: rx,
        z: rz,
        vx: 0,
        vz: 0,
        yaw: 0,
        walkPhase: idx * 0.9,
        patrolDir: idx % 2 === 0 ? 1 : -1,
        windupTimer: 0,
        attackCooldown: 0,
        chatCooldown: 999,
        active: true,
      });
    });
  }

  private resetWorldState(targetPhase: GamePhase): void {
    this.phase = targetPhase;
    this.outcome = 'none';
    this.elapsedSeconds = 0;
    this.hitstopTimer = 0;
    this.trauma = 0;
    this.toastMessage = null;
    this.toastTimer = 0;
    this.npcSpeech = null;
    this.npcSpeechTimer = 0;
    this.npcChatGlobalCooldown = 0;

    this.playerX = -3.2;
    this.playerY = 0;
    this.playerVy = 0;
    this.playerZ = -204;
    this.playerYaw = 0;
    this.playerWalkPhase = 0;
    this.playerSquashX = 1;
    this.playerSquashY = 1;
    this.onTram = false;
    this.invulnTimer = 0;

    this.resources = createInitialResources();
    this.tramState = createInitialTram();
    this.missionIndex = 0;
    this.missionStage = 'idle';
    this.crateKickCount = 0;

    // Reset courier
    const courier = this.npcs.find((n) => n.role === 'courier');
    if (courier) {
      courier.active = false;
      courier.rig.group.visible = false;
      courier.x = 2.5;
      courier.z = 22;
    }

    // Reset rival patrollers
    const rivalStarts: [number, number][] = [
      [-5.2, -110],
      [5.2, 24],
      [-5.2, 160],
    ];
    let rIdx = 0;
    for (const npc of this.npcs) {
      if (npc.role === 'rival') {
        const [rx, rz] = rivalStarts[rIdx % rivalStarts.length];
        npc.x = rx;
        npc.z = rz;
        npc.windupTimer = 0;
        npc.attackCooldown = 0;
        if (npc.rig.telegraphRing) {
          (npc.rig.telegraphRing.material as THREE.MeshBasicMaterial).opacity = 0;
        }
        rIdx++;
      }
    }

    // Reset crates
    const crateStarts: [number, number][] = [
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
    this.crates.forEach((c, i) => {
      const [cx, cz] = crateStarts[i % crateStarts.length];
      c.x = cx;
      c.z = cz;
      c.vx = 0;
      c.vz = 0;
      c.group.position.set(cx, 0, cz);
    });

    this.keysHeld.clear();
    this.interactQueued = false;
    this.lookPointerId = null;
    this.cameraYaw = 0;
    this.cameraPitch = 0.24;

    if (targetPhase === 'playing') {
      this.camPos.set(this.playerX, 4.2, this.playerZ - 7.5);
      this.camLook.set(this.playerX, 1.5, this.playerZ + 8);
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
    } else if (targetPhase === 'title') {
      this.titleTourTime = 0;
      this.camPos.set(1.6, 3.65, -198);
      this.camLook.set(0, 2.25, -148);
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
    }

    document.body.dataset.state = targetPhase;
    this.emitHudSnapshot();
    this.skyDome.position.set(this.camera.position.x, 0, this.camera.position.z);
    this.renderer.render(this.scene, this.camera);
  }

  public startGame(startZ?: number): void {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.resetWorldState('playing');
    if (typeof startZ === 'number') {
      this.playerZ = startZ > 200 ? 232 : startZ;
      this.playerX = startZ > 200 ? -1.4 : -2.5;
      if (startZ > 200) {
        this.cameraPitch = -0.15;
        this.camPos.set(this.playerX, 1.85, this.playerZ - 9.0);
        this.camLook.set(1.2, 6.2, 274);
      } else {
        this.camPos.set(this.playerX, 4.2, this.playerZ - 7.5);
        this.camLook.set(this.playerX, 1.5, this.playerZ + 8);
      }
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
      this.emitHudSnapshot();
      this.renderer.render(this.scene, this.camera);
    }
    this.audio.playTramBell();
    this.showToast(
      typeof startZ === 'number' && startZ > 200
        ? 'Galata Kulesi Meydanına hoş geldin!'
        : 'Taksim Meydanına hoş geldin! İlk görev için işaretçiye git.',
    );
  }

  public pauseGame(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.keysHeld.clear();
    document.body.dataset.state = 'paused';
    this.emitHudSnapshot();
  }

  public resumeGame(): void {
    if (this.phase !== 'paused') return;
    this.phase = 'playing';
    this.keysHeld.clear();
    document.body.dataset.state = 'playing';
    this.emitHudSnapshot();
  }

  public restartGame(): void {
    this.resetWorldState('playing');
    this.audio.playTramBell();
    this.showToast('Yeni macera başladı!');
  }

  public returnToTitle(): void {
    this.resetWorldState('title');
  }

  public toggleMute(): boolean {
    const muted = this.audio.toggleMute();
    this.callbacks.onMuteChange(muted);
    return muted;
  }

  public setTouchJoystick(dx: number, dz: number): void {
    this.touchMoveX = Math.max(-1, Math.min(1, dx));
    this.touchMoveZ = Math.max(-1, Math.min(1, dz));
  }

  public triggerAction(kind: 'interact' | 'jump'): void {
    if (this.phase !== 'playing') return;
    if (kind === 'interact') {
      this.interactQueued = true;
    } else if (kind === 'jump') {
      this.jumpBufferTimer = 0.14;
    }
  }

  public adjustTouchLook(dx: number, dy: number): void {
    if (this.phase !== 'playing') return;
    this.cameraYaw -= dx * 0.0055;
    this.cameraPitch = THREE.MathUtils.clamp(
      this.cameraPitch + dy * 0.004,
      -0.14,
      0.72,
    );
  }

  public resetCameraLook(): void {
    this.cameraYaw = 0;
    this.cameraPitch = 0.24;
    this.emitHudSnapshot();
  }

  public buyItem(shopId: ShopId, item: ShopItem): { ok: boolean; message: string } {
    const res = purchaseShopItem(this.resources, item);
    if (!res.ok) {
      return { ok: false, message: res.reason || 'Satın alınamadı.' };
    }
    this.resources = res.resources;
    this.audio.playPurchase();
    this.spawnParticleBurst(this.playerX, 1.4, this.playerZ, 0xfbbf24, 10);

    const shopName = SHOPS.find((s) => s.id === shopId)?.name ?? 'Dükkan';
    this.showToast(`${shopName}: ${item.name} alındı!`);
    this.emitHudSnapshot();
    return { ok: true, message: `${item.name} çantana eklendi!` };
  }

  public getResources(): PlayerResources {
    return this.resources;
  }

  private showToast(msg: string): void {
    this.toastMessage = msg;
    this.toastTimer = 3.2;
  }

  private spawnParticleBurst(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    count: number,
  ): void {
    for (let i = 0; i < count; i++) {
      const slot = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % this.particleCount;
      const angle = Math.random() * Math.PI * 2;
      const spd = 1.5 + Math.random() * 4.2;
      slot.active = true;
      slot.x = x;
      slot.y = y;
      slot.z = z;
      slot.vx = Math.cos(angle) * spd;
      slot.vy = 2.0 + Math.random() * 4.5;
      slot.vz = Math.sin(angle) * spd;
      slot.life = 0;
      slot.maxLife = 0.45 + Math.random() * 0.35;
      slot.scale = 0.7 + Math.random() * 0.8;
      slot.color = colorHex;
    }
  }

  private getCurrentPrompt(): HudSnapshot['activePrompt'] {
    if (this.phase !== 'playing') return null;

    if (this.onTram) {
      return {
        label: '[E] Tramvaydan İn',
        actionType: 'tram',
        targetId: 'tram',
      };
    }

    // Check active mission start or completion proximity first
    if (this.missionStage !== 'completed_all') {
      const m = MISSIONS[this.missionIndex];
      if (this.missionStage === 'idle') {
        const distStart = Math.hypot(
          this.playerX - m.startX,
          this.playerZ - m.startZ,
        );
        if (distStart < 4.2) {
          return {
            label: `[E] Görev ${m.stepNumber}: ${m.title}`,
            actionType: 'mission_start',
            targetId: m.id,
          };
        }
      } else if (this.missionStage === 'active') {
        const target = this.getMissionTargetCoords();
        if (target) {
          const distTarget = Math.hypot(
            this.playerX - target.x,
            this.playerZ - target.z,
          );
          if (distTarget < 4.2) {
            return {
              label: `[E] ${m.targetLabel} — Teslim / Tamamla`,
              actionType: 'mission_complete',
              targetId: m.id,
            };
          }
        }
      }
    }

    // Check shops
    for (const shop of SHOPS) {
      const dist = Math.hypot(this.playerX - shop.x, this.playerZ - shop.z);
      if (dist < 4.2) {
        return {
          label: `[E] ${shop.name} — Dükkâna Gir`,
          actionType: 'shop',
          targetId: shop.id,
        };
      }
    }

    // Check Tram boarding
    const distTram = Math.hypot(
      this.playerX - 0,
      this.playerZ - this.tramState.z,
    );
    if (distTram < 5.2 && Math.abs(this.tramState.speed) < 3.5) {
      return {
        label: '[E] Nostaljik Tramvaya Bin',
        actionType: 'tram',
        targetId: 'tram',
      };
    }

    // Check Galatasaray Fountain
    if (Math.hypot(this.playerX - 6.8, this.playerZ - -2) < 3.4) {
      return {
        label: '[E] Çeşmeden Serinle (+15 Can)',
        actionType: 'fountain',
        targetId: 'fountain',
      };
    }

    // Check Street Musician
    if (Math.hypot(this.playerX - -8.0, this.playerZ - 8.0) < 3.3) {
      return {
        label: '[E] Sokak Müzisyenini Dinle (+10 Enerji)',
        actionType: 'musician',
        targetId: 'musician',
      };
    }

    return null;
  }

  private getMissionTargetCoords(): { x: number; z: number } | null {
    if (this.missionStage === 'completed_all') return null;
    const m = MISSIONS[this.missionIndex];
    if (this.missionStage === 'idle') {
      return { x: m.startX, z: m.startZ };
    }
    if (m.spawnsCourier) {
      const courier = this.npcs.find((n) => n.role === 'courier');
      if (courier && courier.active) {
        return { x: courier.x, z: courier.z };
      }
    }
    return { x: m.targetX, z: m.targetZ };
  }

  private handleInteract(): void {
    const prompt = this.getCurrentPrompt();
    if (!prompt) return;

    if (prompt.actionType === 'shop') {
      this.keysHeld.clear();
      this.callbacks.onOpenShop(prompt.targetId as ShopId);
      return;
    }

    if (prompt.actionType === 'tram') {
      this.onTram = !this.onTram;
      this.audio.playTramBell();
      this.showToast(
        this.onTram
          ? 'Nostaljik Tramvaydasın! İnmek için [E] veya [Space] bas.'
          : 'Tramvaydan indin.',
      );
      if (!this.onTram) {
        this.playerX = 2.1;
      }
      return;
    }

    if (prompt.actionType === 'fountain') {
      this.resources.hp = Math.min(this.resources.maxHp, this.resources.hp + 15);
      this.spawnParticleBurst(6.8, 1.4, -2, 0x38bdf8, 16);
      this.audio.playPurchase();
      this.showToast('Galatasaray Çeşmesi seni tazeledi (+15 Can)!');
      return;
    }

    if (prompt.actionType === 'musician') {
      this.resources.stamina = Math.min(
        this.resources.maxStamina,
        this.resources.stamina + 15,
      );
      this.resources.respect += 15;
      this.audio.playOudStrum();
      this.spawnParticleBurst(-7.5, 1.8, 8.0, 0xfbbf24, 12);
      this.showToast('Beyoğlu Ud Nağmeleri ruhunu dinlendirdi (+15 Enerji)!');
      return;
    }

    if (prompt.actionType === 'mission_start') {
      const m = MISSIONS[this.missionIndex];
      this.missionStage = 'active';
      this.audio.playMissionFanfare();
      this.spawnParticleBurst(m.startX, 1.8, m.startZ, 0xf59e0b, 18);
      if (m.spawnsCourier) {
        const courier = this.npcs.find((n) => n.role === 'courier');
        if (courier) {
          courier.active = true;
          courier.x = 2.0;
          courier.z = 12;
          courier.rig.group.visible = true;
        }
      }
      if (m.raisesHeatTo) {
        this.resources.wantedStars = Math.max(
          this.resources.wantedStars,
          m.raisesHeatTo,
        );
        this.resources.heatTimer = 18;
        this.audio.playWhistleAlert();
      }
      this.showToast(`Görev Başladı: ${m.title}`);
      this.emitHudSnapshot();
      return;
    }

    if (prompt.actionType === 'mission_complete') {
      const m = MISSIONS[this.missionIndex];
      const check = canCompleteMission(m, this.resources);
      if (!check.ready) {
        this.audio.playWhistleAlert();
        this.showToast(
          `Önce dükkândan "${check.missingItemName}" almalısın!`,
        );
        return;
      }

      if (m.requiresItemId) {
        this.resources.inventory = this.resources.inventory.filter(
          (id) => id !== m.requiresItemId,
        );
      }
      if (m.spawnsCourier) {
        const courier = this.npcs.find((n) => n.role === 'courier');
        if (courier) {
          courier.active = false;
          courier.rig.group.visible = false;
        }
      }

      this.resources.cash += m.rewardCash;
      this.resources.respect += m.rewardRespect;
      this.resources.wantedStars = 0;
      this.resources.heatTimer = 0;

      this.audio.playMissionFanfare();
      this.spawnParticleBurst(
        this.playerX,
        2.0,
        this.playerZ,
        0x10b981,
        26,
      );
      this.trauma = Math.min(1, this.trauma + 0.35);

      if (this.missionIndex + 1 < MISSIONS.length) {
        this.missionIndex += 1;
        this.missionStage = 'idle';
        this.showToast(
          `Görev Tamamlandı! +${m.rewardCash} ₺ · +${m.rewardRespect} Saygınlık`,
        );
      } else {
        this.missionStage = 'completed_all';
        this.outcome = 'victory';
        this.phase = 'gameover';
        document.body.dataset.state = 'gameover';
        this.showToast('Tebrikler! Pera Ustası oldun!');
      }
      this.emitHudSnapshot();
    }
  }

  private stepSimulation(dt: number): void {
    // Tick hitstop (freeze physics briefly while camera shake & flashes decay)
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    if (this.toastTimer > 0) {
      this.toastTimer = Math.max(0, this.toastTimer - dt);
      if (this.toastTimer === 0) this.toastMessage = null;
    }
    if (this.npcSpeechTimer > 0) {
      this.npcSpeechTimer = Math.max(0, this.npcSpeechTimer - dt);
      if (this.npcSpeechTimer === 0) this.npcSpeech = null;
    }
    this.npcChatGlobalCooldown = Math.max(0, this.npcChatGlobalCooldown - dt);

    // Update Nostalgic Tram in both title and playing states
    const prevSpeed = this.tramState.speed;
    this.tramState = updateTramState(this.tramState, dt);
    this.tramRig.group.position.set(0, 0, this.tramState.z);
    for (const w of this.tramRig.wheels) {
      w.rotation.x += this.tramState.direction * this.tramState.speed * dt * 2.4;
    }
    if (
      this.phase === 'playing' &&
      prevSpeed > 1 &&
      this.tramState.speed === 0 &&
      this.tramBellCooldown <= 0
    ) {
      if (Math.abs(this.playerZ - this.tramState.z) < 28) {
        this.audio.playTramBell();
      }
      this.tramBellCooldown = 3.0;
    }
    this.tramBellCooldown = Math.max(0, this.tramBellCooldown - dt);

    // Update Strolling & Seated NPCs + Courier + Rivals + Pigeons + Street Cats + Soaring Seagulls
    this.updateNpcs(dt);
    this.updatePigeons(dt);
    this.updateCats(dt);
    this.updateSeagulls(dt);

    // Update Spatial Istanbul Ambient Soundscape
    this.audio.updateAmbience(dt, {
      playing: this.phase === 'playing',
      tramDist: Math.abs(this.playerZ - this.tramState.z),
      tramSpeed: this.tramState.speed,
      fountainDist: Math.hypot(this.playerX - 6.8, this.playerZ + 2),
      musicianDist: Math.hypot(this.playerX + 8.0, this.playerZ - 8),
      inPassage: isInsideSafePassage(this.playerX, this.playerZ),
    });

    // Update Mission Beacon animation
    const targetCoords = this.getMissionTargetCoords();
    if (targetCoords && this.phase === 'playing') {
      this.missionBeacon.visible = true;
      this.missionBeacon.position.set(targetCoords.x, 0, targetCoords.z);
      const tNow = performance.now() * 0.003;
      this.missionBeacon.children[1].position.y = 2.4 + Math.sin(tNow) * 0.3;
      this.missionBeacon.children[1].rotation.y = tNow;
    } else {
      this.missionBeacon.visible = false;
    }

    // Update Particles
    this.updateParticles(dt);

    if (this.phase === 'title') {
      this.titleTourTime += dt;
      const panZ = -182 + Math.sin(this.titleTourTime * 0.12) * 32;
      const panX = 1.6 + Math.sin(this.titleTourTime * 0.22) * 1.9;
      this.camPos.set(panX, 3.65, panZ - 16);
      this.camLook.set(0, 2.25, panZ + 32);
      this.camera.position.lerp(this.camPos, 1 - Math.exp(-3 * dt));
      this.camera.lookAt(this.camLook);
      return;
    }

    if (this.phase !== 'playing') return;

    this.elapsedSeconds += dt;
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.resources.speedBoostTimer = Math.max(
      0,
      this.resources.speedBoostTimer - dt,
    );

    // Heat cooldown (faster inside side passages!)
    this.resources = applyHeatDecay(
      this.resources,
      dt,
      isInsideSafePassage(this.playerX, this.playerZ),
    );

    // Handle queued interact
    if (this.interactQueued) {
      this.interactQueued = false;
      this.handleInteract();
      if (this.phase !== 'playing') return;
    }

    // Jump & Coyote timing
    this.coyoteTimer =
      this.playerY <= 0.01 ? 0.1 : Math.max(0, this.coyoteTimer - dt);
    this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

    if (this.onTram) {
      // Riding on Nostalgic Tram platform
      this.playerX = 0;
      this.playerZ = this.tramState.z;
      this.playerY = 0.72;
      this.playerVy = 0;
      this.playerYaw = this.tramState.direction > 0 ? 0 : Math.PI;
      if (this.jumpBufferTimer > 0) {
        this.jumpBufferTimer = 0;
        this.onTram = false;
        this.playerX = 2.0;
        this.playerVy = 6.5;
        this.audio.playJump();
      }
    } else {
      // Gather keyboard + touch movement vector
      let moveX = this.touchMoveX;
      let moveZ = this.touchMoveZ;
      if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft'))
        moveX -= 1;
      if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight'))
        moveX += 1;
      if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) moveZ += 1;
      if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown'))
        moveZ -= 1;

      const mag = Math.hypot(moveX, moveZ);
      if (mag > 1) {
        moveX /= mag;
        moveZ /= mag;
      }

      // Camera-relative movement aligned to 360-degree free-look cameraYaw
      const forwardX = Math.sin(this.cameraYaw);
      const forwardZ = Math.cos(this.cameraYaw);
      const rightX = -Math.cos(this.cameraYaw);
      const rightZ = Math.sin(this.cameraYaw);
      const worldDirX = rightX * moveX + forwardX * moveZ;
      const worldDirZ = rightZ * moveX + forwardZ * moveZ;

      const isMoving = mag > 0.08;
      this.resources.stamina = Math.min(
        this.resources.maxStamina,
        this.resources.stamina + 11 * dt,
      );

      const baseSpeed = 6.9;
      const boostMul = this.resources.speedBoostTimer > 0 ? 1.3 : 1.0;
      const speed = baseSpeed * boostMul;

      if (isMoving) {
        const nextPos = clampAndSlidePosition(
          this.playerX + worldDirX * speed * dt,
          this.playerZ + worldDirZ * speed * dt,
          0.55,
          BUILDING_COLLIDERS,
        );
        const traveled = Math.hypot(
          nextPos.x - this.playerX,
          nextPos.z - this.playerZ,
        );
        this.playerX = nextPos.x;
        this.playerZ = nextPos.z;

        const targetYaw = Math.atan2(worldDirX, worldDirZ);
        let diff = targetYaw - this.playerYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.playerYaw += diff * (1 - Math.exp(-14 * dt));

        this.playerWalkPhase += traveled * 2.1;
        this.stepSoundAccum += traveled;
        if (this.stepSoundAccum >= 2.2 && this.playerY <= 0.05) {
          this.stepSoundAccum = 0;
          this.audio.playFootstep(false);
        }
      } else {
        this.playerWalkPhase *= Math.exp(-8 * dt);
      }

      // Jump & Gravity (Double-Tap/Double-Click triggers jumpBufferTimer)
      if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
        this.jumpBufferTimer = 0;
        this.coyoteTimer = 0;
        this.resources.stamina = Math.max(0, this.resources.stamina - 8);
        this.playerVy = 7.6;
        this.playerSquashX = 0.85;
        this.playerSquashY = 1.18;
        this.audio.playJump();
        this.spawnParticleBurst(this.playerX, 0.1, this.playerZ, 0xd6cbb8, 5);
      }

      const wasAirborne = this.playerY > 0.05;
      this.playerVy -= 21 * dt;
      this.playerY += this.playerVy * dt;
      if (this.playerY <= 0) {
        this.playerY = 0;
        if (wasAirborne && this.playerVy < -3) {
          this.playerSquashX = 1.2;
          this.playerSquashY = 0.8;
          this.audio.playFootstep(false);
        }
        this.playerVy = 0;
      }

      // Moving Tram Collision Push (if player steps onto active track while tram passes fast)
      const tramDx = Math.abs(this.playerX);
      const tramDz = Math.abs(this.playerZ - this.tramState.z);
      if (tramDx < 1.55 && tramDz < 4.2 && this.playerY < 2.2) {
        if (Math.abs(this.tramState.speed) > 4.5 && this.invulnTimer <= 0) {
          this.damagePlayer(12, 'Tramvaya dikkat et!');
        }
        // Push player cleanly out to nearest track side
        this.playerX = this.playerX >= 0 ? 1.65 : -1.65;
      }
    }

    // Update Crates (kick & slide physics)
    this.updateCrates(dt);

    // Animate Player Rig (Aj.fbx skeleton gait or procedural fallback)
    this.playerSquashX = THREE.MathUtils.damp(this.playerSquashX, 1, 12, dt);
    this.playerSquashY = THREE.MathUtils.damp(this.playerSquashY, 1, 12, dt);
    const movingHoriz =
      !this.onTram &&
      (Math.abs(this.touchMoveX) > 0.08 ||
        Math.abs(this.touchMoveZ) > 0.08 ||
        this.keysHeld.has('KeyW') ||
        this.keysHeld.has('KeyA') ||
        this.keysHeld.has('KeyS') ||
        this.keysHeld.has('KeyD') ||
        this.keysHeld.has('ArrowUp') ||
        this.keysHeld.has('ArrowDown') ||
        this.keysHeld.has('ArrowLeft') ||
        this.keysHeld.has('ArrowRight'));
    this.playerMoveBlend = THREE.MathUtils.damp(
      this.playerMoveBlend,
      movingHoriz ? 1 : 0,
      10,
      dt,
    );

    const walkBob =
      Math.abs(Math.sin(this.playerWalkPhase)) * 0.042 * this.playerMoveBlend;
    const renderY = this.playerY + (this.playerY <= 0.02 ? walkBob : 0);

    if (this.heroFbxRig) {
      this.heroFbxRig.group.position.set(this.playerX, renderY, this.playerZ);
      this.heroFbxRig.group.rotation.y = this.playerYaw;
      this.heroFbxRig.shadowDisc.position.y = -renderY + 0.02;
      this.heroFbxRig.updatePose({
        walkPhase: this.playerWalkPhase,
        moveBlend: this.playerMoveBlend,
        airborne: this.playerY > 0.08 && !this.onTram,
        timeSeconds: this.elapsedSeconds,
        squashX: this.playerSquashX,
        squashY: this.playerSquashY,
      });
    } else {
      this.playerRig.group.position.set(this.playerX, renderY, this.playerZ);
      this.playerRig.group.rotation.y = this.playerYaw;
      this.playerRig.bodyGroup.scale.set(
        this.playerSquashX,
        this.playerSquashY,
        this.playerSquashX,
      );

      const swing = Math.sin(this.playerWalkPhase) * 0.65 * this.playerMoveBlend;
      this.playerRig.bodyGroup.rotation.y =
        -Math.sin(this.playerWalkPhase) * 0.055 * this.playerMoveBlend;
      this.playerRig.leftLeg.rotation.x = swing;
      this.playerRig.rightLeg.rotation.x = -swing;
      this.playerRig.leftArm.rotation.x = -swing * 0.78;
      this.playerRig.rightArm.rotation.x = swing * 0.78;
    }

    // 360° Free-Look Orbit Camera + Street Wall Safety Clamp + Trauma Shake
    const inGalataPlaza = this.playerZ > 220;
    const orbitDist = inGalataPlaza ? 8.8 : 7.6;
    const cosPitch = Math.cos(this.cameraPitch);
    let desiredCamX =
      this.playerX - Math.sin(this.cameraYaw) * cosPitch * orbitDist;
    let desiredCamZ =
      this.playerZ - Math.cos(this.cameraYaw) * cosPitch * orbitDist;
    const desiredCamY = Math.max(
      0.95,
      1.6 + this.playerY * 0.45 + Math.sin(this.cameraPitch) * orbitDist,
    );

    // Prevent camera from clipping behind İstiklal avenue building facades
    if (desiredCamZ < 226 && !isInsideSafePassage(this.playerX, this.playerZ)) {
      desiredCamX = THREE.MathUtils.clamp(desiredCamX, -10.3, 10.3);
    } else {
      desiredCamX = THREE.MathUtils.clamp(desiredCamX, -17.5, 17.5);
    }
    desiredCamZ = THREE.MathUtils.clamp(
      desiredCamZ,
      WORLD_BOUNDS.minZ + 1.5,
      WORLD_BOUNDS.maxZ + 18,
    );

    const dampFactor = 1 - Math.exp(-9.5 * dt);
    this.camPos.x = THREE.MathUtils.lerp(this.camPos.x, desiredCamX, dampFactor);
    this.camPos.y = THREE.MathUtils.lerp(this.camPos.y, desiredCamY, dampFactor);
    this.camPos.z = THREE.MathUtils.lerp(this.camPos.z, desiredCamZ, dampFactor);

    const galataLookLift =
      inGalataPlaza && Math.abs(this.cameraYaw) < 0.7 ? 2.45 : 0;
    _vec3A.set(
      this.playerX + Math.sin(this.cameraYaw) * 2.4,
      1.58 + this.playerY * 0.5 + galataLookLift,
      this.playerZ + Math.cos(this.cameraYaw) * 2.4,
    );
    this.camLook.lerp(_vec3A, 1 - Math.exp(-11 * dt));

    this.trauma = Math.max(0, this.trauma - 1.8 * dt);
    const shake = this.trauma * this.trauma * 0.45;
    this.camera.position.set(
      this.camPos.x + (Math.random() - 0.5) * shake,
      this.camPos.y + (Math.random() - 0.5) * shake,
      this.camPos.z,
    );
    this.camera.lookAt(this.camLook);

    const targetFov =
      this.resources.speedBoostTimer > 0 || this.onTram ? 64 : 58;
    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, 6 * dt);
      this.camera.updateProjectionMatrix();
    }
  }

  private updateCrates(dt: number): void {
    for (const c of this.crates) {
      if (c.hitFlashTimer > 0) {
        c.hitFlashTimer = Math.max(0, c.hitFlashTimer - dt);
        c.mat.emissive.setHex(c.hitFlashTimer > 0 ? 0xf59e0b : 0x000000);
        c.mat.emissiveIntensity = c.hitFlashTimer > 0 ? 0.7 : 0;
      }

      const dx = c.x - this.playerX;
      const dz = c.z - this.playerZ;
      const dist = Math.hypot(dx, dz);
      if (dist < 1.15 && this.phase === 'playing' && !this.onTram) {
        const nx = dist > 0.01 ? dx / dist : 0;
        const nz = dist > 0.01 ? dz / dist : 1;
        c.vx = nx * 8.5;
        c.vz = nz * 8.5;
        c.hitFlashTimer = 0.06;
        this.hitstopTimer = 0.035;
        this.trauma = Math.min(1, this.trauma + 0.25);
        this.audio.playCrateSmash();
        this.spawnParticleBurst(c.x, 0.5, c.z, 0xd97706, 12);

        this.crateKickCount += 1;
        if (this.crateKickCount % 2 === 0 && this.resources.wantedStars < 3) {
          this.resources.wantedStars += 1;
          this.resources.heatTimer = 15;
          this.audio.playWhistleAlert();
          this.showToast(
            'Esnaf tepkili! Aranma seviyesi arttı — Pasajlara gizlen!',
          );
        }
      }

      if (Math.abs(c.vx) > 0.05 || Math.abs(c.vz) > 0.05) {
        const nextPos = clampAndSlidePosition(
          c.x + c.vx * dt,
          c.z + c.vz * dt,
          0.55,
          BUILDING_COLLIDERS,
        );
        c.x = nextPos.x;
        c.z = nextPos.z;
        c.vx *= Math.exp(-5.5 * dt);
        c.vz *= Math.exp(-5.5 * dt);
        c.rotY += Math.hypot(c.vx, c.vz) * dt * 0.4;
        c.group.position.set(c.x, 0, c.z);
        c.group.rotation.y = c.rotY;
      }
    }
  }

  private updateNpcs(dt: number): void {
    let activeAttackers = 0;
    for (const npc of this.npcs) {
      if (npc.role === 'rival' && npc.windupTimer > 0) {
        activeAttackers++;
      }
    }

    for (const npc of this.npcs) {
      if (!npc.active) continue;
      npc.chatCooldown = Math.max(0, npc.chatCooldown - dt);

      const distToPlayer = Math.hypot(
        npc.x - this.playerX,
        npc.z - this.playerZ,
      );

      // Proximity street chatter when passing pedestrians or seated patrons
      if (
        this.phase === 'playing' &&
        (npc.role === 'pedestrian' || npc.role === 'seated') &&
        distToPlayer < 2.65 &&
        npc.chatCooldown <= 0 &&
        this.npcChatGlobalCooldown <= 0
      ) {
        npc.chatCooldown = 14;
        this.npcChatGlobalCooldown = 3.8;
        this.npcSpeech = getNpcChatterLine(
          npc.id + Math.floor(this.elapsedSeconds),
        );
        this.npcSpeechTimer = 3.2;
        this.audio.playNpcMurmur();
      }

      if (npc.role === 'seated') {
        npc.walkPhase += dt * 1.4;
        npc.rig.head.rotation.y =
          distToPlayer < 3.5
            ? Math.sin(npc.walkPhase) * 0.32
            : Math.sin(npc.walkPhase * 0.7) * 0.18;
        continue;
      }

      if (npc.role === 'pedestrian') {
        const speed = 1.35 + (npc.id % 5) * 0.18;
        npc.z += npc.patrolDir * speed * dt;
        if (npc.z > 256) npc.patrolDir = -1;
        if (npc.z < -224) npc.patrolDir = 1;
        npc.yaw = npc.patrolDir > 0 ? 0 : Math.PI;
        npc.walkPhase += speed * dt * 2.2;
        npc.rig.head.rotation.y = distToPlayer < 3.4 ? 0.25 : 0;
      } else if (npc.role === 'courier') {
        const speed = distToPlayer < 18 ? 6.2 : 3.4;
        if (npc.z < 212) {
          npc.z += speed * dt;
          npc.x = Math.sin(npc.z * 0.12) * 4.5;
        } else {
          npc.x = Math.sin(performance.now() * 0.002) * 5.5;
        }
        npc.yaw = 0;
        npc.walkPhase += speed * dt * 2.2;
      } else if (npc.role === 'rival') {
        npc.attackCooldown = Math.max(0, npc.attackCooldown - dt);
        const dx = this.playerX - npc.x;
        const dz = this.playerZ - npc.z;
        const dist = distToPlayer;

        const shouldChase =
          this.phase === 'playing' &&
          this.resources.wantedStars > 0 &&
          !isInsideSafePassage(this.playerX, this.playerZ) &&
          dist < 36;

        if (shouldChase && !this.onTram) {
          if (npc.windupTimer > 0) {
            npc.windupTimer -= dt;
            if (npc.rig.telegraphRing) {
              (
                npc.rig.telegraphRing.material as THREE.MeshBasicMaterial
              ).opacity = 0.78;
            }
            if (npc.windupTimer <= 0) {
              if (npc.rig.telegraphRing) {
                (
                  npc.rig.telegraphRing.material as THREE.MeshBasicMaterial
                ).opacity = 0;
              }
              if (dist < 2.2 && this.invulnTimer <= 0) {
                this.damagePlayer(18, 'Pera çetesinden darbe aldın!');
              }
              npc.attackCooldown = 1.6;
            }
          } else if (dist < 1.9 && npc.attackCooldown <= 0 && activeAttackers < 2) {
            npc.windupTimer = 0.48;
            activeAttackers++;
            this.audio.playWhistleAlert();
          } else {
            const chaseSpeed = 4.6 + this.resources.wantedStars * 0.45;
            const nextPos = clampAndSlidePosition(
              npc.x + (dx / Math.max(0.1, dist)) * chaseSpeed * dt,
              npc.z + (dz / Math.max(0.1, dist)) * chaseSpeed * dt,
              0.5,
              BUILDING_COLLIDERS,
            );
            npc.x = nextPos.x;
            npc.z = nextPos.z;
            npc.yaw = Math.atan2(dx, dz);
            npc.walkPhase += chaseSpeed * dt * 2.2;
          }
        } else {
          npc.windupTimer = 0;
          if (npc.rig.telegraphRing) {
            (
              npc.rig.telegraphRing.material as THREE.MeshBasicMaterial
            ).opacity = 0;
          }
          npc.z += npc.patrolDir * 1.4 * dt;
          if (npc.z > 205 || npc.z < -205) npc.patrolDir *= -1;
          npc.yaw = npc.patrolDir > 0 ? 0 : Math.PI;
          npc.walkPhase += 1.4 * dt * 2.0;
        }
      }

      const npcBob = Math.abs(Math.sin(npc.walkPhase)) * 0.035;
      npc.rig.group.position.set(npc.x, npcBob, npc.z);
      npc.rig.group.rotation.y = npc.yaw;
      const swing = Math.sin(npc.walkPhase) * 0.55;
      npc.rig.bodyGroup.rotation.y = -Math.sin(npc.walkPhase) * 0.04;
      npc.rig.leftLeg.rotation.x = swing;
      npc.rig.rightLeg.rotation.x = -swing;
      npc.rig.leftArm.rotation.x = -swing * 0.7;
      npc.rig.rightArm.rotation.x = swing * 0.7;
    }
  }

  private updatePigeons(dt: number): void {
    for (const p of this.pigeons) {
      p.phase += dt * 4.5;
      const dist = Math.hypot(p.x - this.playerX, p.z - this.playerZ);
      if (this.phase === 'playing' && dist < 3.0 && p.flightTimer <= 0) {
        p.flightTimer = 1.6;
        p.vy = 3.8 + Math.random() * 1.4;
        this.audio.playPigeonFlutter();
      }
      if (p.flightTimer > 0) {
        p.flightTimer -= dt;
        p.vy -= 5.2 * dt;
        p.y = Math.max(0, p.y + p.vy * dt);
        p.x += Math.cos(p.yaw) * 2.2 * dt;
        p.z += Math.sin(p.yaw) * 2.2 * dt;
        p.group.rotation.x = 0.08;
        const flap = Math.sin(p.phase * 7.5) * 0.85;
        p.leftWing.rotation.z = -flap;
        p.rightWing.rotation.z = flap;
        if (p.flightTimer <= 0) {
          p.y = 0;
          p.x = p.baseX;
          p.z = p.baseZ;
        }
      } else {
        // Gentle pecking bob with tucked wings
        p.y = 0;
        p.group.rotation.x = Math.max(0, Math.sin(p.phase)) * 0.28;
        p.leftWing.rotation.z = 0.55;
        p.rightWing.rotation.z = -0.55;
      }
      p.group.position.set(p.x, p.y, p.z);
    }
  }

  private updateCats(dt: number): void {
    for (const cat of this.cats) {
      cat.meowCooldown = Math.max(0, cat.meowCooldown - dt);
      const dist = Math.hypot(cat.x - this.playerX, cat.z - this.playerZ);
      if (this.phase === 'playing' && dist < 2.2 && cat.meowCooldown <= 0) {
        cat.meowCooldown = 9;
        this.audio.playCatMeow();
      }

      if (cat.mode === 'strolling') {
        cat.walkPhase += dt * 3.4;
        const offset = Math.sin(cat.walkPhase * 0.35) * (cat.patrolSpan * 0.5);
        const vel = Math.cos(cat.walkPhase * 0.35);
        cat.z = cat.baseZ + offset;
        cat.yaw = vel >= 0 ? 0 : Math.PI;
        cat.group.position.set(cat.x, 0.04, cat.z);
        cat.group.rotation.y = cat.yaw;
        const legSwing = Math.sin(cat.walkPhase * 2.2) * 0.45;
        cat.legs[0].rotation.x = legSwing;
        cat.legs[1].rotation.x = -legSwing;
        cat.legs[2].rotation.x = -legSwing;
        cat.legs[3].rotation.x = legSwing;
        cat.tail.rotation.z = Math.sin(cat.walkPhase * 1.4) * 0.28;
      } else {
        cat.walkPhase += dt * 2.1;
        cat.tail.rotation.z = Math.sin(cat.walkPhase) * 0.35;
        cat.head.rotation.y = dist < 3.5 ? Math.sin(cat.walkPhase * 0.8) * 0.35 : Math.sin(cat.walkPhase * 0.4) * 0.14;
      }
    }
  }

  private updateSeagulls(dt: number): void {
    for (const g of this.seagulls) {
      g.angle += g.angularSpeed * dt;
      g.flapPhase += dt * 5.2;
      const nx = g.centerX + Math.cos(g.angle) * g.radiusX;
      const nz = g.centerZ + Math.sin(g.angle) * g.radiusZ;
      const ny = g.altitude + Math.sin(g.angle * 2.0) * 1.3;

      const tangentX = -Math.sin(g.angle) * g.radiusX * g.angularSpeed;
      const tangentZ = Math.cos(g.angle) * g.radiusZ * g.angularSpeed;
      g.group.position.set(nx, ny, nz);
      g.group.rotation.y = Math.atan2(tangentX, tangentZ);
      g.group.rotation.z = g.angularSpeed > 0 ? 0.22 : -0.22;

      // Alternate soaring glides and gentle rhythmic wingbeats
      const glideGate = Math.sin(g.flapPhase * 0.22);
      const wingAmp = glideGate > 0.25 ? 0.08 : 0.48;
      const flap = Math.sin(g.flapPhase) * wingAmp + 0.08;
      g.leftWing.rotation.z = -flap;
      g.rightWing.rotation.z = flap;
    }
  }

  private damagePlayer(amount: number, msg: string): void {
    this.resources.hp = Math.max(0, this.resources.hp - amount);
    this.invulnTimer = 0.85;
    this.hitstopTimer = 0.05;
    this.trauma = Math.min(1, this.trauma + 0.55);
    this.audio.playHurt();
    this.spawnParticleBurst(this.playerX, 1.3, this.playerZ, 0xef4444, 14);
    this.showToast(msg);

    if (this.resources.hp <= 0) {
      this.outcome = 'defeat';
      this.phase = 'gameover';
      document.body.dataset.state = 'gameover';
      this.emitHudSnapshot();
    }
  }

  private updateParticles(dt: number): void {
    let anyChanged = false;
    for (let i = 0; i < this.particleCount; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyChanged = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _dummy.position.set(0, -50, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        this.particleMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      p.vy -= 14 * dt;
      p.x += p.vx * dt;
      p.y = Math.max(0.05, p.y + p.vy * dt);
      p.z += p.vz * dt;
      const s = p.scale * (1 - p.life / p.maxLife);
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.scale.setScalar(Math.max(0.01, s));
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummy.matrix);
      this.particleMesh.setColorAt(i, _color.setHex(p.color));
    }
    if (anyChanged) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) {
        this.particleMesh.instanceColor.needsUpdate = true;
      }
    }
  }

  private emitHudSnapshot(): void {
    const activeMission =
      this.missionStage === 'completed_all'
        ? MISSIONS[MISSIONS.length - 1]
        : MISSIONS[this.missionIndex];
    const target = this.getMissionTargetCoords();

    this.callbacks.onHudUpdate({
      phase: this.phase,
      outcome: this.outcome,
      hp: Math.round(this.resources.hp),
      maxHp: this.resources.maxHp,
      stamina: Math.round(this.resources.stamina),
      maxStamina: this.resources.maxStamina,
      cash: Math.round(this.resources.cash),
      respect: Math.round(this.resources.respect),
      wantedStars: this.resources.wantedStars,
      speedBoostActive: this.resources.speedBoostTimer > 0,
      onTram: this.onTram,
      missionIndex: this.missionIndex,
      missionStage: this.missionStage,
      missionTitle:
        this.missionStage === 'completed_all'
          ? 'Tüm Görevler Tamamlandı'
          : activeMission.title,
      missionObjective:
        this.missionStage === 'completed_all'
          ? 'İstiklal Caddesinin efsanesi oldun!'
          : this.missionStage === 'idle'
            ? `Görev noktasına git: ${activeMission.giverName}`
            : activeMission.objective,
      completedMissions:
        this.missionStage === 'completed_all'
          ? MISSIONS.length
          : this.missionIndex,
      totalMissions: MISSIONS.length,
      elapsedSeconds: Math.round(this.elapsedSeconds),
      activePrompt: this.getCurrentPrompt(),
      playerX: this.playerX,
      playerZ: this.playerZ,
      playerYaw: this.playerYaw,
      cameraYaw: this.cameraYaw,
      districtName: getIstiklalDistrict(this.playerZ),
      tramZ: this.tramState.z,
      activeMarkerX: target ? target.x : null,
      activeMarkerZ: target ? target.z : null,
      toastMessage: this.toastMessage,
      npcSpeech: this.npcSpeech,
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

      this.stepSimulation(dt);
      this.skyDome.position.set(this.camera.position.x, 0, this.camera.position.z);
      this.renderer.render(this.scene, this.camera);

      this.hudEmitAccum += dt;
      if (this.hudEmitAccum >= 0.1) {
        this.hudEmitAccum = 0;
        this.emitHudSnapshot();
      }

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(tick, 16);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    this.audio.unlock();
    if (e.repeat) return;

    if (this.phase === 'title') {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        this.startGame();
      }
      return;
    }

    if (e.code === 'Escape' || e.code === 'KeyP') {
      e.preventDefault();
      if (this.phase === 'playing') this.pauseGame();
      else if (this.phase === 'paused') this.resumeGame();
      return;
    }

    if (e.code === 'KeyM') {
      this.toggleMute();
      return;
    }

    if (this.phase !== 'playing') return;

    this.keysHeld.add(e.code);
    if (e.code === 'KeyE') {
      this.interactQueued = true;
    } else if (e.code === 'KeyC') {
      this.resetCameraLook();
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keysHeld.delete(e.code);
  };

  private onPointerUnlock = (): void => {
    this.audio.unlock();
  };

  private onCanvasPointerDown = (e: PointerEvent): void => {
    this.audio.unlock();
    if (this.phase !== 'playing') return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    this.lookPointerId = e.pointerId;
    this.lookLastX = e.clientX;
    this.lookLastY = e.clientY;
    this.tapStartX = e.clientX;
    this.tapStartY = e.clientY;
    this.tapMoved = false;
    try {
      this.renderer.domElement.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without active pointer capture
    }
  };

  private onCanvasPointerMove = (e: PointerEvent): void => {
    if (this.lookPointerId !== e.pointerId || this.phase !== 'playing') return;
    const dx = e.clientX - this.lookLastX;
    const dy = e.clientY - this.lookLastY;
    this.lookLastX = e.clientX;
    this.lookLastY = e.clientY;
    if (Math.hypot(e.clientX - this.tapStartX, e.clientY - this.tapStartY) > 10) {
      this.tapMoved = true;
    }
    this.adjustTouchLook(dx, dy);
  };

  private onCanvasPointerUp = (e: PointerEvent): void => {
    if (this.lookPointerId === e.pointerId) {
      this.lookPointerId = null;
      if (!this.tapMoved && this.phase === 'playing') {
        const now = performance.now();
        if (
          now - this.lastTapTime <= 380 &&
          Math.hypot(e.clientX - this.lastTapX, e.clientY - this.lastTapY) < 60
        ) {
          this.jumpBufferTimer = 0.24;
          this.lastTapTime = 0;
        } else {
          this.lastTapTime = now;
          this.lastTapX = e.clientX;
          this.lastTapY = e.clientY;
        }
      }
    }
  };

  private onBlur = (): void => {
    this.keysHeld.clear();
    this.touchMoveX = 0;
    this.touchMoveZ = 0;
    this.lookPointerId = null;
  };

  private onResize = (): void => {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(
      1,
      this.container.clientHeight || window.innerHeight,
    );
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.skyDome.position.set(this.camera.position.x, 0, this.camera.position.z);
    this.renderer.render(this.scene, this.camera);
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('pointerdown', this.onPointerUnlock);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('resize', this.onResize);
    this.renderer.domElement.addEventListener(
      'pointerdown',
      this.onCanvasPointerDown,
    );
    window.addEventListener('pointermove', this.onCanvasPointerMove);
    window.addEventListener('pointerup', this.onCanvasPointerUp);
    window.addEventListener('pointercancel', this.onCanvasPointerUp);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('pointerdown', this.onPointerUnlock);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('resize', this.onResize);
    this.renderer.domElement.removeEventListener(
      'pointerdown',
      this.onCanvasPointerDown,
    );
    window.removeEventListener('pointermove', this.onCanvasPointerMove);
    window.removeEventListener('pointerup', this.onCanvasPointerUp);
    window.removeEventListener('pointercancel', this.onCanvasPointerUp);
    this.audio.dispose();
    this.textures.dispose();
    this.heroFbxRig?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
