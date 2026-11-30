import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { defaultState } from '../src/state.js';
import {
  BAIT_SHOP_STOCK, BAIT_SHOP_HAZARD, startHarborBaitShopShift,
  stepHarborBaitShopShift, actHarborBaitShopShift,
} from '../src/runtime/HarborBaitShopJob.js';
import { ensureHarborJobsState } from '../src/runtime/HarborMarketJob.js';

function driveAxis(state, session, axis, target) {
  const key = axis === 'x' ? 'x' : 'y';
  const velocity = axis === 'x' ? 'vx' : 'vy';
  for (let i = 0; i < 240; i += 1) {
    const error = target - session.cart[key];
    const input = Math.abs(error) > 3 ? Math.sign(error) : 0;
    stepHarborBaitShopShift(state, session, 0.05, {
      moveX: axis === 'x' ? input : 0,
      moveY: axis === 'y' ? input : 0,
    });
    if (Math.abs(target - session.cart[key]) <= 3 && Math.abs(session.cart[velocity]) < 2) break;
  }
  for (let i = 0; i < 4; i += 1) stepHarborBaitShopShift(state, session, 0.05, {});
  assert(Math.abs(session.cart[key] - target) <= 6, 'cart should settle close to the requested position');
}

function driveToMovingCrate(state, session) {
  for (let i = 0; i < 220; i += 1) {
    const dx = session.crate.x - session.cart.x;
    const dy = 84 - session.cart.y;
    stepHarborBaitShopShift(state, session, 0.05, {
      moveX: Math.abs(dx) > 2 ? Math.sign(dx) : 0,
      moveY: Math.abs(dy) > 2 ? Math.sign(dy) : 0,
    });
    if (Math.hypot(session.crate.x - session.cart.x, session.crate.y - session.cart.y) <= 8) return;
  }
  assert.fail('cart should intercept the moving bait crate');
}

function deliverAll(state, session) {
  for (let i = 0; i < 4; i += 1) {
    if (i > 0) driveToMovingCrate(state, session);
    assert.equal(actHarborBaitShopShift(state, session, 'grab').type, 'picked');
    const shelf = BAIT_SHOP_STOCK.find(item => item.id === session.orders[session.index]);
    driveAxis(state, session, 'x', shelf.shelfX);
    driveAxis(state, session, 'y', 14);
    const result = actHarborBaitShopShift(state, session, 'drop');
    if (i < 3) assert.equal(result.type, 'placed');
    else assert.equal(result.type, 'finished');
    assert.equal(result.success, i === 3 ? true : undefined);
  }
}

const state = defaultState();
state.day = 4;
state.money = 0;
state.fishing = { bait: 2 };
const originalMarket = ensureHarborJobsState(state).market;
originalMarket.shifts = 3;
const session = startHarborBaitShopShift(state, { random: () => 0.5 });
assert.equal(session.orders.length, 4);
assert.equal(new Set(session.orders).size, 4, 'each shift restocks all four bait categories once');
assert.equal(session.timeLeft, 72);
assert.equal(ensureHarborJobsState(state).market.shifts, 3, 'market job records survive the new migration');
assert.equal(ensureHarborJobsState(state).baitShop.shifts, 0);

assert.equal(actHarborBaitShopShift(state, session, 'drop').type, 'not-carrying');
const picked = actHarborBaitShopShift(state, session, 'grab');
assert.equal(picked.type, 'picked');
assert.equal(session.carried, true);
const firstShelf = BAIT_SHOP_STOCK.find(item => item.id === session.orders[0]);
driveAxis(state, session, 'x', firstShelf.shelfX);
driveAxis(state, session, 'y', 14);
assert.equal(actHarborBaitShopShift(state, session, 'drop').type, 'placed');
assert.equal(session.score, 1);

const wrongState = defaultState();
wrongState.day = 5;
const wrong = startHarborBaitShopShift(wrongState, { random: () => 0.5 });
assert.equal(actHarborBaitShopShift(wrongState, wrong, 'grab').type, 'picked');
const wrongShelf = BAIT_SHOP_STOCK.find(item => item.id !== wrong.orders[0]);
driveAxis(wrongState, wrong, 'x', wrongShelf.shelfX);
driveAxis(wrongState, wrong, 'y', 14);
const wrongDrop = actHarborBaitShopShift(wrongState, wrong, 'drop');
assert.equal(wrongDrop.correct, false);
assert.equal(wrong.mistakes, 1);
assert.equal(wrong.score, 0);

const missedState = defaultState();
missedState.day = 6;
const missed = startHarborBaitShopShift(missedState, { random: () => 0.5 });
for (let i = 0; i < 70 && missed.index === 0; i += 1) stepHarborBaitShopShift(missedState, missed, 0.1, {});
assert.equal(missed.missed, 1, 'a crate that leaves the conveyor is counted as missed');
assert.equal(missed.index, 1);

const hazardState = defaultState();
hazardState.day = 7;
const hazard = startHarborBaitShopShift(hazardState);
hazard.cart.x = BAIT_SHOP_HAZARD.minX - 1;
hazard.cart.y = (BAIT_SHOP_HAZARD.minY + BAIT_SHOP_HAZARD.maxY) / 2;
hazard.cart.vx = 34;
stepHarborBaitShopShift(hazardState, hazard, 0.05, { moveX: 1 });
assert.equal(hazard.collisions, 1, 'wet-floor contact is recorded once per entry');
const hazardCount = hazard.collisions;
stepHarborBaitShopShift(hazardState, hazard, 0.05, { moveX: 1 });
assert.equal(hazard.collisions, hazardCount, 'remaining in the spill does not farm collision penalties');

const successState = defaultState();
successState.day = 8;
successState.money = 0;
successState.fishing = { bait: 0 };
const success = startHarborBaitShopShift(successState, { random: () => 0.5 });
deliverAll(successState, success);
assert.equal(successState.harborJobs.baitShop.bestScore, 4);
assert.equal(successState.harborJobs.baitShop.totalRestocked, 4);
assert.equal(successState.harborJobs.baitShop.lastDay, 8);
assert(successState.money > 0);
assert.equal(successState.fishing.bait, 4, 'successful restocking grants an employee bait allowance');
assert.equal(startHarborBaitShopShift(successState).error, 'already-worked');
const rollbackState = defaultState();
rollbackState.day = 10;
rollbackState.harborJobs = { baitShop: { lastDay: 11 } };
assert.equal(startHarborBaitShopShift(rollbackState).error, 'already-worked', 'clock rollback cannot reopen a completed shift');
assert.equal(actHarborBaitShopShift(successState, success, 'grab').type, 'inactive');

const failedState = defaultState();
failedState.day = 9;
const failed = startHarborBaitShopShift(failedState, { random: () => 0.5 });
for (let i = 0; i < 4; i += 1) {
  failed.crate.x = 95;
  stepHarborBaitShopShift(failedState, failed, 0.1, {});
}
assert.equal(failed.finished, true);
assert.equal(failed.success, false);
assert.equal(failedState.money, defaultState().money, 'failed shifts do not pay wages');

const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
const panel = readFileSync(new URL('../src/ui/HarborBaitShopPanel.js', import.meta.url), 'utf8');
const packageJson = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
assert.match(main, /beginHarborBaitShopJob/);
assert.match(main, /showHarborBaitShopResultPanel/);
assert.match(main, /harborBaitShopResultOpen/);
assert.match(main, /updateHarborBaitShop\(dt\)/);
assert.match(main, /!!harborBaitShopSession/);
assert.match(main, /Work restock shift \(Shift\+E\)/);
assert.match(panel, /pointerdown/);
assert.match(panel, /PICK UP CRATE/);
assert.match(panel, /PLACE ON SHELF/);
assert.match(panel, /aria-label/);
assert.match(panel, /showHarborBaitShopResultPanel/);
assert.match(panel, /RESTOCK SHIFT COMPLETE/);
assert.match(panel, /RESTOCK SHIFT FAILED/);
assert.equal(packageJson.scripts['check:harbor-bait-shop'], 'node tools/check-harbor-bait-shop.mjs');
assert.match(packageJson.scripts.check, /check:harbor-bait-shop/);

console.log('[harbor-bait-shop] cart steering, moving stock, pickup/drop, shelf matching, spill penalties, missed crates, success/failure, daily wages, bait allowance, save migration and keyboard/touch wiring passed');
