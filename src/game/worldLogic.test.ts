import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BUILDING_COLLIDERS,
  MISSIONS,
  SHOPS,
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

test('clampAndSlidePosition keeps player inside street and out of solid facades', () => {
  const blocked = clampAndSlidePosition(-15, -40, 0.55, BUILDING_COLLIDERS);
  assert.ok(blocked.x >= -11.4 + 0.55 - 0.001);

  // Side passage Çiçek Pasajı at z = -12 allows walking west past -11.4
  const passage = clampAndSlidePosition(-14, -12, 0.55, BUILDING_COLLIDERS);
  assert.equal(passage.x, -14);
  assert.equal(passage.z, -12);
});

test('purchaseShopItem deducts cash, restores vitals, and clears heat for Pera Tılsımı', () => {
  let res = createInitialResources();
  res.hp = 40;
  res.stamina = 30;
  res.wantedStars = 2;
  res.heatTimer = 15;
  res.cash = 150;

  const tilsim = SHOPS.find((s) => s.id === 'plakci')!.items.find(
    (i) => i.id === 'pera_tilsim',
  )!;

  const result = purchaseShopItem(res, tilsim);
  assert.equal(result.ok, true);
  assert.equal(result.resources.cash, 40);
  assert.equal(result.resources.hp, 90);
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
  tram.speed = 6;
  tram.stopTimer = 0;

  // Step until crossing z = 0 (with approach deceleration)
  for (let i = 0; i < 55; i++) {
    tram = updateTramState(tram, 0.05);
  }
  assert.equal(tram.z, WORLD_BOUNDS.tramStopMidZ);
  assert.equal(tram.doorsOpen, true);

  // Near south end reverses direction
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

test('safe passages accelerate wanted heat cooldown', () => {
  let res = createInitialResources();
  res.wantedStars = 1;
  res.heatTimer = 2.0;

  assert.equal(isInsideSafePassage(-13.5, -12), true);
  assert.equal(isInsideSafePassage(0, -12), false);

  const cooled = applyHeatDecay(res, 1.0, true);
  assert.equal(cooled.wantedStars, 0);
});
