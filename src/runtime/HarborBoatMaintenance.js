import { ensureHarborJobsState } from './HarborMarketJob.js';

export const HARBOR_MAINTENANCE_TOOLS = Object.freeze([
  Object.freeze({ id: 'sander', label: 'Deck sander', key: '1' }),
  Object.freeze({ id: 'wrench', label: 'Torque wrench', key: '2' }),
  Object.freeze({ id: 'sealant', label: 'Marine sealant', key: '3' }),
]);
export const HARBOR_MAINTENANCE_STATIONS = Object.freeze([
  Object.freeze({ id: 'corrosion', label: 'Corrosion plate', tool: 'sander', x: 20, y: 28, targetPressure: 62, minPressure: 50, maxPressure: 74, phase: 0 }),
  Object.freeze({ id: 'fastener', label: 'Loose fastener', tool: 'wrench', x: 50, y: 70, targetPressure: 48, minPressure: 36, maxPressure: 60, phase: 2.1 }),
  Object.freeze({ id: 'hull-seam', label: 'Hull seam', tool: 'sealant', x: 80, y: 32, targetPressure: 56, minPressure: 44, maxPressure: 68, phase: 4.2 }),
]);

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const finiteInput = value => typeof value === 'number' && Number.isFinite(value) ? value : 0;

export function getActiveHarborMaintenanceStation(session) {
  return session?.stations?.find(station => !station.complete) || null;
}

export function harborMaintenanceTarget(session, station) {
  if (!session || !station) return null;
  return {
    x: station.x + Math.sin(session.elapsed * 1.15 + station.phase) * 2.5,
    y: station.y + Math.cos(session.elapsed * 0.92 + station.phase) * 1.6,
  };
}

export function startHarborBoatMaintenanceShift(state) {
  const record = ensureHarborJobsState(state).boatMaintenance;
  const day = Math.max(1, Math.floor(Number(state.day) || 1));
  if (record.lastDay !== null && record.lastDay >= day) return { error: 'already-worked' };
  return {
    day,
    elapsed: 0,
    timeLeft: 72,
    cursor: { x: 50, y: 86, vx: 0, vy: 0 },
    pressure: 56,
    selectedTool: 'sander',
    stations: HARBOR_MAINTENANCE_STATIONS.map(station => ({
      ...station, progress: 0, heat: 0, complete: false,
    })),
    score: 0,
    mistakes: 0,
    overheats: 0,
    misalignedSeconds: 0,
    wrongToolActive: false,
    finished: false,
    success: false,
    quality: 0,
  };
}

export function selectHarborBoatMaintenanceTool(session, toolId) {
  if (!session || session.finished) return { type: 'inactive' };
  if (!HARBOR_MAINTENANCE_TOOLS.some(tool => tool.id === toolId)) return { type: 'invalid' };
  if (session.selectedTool !== toolId) {
    session.selectedTool = toolId;
    session.wrongToolActive = false;
  }
  return { type: 'selected', tool: toolId };
}

function finishHarborBoatMaintenanceShift(state, session, reason) {
  if (!session || session.finished) return { type: 'inactive' };
  const record = ensureHarborJobsState(state).boatMaintenance;
  const success = reason === 'complete' && session.score === session.stations.length;
  const quality = clamp(Math.round(session.score * 34 - session.mistakes * 8 - session.overheats * 18
    - session.misalignedSeconds * 0.4), 0, 100);
  const duplicate = record.lastDay !== null && record.lastDay >= session.day;
  const payout = success && !duplicate ? 30 + Math.floor(quality * 0.42) : 0;

  session.finished = true;
  session.success = success;
  session.quality = quality;
  session.reason = reason;

  if (!duplicate) {
    record.shifts += 1;
    record.lastDay = session.day;
    record.lastScore = session.score;
    record.bestScore = Math.max(record.bestScore, session.score);
    record.lastQuality = quality;
    record.bestQuality = Math.max(record.bestQuality, quality);
    record.lastPayout = payout;
    record.totalRepairs += session.score;
    if (payout > 0) {
      record.totalEarnings += payout;
      state.money = (Number(state.money) || 0) + payout;
      if (state.stats) {
        state.stats.energy = Math.max(0, (Number(state.stats.energy) || 0) - 8);
        state.stats.hygiene = Math.max(0, (Number(state.stats.hygiene) || 0) - 4);
        state.stats.smarts = Math.min(100, (Number(state.stats.smarts) || 0) + 2);
      }
    }
  }

  return {
    type: 'finished', success, duplicate, score: session.score, quality, payout,
    mistakes: session.mistakes, overheats: session.overheats,
    reason, timeLeft: session.timeLeft,
  };
}

function maintenanceSnapshot(session, type = 'running') {
  const station = getActiveHarborMaintenanceStation(session);
  return {
    type,
    timeLeft: session.timeLeft,
    score: session.score,
    pressure: session.pressure,
    selectedTool: session.selectedTool,
    cursor: { x: session.cursor.x, y: session.cursor.y },
    station: station ? {
      id: station.id, label: station.label, tool: station.tool,
      progress: station.progress, heat: station.heat,
      target: harborMaintenanceTarget(session, station),
      targetPressure: station.targetPressure,
      minPressure: station.minPressure,
      maxPressure: station.maxPressure,
    } : null,
  };
}

// The repair head must be steered over a moving work target while the player
// selects the correct tool and keeps applied pressure inside that station's band.
export function stepHarborBoatMaintenanceShift(state, session, dt, input = {}) {
  if (!session || session.finished) return { type: 'inactive' };
  const step = typeof dt === 'number' && Number.isFinite(dt) ? clamp(dt, 0, 0.1) : 0;
  if (step === 0) return maintenanceSnapshot(session, 'paused');

  session.elapsed += step;
  session.timeLeft = Math.max(0, session.timeLeft - step);
  if (session.timeLeft <= 0) return finishHarborBoatMaintenanceShift(state, session, 'timeout');

  const controls = input && typeof input === 'object' ? input : {};
  const moveX = clamp(finiteInput(controls.moveX), -1, 1);
  const moveY = clamp(finiteInput(controls.moveY), -1, 1);
  const pressureDelta = clamp(finiteInput(controls.pressureDelta), -1, 1);
  const cursor = session.cursor;
  const response = Math.min(1, step * 14);
  cursor.vx += (moveX * 44 - cursor.vx) * response;
  cursor.vy += (moveY * 44 - cursor.vy) * response;
  cursor.x = clamp(cursor.x + cursor.vx * step, 4, 96);
  cursor.y = clamp(cursor.y + cursor.vy * step, 8, 92);
  if (cursor.x === 4 || cursor.x === 96) cursor.vx = 0;
  if (cursor.y === 8 || cursor.y === 92) cursor.vy = 0;
  session.pressure = clamp(session.pressure + pressureDelta * 48 * step, 10, 95);

  const station = getActiveHarborMaintenanceStation(session);
  if (!station) return finishHarborBoatMaintenanceShift(state, session, 'complete');
  const target = harborMaintenanceTarget(session, station);
  const aligned = Math.hypot(cursor.x - target.x, cursor.y - target.y) <= 10;

  if (controls.work === true && aligned) {
    if (session.selectedTool !== station.tool) {
      if (!session.wrongToolActive) session.mistakes += 1;
      session.wrongToolActive = true;
      station.heat = clamp(station.heat + 8 * step, 0, 100);
    } else {
      session.wrongToolActive = false;
      const pressureError = Math.abs(session.pressure - station.targetPressure);
      if (session.pressure > station.maxPressure) {
        station.heat = clamp(station.heat + (6 + (session.pressure - station.maxPressure) * 1.15) * step, 0, 100);
      } else if (session.pressure < station.minPressure) {
        station.heat = Math.max(0, station.heat - 12 * step);
      } else {
        station.progress = clamp(station.progress + (28 - pressureError * 0.25) * step, 0, 100);
        station.heat = clamp(station.heat + (5 + Math.max(0, session.pressure - 50) * 0.08) * step, 0, 100);
      }
    }
  } else {
    session.wrongToolActive = false;
    if (controls.work === true && !aligned) session.misalignedSeconds += step;
    station.heat = Math.max(0, station.heat - 24 * step);
  }

  if (station.heat >= 100) {
    session.overheats += 1;
    return finishHarborBoatMaintenanceShift(state, session, 'overheat');
  }
  if (station.progress >= 100) {
    station.complete = true;
    session.score += 1;
    session.wrongToolActive = false;
    if (session.score >= session.stations.length) return finishHarborBoatMaintenanceShift(state, session, 'complete');
  }
  return maintenanceSnapshot(session);
}
