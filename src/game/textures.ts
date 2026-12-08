import * as THREE from 'three';

export interface ProceduralTextureSet {
  cobbleMap: THREE.CanvasTexture;
  cobbleRoughnessMap: THREE.CanvasTexture;
  cobbleBump: THREE.CanvasTexture;
  sidewalkMap: THREE.CanvasTexture;
  facadeWarmMap: THREE.CanvasTexture;
  facadeOchreMap: THREE.CanvasTexture;
  facadeBrickMap: THREE.CanvasTexture;
  facadeBump: THREE.CanvasTexture;
  storefrontGlassMap: THREE.CanvasTexture;
  awningStripeMap: THREE.CanvasTexture;
  barkMap: THREE.CanvasTexture;
  barkBump: THREE.CanvasTexture;
  clockFaceMap: THREE.CanvasTexture;
  tramSideMap: THREE.CanvasTexture;
  woodCrateMap: THREE.CanvasTexture;
  galataStoneMap: THREE.CanvasTexture;
  galataBump: THREE.CanvasTexture;
  iznikTileMap: THREE.CanvasTexture;
  foliageLeafMap: THREE.CanvasTexture;
  shopSignMaps: Record<string, THREE.CanvasTexture>;
  contactShadowMap: THREE.CanvasTexture;
  lampHaloMap: THREE.CanvasTexture;
  dispose: () => void;
}

export function createShopSignTexture(
  title: string,
  subtitle: string,
  accentHex: string,
  anisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const bgGrad = ctx.createLinearGradient(0, 0, 0, 128);
  bgGrad.addColorStop(0, '#1d140e');
  bgGrad.addColorStop(1, '#100a07');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 512, 128);

  // Inner accent strip & double brass frame
  ctx.strokeStyle = '#d4a348';
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 502, 118);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(13, 13, 486, 102);

  // Corner brass rivets
  ctx.fillStyle = '#f3d498';
  for (const [rx, ry] of [
    [22, 22],
    [490, 22],
    [22, 106],
    [490, 106],
  ]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f8ead0';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(title.toUpperCase(), 256, 52, 464);

  ctx.fillStyle = '#e5b357';
  ctx.font = '600 18px sans-serif';
  ctx.fillText(subtitle, 256, 92, 464);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, Math.min(8, anisotropy));
  return tex;
}

export function createProceduralTextures(
  maxAnisotropy: number,
): ProceduralTextureSet {
  const anisotropy = Math.max(1, Math.min(8, maxAnisotropy));

  // Deterministic PRNG for repeatable surface micro-detail
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // 1. Istiklal Granite Cobblestone (Albedo + Wetness Roughness + Deep Bump)
  const cobbleCanvas = document.createElement('canvas');
  cobbleCanvas.width = 512;
  cobbleCanvas.height = 512;
  const cCtx = cobbleCanvas.getContext('2d')!;
  cCtx.fillStyle = '#25211e';
  cCtx.fillRect(0, 0, 512, 512);

  const cobbleRoughCanvas = document.createElement('canvas');
  cobbleRoughCanvas.width = 512;
  cobbleRoughCanvas.height = 512;
  const crCtx = cobbleRoughCanvas.getContext('2d')!;
  crCtx.fillStyle = '#d8d8d8'; // Rough dry mortar by default
  crCtx.fillRect(0, 0, 512, 512);

  const cobbleBumpCanvas = document.createElement('canvas');
  cobbleBumpCanvas.width = 512;
  cobbleBumpCanvas.height = 512;
  const cbCtx = cobbleBumpCanvas.getContext('2d')!;
  cbCtx.fillStyle = '#181818';
  cbCtx.fillRect(0, 0, 512, 512);

  const rows = 16;
  const cols = 10;
  const cellW = 512 / cols;
  const cellH = 512 / rows;

  for (let r = 0; r < rows; r++) {
    const offsetX = (r % 2) * (cellW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const jitterX = (rand() - 0.5) * 2.5;
      const jitterY = (rand() - 0.5) * 1.5;
      const x = c * cellW + offsetX + 2.5 + jitterX;
      const y = r * cellH + 2.5 + jitterY;
      const w = cellW - 5;
      const h = cellH - 5;

      // Subtle granite & porphyry tone variations (cool grey, warm basalt, faint rose granite)
      const tone = 72 + Math.floor(rand() * 44);
      const warm = Math.floor((rand() - 0.45) * 18);
      const cool = Math.floor((rand() - 0.5) * 10);
      cCtx.fillStyle = `rgb(${tone + warm}, ${tone}, ${tone - 4 + cool})`;
      cCtx.beginPath();
      cCtx.roundRect(x, y, w, h, 4);
      cCtx.fill();

      // Top highlight bevel & micro-speckle
      cCtx.fillStyle = 'rgba(255, 242, 224, 0.1)';
      cCtx.fillRect(x + 2, y + 1, w - 4, 3);
      cCtx.fillStyle = 'rgba(0, 0, 0, 0.16)';
      cCtx.fillRect(x + 2, y + h - 3, w - 4, 2);

      // Wetness/polish variation in roughness map (lower value = glossier evening sheen)
      const wetPatch = Math.sin(r * 0.6 + c * 0.8) > 0.35;
      const roughVal = wetPatch
        ? 52 + Math.floor(rand() * 32)
        : 125 + Math.floor(rand() * 55);
      crCtx.fillStyle = `rgb(${roughVal}, ${roughVal}, ${roughVal})`;
      crCtx.beginPath();
      crCtx.roundRect(x, y, w, h, 4);
      crCtx.fill();

      // Bump height
      const bumpVal = 165 + Math.floor(rand() * 65);
      cbCtx.fillStyle = `rgb(${bumpVal}, ${bumpVal}, ${bumpVal})`;
      cbCtx.beginPath();
      cbCtx.roundRect(x + 1, y + 1, w - 2, h - 2, 4);
      cbCtx.fill();
    }
  }

  // Subtle damp rain-sheen puddles across stone
  for (let i = 0; i < 6; i++) {
    const px = rand() * 512;
    const py = rand() * 512;
    const pr = 40 + rand() * 75;
    const pGrad = crCtx.createRadialGradient(px, py, 6, px, py, pr);
    pGrad.addColorStop(0, 'rgba(30, 30, 30, 0.85)');
    pGrad.addColorStop(1, 'rgba(30, 30, 30, 0)');
    crCtx.fillStyle = pGrad;
    crCtx.fillRect(0, 0, 512, 512);
  }

  const cobbleMap = new THREE.CanvasTexture(cobbleCanvas);
  cobbleMap.colorSpace = THREE.SRGBColorSpace;
  cobbleMap.wrapS = cobbleMap.wrapT = THREE.RepeatWrapping;
  cobbleMap.repeat.set(4, 82);
  cobbleMap.anisotropy = anisotropy;

  const cobbleRoughnessMap = new THREE.CanvasTexture(cobbleRoughCanvas);
  cobbleRoughnessMap.wrapS = cobbleRoughnessMap.wrapT = THREE.RepeatWrapping;
  cobbleRoughnessMap.repeat.set(4, 82);
  cobbleRoughnessMap.anisotropy = anisotropy;

  const cobbleBump = new THREE.CanvasTexture(cobbleBumpCanvas);
  cobbleBump.wrapS = cobbleBump.wrapT = THREE.RepeatWrapping;
  cobbleBump.repeat.set(4, 82);
  cobbleBump.anisotropy = anisotropy;

  // 1b. Sidewalk Travertine/Granite Paving Slabs
  const swCanvas = document.createElement('canvas');
  swCanvas.width = 256;
  swCanvas.height = 256;
  const swCtx = swCanvas.getContext('2d')!;
  swCtx.fillStyle = '#5c5349';
  swCtx.fillRect(0, 0, 256, 256);
  for (let sy = 0; sy < 256; sy += 64) {
    for (let sx = 0; sx < 256; sx += 64) {
      const shade = 112 + Math.floor(rand() * 22);
      swCtx.fillStyle = `rgb(${shade + 6}, ${shade}, ${shade - 8})`;
      swCtx.fillRect(sx + 2, sy + 2, 60, 60);
    }
  }
  const sidewalkMap = new THREE.CanvasTexture(swCanvas);
  sidewalkMap.colorSpace = THREE.SRGBColorSpace;
  sidewalkMap.wrapS = sidewalkMap.wrapT = THREE.RepeatWrapping;
  sidewalkMap.repeat.set(2, 96);
  sidewalkMap.anisotropy = anisotropy;

  // 2. High-Detail Pera Neo-Classical / Art-Nouveau Facades (1024x1024)
  const buildFacade = (
    baseHex: string,
    stoneHex: string,
    trimHex: string,
    litColor: string,
    awningColor: string,
  ) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d')!;

    // Base plaster gradient (slightly darker weathered base near street)
    const wallGrad = ctx.createLinearGradient(0, 0, 0, 1024);
    wallGrad.addColorStop(0, baseHex);
    wallGrad.addColorStop(0.7, baseHex);
    wallGrad.addColorStop(1, stoneHex);
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, 1024, 1024);

    // Subtle limestone ashlar horizontal courses & vertical weathering
    ctx.fillStyle = 'rgba(20, 14, 10, 0.08)';
    for (let y = 0; y < 720; y += 48) {
      ctx.fillRect(0, y, 1024, 3);
    }
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = `rgba(30, 20, 12, ${0.02 + rand() * 0.035})`;
      ctx.fillRect(rand() * 1024, rand() * 1024, 24 + rand() * 60, 80 + rand() * 200);
    }

    // Pilaster columns on edges and center
    const pilasters = [0, 326, 672, 994];
    for (const px of pilasters) {
      ctx.fillStyle = trimHex;
      ctx.fillRect(px, 0, 30, 1024);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(px + 4, 0, 6, 1024);
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(px + 24, 0, 6, 1024);
    }

    // Ground floor classical rusticated arcade & shop vitrines (y: 710..1024)
    ctx.fillStyle = '#332922';
    ctx.fillRect(28, 704, 968, 320);

    // Stone arch surrounds for 2 shopfront bays
    const bays = [56, 540];
    for (const bx of bays) {
      // Warm interior café/shop glow gradient
      const shopGrad = ctx.createLinearGradient(0, 748, 0, 1006);
      shopGrad.addColorStop(0, '#5a3a1e');
      shopGrad.addColorStop(0.35, litColor);
      shopGrad.addColorStop(1, '#c98842');
      ctx.fillStyle = shopGrad;
      ctx.fillRect(bx, 748, 428, 258);

      // Interior shelving / pendant lamp silhouettes inside shopfront
      ctx.fillStyle = 'rgba(26, 16, 10, 0.42)';
      ctx.fillRect(bx + 20, 880, 388, 126);
      for (let lx = bx + 85; lx < bx + 380; lx += 110) {
        ctx.fillStyle = '#fff5d6';
        ctx.beginPath();
        ctx.arc(lx, 785, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 224, 150, 0.25)';
        ctx.beginPath();
        ctx.arc(lx, 795, 34, 0, Math.PI * 2);
        ctx.fill();
      }

      // Dark wood/iron storefront mullions
      ctx.fillStyle = '#1d1612';
      ctx.fillRect(bx, 748, 14, 258);
      ctx.fillRect(bx + 414, 748, 14, 258);
      ctx.fillRect(bx + 207, 748, 12, 258);
      ctx.fillRect(bx, 748, 428, 14);
      ctx.fillRect(bx, 996, 428, 12);

      // Striped shop awning trim
      for (let ax = bx - 8; ax < bx + 432; ax += 28) {
        ctx.fillStyle = ((ax - bx) / 28) % 2 === 0 ? awningColor : '#efe5d1';
        ctx.fillRect(ax, 710, 15, 34);
      }
    }

    // Upper floor tall French arched windows (2 floors x 3 bays)
    const winRows = [100, 396];
    const winCols = [92, 412, 732];
    for (const wy of winRows) {
      // Ornamental horizontal stringcourse below floor
      ctx.fillStyle = trimHex;
      ctx.fillRect(0, wy + 240, 1024, 26);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(0, wy + 266, 1024, 10);

      for (const wx of winCols) {
        // Outer carved limestone architrave & keystone
        ctx.fillStyle = trimHex;
        ctx.fillRect(wx - 18, wy - 20, 216, 254);
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.fillRect(wx - 8, wy - 10, 196, 234);

        // Window glass
        const isLit = ((wx + wy) % 5) !== 0;
        if (isLit) {
          const wGrad = ctx.createLinearGradient(0, wy, 0, wy + 216);
          wGrad.addColorStop(0, '#4d3b2b');
          wGrad.addColorStop(0.4, litColor);
          wGrad.addColorStop(1, '#e6a85a');
          ctx.fillStyle = wGrad;
        } else {
          ctx.fillStyle = '#28323e';
        }
        ctx.fillRect(wx + 6, wy + 6, 168, 210);

        // Curtains / interior shadows
        ctx.fillStyle = 'rgba(25, 18, 14, 0.35)';
        ctx.fillRect(wx + 6, wy + 6, 36, 210);
        ctx.fillRect(wx + 138, wy + 6, 36, 210);

        // Thin wooden window casement bars
        ctx.fillStyle = '#221a15';
        ctx.fillRect(wx + 87, wy + 6, 6, 210);
        ctx.fillRect(wx + 6, wy + 82, 168, 6);
        ctx.fillRect(wx + 6, wy + 150, 168, 6);

        // Wrought-iron French Juliet railing
        ctx.fillStyle = '#181615';
        ctx.fillRect(wx - 4, wy + 172, 188, 6);
        for (let rx = wx; rx < wx + 184; rx += 16) {
          ctx.fillRect(rx, wy + 172, 3, 44);
        }
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = anisotropy;
    return tex;
  };

  const facadeWarmMap = buildFacade(
    '#cfc0a7',
    '#ab9980',
    '#b5a284',
    '#f6c478',
    '#942622',
  );
  const facadeOchreMap = buildFacade(
    '#bf8f6a',
    '#966b4c',
    '#a67b5b',
    '#ffd18a',
    '#1f4d3a',
  );
  const facadeBrickMap = buildFacade(
    '#9e4b3c',
    '#743429',
    '#c7b599',
    '#ffcb78',
    '#283548',
  );

  // Matching Facade Bump Map for recessed window bays & ashlar joints
  const fbCanvas = document.createElement('canvas');
  fbCanvas.width = 512;
  fbCanvas.height = 512;
  const fbCtx = fbCanvas.getContext('2d')!;
  fbCtx.fillStyle = '#d4d4d4';
  fbCtx.fillRect(0, 0, 512, 512);
  fbCtx.fillStyle = '#a0a0a0';
  for (let y = 0; y < 360; y += 24) {
    fbCtx.fillRect(0, y, 512, 2);
  }
  fbCtx.fillStyle = '#404040';
  for (const wy of [50, 198]) {
    for (const wx of [46, 206, 366]) {
      fbCtx.fillRect(wx + 3, wy + 3, 84, 105);
    }
  }
  fbCtx.fillRect(28, 374, 214, 129);
  fbCtx.fillRect(270, 374, 214, 129);
  const facadeBump = new THREE.CanvasTexture(fbCanvas);
  facadeBump.wrapS = facadeBump.wrapT = THREE.RepeatWrapping;
  facadeBump.anisotropy = anisotropy;

  // 3. Nostalgic Red Tram Side Texture (polished enamel + mahogany window frames)
  const tramCanvas = document.createElement('canvas');
  tramCanvas.width = 512;
  tramCanvas.height = 256;
  const tCtx = tramCanvas.getContext('2d')!;
  tCtx.fillStyle = '#a61717';
  tCtx.fillRect(0, 0, 512, 256);

  // Cream window band
  tCtx.fillStyle = '#f2e7cf';
  tCtx.fillRect(0, 22, 512, 118);

  // Brass pinstripes
  tCtx.fillStyle = '#d6a447';
  tCtx.fillRect(0, 18, 512, 6);
  tCtx.fillRect(0, 140, 512, 8);
  tCtx.fillRect(0, 232, 512, 6);

  // Warm lit tram interior windows with mahogany frames
  for (let i = 0; i < 5; i++) {
    const wx = 24 + i * 96;
    tCtx.fillStyle = '#4d2b16';
    tCtx.fillRect(wx - 4, 34, 80, 94);
    const g = tCtx.createLinearGradient(0, 38, 0, 122);
    g.addColorStop(0, '#2c3642');
    g.addColorStop(0.45, '#f4c77b');
    g.addColorStop(1, '#d18e42');
    tCtx.fillStyle = g;
    tCtx.fillRect(wx + 2, 40, 68, 82);
    tCtx.fillStyle = '#4d2b16';
    tCtx.fillRect(wx + 2, 72, 68, 4);
  }

  // Destination plaque
  tCtx.fillStyle = '#18120f';
  tCtx.fillRect(136, 162, 240, 46);
  tCtx.strokeStyle = '#d6a447';
  tCtx.lineWidth = 3;
  tCtx.strokeRect(136, 162, 240, 46);
  tCtx.fillStyle = '#f6d68c';
  tCtx.font = 'bold 22px Georgia, serif';
  tCtx.textAlign = 'center';
  tCtx.textBaseline = 'middle';
  tCtx.fillText('TAKSİM · TÜNEL', 256, 186);

  const tramSideMap = new THREE.CanvasTexture(tramCanvas);
  tramSideMap.colorSpace = THREE.SRGBColorSpace;
  tramSideMap.anisotropy = anisotropy;

  // 4. Wood Crate Planks Texture
  const woodCanvas = document.createElement('canvas');
  woodCanvas.width = 256;
  woodCanvas.height = 256;
  const wCtx = woodCanvas.getContext('2d')!;
  wCtx.fillStyle = '#8b582c';
  wCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 42) {
    wCtx.fillStyle = `rgb(${128 + Math.floor(rand() * 24)}, ${78 + Math.floor(rand() * 18)}, ${38 + Math.floor(rand() * 12)})`;
    wCtx.fillRect(0, y + 2, 256, 38);
    wCtx.fillStyle = 'rgba(20, 10, 4, 0.35)';
    wCtx.fillRect(0, y, 256, 2);
  }
  // Diagonal brace
  wCtx.strokeStyle = '#6c421e';
  wCtx.lineWidth = 22;
  wCtx.beginPath();
  wCtx.moveTo(0, 0);
  wCtx.lineTo(256, 256);
  wCtx.stroke();
  wCtx.strokeStyle = '#533115';
  wCtx.lineWidth = 20;
  wCtx.strokeRect(10, 10, 236, 236);

  const woodCrateMap = new THREE.CanvasTexture(woodCanvas);
  woodCrateMap.colorSpace = THREE.SRGBColorSpace;
  woodCrateMap.anisotropy = anisotropy;

  // 5. Galata Tower Weathered Genoese Stone Masonry + Relief Bump
  const galataCanvas = document.createElement('canvas');
  galataCanvas.width = 512;
  galataCanvas.height = 512;
  const gCtx = galataCanvas.getContext('2d')!;
  gCtx.fillStyle = '#483f37';
  gCtx.fillRect(0, 0, 512, 512);

  const galataBumpCanvas = document.createElement('canvas');
  galataBumpCanvas.width = 512;
  galataBumpCanvas.height = 512;
  const gbCtx = galataBumpCanvas.getContext('2d')!;
  gbCtx.fillStyle = '#383838';
  gbCtx.fillRect(0, 0, 512, 512);

  for (let r = 0; r < 24; r++) {
    const off = (r % 2) * 20;
    for (let c = -1; c < 14; c++) {
      const x = c * 40 + off + 1.5;
      const y = r * 21.3 + 1.5;
      const sh = 96 + Math.floor(rand() * 38);
      const warm = Math.floor(rand() * 14);
      gCtx.fillStyle = `rgb(${sh + 12 + warm}, ${sh + 4 + Math.floor(warm * 0.5)}, ${sh - 6})`;
      gCtx.fillRect(x, y, 37, 18.3);
      gCtx.fillStyle = 'rgba(255,240,210,0.08)';
      gCtx.fillRect(x, y, 37, 2);

      const bSh = 160 + Math.floor(rand() * 68);
      gbCtx.fillStyle = `rgb(${bSh}, ${bSh}, ${bSh})`;
      gbCtx.fillRect(x + 1, y + 1, 35, 16.3);
    }
  }
  const galataStoneMap = new THREE.CanvasTexture(galataCanvas);
  galataStoneMap.colorSpace = THREE.SRGBColorSpace;
  galataStoneMap.wrapS = galataStoneMap.wrapT = THREE.RepeatWrapping;
  galataStoneMap.repeat.set(3, 4);
  galataStoneMap.anisotropy = anisotropy;

  const galataBump = new THREE.CanvasTexture(galataBumpCanvas);
  galataBump.wrapS = galataBump.wrapT = THREE.RepeatWrapping;
  galataBump.repeat.set(3, 4);
  galataBump.anisotropy = anisotropy;

  // 5b. Storefront Interior Glazed Display Texture (warm café pendants, pastries, wood shelves)
  const sfCanvas = document.createElement('canvas');
  sfCanvas.width = 512;
  sfCanvas.height = 256;
  const sfCtx = sfCanvas.getContext('2d')!;
  const sfGrad = sfCtx.createLinearGradient(0, 0, 0, 256);
  sfGrad.addColorStop(0, '#1e1510');
  sfGrad.addColorStop(0.35, '#593618');
  sfGrad.addColorStop(0.75, '#a6682c');
  sfGrad.addColorStop(1, '#3d2414');
  sfCtx.fillStyle = sfGrad;
  sfCtx.fillRect(0, 0, 512, 256);

  // Back wall wooden display shelves & books/bottles
  sfCtx.fillStyle = 'rgba(28, 16, 9, 0.72)';
  sfCtx.fillRect(16, 130, 480, 12);
  sfCtx.fillRect(16, 178, 480, 14);
  for (let i = 0; i < 18; i++) {
    sfCtx.fillStyle = i % 3 === 0 ? '#d9a441' : i % 3 === 1 ? '#8a2be2' : '#9f1239';
    sfCtx.globalAlpha = 0.42;
    sfCtx.fillRect(28 + i * 26, 98 + (i % 2) * 8, 16, 32 - (i % 2) * 8);
    sfCtx.fillRect(28 + i * 26, 146 + ((i + 1) % 2) * 6, 18, 32 - ((i + 1) % 2) * 6);
  }
  sfCtx.globalAlpha = 1;

  // Warm brass pendant lights glowing inside window
  for (const px of [95, 256, 417]) {
    sfCtx.fillStyle = '#18120e';
    sfCtx.fillRect(px - 2, 0, 4, 46);
    sfCtx.fillStyle = '#d4a44a';
    sfCtx.beginPath();
    sfCtx.arc(px, 54, 18, Math.PI, 0);
    sfCtx.fill();

    const pGlow = sfCtx.createRadialGradient(px, 66, 4, px, 66, 78);
    pGlow.addColorStop(0, 'rgba(255, 236, 185, 0.92)');
    pGlow.addColorStop(0.35, 'rgba(255, 186, 86, 0.42)');
    pGlow.addColorStop(1, 'rgba(255, 160, 60, 0)');
    sfCtx.fillStyle = pGlow;
    sfCtx.beginPath();
    sfCtx.arc(px, 66, 78, 0, Math.PI * 2);
    sfCtx.fill();
  }

  // Diagonal subtle window reflection streak
  sfCtx.fillStyle = 'rgba(210, 230, 255, 0.08)';
  sfCtx.beginPath();
  sfCtx.moveTo(40, 0);
  sfCtx.lineTo(130, 0);
  sfCtx.lineTo(250, 256);
  sfCtx.lineTo(160, 256);
  sfCtx.closePath();
  sfCtx.fill();

  const storefrontGlassMap = new THREE.CanvasTexture(sfCanvas);
  storefrontGlassMap.colorSpace = THREE.SRGBColorSpace;
  storefrontGlassMap.wrapS = storefrontGlassMap.wrapT = THREE.RepeatWrapping;
  storefrontGlassMap.anisotropy = anisotropy;

  // 5c. Tintable Woven Beyoğlu Awning Stripes
  const awCanvas = document.createElement('canvas');
  awCanvas.width = 256;
  awCanvas.height = 128;
  const awCtx = awCanvas.getContext('2d')!;
  awCtx.fillStyle = '#f2ead8';
  awCtx.fillRect(0, 0, 256, 128);
  for (let x = 0; x < 256; x += 32) {
    awCtx.fillStyle = (x / 32) % 2 === 0 ? '#6e6a64' : '#f7f2e8';
    awCtx.fillRect(x, 0, 32, 128);
  }
  // Subtle canvas weave threads
  awCtx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let y = 0; y < 128; y += 4) {
    awCtx.fillRect(0, y, 256, 1);
  }
  const awningStripeMap = new THREE.CanvasTexture(awCanvas);
  awningStripeMap.colorSpace = THREE.SRGBColorSpace;
  awningStripeMap.wrapS = awningStripeMap.wrapT = THREE.RepeatWrapping;
  awningStripeMap.repeat.set(3, 1);
  awningStripeMap.anisotropy = anisotropy;

  // 5d. Istanbul Çınar (Plane Tree) Flaking Mottled Bark + Bump
  const barkCanvas = document.createElement('canvas');
  barkCanvas.width = 256;
  barkCanvas.height = 256;
  const bkCtx = barkCanvas.getContext('2d')!;
  bkCtx.fillStyle = '#5a4737';
  bkCtx.fillRect(0, 0, 256, 256);

  const barkBumpCanvas = document.createElement('canvas');
  barkBumpCanvas.width = 256;
  barkBumpCanvas.height = 256;
  const bkbCtx = barkBumpCanvas.getContext('2d')!;
  bkbCtx.fillStyle = '#909090';
  bkbCtx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 64; i++) {
    const px = rand() * 256;
    const py = rand() * 256;
    const rw = 16 + rand() * 34;
    const rh = 24 + rand() * 52;
    const isLightPatch = rand() > 0.45;
    bkCtx.fillStyle = isLightPatch ? '#8f836f' : '#423328';
    bkCtx.beginPath();
    bkCtx.ellipse(px, py, rw * 0.5, rh * 0.5, (rand() - 0.5) * 0.4, 0, Math.PI * 2);
    bkCtx.fill();

    const bv = isLightPatch ? 185 : 70;
    bkbCtx.fillStyle = `rgb(${bv}, ${bv}, ${bv})`;
    bkbCtx.beginPath();
    bkbCtx.ellipse(px, py, rw * 0.5, rh * 0.5, 0, 0, Math.PI * 2);
    bkbCtx.fill();
  }
  const barkMap = new THREE.CanvasTexture(barkCanvas);
  barkMap.colorSpace = THREE.SRGBColorSpace;
  barkMap.wrapS = barkMap.wrapT = THREE.RepeatWrapping;
  barkMap.repeat.set(2, 3);
  barkMap.anisotropy = anisotropy;

  const barkBump = new THREE.CanvasTexture(barkBumpCanvas);
  barkBump.wrapS = barkBump.wrapT = THREE.RepeatWrapping;
  barkBump.repeat.set(2, 3);
  barkBump.anisotropy = anisotropy;

  // 5e. Historic Beyoğlu Tünel Illuminated Clock Face
  const clkCanvas = document.createElement('canvas');
  clkCanvas.width = 256;
  clkCanvas.height = 256;
  const ckCtx = clkCanvas.getContext('2d')!;
  ckCtx.fillStyle = '#fff5d8';
  ckCtx.beginPath();
  ckCtx.arc(128, 128, 122, 0, Math.PI * 2);
  ckCtx.fill();
  ckCtx.strokeStyle = '#3c2a1a';
  ckCtx.lineWidth = 8;
  ckCtx.stroke();
  ckCtx.strokeStyle = '#b48836';
  ckCtx.lineWidth = 3;
  ckCtx.beginPath();
  ckCtx.arc(128, 128, 102, 0, Math.PI * 2);
  ckCtx.stroke();

  ckCtx.fillStyle = '#1f1610';
  for (let h = 0; h < 12; h++) {
    const a = (h / 12) * Math.PI * 2 - Math.PI / 2;
    const x1 = 128 + Math.cos(a) * 84;
    const y1 = 128 + Math.sin(a) * 84;
    const x2 = 128 + Math.cos(a) * 98;
    const y2 = 128 + Math.sin(a) * 98;
    ckCtx.lineWidth = h % 3 === 0 ? 6 : 3;
    ckCtx.beginPath();
    ckCtx.moveTo(x1, y1);
    ckCtx.lineTo(x2, y2);
    ckCtx.stroke();
  }
  // Hour and minute hands (approx 18:40 Beyoğlu twilight)
  ckCtx.strokeStyle = '#15100d';
  ckCtx.lineWidth = 7;
  ckCtx.beginPath();
  ckCtx.moveTo(128, 128);
  ckCtx.lineTo(106, 178);
  ckCtx.stroke();
  ckCtx.lineWidth = 4;
  ckCtx.beginPath();
  ckCtx.moveTo(128, 128);
  ckCtx.lineTo(74, 88);
  ckCtx.stroke();
  ckCtx.fillStyle = '#b48836';
  ckCtx.beginPath();
  ckCtx.arc(128, 128, 9, 0, Math.PI * 2);
  ckCtx.fill();

  const clockFaceMap = new THREE.CanvasTexture(clkCanvas);
  clockFaceMap.colorSpace = THREE.SRGBColorSpace;
  clockFaceMap.anisotropy = anisotropy;

  // 6. Radial Contact Shadow
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const sCtx = shadowCanvas.getContext('2d')!;
  const grad = sCtx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, 'rgba(8, 5, 3, 0.78)');
  grad.addColorStop(0.55, 'rgba(8, 5, 3, 0.32)');
  grad.addColorStop(1, 'rgba(8, 5, 3, 0.0)');
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, 128, 128);
  const contactShadowMap = new THREE.CanvasTexture(shadowCanvas);

  // 7. Warm Streetlamp Additive Halo Texture
  const haloCanvas = document.createElement('canvas');
  haloCanvas.width = 128;
  haloCanvas.height = 128;
  const hCtx = haloCanvas.getContext('2d')!;
  const hGrad = hCtx.createRadialGradient(64, 64, 4, 64, 64, 62);
  hGrad.addColorStop(0, 'rgba(255, 226, 158, 0.95)');
  hGrad.addColorStop(0.35, 'rgba(255, 178, 82, 0.42)');
  hGrad.addColorStop(1, 'rgba(255, 140, 40, 0.0)');
  hCtx.fillStyle = hGrad;
  hCtx.fillRect(0, 0, 128, 128);
  const lampHaloMap = new THREE.CanvasTexture(haloCanvas);
  lampHaloMap.colorSpace = THREE.SRGBColorSpace;

  // 8. İznik / Beyoğlu Ceramic Tile Apron Texture
  const iznikCanvas = document.createElement('canvas');
  iznikCanvas.width = 256;
  iznikCanvas.height = 128;
  const iCtx = iznikCanvas.getContext('2d')!;
  iCtx.fillStyle = '#f2ebe0';
  iCtx.fillRect(0, 0, 256, 128);
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 8; col++) {
      const tx = col * 32;
      const ty = row * 32;
      iCtx.strokeStyle = '#1b4965';
      iCtx.lineWidth = 2;
      iCtx.strokeRect(tx + 1, ty + 1, 30, 30);
      iCtx.fillStyle = (row + col) % 2 === 0 ? '#0e7490' : '#1d4ed8';
      iCtx.beginPath();
      iCtx.moveTo(tx + 16, ty + 5);
      iCtx.lineTo(tx + 27, ty + 16);
      iCtx.lineTo(tx + 16, ty + 27);
      iCtx.lineTo(tx + 5, ty + 16);
      iCtx.closePath();
      iCtx.fill();
      iCtx.fillStyle = '#e11d48';
      iCtx.beginPath();
      iCtx.arc(tx + 16, ty + 16, 3.5, 0, Math.PI * 2);
      iCtx.fill();
    }
  }
  const iznikTileMap = new THREE.CanvasTexture(iznikCanvas);
  iznikTileMap.colorSpace = THREE.SRGBColorSpace;
  iznikTileMap.anisotropy = anisotropy;

  // 9. Botanical Çınar (Plane Tree) Dappled Leaf Cluster Texture
  const leafCanvas = document.createElement('canvas');
  leafCanvas.width = 256;
  leafCanvas.height = 256;
  const lCtx = leafCanvas.getContext('2d')!;
  lCtx.fillStyle = '#335931';
  lCtx.fillRect(0, 0, 256, 256);
  const leafShades = ['#234424', '#396935', '#4c7b3b', '#5f8b42', '#2c532c'];
  for (let i = 0; i < 240; i++) {
    const lx = rand() * 256;
    const ly = rand() * 256;
    const lr = 7 + rand() * 14;
    lCtx.fillStyle = leafShades[Math.floor(rand() * leafShades.length)];
    lCtx.beginPath();
    lCtx.ellipse(lx, ly, lr, lr * 0.65, rand() * Math.PI, 0, Math.PI * 2);
    lCtx.fill();
  }
  const foliageLeafMap = new THREE.CanvasTexture(leafCanvas);
  foliageLeafMap.wrapS = THREE.RepeatWrapping;
  foliageLeafMap.wrapT = THREE.RepeatWrapping;
  foliageLeafMap.repeat.set(2, 2);
  foliageLeafMap.colorSpace = THREE.SRGBColorSpace;
  foliageLeafMap.anisotropy = anisotropy;

  // Shop nameplates generated per venue in buildIstiklalEnvironment or via registry
  const shopSignMaps: Record<string, THREE.CanvasTexture> = {
    simitci: createShopSignTexture(
      'Taksim Simitçisi',
      'Sıcak Fırın & Çay Ocağı',
      '#d97706',
      anisotropy,
    ),
    kestaneci: createShopSignTexture(
      'Beyoğlu Kestanecisi',
      'Közde Kestane & Süt Mısır',
      '#b91c1c',
      anisotropy,
    ),
    kahveci: createShopSignTexture(
      'Mandabatmaz Kahvecisi',
      'Közde Türk Kahvesi',
      '#92400e',
      anisotropy,
    ),
    plakci: createShopSignTexture(
      'Beyoğlu Plak & Antik',
      'Nadir 45likler & Antika',
      '#be123c',
      anisotropy,
    ),
    kitapci: createShopSignTexture(
      'Pera Sahaf & Kitabevi',
      'Eski Baskılar & Haritalar',
      '#1d4ed8',
      anisotropy,
    ),
    lokumcu: createShopSignTexture(
      'Asmalı Lokum & Tatlı',
      'Fıstıklı Lokum & Şerbet',
      '#059669',
      anisotropy,
    ),
  };

  return {
    cobbleMap,
    cobbleRoughnessMap,
    cobbleBump,
    sidewalkMap,
    facadeWarmMap,
    facadeOchreMap,
    facadeBrickMap,
    facadeBump,
    storefrontGlassMap,
    awningStripeMap,
    barkMap,
    barkBump,
    clockFaceMap,
    tramSideMap,
    woodCrateMap,
    galataStoneMap,
    galataBump,
    iznikTileMap,
    foliageLeafMap,
    shopSignMaps,
    contactShadowMap,
    lampHaloMap,
    dispose: () => {
      cobbleMap.dispose();
      cobbleRoughnessMap.dispose();
      cobbleBump.dispose();
      sidewalkMap.dispose();
      facadeWarmMap.dispose();
      facadeOchreMap.dispose();
      facadeBrickMap.dispose();
      facadeBump.dispose();
      storefrontGlassMap.dispose();
      awningStripeMap.dispose();
      barkMap.dispose();
      barkBump.dispose();
      clockFaceMap.dispose();
      tramSideMap.dispose();
      woodCrateMap.dispose();
      galataStoneMap.dispose();
      galataBump.dispose();
      iznikTileMap.dispose();
      foliageLeafMap.dispose();
      Object.values(shopSignMaps).forEach((t) => t.dispose());
      contactShadowMap.dispose();
      lampHaloMap.dispose();
    },
  };
}
