import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { defaultState } from '../src/state.js';
import { ensureHarborJobsState } from '../src/runtime/HarborMarketJob.js';
import {
  HARBOR_MAINTENANCE_STATIONS,
  startHarborBoatMaintenanceShift,
  selectHarborBoatMaintenanceTool,
  stepHarborBoatMaintenanceShift,
  harborMaintenanceTarget,
} from '../src/runtime/HarborBoatMaintenance.js';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function moveToStation(state, session, station) {
  for (let i = 0; i < 100; i += 1) {
    const target = harborMaintenanceTarget(session, station);
    const dx = target.x - session.cursor.x;
    const dy = target.y - session.cursor.y;
    stepHarborBoatMaintenanceShift(state, session, 0.1, {
      moveX: Math.abs(dx) > 1.2 ? Math.sign(dx) : 0,
      moveY: Math.abs(dy) > 1.2 ? Math.sign(dy) : 0,
    });
    const next = harborMaintenanceTarget(session, station);
    if (Math.hypot(next.x - session.cursor.x, next.y - session.cursor.y) <= 8) return;
  }
  assert.fail('repair head should reach the moving station target');
}

function repairStation(state, session, station) {
  assert.equal(selectHarborBoatMaintenanceTool(session, station.tool).type, 'selected');
  moveToStation(state, session, station);
  for (let i = 0; i < 100; i += 1) {
    const target = harborMaintenanceTarget(session, station);
    const dx = target.x - session.cursor.x;
    const dy = target.y - session.cursor.y;
    const pressureDelta = clamp((station.targetPressure - session.pressure) / 4.8, -1, 1);
    const outcome = stepHarborBoatMaintenanceShift(state, session, 0.1, {
      moveX: Math.abs(dx) > 1.4 ? Math.sign(dx) : 0,
      moveY: Math.abs(dy) > 1.4 ? Math.sign(dy) : 0,
      pressureDelta,
      work: true,
    });
    if (outcome.type === 'finished' || station.complete) return outcome;
  }
  assert.fail('correct tool, alignment and pressure should finish the repair');
}

const state = defaultState();
state.day = 12;
state.money = 0;
state.harborJobs = {
  market: { shifts: 2, totalEarnings: 70 },
  baitShop: { shifts: 4, totalRestocked: 9 },
};
const migrated = ensureHarborJobsState(state);
assert.equal(migrated.market.shifts, 2, 'market career record survives maintenance migration');
assert.equal(migrated.baitShop.shifts, 4, 'bait-shop career record survives maintenance migration');
assert.equal(migrated.boatMaintenance.shifts, 0);
assert.equal(migrated.boatMaintenance.totalRepairs, 0);

const session = startHarborBoatMaintenanceShift(state);
assert.equal(session.error, undefined);
assert.equal(session.stations.length, 3);
assert.equal(session.timeLeft, 72);
assert.equal(new Set(session.stations.map(item => item.tool)).size, 3,
  'each station requires a distinct repair tool');
assert.equal(startHarborBoatMaintenanceShift(state).error, undefined,
  'starting does not consume the daily attempt before a result is recorded');

const invalid = startHarborBoatMaintenanceShift(defaultState());
const beforeInvalid = {
  timeLeft: invalid.timeLeft,
  cursor: { ...invalid.cursor },
  pressure: invalid.pressure,
  progress: invalid.stations[0].progress,
};
for (const dt of [0, -1, NaN, Infinity, '0.05', true, null]) {
  stepHarborBoatMaintenanceShift(defaultState(), invalid, dt, {
    moveX: 1, moveY: -1, pressureDelta: 1, work: true,
  });
  assert.equal(invalid.timeLeft, beforeInvalid.timeLeft);
  assert.deepEqual(invalid.cursor, beforeInvalid.cursor);
  assert.equal(invalid.pressure, beforeInvalid.pressure);
  assert.equal(invalid.stations[0].progress, beforeInvalid.progress);
}

const wrongState = defaultState();
wrongState.day = 13;
const wrong = startHarborBoatMaintenanceShift(wrongState);
const wrongStation = wrong.stations[0];
moveToStation(wrongState, wrong, wrongStation);
assert.equal(selectHarborBoatMaintenanceTool(wrong, 'wrench').type, 'selected');
stepHarborBoatMaintenanceShift(wrongState, wrong, 0.1, { work: true });
stepHarborBoatMaintenanceShift(wrongState, wrong, 0.1, { work: true });
assert.equal(wrong.mistakes, 1, 'a held wrong tool counts once until the work input is released');
assert.equal(wrongStation.progress, 0, 'the wrong tool cannot repair the panel');
assert.equal(selectHarborBoatMaintenanceTool(wrong, 'wrench').type, 'selected');
assert.equal(wrong.wrongToolActive, true, 'reselecting the held tool must not reset the penalty latch');
stepHarborBoatMaintenanceShift(wrongState, wrong, 0.1, { work: true });
assert.equal(wrong.mistakes, 1, 'repeated selection must not add a penalty');
stepHarborBoatMaintenanceShift(wrongState, wrong, 0.1, { work: false });
assert.equal(wrong.wrongToolActive, false, 'releasing work resets the latch');


const hotState = defaultState();
hotState.day = 14;
hotState.money = 0;
const hot = startHarborBoatMaintenanceShift(hotState);
const hotStation = hot.stations[0];
moveToStation(hotState, hot, hotStation);
selectHarborBoatMaintenanceTool(hot, hotStation.tool);
for (let i = 0; i < 12; i += 1) {
  stepHarborBoatMaintenanceShift(hotState, hot, 0.1, { pressureDelta: 1 });
}
assert.equal(hot.pressure, 95);
let overheated = null;
for (let i = 0; i < 60 && !overheated; i += 1) {
  const target = harborMaintenanceTarget(hot, hotStation);
  const outcome = stepHarborBoatMaintenanceShift(hotState, hot, 0.1, {
    moveX: Math.abs(target.x - hot.cursor.x) > 1.4 ? Math.sign(target.x - hot.cursor.x) : 0,
    moveY: Math.abs(target.y - hot.cursor.y) > 1.4 ? Math.sign(target.y - hot.cursor.y) : 0,
    work: true,
  });
  if (outcome.type === 'finished') overheated = outcome;
}
assert.equal(overheated?.reason, 'overheat', 'excessive pressure must cause a repair failure');
assert.equal(hotState.money, 0, 'failed overheated shifts do not pay wages');
assert.equal(startHarborBoatMaintenanceShift(hotState).error, 'already-worked',
  'an overheated attempt consumes the daily shift without paying wages');

const timeoutState = defaultState();
timeoutState.day = 15;
const timeout = startHarborBoatMaintenanceShift(timeoutState);
timeout.timeLeft = 0.05;
const timedOut = stepHarborBoatMaintenanceShift(timeoutState, timeout, 0.1, {});
assert.equal(timedOut.type, 'finished');
assert.equal(timedOut.reason, 'timeout');
assert.equal(timedOut.payout, 0);

const successState = defaultState();
successState.day = 16;
successState.money = 0;
successState.stats.energy = 80;
const success = startHarborBoatMaintenanceShift(successState);
let finalOutcome = null;
for (const station of success.stations) {
  finalOutcome = repairStation(successState, success, station);
  if (finalOutcome.type === 'finished') break;
}
assert.equal(finalOutcome?.type, 'finished');
assert.equal(finalOutcome.success, true, 'all three correctly repaired stations complete the shift');
assert.equal(finalOutcome.score, 3);
assert(finalOutcome.quality >= 90);
assert(finalOutcome.payout >= 30);
assert(successState.money >= finalOutcome.payout);
assert.equal(successState.harborJobs.boatMaintenance.lastDay, 16);
assert.equal(successState.harborJobs.boatMaintenance.totalRepairs, 3);
assert.equal(successState.harborJobs.boatMaintenance.bestScore, 3);
assert.equal(successState.stats.energy, 72);
assert.equal(startHarborBoatMaintenanceShift(successState).error, 'already-worked',
  'a completed shift cannot be replayed on the same in-game day');
successState.day = 15;
assert.equal(startHarborBoatMaintenanceShift(successState).error, 'already-worked',
  'clock rollback cannot reopen a completed shift');
successState.day = 17;
assert.equal(startHarborBoatMaintenanceShift(successState).error, undefined,
  'the next in-game day restores the employment opportunity');

const saved = JSON.parse(JSON.stringify(successState.harborJobs));
const restored = ensureHarborJobsState({ harborJobs: saved });
assert.equal(restored.boatMaintenance.bestScore, 3);
assert.equal(restored.boatMaintenance.totalRepairs, 3);
assert.equal(restored.market.shifts, 0);
assert.equal(restored.baitShop.shifts, 0);

const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
const panel = readFileSync(new URL('../src/ui/HarborBoatMaintenancePanel.js', import.meta.url), 'utf8');
const packageJson = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const framework = readFileSync(new URL('../docs/MINIGAME_FRAMEWORK.md', import.meta.url), 'utf8');
const uiSource = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
assert.match(main, /beginHarborBoatMaintenanceJob/);
assert.match(main, /updateHarborBoatMaintenance\(dt\)/);
assert.match(main, /Repair shift \(Shift\+R\)/);
assert.match(main, /harborBoatMaintenanceResultOpen/);
assert.match(main, /selectHarborBoatMaintenanceTool/);
assert.match(main, /getHarborBoatMaintenancePanelInput/);
assert.match(main, /onClick:beginHarborBoatMaintenanceJob/);
assert.match(uiSource, /showPrompt\(html, key, actions = null\)/);
assert.match(uiSource, /promptSignature/);
assert.match(uiSource, /signature !== promptSignature/);
assert(uiSource.includes("p.style.pointerEvents = hasActions ? 'auto' : ''"));
assert(main.includes('showPrompt(null);'));
assert.match(uiSource, /action\.onClick\(\)/);
assert.match(panel, /pointerdown/);
assert.match(panel, /HOLD TO REPAIR/);
assert.match(panel, /PRESSURE/);
assert.match(panel, /aria-label/);
assert.match(panel, /BOATWORKS SHIFT COMPLETE/);
assert.match(panel, /BOATWORKS SHIFT FAILED/);
assert.match(packageJson.scripts['check:harbor-boat-maintenance'], /check-harbor-boat-maintenance/);
assert.match(packageJson.scripts.check, /check:harbor-boat-maintenance/);
assert.match(framework, /Boatworks Precision Repair/);
assert.equal(HARBOR_MAINTENANCE_STATIONS.length, 3);

console.log('[harbor-boat-maintenance] tool selection, moving work targets, two-axis repair-head control, pressure band, heat failure, success/failure, scoring, daily wages, rollback lockout, save migration and touch/keyboard wiring passed');
