import * as THREE from 'three';

export interface ProceduralTextureSet {
  cobbleMap: THREE.CanvasTexture;
  cobbleRoughnessMap: THREE.CanvasTexture;
  cobbleBump: THREE.CanvasTexture;
  facadeWarmMap: THREE.CanvasTexture;
  facadeOchreMap: THREE.CanvasTexture;
  facadeBump: THREE.CanvasTexture;
  tramSideMap: THREE.CanvasTexture;
  woodCrateMap: THREE.CanvasTexture;
  galataStoneMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  lampHaloMap: THREE.CanvasTexture;
  dispose: () => void;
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
  cobbleMap.repeat.set(4, 34);
  cobbleMap.anisotropy = anisotropy;

  const cobbleRoughnessMap = new THREE.CanvasTexture(cobbleRoughCanvas);
  cobbleRoughnessMap.wrapS = cobbleRoughnessMap.wrapT = THREE.RepeatWrapping;
  cobbleRoughnessMap.repeat.set(4, 34);
  cobbleRoughnessMap.anisotropy = anisotropy;

  const cobbleBump = new THREE.CanvasTexture(cobbleBumpCanvas);
  cobbleBump.wrapS = cobbleBump.wrapT = THREE.RepeatWrapping;
  cobbleBump.repeat.set(4, 34);
  cobbleBump.anisotropy = anisotropy;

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

  // 5. Galata Tower Weathered Genoese Stone Masonry Texture
  const galataCanvas = document.createElement('canvas');
  galataCanvas.width = 512;
  galataCanvas.height = 512;
  const gCtx = galataCanvas.getContext('2d')!;
  gCtx.fillStyle = '#6e6154';
  gCtx.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 24; r++) {
    const off = (r % 2) * 20;
    for (let c = -1; c < 14; c++) {
      const sh = 95 + Math.floor(rand() * 35);
      gCtx.fillStyle = `rgb(${sh + 12}, ${sh + 4}, ${sh - 6})`;
      gCtx.fillRect(c * 40 + off + 1.5, r * 21.3 + 1.5, 37, 18.3);
    }
  }
  const galataStoneMap = new THREE.CanvasTexture(galataCanvas);
  galataStoneMap.colorSpace = THREE.SRGBColorSpace;
  galataStoneMap.wrapS = galataStoneMap.wrapT = THREE.RepeatWrapping;
  galataStoneMap.repeat.set(3, 4);
  galataStoneMap.anisotropy = anisotropy;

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

  return {
    cobbleMap,
    cobbleRoughnessMap,
    cobbleBump,
    facadeWarmMap,
    facadeOchreMap,
    facadeBump,
    tramSideMap,
    woodCrateMap,
    galataStoneMap,
    contactShadowMap,
    lampHaloMap,
    dispose: () => {
      cobbleMap.dispose();
      cobbleRoughnessMap.dispose();
      cobbleBump.dispose();
      facadeWarmMap.dispose();
      facadeOchreMap.dispose();
      facadeBump.dispose();
      tramSideMap.dispose();
      woodCrateMap.dispose();
      galataStoneMap.dispose();
      contactShadowMap.dispose();
      lampHaloMap.dispose();
    },
  };
}
