import assert from 'node:assert/strict';
import { buildTrafficControl } from '../src/traffic.js';
import { clearWorldObjects } from '../src/worldCollision.js';

clearWorldObjects();
const scene = { add() {} };
const controller = buildTrafficControl(scene);

assert.ok(controller.lightCount > 0, 'Starter Town traffic controller must include signalized intersections');
assert.equal(controller.t, 0, 'controller must start at a deterministic zero clock');
assert.equal(controller.lightStateAt(0, 0, 'NS'), 'green', 'the configured first NS phase must be visible at frame zero');

controller.update(7.5);
assert.equal(controller.lightStateAt(0, 0, 'NS'), 'yellow', 'a valid positive frame step must advance the signal clock');
const validTime = controller.t;

for (const invalidStep of [NaN, Infinity, -Infinity, -1, 0, '1', null, true, undefined]) {
  controller.update(invalidStep);
  assert.equal(controller.t, validTime, `invalid frame step ${String(invalidStep)} must not mutate the signal clock`);
  assert.equal(controller.lightStateAt(0, 0, 'NS'), 'yellow',
    `invalid frame step ${String(invalidStep)} must not change the active light phase`);
}

controller.update(0.25);
assert.equal(controller.t, validTime + 0.25, 'the controller must recover immediately on the next valid positive step');
assert.equal(controller.lightStateAt(0, 0, 'NS'), 'yellow', 'the yellow phase must remain stable during a valid partial step');

controller.update(2.5);
assert.equal(controller.lightStateAt(0, 0, 'NS'), 'red', 'the next axis must receive the right of way after yellow and all-red');
assert.equal(controller.lightStateAt(0, 0, 'EW'), 'green', 'the perpendicular axis must turn green after the transition');

clearWorldObjects();
console.log('[starter-town-traffic-control] finite positive steps advance signal phases; zero, negative, non-finite and non-number steps remain inert; phase recovery passed');
