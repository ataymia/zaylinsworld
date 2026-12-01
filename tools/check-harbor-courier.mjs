import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { defaultState } from '../src/state.js';
import { normalizeBoatState, HARBOR_BOAT_DOCK, boatObstructed, stepHarborBoat } from '../src/runtime/HarborBoatLife.js';
import { ensureHarborJobsState } from '../src/runtime/HarborMarketJob.js';
import {
  HARBOR_COURIER_STOPS,
  startHarborCourierShift,
  getHarborCourierDeliveryStatus,
  tickHarborCourierShift,
  deliverHarborCourierStop,
  cancelHarborCourierShift,
} from '../src/runtime/HarborCourierJob.js';

function readyBoat(state) {
  state.boating = normalizeBoatState({
    owned: true, riding: true, x: HARBOR_BOAT_DOCK.x, z: HARBOR_BOAT_DOCK.z,
    yaw: Math.PI, speed: 0, fuel: 100, hull: 100,
  });
}

const migrated = defaultState();
migrated.harborJobs = {
  market: { shifts: 2, totalEarnings: 70 },
  baitShop: { shifts: 4, totalRestocked: 9 },
  boatMaintenance: { shifts: 1, totalRepairs: 3 },
};
const migratedJobs = ensureHarborJobsState(migrated);
assert.equal(migratedJobs.market.shifts, 2);
assert.equal(migratedJobs.baitShop.shifts, 4);
assert.equal(migratedJobs.boatMaintenance.totalRepairs, 3);
assert.equal(migratedJobs.courier.shifts, 0);
assert.equal(migratedJobs.courier.totalDeliveries, 0);

const noBoat = defaultState();
assert.equal(startHarborCourierShift(noBoat).error, 'not-aboard');
const away = defaultState();
readyBoat(away);
away.boating.x += 100;
assert.equal(startHarborCourierShift(away).error, 'start-at-marina');
const unserviceable = defaultState();
readyBoat(unserviceable);
unserviceable.boating.fuel = 5;
assert.equal(startHarborCourierShift(unserviceable).error, 'service-required');

const rentalState = defaultState();
rentalState.day = 7;
readyBoat(rentalState);
rentalState.boating.owned = false;
rentalState.boating.rentalDay = 6;
assert.equal(startHarborCourierShift(rentalState).error, 'service-required',
  'an occupied expired rental must be renewed before starting paid work');
assert.equal(rentalState.harborJobs.courier.lastDay, null);
rentalState.boating.rentalDay = 7;
assert.equal(startHarborCourierShift(rentalState).error, undefined,
  'a current rental remains eligible');
rentalState.boating.owned = true;
rentalState.boating.rentalDay = 6;
assert.equal(startHarborCourierShift(rentalState).error, undefined,
  'owned boats do not require rental renewal');

for (const action of ['tick', 'deliver']) {
  const crossing = defaultState();
  crossing.day = 7;
  crossing.money = 0;
  readyBoat(crossing);
  crossing.boating.owned = false;
  crossing.boating.rentalDay = 7;
  const run = startHarborCourierShift(crossing);
  crossing.day = 8;
  Object.assign(crossing.boating, { x: HARBOR_COURIER_STOPS[0].x, z: HARBOR_COURIER_STOPS[0].z });
  const result = action === 'tick'
    ? tickHarborCourierShift(crossing, run, crossing.boating, 0.05)
    : deliverHarborCourierStop(crossing, run, crossing.boating);
  assert.equal(result.type, 'finished');
  assert.equal(result.reason, 'service-required');
  assert.equal(result.payout, 0);
  assert.equal(result.score, 0);
  assert.equal(crossing.money, 0);
}

const state = defaultState();
state.day = 7;
state.money = 0;
state.stats.energy = 80;
readyBoat(state);
const cancelled = startHarborCourierShift(state);
assert.equal(cancelHarborCourierShift(cancelled).type, 'cancelled');
assert.equal(state.harborJobs.courier.lastDay, null,
  'cancelling before a result must not consume the daily shift');
const session = startHarborCourierShift(state);
assert.equal(session.error, undefined);
assert.equal(session.timeLeft, 210);
assert.equal(session.index, 0);
assert.equal(session.score, 0);
assert.equal(HARBOR_COURIER_STOPS.length, 3);
assert.deepEqual(HARBOR_COURIER_STOPS.map(stop => stop.markerIndex), [1, 2, 3],
  'courier deliveries must reuse the existing authored buoy course markers');
assert(HARBOR_COURIER_STOPS.every(stop => !boatObstructed(stop)),
  'every delivery relay must remain in clear, navigable water');
assert.equal(new Set(HARBOR_COURIER_STOPS.map(stop => stop.id)).size, 3);

const beforeInvalid = {
  elapsed: session.elapsed,
  timeLeft: session.timeLeft,
  cargoCondition: session.cargoCondition,
  collisions: session.collisions,
};
for (const dt of [0, -1, NaN, Infinity, -Infinity, '0.05', true, null, undefined]) {
  tickHarborCourierShift(state, session, state.boating, dt, { collision: true });
  assert.equal(session.elapsed, beforeInvalid.elapsed);
  assert.equal(session.timeLeft, beforeInvalid.timeLeft);
  assert.equal(session.cargoCondition, beforeInvalid.cargoCondition);
  assert.equal(session.collisions, beforeInvalid.collisions);
}

const roughState = defaultState();
readyBoat(roughState);
const rough = startHarborCourierShift(roughState);
roughState.boating.speed = 18;
const physicalStep = stepHarborBoat(roughState.boating, { f: 0, s: 0 }, 0.05);
tickHarborCourierShift(roughState, rough, roughState.boating, 0.05, physicalStep);
assert(rough.cargoCondition < 100, 'high-speed handling must degrade temperature-sensitive cargo');
assert(rough.roughSeconds > 0, 'high-speed handling time must be tracked for quality grading');

const far = getHarborCourierDeliveryStatus(session, state.boating);
assert.equal(far.ready, false);
assert.equal(far.reason, 'too-far');
assert.equal(deliverHarborCourierStop(state, session, state.boating).type, 'too-far');
state.boating.x = HARBOR_COURIER_STOPS[0].x;
state.boating.z = HARBOR_COURIER_STOPS[0].z;
state.boating.speed = 3;
assert.equal(deliverHarborCourierStop(state, session, state.boating).type, 'slow-down');
state.boating.speed = 0;

// Direct delivery must enforce the same abandonment rule as the frame loop.
const abandonedState = defaultState();
readyBoat(abandonedState);
abandonedState.money = 0;
const abandoned = startHarborCourierShift(abandonedState);
Object.assign(abandonedState.boating, { riding: false, x: HARBOR_COURIER_STOPS[0].x, z: HARBOR_COURIER_STOPS[0].z });
const abandonedResult = deliverHarborCourierStop(abandonedState, abandoned, abandonedState.boating);
assert.equal(abandonedResult.type, 'finished');
assert.equal(abandonedResult.reason, 'left-boat');
assert.equal(abandonedResult.payout, 0);
assert.equal(abandonedState.money, 0);
assert.equal(abandonedState.harborJobs.courier.lastDay, abandoned.day);
assert.equal(deliverHarborCourierStop(abandonedState, abandoned, abandonedState.boating).type, 'inactive');

const damagedState = defaultState();
readyBoat(damagedState);
const damageSession = startHarborCourierShift(damagedState);
damageSession.cargoCondition = 1;
const damageResult = tickHarborCourierShift(damagedState, damageSession, damagedState.boating, 0.05, { collision: true });
assert.equal(damageResult.type, 'finished');
assert.equal(damageResult.reason, 'cargo-damaged');
assert.equal(damageResult.payout, 0);

const timeoutState = defaultState();
timeoutState.day = 8;
readyBoat(timeoutState);
const timeout = startHarborCourierShift(timeoutState);
timeout.timeLeft = 0.01;
const timeoutResult = tickHarborCourierShift(timeoutState, timeout, timeoutState.boating, 0.05);
assert.equal(timeoutResult.type, 'finished');
assert.equal(timeoutResult.reason, 'timeout');
assert.equal(timeoutResult.payout, 0);
assert.equal(timeoutState.harborJobs.courier.lastDay, 8);

for (const reason of ['timeout', 'cargo-damaged']) {
  const lateState = defaultState();
  readyBoat(lateState);
  lateState.money = 0;
  const late = startHarborCourierShift(lateState);
  lateState.boating.x = HARBOR_COURIER_STOPS[0].x;
  lateState.boating.z = HARBOR_COURIER_STOPS[0].z;
  if (reason === 'timeout') late.timeLeft = 0;
  else late.cargoCondition = 10;
  const status = getHarborCourierDeliveryStatus(late, lateState.boating);
  assert.equal(status.ready, false);
  assert.equal(status.reason, reason);
  const result = deliverHarborCourierStop(lateState, late, lateState.boating);
  assert.equal(result.type, 'finished');
  assert.equal(result.reason, reason);
  assert.equal(result.score, 0);
  assert.equal(result.payout, 0);
  assert.equal(lateState.money, 0);
  assert.equal(deliverHarborCourierStop(lateState, late, lateState.boating).type, 'inactive');
}

const successState = defaultState();
successState.day = 9;
successState.money = 0;
successState.stats.energy = 80;
readyBoat(successState);
const success = startHarborCourierShift(successState);
let outcome = null;
for (const stop of HARBOR_COURIER_STOPS) {
  successState.boating.x = stop.x;
  successState.boating.z = stop.z;
  successState.boating.speed = 0;
  outcome = deliverHarborCourierStop(successState, success, successState.boating);
}
assert.equal(outcome.type, 'finished');
assert.equal(outcome.success, true);
assert.equal(outcome.score, 3);
assert(outcome.quality >= 90);
assert(outcome.payout >= 70);
assert.equal(successState.money, outcome.payout);
assert.equal(successState.stats.energy, 74);
assert.equal(successState.harborJobs.courier.lastDay, 9);
assert.equal(successState.harborJobs.courier.totalDeliveries, 3);
assert.equal(startHarborCourierShift(successState).error, 'already-worked');
successState.day = 8;
assert.equal(startHarborCourierShift(successState).error, 'already-worked',
  'clock rollback cannot reopen a completed courier shift');
successState.day = 10;
successState.boating.x = HARBOR_BOAT_DOCK.x;
successState.boating.z = HARBOR_BOAT_DOCK.z;
successState.boating.speed = 0;
assert.equal(startHarborCourierShift(successState).error, undefined);

const savedJobs = JSON.parse(JSON.stringify(successState.harborJobs));
const restored = ensureHarborJobsState({ harborJobs: savedJobs });
assert.equal(restored.courier.bestScore, 3);
assert.equal(restored.courier.totalDeliveries, 3);
assert.equal(restored.boatMaintenance.totalRepairs, 0);

const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
const panel = readFileSync(new URL('../src/ui/HarborCourierPanel.js', import.meta.url), 'utf8');
const packageJson = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const framework = readFileSync(new URL('../docs/MINIGAME_FRAMEWORK.md', import.meta.url), 'utf8');
assert.match(main, /startHarborCourierShift/);
assert.match(main, /updateHarborCourierJob\(dt,result\)/);
assert.match(main, /Courier Run \(C\)/);
assert.match(main, /deliverHarborCourierStop/);
assert.match(main, /harborCourierResultOpen/);
assert.match(main, /Return to the marina before docking/,
  'F must not cancel a courier run while the boat is offshore');
const busyLine = main.match(/const busy = ([^\n]+);/)?.[1] || '';
assert.match(busyLine, /harborCourierResultOpen/);
assert.doesNotMatch(busyLine, /harborCourierSession/,
  'the active courier run must keep the boat simulation and interaction loop running');
assert.match(panel, /DELIVER CARGO \(E\)/);
assert.match(panel, /CARGO CONDITION/);
assert.match(panel, /CANCEL RUN \(X\)/);
assert.match(panel, /COURIER RUN COMPLETE/);
assert.match(packageJson.scripts['check:harbor-courier'], /check-harbor-courier/);
assert.match(packageJson.scripts.check, /check:harbor-courier/);
assert.match(framework, /Harbor Courier Delivery Run/);

console.log('[harbor-courier] three-stop water route, existing buoy markers, boat handling, docking speed gate, cargo condition, collision damage, timeout, cancellation, wages, daily lockout, save migration and keyboard/touch wiring passed');
