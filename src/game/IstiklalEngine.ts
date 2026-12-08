import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { IstiklalAudio } from './audio';
import {
  CharacterRig,
  CrateEntity,
  NpcEntity,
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

  // World entities
  private playerRig!: CharacterRig;
  private playerX = -3.2;
  private playerY = 0;
  private playerVy = 0;
  private playerZ = -74;
  private playerYaw = 0; // 0 = facing +Z (south toward Galatasaray & Galata Tower)
  private playerWalkPhase = 0;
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
  private touchSprint = false;
  private interactQueued = false;

  // Camera state
  private camPos = new THREE.Vector3(-4, 4.5, -84);
  private camLook = new THREE.Vector3(0, 1.5, -55);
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
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const horizonColor = new THREE.Color(0x3a2a38);
    this.scene.background = horizonColor;
    this.scene.fog = new THREE.FogExp2(0x3a2a38, 0.0072);

    this.camera = new THREE.PerspectiveCamera(58, width / height, 0.2, 420);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    // Procedural Istanbul Golden-Hour / Twilight Sky Dome
    const skyGeo = new THREE.SphereGeometry(240, 28, 18);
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
    this.missionBeacon = envResult.missionBeacon;

    // Build Nostalgic Tram
    this.tramRig = buildNostalgicTram(this.textures);
    this.scene.add(this.tramRig.group);

    // Build Protagonist
    this.playerRig = buildCharacterRig({
      coatColor: 0x29384d,
      pantsColor: 0x1e2024,
      accentColor: 0xeab308,
      hasSatchel: true,
      contactShadowMap: this.textures.contactShadowMap,
    });
    this.scene.add(this.playerRig.group);

    // Build NPCs (8 strolling pedestrians, 1 mission courier, 3 Pera rival patrollers)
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
    const pedPalette = [0x475569, 0x7c2d12, 0x065f46, 0x6b21a8, 0x854d0e];
    for (let i = 0; i < 8; i++) {
      const rig = buildCharacterRig({
        coatColor: pedPalette[i % pedPalette.length],
        pantsColor: 0x1f2937,
        accentColor: 0xe2e8f0,
        contactShadowMap: this.textures.contactShadowMap,
      });
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (4.2 + (i % 3) * 1.4);
      const z = -70 + i * 20;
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
        walkPhase: i * 1.1,
        patrolDir: side > 0 ? 1 : -1,
        windupTimer: 0,
        attackCooldown: 0,
        active: true,
      });
    }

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
      z: 14,
      vx: 0,
      vz: 0,
      yaw: 0,
      walkPhase: 0,
      patrolDir: 1,
      windupTimer: 0,
      attackCooldown: 0,
      active: false,
    });

    // 3 Pera Rival Patrollers (chase when wantedStars > 0)
    const rivalCoords: [number, number][] = [
      [-5.2, -32],
      [5.2, 16],
      [-5.2, 64],
    ];
    rivalCoords.forEach(([rx, rz], idx) => {
      const rivalRig = buildCharacterRig({
        coatColor: 0x7f1d1d,
        pantsColor: 0x18181b,
        accentColor: 0xef4444,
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

    this.playerX = -3.2;
    this.playerY = 0;
    this.playerVy = 0;
    this.playerZ = -74;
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
      courier.z = 14;
    }

    // Reset rival patrollers
    const rivalStarts: [number, number][] = [
      [-5.2, -32],
      [5.2, 16],
      [-5.2, 64],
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

    if (targetPhase === 'playing') {
      this.camPos.set(this.playerX, 4.2, this.playerZ - 7.5);
      this.camLook.set(this.playerX, 1.5, this.playerZ + 8);
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
    } else if (targetPhase === 'title') {
      this.titleTourTime = 0;
      this.camPos.set(0, 5.0, -68);
      this.camLook.set(0, 2.2, -32);
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
    }

    document.body.dataset.state = targetPhase;
    this.emitHudSnapshot();
    this.skyDome.position.set(this.camera.position.x, 0, this.camera.position.z);
    this.renderer.render(this.scene, this.camera);
  }

  public startGame(): void {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.resetWorldState('playing');
    this.audio.playTramBell();
    this.showToast('Taksim Meydanına hoş geldin! İlk görev için işaretçiye git.');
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

  public setTouchSprint(active: boolean): void {
    this.touchSprint = active;
  }

  public triggerAction(kind: 'interact' | 'jump'): void {
    if (this.phase !== 'playing') return;
    if (kind === 'interact') {
      this.interactQueued = true;
    } else if (kind === 'jump') {
      this.jumpBufferTimer = 0.14;
    }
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

    // Update Strolling Pedestrians & Courier & Rivals
    this.updateNpcs(dt);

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
      const panZ = -54 + Math.sin(this.titleTourTime * 0.14) * 26;
      const panX = Math.sin(this.titleTourTime * 0.25) * 2.5;
      this.camPos.set(panX, 5.0, panZ - 14);
      this.camLook.set(0, 2.2, panZ + 22);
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

      // Camera looks along +Z (south toward Galata) so W/Up = +Z, D/Right = -X?
      // Wait! Let's align camera behind player (camera at z - offset, looking toward +Z):
      // In right-handed Three.js, when camera is at (x, y, z - 8) looking toward (x, y, z + 6) (+Z):
      // Forward (+Z) is screen UP! Screen RIGHT is -X! Let's check cross product:
      // forward = (0, 0, +1), up = (0, 1, 0) => right = forward x up = (0,0,1) x (0,1,0) = (-1, 0, 0)!
      // YES! Good catch! If camera looks along +Z, screen-right is -X, so moving right (D/ArrowRight) must decrease X!
      const worldDirX = -moveX;
      const worldDirZ = moveZ;

      const wantsSprint =
        this.keysHeld.has('ShiftLeft') ||
        this.keysHeld.has('ShiftRight') ||
        this.touchSprint;
      const isMoving = mag > 0.08;
      const canSprint = wantsSprint && isMoving && this.resources.stamina > 2;

      if (canSprint) {
        this.resources.stamina = Math.max(0, this.resources.stamina - 22 * dt);
      } else {
        this.resources.stamina = Math.min(
          this.resources.maxStamina,
          this.resources.stamina + 14 * dt,
        );
      }

      const baseSpeed = canSprint ? 10.6 : 6.4;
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
          this.audio.playFootstep(canSprint);
          if (canSprint) {
            this.spawnParticleBurst(
              this.playerX,
              0.08,
              this.playerZ,
              0xb8a894,
              2,
            );
          }
        }
      } else {
        this.playerWalkPhase *= Math.exp(-8 * dt);
      }

      // Jump & Gravity
      if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
        this.jumpBufferTimer = 0;
        this.coyoteTimer = 0;
        this.playerVy = 7.4;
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

    // Animate Player Rig (gait + squash-and-stretch)
    this.playerSquashX = THREE.MathUtils.damp(this.playerSquashX, 1, 12, dt);
    this.playerSquashY = THREE.MathUtils.damp(this.playerSquashY, 1, 12, dt);

    this.playerRig.group.position.set(
      this.playerX,
      this.playerY,
      this.playerZ,
    );
    this.playerRig.group.rotation.y = this.playerYaw;
    this.playerRig.bodyGroup.scale.set(
      this.playerSquashX,
      this.playerSquashY,
      this.playerSquashX,
    );

    const swing = Math.sin(this.playerWalkPhase) * 0.65;
    this.playerRig.leftLeg.rotation.x = swing;
    this.playerRig.rightLeg.rotation.x = -swing;
    this.playerRig.leftArm.rotation.x = -swing * 0.8;
    this.playerRig.rightArm.rotation.x = swing * 0.8;

    // Camera Follow + Exponential Damping + Wall Pull-in + Trauma Shake
    const desiredCamX = THREE.MathUtils.clamp(
      this.playerX * 0.72,
      -9.2,
      9.2,
    );
    const desiredCamZ = Math.max(
      WORLD_BOUNDS.minZ + 1.5,
      this.playerZ - 7.8,
    );
    const desiredCamY = 4.4 + this.playerY * 0.45;

    const dampFactor = 1 - Math.exp(-8.5 * dt);
    this.camPos.x = THREE.MathUtils.lerp(this.camPos.x, desiredCamX, dampFactor);
    this.camPos.y = THREE.MathUtils.lerp(this.camPos.y, desiredCamY, dampFactor);
    this.camPos.z = THREE.MathUtils.lerp(this.camPos.z, desiredCamZ, dampFactor);

    _vec3A.set(this.playerX, 1.55 + this.playerY * 0.5, this.playerZ + 6.5);
    this.camLook.lerp(_vec3A, 1 - Math.exp(-10 * dt));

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

      if (npc.role === 'pedestrian') {
        const speed = 1.65;
        npc.z += npc.patrolDir * speed * dt;
        if (npc.z > 82) npc.patrolDir = -1;
        if (npc.z < -82) npc.patrolDir = 1;
        npc.yaw = npc.patrolDir > 0 ? 0 : Math.PI;
        npc.walkPhase += speed * dt * 2.2;
      } else if (npc.role === 'courier') {
        // Fleeing courier runs toward Tünel Square, weaving slightly
        const distToPlayer = Math.hypot(
          npc.x - this.playerX,
          npc.z - this.playerZ,
        );
        const speed = distToPlayer < 16 ? 5.6 : 2.8;
        if (npc.z < 82) {
          npc.z += speed * dt;
          npc.x = Math.sin(npc.z * 0.15) * 4.5;
        } else {
          // Loops back slightly around Tünel Plaza so player can still catch them
          npc.x = Math.sin(performance.now() * 0.002) * 5.5;
        }
        npc.yaw = 0;
        npc.walkPhase += speed * dt * 2.2;
      } else if (npc.role === 'rival') {
        npc.attackCooldown = Math.max(0, npc.attackCooldown - dt);
        const dx = this.playerX - npc.x;
        const dz = this.playerZ - npc.z;
        const dist = Math.hypot(dx, dz);

        const shouldChase =
          this.phase === 'playing' &&
          this.resources.wantedStars > 0 &&
          !isInsideSafePassage(this.playerX, this.playerZ) &&
          dist < 30;

        if (shouldChase && !this.onTram) {
          if (npc.windupTimer > 0) {
            // Telegraph windup before lunge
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
          if (npc.z > 75 || npc.z < -75) npc.patrolDir *= -1;
          npc.yaw = npc.patrolDir > 0 ? 0 : Math.PI;
          npc.walkPhase += 1.4 * dt * 2.0;
        }
      }

      npc.rig.group.position.set(npc.x, 0, npc.z);
      npc.rig.group.rotation.y = npc.yaw;
      const swing = Math.sin(npc.walkPhase) * 0.55;
      npc.rig.leftLeg.rotation.x = swing;
      npc.rig.rightLeg.rotation.x = -swing;
      npc.rig.leftArm.rotation.x = -swing * 0.7;
      npc.rig.rightArm.rotation.x = swing * 0.7;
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
      tramZ: this.tramState.z,
      activeMarkerX: target ? target.x : null,
      activeMarkerZ: target ? target.z : null,
      toastMessage: this.toastMessage,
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
    } else if (e.code === 'Space') {
      e.preventDefault();
      this.jumpBufferTimer = 0.14;
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keysHeld.delete(e.code);
  };

  private onPointerUnlock = (): void => {
    this.audio.unlock();
  };

  private onBlur = (): void => {
    this.keysHeld.clear();
    this.touchMoveX = 0;
    this.touchMoveZ = 0;
    this.touchSprint = false;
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
    this.textures.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
