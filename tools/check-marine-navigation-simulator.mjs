import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {defaultState} from '../src/state.js';
import {normalizeMarineAcademyState} from '../src/runtime/MarineAcademyLife.js';
import {MARINE_NAVIGATION_GATES,createMarineNavigationSession,beginMarineNavigationRun,
 stepMarineNavigationSimulator,tickMarineNavigationCooldown,recordMarineNavigationResult}
 from '../src/runtime/MarineNavigationSimulator.js';

assert.equal(MARINE_NAVIGATION_GATES.length,4);
assert.equal(new Set(MARINE_NAVIGATION_GATES.map(g=>g.id)).size,4);
const fresh=createMarineNavigationSession();
assert.equal(fresh.phase,'instructions');
assert.equal(fresh.duration,80);
assert.equal(fresh.nextGate,0);
assert.deepEqual(fresh.trail,[{x:0,z:0,time:0}]);
assert.equal(stepMarineNavigationSimulator(fresh,{},.05).type,'instructions');
assert.equal(fresh.elapsed,0,'instructions do not consume course time');
function activate(session){
 assert.equal(beginMarineNavigationRun(session).type,'countdown');
 for(let i=0;i<100&&session.phase==='countdown';i++)
  stepMarineNavigationSimulator(session,{throttle:1,rudder:1},.05);
 assert.equal(session.phase,'active','three-second countdown must launch the run');
 assert.equal(session.speed,0,'countdown input must not move the vessel');
 assert.equal(session.heading,0,'countdown input must not steer the vessel');
}

// Invalid/paused frame steps must not move, steer, score or advance the timer.
for(const dt of [0,-1,NaN,Infinity,'0.05',true,null]){
 const paused=createMarineNavigationSession();
 const before=JSON.stringify(paused);
 assert.equal(stepMarineNavigationSimulator(paused,{throttle:1,rudder:1},dt).type,'paused');
 assert.equal(JSON.stringify(paused),before);
}

// Independent throttle and rudder controls continuously change vessel speed and heading.
const controls=createMarineNavigationSession();activate(controls);
stepMarineNavigationSimulator(controls,{throttle:1,rudder:0},.05);
assert(controls.speed>0);
const heading=controls.heading;
stepMarineNavigationSimulator(controls,{throttle:1,rudder:1},.05);
assert.notEqual(controls.heading,heading);
assert(controls.z>0);

// A deterministic helm pilot can complete the full four-gate slalom using
// continuous throttle and rudder adjustments rather than a one-button prompt.
const pilot=createMarineNavigationSession();activate(pilot);
const wrap=value=>((value+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;
for(let frame=0;frame<1600&&pilot.phase==='active';frame++){
 const gate=MARINE_NAVIGATION_GATES[pilot.nextGate];
 const desired=Math.atan2(gate.x-pilot.x,gate.z-pilot.z);
 const error=wrap(desired-pilot.heading);
 const rudder=Math.max(-1,Math.min(1,error*1.6));
 const throttle=Math.max(-1,Math.min(1,(6-pilot.speed)*.5));
 stepMarineNavigationSimulator(pilot,{throttle,rudder},.05);
}
assert.equal(pilot.phase,'success','controlled steering should clear the complete course');
assert.equal(pilot.passed,4);
assert.equal(pilot.missed,0);
assert(pilot.score>0&&pilot.score<=1000);
assert(pilot.trail.length>1);
assert.equal(pilot.cooldownRemaining,8,'completed runs must enforce the framework replay cooldown');
for(let i=0;i<160;i++)tickMarineNavigationCooldown(pilot,.05);
assert.equal(pilot.cooldownRemaining,0,'replay becomes available after eight seconds');

// A missed gate costs points and advances the course without falsely awarding a clear.
const missed=createMarineNavigationSession();activate(missed);
Object.assign(missed,{x:20,z:25.9,speed:5,score:500,lastSafeX:20,lastSafeZ:25.9});
const missResult=stepMarineNavigationSimulator(missed,{throttle:0,rudder:0},.05);
assert.equal(missResult.type,'gate');
assert.equal(missed.missed,1);
assert.equal(missed.passed,0);
assert.equal(missed.score,360);
assert.equal(missed.nextGate,1);

// Two boundary/reef contacts fail the run and reset the vessel to its last safe point.
const contact=createMarineNavigationSession();activate(contact);
Object.assign(contact,{x:27.9,z:10,heading:Math.PI/2,speed:6,lastSafeX:27.9,lastSafeZ:10});
assert.equal(stepMarineNavigationSimulator(contact,{},.05).type,'tick');
assert.equal(contact.collisions,1);
assert.equal(contact.speed,0);
contact.speed=6;contact.heading=Math.PI/2;
assert.equal(stepMarineNavigationSimulator(contact,{},.05).type,'fail');
assert.equal(contact.collisions,2);
assert.equal(contact.phase,'fail');

// The course also fails cleanly when the training clock expires.
const timed=createMarineNavigationSession();activate(timed);
timed.elapsed=timed.duration-.01;
assert.equal(stepMarineNavigationSimulator(timed,{},.05).type,'fail');
assert.equal(timed.reason,'Training time expired.');

// Simulator records migrate inside the existing Academy save object.
const migrated=normalizeMarineAcademyState({attempts:2,simulatorAttempts:3,
 simulatorBestScore:1200,simulatorRewardDay:4});
assert.equal(migrated.simulatorAttempts,3);
assert.equal(migrated.simulatorBestScore,1000);
assert.equal(migrated.simulatorRewardDay,4);
assert.equal(normalizeMarineAcademyState({}).simulatorRewardDay,null);

// One successful run pays once per game day; practice replays improve records but
// cannot duplicate the reward. Clock rollback cannot reopen a paid day.
const rewardState=defaultState();
rewardState.day=1;
const rewardRun=createMarineNavigationSession();
rewardRun.phase='success';rewardRun.score=900;
const reward=recordMarineNavigationResult(rewardState,rewardRun);
assert.equal(reward.awarded,70);
assert.equal(rewardState.marineAcademy.simulatorAttempts,1);
assert.equal(rewardState.marineAcademy.simulatorBestScore,900);
assert.equal(rewardState.marineAcademy.simulatorRewardDay,1);
assert.equal(rewardState.stats.smarts,Math.min(100,defaultState().stats.smarts+3));
assert.equal(recordMarineNavigationResult(rewardState,rewardRun).type,'duplicate');
const replay=createMarineNavigationSession();
replay.phase='success';replay.score=1000;
assert.equal(recordMarineNavigationResult(rewardState,replay).awarded,0);
assert.equal(rewardState.marineAcademy.simulatorBestScore,1000);
assert.equal(rewardState.marineAcademy.simulatorAttempts,2);
rewardState.day=2;
const nextDay=createMarineNavigationSession();
nextDay.phase='success';nextDay.score=1000;
assert.equal(recordMarineNavigationResult(rewardState,nextDay).awarded,75);
const failed=createMarineNavigationSession();
failed.phase='fail';failed.score=700;
const cash=rewardState.money;
assert.equal(recordMarineNavigationResult(rewardState,failed).awarded,0);
assert.equal(rewardState.money,cash);
rewardState.day=1;
const rollback=createMarineNavigationSession();
rollback.phase='success';rollback.score=1000;
assert.equal(recordMarineNavigationResult(rewardState,rollback).awarded,0);

// The activity is reachable from the Academy hub and remains touch/keyboard playable.
const main=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
const academyPanel=readFileSync(new URL('../src/ui/MarineAcademyPanel.js',import.meta.url),'utf8');
const simulatorPanel=readFileSync(new URL('../src/ui/MarineNavigationSimulatorPanel.js',import.meta.url),'utf8');
const framework=readFileSync(new URL('../docs/MINIGAME_FRAMEWORK.md',import.meta.url),'utf8');
const pkg=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8'));
assert.match(main,/beginMarineNavigationSimulator\(\)/);
assert.match(main,/updateMarineNavigationSimulator\(dt\)/);
assert.match(main,/!!marineNavigationSession/);
assert.match(main,/controls\.consumePress\('n'\)/);
assert.match(main,/showMarineAcademyHubPanel\(/);
assert.match(main,/nearNow\|\|harborInteractionAt/);
assert.match(main,/start:\(\)=>beginMarineNavigationRun/);
assert.match(main,/tickMarineNavigationCooldown/);
assert.match(main,/clearMarineNavigationSimulatorInput/);
assert.match(academyPanel,/Advanced Helm Simulator/);
assert.match(academyPanel,/certified/);
assert.match(academyPanel,/Maritime Academy options/);
assert.match(simulatorPanel,/input\.type='range'/);
assert.match(simulatorPanel,/window\.addEventListener\('keydown',keyDown,true\)/);
assert.match(simulatorPanel,/panel\.onkeydown=/);
assert.match(simulatorPanel,/canvas/);
assert.match(simulatorPanel,/Replay in /);
assert.match(simulatorPanel,/tone\(880\)/);
assert.match(framework,/Maritime Navigation Simulator/);
assert.match(framework,/Asset plan/);
assert.match(framework,/Animation plan/);
assert.match(framework,/Interaction plan/);
assert.match(framework,/Fallback plan/);
assert.match(framework,/Perf plan/);
assert.equal(pkg.scripts['check:marine-navigation-simulator'],'node tools/check-marine-navigation-simulator.mjs');
assert(pkg.scripts.check.includes('npm run check:marine-navigation-simulator'));
console.log('[marine-navigation-simulator] instructions, countdown, continuous helm physics, four-gate slalom, risk, scoring, failure, audiovisual feedback, save-safe daily reward, eight-second replay cooldown, touch/keyboard UI and Academy wiring passed');
