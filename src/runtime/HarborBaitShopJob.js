import { ensureHarborJobsState } from './HarborMarketJob.js';
import { ensureFishingState } from './FishingHarborLife.js';

export const BAIT_SHOP_STOCK = Object.freeze([
  Object.freeze({ id: 'worms', label: 'Sandworms', shelfX: 14, color: '#d99b5b' }),
  Object.freeze({ id: 'shrimp', label: 'Live shrimp', shelfX: 38, color: '#f18b84' }),
  Object.freeze({ id: 'squid', label: 'Squid strips', shelfX: 62, color: '#c2a5f2' }),
  Object.freeze({ id: 'lures', label: 'Artificial lures', shelfX: 86, color: '#70d7c6' }),
]);
export const BAIT_SHOP_SHELF_Y = 14;
export const BAIT_SHOP_HAZARD = Object.freeze({ minX: 44, maxX: 56, minY: 38, maxY: 62 });

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function finishHarborBaitShopShift(state, session) {
  if (!session || session.finished) return { type: 'inactive' };
  const record = ensureHarborJobsState(state).baitShop;
  const quality = clamp(Math.round(
    session.score * 25 - session.mistakes * 8 - session.missed * 10 - session.collisions * 4
  ), 0, 100);
  const success = session.score >= 3;
  const duplicate = record.lastDay === session.day;
  let payout = 0;
  let baitBonus = 0;

  session.finished = true;
  session.success = success;
  session.quality = quality;
  if (!duplicate) {
    record.shifts += 1;
    record.lastScore = session.score;
    record.bestScore = Math.max(record.bestScore, session.score);
    record.lastQuality = quality;
    record.bestQuality = Math.max(record.bestQuality, quality);
    record.lastPayout = 0;
    record.lastDay = session.day;
    record.totalRestocked += session.score;
    if (success) {
      payout = 20 + session.score * 8 + Math.floor(quality / 25);
      baitBonus = session.score;
      record.totalEarnings += payout;
      record.lastPayout = payout;
      state.money = (Number(state.money) || 0) + payout;
      const fishing = ensureFishingState(state);
      fishing.bait = Math.min(999, fishing.bait + baitBonus);
      if (state.stats) {
        state.stats.energy = Math.max(0, (Number(state.stats.energy) || 0) - 6);
        state.stats.hygiene = Math.max(0, (Number(state.stats.hygiene) || 0) - 2);
        state.stats.smarts = Math.min(100, (Number(state.stats.smarts) || 0) + 1);
      }
    }
  }
  return {
    type: 'finished', success, duplicate, score: session.score, quality,
    payout, baitBonus, mistakes: session.mistakes, missed: session.missed,
    collisions: session.collisions,
  };
}

function advanceCrate(state, session) {
  session.index += 1;
  session.carried = false;
  if (session.index >= session.orders.length) return finishHarborBaitShopShift(state, session);
  session.crate = { type: session.orders[session.index], x: 8, y: 84, age: 0 };
  return { type: 'next', index: session.index, score: session.score };
}

export function startHarborBaitShopShift(state, { random = Math.random } = {}) {
  const record = ensureHarborJobsState(state).baitShop;
  const day = Math.max(1, Math.floor(Number(state.day) || 1));
  if (record.lastDay !== null && record.lastDay >= day) return { error: 'already-worked' };
  const orders = BAIT_SHOP_STOCK.map(item => item.id);
  for (let i = orders.length - 1; i > 0; i -= 1) {
    const value = Number(random());
    const roll = Number.isFinite(value) ? clamp(value, 0, 0.999999) : 0;
    const j = Math.floor(roll * (i + 1));
    [orders[i], orders[j]] = [orders[j], orders[i]];
  }
  return {
    day, orders, index: 0, score: 0, mistakes: 0, missed: 0, collisions: 0,
    timeLeft: 72, finished: false, success: false, quality: 0,
    cart: { x: 8, y: 84, vx: 0, vy: 0 },
    crate: { type: orders[0], x: 8, y: 84, age: 0 },
    carried: false, hazardContact: false,
  };
}

export function actHarborBaitShopShift(state, session, action) {
  if (!session || session.finished || !session.crate) return { type: 'inactive' };
  if (action === 'grab') {
    if (session.carried) return { type: 'already-carrying' };
    if (distance(session.cart, session.crate) > 11) return { type: 'too-far' };
    session.carried = true;
    session.crate.x = session.cart.x;
    session.crate.y = session.cart.y;
    return { type: 'picked', crate: session.crate.type };
  }
  if (action !== 'drop') return { type: 'invalid' };
  if (!session.carried) return { type: 'not-carrying' };

  let nearest = BAIT_SHOP_STOCK[0];
  let nearestDistance = Infinity;
  for (const shelf of BAIT_SHOP_STOCK) {
    const currentDistance = distance(session.cart, { x: shelf.shelfX, y: BAIT_SHOP_SHELF_Y });
    if (currentDistance < nearestDistance) {
      nearest = shelf;
      nearestDistance = currentDistance;
    }
  }
  if (nearestDistance > 11) return { type: 'align-shelf', shelf: nearest.id };

  const expected = session.orders[session.index];
  const correct = nearest.id === expected && session.crate.type === expected;
  if (correct) session.score += 1;
  else session.mistakes += 1;
  const result = advanceCrate(state, session);
  if (result.type === 'finished') return result;
  return { type: 'placed', correct, score: session.score, mistakes: session.mistakes, nextIndex: session.index };
}

export function stepHarborBaitShopShift(state, session, dt, input = {}) {
  if (!session || session.finished) return { type: 'inactive' };
  const rawStep = typeof dt === 'number' && Number.isFinite(dt) ? dt : 0;
  const step = clamp(rawStep, 0, 0.1);
  if (step > 0) session.timeLeft = Math.max(0, session.timeLeft - step);

  const moveX = clamp(Number.isFinite(Number(input.moveX)) ? Number(input.moveX) : 0, -1, 1);
  const moveY = clamp(Number.isFinite(Number(input.moveY)) ? Number(input.moveY) : 0, -1, 1);
  const cart = session.cart;
  const inWetFloor = cart.x >= BAIT_SHOP_HAZARD.minX && cart.x <= BAIT_SHOP_HAZARD.maxX
    && cart.y >= BAIT_SHOP_HAZARD.minY && cart.y <= BAIT_SHOP_HAZARD.maxY;
  const speedScale = inWetFloor ? 0.58 : 1;
  const desiredVx = moveX * 34 * speedScale;
  const desiredVy = moveY * 34 * speedScale;
  const response = Math.min(1, step * 10);
  cart.vx += (desiredVx - cart.vx) * response;
  cart.vy += (desiredVy - cart.vy) * response;
  const nextX = clamp(cart.x + cart.vx * step, 4, 96);
  const nextY = clamp(cart.y + cart.vy * step, 8, 92);
  const nextInWetFloor = nextX >= BAIT_SHOP_HAZARD.minX && nextX <= BAIT_SHOP_HAZARD.maxX
    && nextY >= BAIT_SHOP_HAZARD.minY && nextY <= BAIT_SHOP_HAZARD.maxY;
  if (nextInWetFloor && !session.hazardContact) session.collisions += 1;
  session.hazardContact = nextInWetFloor;
  cart.x = nextX;
  cart.y = nextY;
  if (nextX === 4 || nextX === 96) cart.vx = 0;
  if (nextY === 8 || nextY === 92) cart.vy = 0;

  if (!session.carried && session.crate && step > 0) {
    session.crate.age += step;
    session.crate.x += 14 * step;
    if (session.crate.x >= 96) {
      session.missed += 1;
      const result = advanceCrate(state, session);
      if (result.type === 'finished') return result;
      return { type: 'missed', missed: session.missed, index: session.index };
    }
  }
  if (session.timeLeft <= 0) return finishHarborBaitShopShift(state, session);
  return {
    type: 'running', timeLeft: session.timeLeft, index: session.index,
    score: session.score, cart: { x: cart.x, y: cart.y },
    crate: session.crate ? { x: session.crate.x, y: session.crate.y, type: session.crate.type } : null,
  };
}
