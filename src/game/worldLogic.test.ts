import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BUILDING_COLLIDERS,
  MISSIONS,
  NPC_CHATTER_LINES,
  SHOPS,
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

test('clampAndSlidePosition keeps player inside 500m street, allows passage cutouts and Galata Plaza', () => {
  const blocked = clampAndSlidePosition(-15, -140, 0.55, BUILDING_COLLIDERS);
  assert.ok(blocked.x >= -11.4 + 0.55 - 0.001);

  // Side passage Çiçek Pasajı at z = -62 allows walking west past -11.4
  const cicek = clampAndSlidePosition(-14, -62, 0.55, BUILDING_COLLIDERS);
  assert.equal(cicek.x, -14);
  assert.equal(cicek.z, -62);

  // St. Antuan courtyard at z = 72 allows walking east past +11.4
  const antuan = clampAndSlidePosition(14.5, 72, 0.55, BUILDING_COLLIDERS);
  assert.equal(antuan.x, 14.5);
  assert.equal(antuan.z, 72);

  // Galata Kulesi Meydanı opens wide past z = 228
  const galataPlaza = clampAndSlidePosition(-14, 246, 0.55, BUILDING_COLLIDERS);
  assert.equal(galataPlaza.x, -14);
  assert.equal(galataPlaza.z, 246);

  // Galata Tower stone base collider prevents walking inside tower core
  const towerBlocked = clampAndSlidePosition(2.5, 266, 0.55, BUILDING_COLLIDERS);
  assert.ok(towerBlocked.z <= 263 - 0.55 + 0.001);
});

test('purchaseShopItem supports all 6 shops including respect bonus and heat clear', () => {
  assert.equal(SHOPS.length, 6);
  let res = createInitialResources();
  res.hp = 40;
  res.stamina = 30;
  res.wantedStars = 2;
  res.heatTimer = 15;
  res.cash = 220;

  const kitap = SHOPS.find((s) => s.id === 'kitapci')!.items[0];
  const kitapRes = purchaseShopItem(res, kitap);
  assert.equal(kitapRes.ok, true);
  assert.equal(kitapRes.resources.respect, 65);
  assert.equal(kitapRes.resources.stamina, 100);

  const tilsim = SHOPS.find((s) => s.id === 'plakci')!.items.find(
    (i) => i.id === 'pera_tilsim',
  )!;
  const result = purchaseShopItem(kitapRes.resources, tilsim);
  assert.equal(result.ok, true);
  assert.equal(result.resources.cash, 60);
  assert.equal(result.resources.wantedStars, 0);

  const failResult = purchaseShopItem(result.resources, tilsim);
  assert.equal(failResult.ok, false);
});

test('mission 1 requires Çıtır Susamlı Simit before completion', () => {
  const res = createInitialResources();
  const m1 = MISSIONS[0];
  assert.equal(canCompleteMission(m1, res).ready, false);

  const simit = SHOPS[0].items[0];
  const bought = purchaseShopItem(res, simit);
  assert.equal(bought.ok, true);
  assert.equal(canCompleteMission(m1, bought.resources).ready, true);
});

test('updateTramState advances, stops at Galatasaray station, and reverses at Tünel', () => {
  let tram = createInitialTram();
  tram.z = -5;
  tram.direction = 1;
  tram.speed = 8;
  tram.stopTimer = 0;

  for (let i = 0; i < 65; i++) {
    tram = updateTramState(tram, 0.05);
  }
  assert.equal(tram.z, WORLD_BOUNDS.tramStopMidZ);
  assert.equal(tram.doorsOpen, true);

  tram = {
    z: WORLD_BOUNDS.tramStopSouthZ - 0.5,
    direction: 1,
    speed: 6,
    stopTimer: 0,
    doorsOpen: false,
  };
  tram = updateTramState(tram, 0.2);
  assert.equal(tram.direction, -1);
  assert.equal(tram.doorsOpen, true);
});

test('safe passages accelerate wanted heat cooldown and district names match coordinates', () => {
  let res = createInitialResources();
  res.wantedStars = 1;
  res.heatTimer = 2.0;

  assert.equal(isInsideSafePassage(-13.5, -62), true);
  assert.equal(isInsideSafePassage(14.5, 72), true);
  assert.equal(isInsideSafePassage(0, -62), false);

  const cooled = applyHeatDecay(res, 1.0, true);
  assert.equal(cooled.wantedStars, 0);

  assert.equal(getIstiklalDistrict(-204), 'Taksim Meydanı');
  assert.equal(getIstiklalDistrict(-55), 'Çiçek Pasajı & Balık Pazarı');
  assert.equal(getIstiklalDistrict(0), 'Galatasaray Meydanı');
  assert.equal(getIstiklalDistrict(246), 'Galata Kulesi Meydanı');

  assert.ok(NPC_CHATTER_LINES.length >= 10);
  const chat = getNpcChatterLine(NPC_CHATTER_LINES.length + 2);
  assert.equal(chat.speaker, NPC_CHATTER_LINES[2].speaker);
  assert.ok(chat.text.length > 5);
  for (const s of SHOPS) {
    assert.ok(s.name.length > 3 && s.subtitle.length > 3);
  }
});
