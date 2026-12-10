import { ensureHarborJobsState } from './HarborMarketJob.js';
import { canDockBoat } from './HarborBoatLife.js';
import { BUOY_RACE_CHECKPOINTS } from './HarborBuoyRace.js';

export const HARBOR_COURIER_TIME_LIMIT = 210;
export const HARBOR_COURIER_DELIVERY_RADIUS = 42;
export const HARBOR_COURIER_DOCK_SPEED = 1.8;
export const HARBOR_COURIER_STOPS = Object.freeze([
  Object.freeze({ id: 'east-channel', label: 'East Channel Relay', x: BUOY_RACE_CHECKPOINTS[1].x, z: BUOY_RACE_CHECKPOINTS[1].z, radius: HARBOR_COURIER_DELIVERY_RADIUS, markerIndex: 1 }),
  Object.freeze({ id: 'outer-water', label: 'Outer Water Beacon', x: BUOY_RACE_CHECKPOINTS[2].x, z: BUOY_RACE_CHECKPOINTS[2].z, radius: HARBOR_COURIER_DELIVERY_RADIUS, markerIndex: 2 }),
  Object.freeze({ id: 'west-crossing', label: 'West Crossing Drop', x: BUOY_RACE_CHECKPOINTS[3].x, z: BUOY_RACE_CHECKPOINTS[3].z, radius: HARBOR_COURIER_DELIVERY_RADIUS, markerIndex: 3 }),
]);

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const dayNumber = state => Math.max(1, Math.floor(Number(state?.day) || 1));

export function startHarborCourierShift(state) {
  const record = ensureHarborJobsState(state).courier;
  const day = dayNumber(state);
  // The daily lockout is authoritative even when the player is no longer at the marina.
  if (record.lastDay !== null && record.lastDay >= day) return { error: 'already-worked' };
  const boat = state?.boating;
  if (!boat?.riding) return { error: 'not-aboard' };
  if ((boat.boatId&&boat.boatId!=='marina')||!canDockBoat(boat)) return { error: 'start-at-marina' };
  // A saved occupied rental can survive midnight; require renewal before paid work.
  if (!boat.owned && boat.rentalDay !== day) return { error: 'service-required' };
  if (!Number.isFinite(boat.fuel) || !Number.isFinite(boat.hull) || boat.fuel < 18 || boat.hull < 30) {
    return { error: 'service-required' };
  }
  return {
    day,
    elapsed: 0,
    timeLeft: HARBOR_COURIER_TIME_LIMIT,
    index: 0,
    score: 0,
    cargoCondition: 100,
    qualityTotal: 0,
    roughSeconds: 0,
    collisions: 0,
    finished: false,
    success: false,
  };
}

export function getHarborCourierDeliveryStatus(session, boat) {
  if (!session || session.finished) return { ready: false, reason: 'inactive', distance: Infinity, stop: null };
  const stop = HARBOR_COURIER_STOPS[session.index] || null;
  if (session.cargoCondition <= 10 || session.timeLeft <= 0) {
    return { ready: false, reason: session.cargoCondition <= 10 ? 'cargo-damaged' : 'timeout', distance: Infinity, stop };
  }
  if (!stop || !boat?.riding || !Number.isFinite(boat.x) || !Number.isFinite(boat.z)) {
    return { ready: false, reason: 'not-aboard', distance: Infinity, stop };
  }
  const distance = Math.hypot(boat.x - stop.x, boat.z - stop.z);
  const stopped = Number.isFinite(boat.speed) && Math.abs(boat.speed) <= HARBOR_COURIER_DOCK_SPEED;
  if (distance > stop.radius) return { ready: false, reason: 'too-far', distance, stop };
  if (!stopped) return { ready: false, reason: 'slow-down', distance, stop };
  return { ready: true, reason: 'ready', distance, stop };
}

function courierSnapshot(session, boat, type = 'running') {
  const delivery = getHarborCourierDeliveryStatus(session, boat);
  return {
    type,
    index: session.index,
    score: session.score,
    timeLeft: session.timeLeft,
    cargoCondition: session.cargoCondition,
    collisions: session.collisions,
    roughSeconds: session.roughSeconds,
    stop: delivery.stop,
    distance: delivery.distance,
    ready: delivery.ready,
    deliveryReason: delivery.reason,
    speed: Number.isFinite(boat?.speed) ? Math.abs(boat.speed) : 0,
  };
}

function finishHarborCourierShift(state, session, reason) {
  if (!session || session.finished) return { type: 'inactive' };
  const record = ensureHarborJobsState(state).courier;
  const success = reason === 'complete' && session.score === HARBOR_COURIER_STOPS.length
    && session.cargoCondition > 10;
  const averageCondition = session.score > 0 ? session.qualityTotal / session.score : 0;
  const quality = clamp(Math.round(averageCondition - session.roughSeconds * 0.12 - session.collisions * 5), 0, 100);
  const duplicate = record.lastDay !== null && record.lastDay >= session.day;
  const payout = success && !duplicate ? 38 + session.score * 12 + Math.floor(quality * 0.32) : 0;

  session.finished = true;
  session.success = success;
  session.reason = reason;
  session.quality = quality;
  session.payout = payout;

  if (!duplicate) {
    record.shifts += 1;
    record.lastDay = session.day;
    record.lastScore = session.score;
    record.bestScore = Math.max(record.bestScore, session.score);
    record.lastQuality = quality;
    record.bestQuality = Math.max(record.bestQuality, quality);
    record.lastPayout = payout;
    record.totalDeliveries += session.score;
    record.totalCollisions += session.collisions;
    if (payout > 0) {
      record.totalEarnings += payout;
      state.money = (Number(state.money) || 0) + payout;
      if (state.stats) {
        state.stats.energy = Math.max(0, (Number(state.stats.energy) || 0) - 6);
        state.stats.hygiene = Math.max(0, (Number(state.stats.hygiene) || 0) - 3);
        state.stats.smarts = Math.min(100, (Number(state.stats.smarts) || 0) + 1);
      }
    }
  }

  return {
    type: 'finished',
    success,
    duplicate,
    reason,
    score: session.score,
    deliveries: session.score,
    quality,
    payout,
    cargoCondition: session.cargoCondition,
    collisions: session.collisions,
    timeLeft: session.timeLeft,
  };
}

export function tickHarborCourierShift(state, session, boat, dt, boatStep = {}) {
  if (!session || session.finished) return { type: 'inactive' };
  const step = typeof dt === 'number' && Number.isFinite(dt) ? clamp(dt, 0, 0.05) : 0;
  if (step === 0) return courierSnapshot(session, boat, 'paused');
  if (!boat?.riding) return finishHarborCourierShift(state, session, 'left-boat');
  if (!boat.owned && boat.rentalDay !== dayNumber(state)) return finishHarborCourierShift(state, session, 'service-required');

  session.elapsed += step;
  session.timeLeft = Math.max(0, session.timeLeft - step);

  if (boatStep?.collision === true) {
    session.collisions += 1;
    session.cargoCondition = Math.max(0, session.cargoCondition - 20);
  } else if (boatStep?.boundary === true) {
    session.cargoCondition = Math.max(0, session.cargoCondition - 8);
  }

  const speed = Number.isFinite(boat.speed) ? Math.abs(boat.speed) : 0;
  if (speed > 16) {
    session.roughSeconds += step;
    session.cargoCondition = Math.max(0, session.cargoCondition - (speed - 16) * 0.35 * step);
  }

  if (session.cargoCondition <= 10) return finishHarborCourierShift(state, session, 'cargo-damaged');
  if (session.timeLeft <= 0) return finishHarborCourierShift(state, session, 'timeout');
  return courierSnapshot(session, boat);
}

export function deliverHarborCourierStop(state, session, boat) {
  if (!session || session.finished) return { type: 'inactive' };
  if (session.cargoCondition <= 10) return finishHarborCourierShift(state, session, 'cargo-damaged');
  if (session.timeLeft <= 0) return finishHarborCourierShift(state, session, 'timeout');
  if (!boat?.riding) return finishHarborCourierShift(state, session, 'left-boat');
  if (!boat.owned && boat.rentalDay !== dayNumber(state)) return finishHarborCourierShift(state, session, 'service-required');
  const delivery = getHarborCourierDeliveryStatus(session, boat);
  if (!delivery.ready) return { type: delivery.reason, distance: delivery.distance, stop: delivery.stop };
  session.score += 1;
  session.qualityTotal += session.cargoCondition;
  session.index += 1;
  if (session.index >= HARBOR_COURIER_STOPS.length) {
    return finishHarborCourierShift(state, session, 'complete');
  }
  return {
    type: 'delivered',
    score: session.score,
    nextStop: HARBOR_COURIER_STOPS[session.index],
    cargoCondition: session.cargoCondition,
    timeLeft: session.timeLeft,
  };
}

export function cancelHarborCourierShift(session) {
  if (!session || session.finished) return { type: 'inactive' };
  session.finished = true;
  session.success = false;
  session.reason = 'cancelled';
  return { type: 'cancelled' };
}
