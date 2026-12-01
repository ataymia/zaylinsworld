import assert from 'node:assert/strict';
import {defaultState} from '../src/state.js';
import {boardHarborBoat,dockHarborBoat,HARBOR_BOAT_DOCK} from '../src/runtime/HarborBoatLife.js';
import {MARINE_CERTIFICATE_ID} from '../src/runtime/MarineAcademyLife.js';
import {BUOY_RACE_CHECKPOINTS,BUOY_RACE_TIME_LIMIT,validBuoyRaceCourse,
 beginBuoyRace,tickBuoyRace,abortBuoyRace,normalizeHarborRaceRecord}
 from '../src/runtime/HarborBuoyRace.js';
import {readFileSync,existsSync} from 'node:fs';
assert(validBuoyRaceCourse(),'all checkpoints must be clear of piers and inside navigable water');
assert.equal(BUOY_RACE_CHECKPOINTS.length,6);
const state=defaultState(),money=state.money;
assert.equal(beginBuoyRace(state).error,'not-aboard');
assert(boardHarborBoat(state).ok);
const rentalMoney=state.money;
const s=beginBuoyRace(state);assert(!s.error);
assert.equal(tickBuoyRace(state,s,.05,HARBOR_BOAT_DOCK).type,'running');
for(const dt of [0,-.05,NaN,Infinity,undefined,null,true,false,'0.05',[],[.05],{},Symbol('frame')]){
 const before=s.seconds;
 assert.equal(tickBuoyRace(state,s,dt,BUOY_RACE_CHECKPOINTS[0]).type,'running');
 assert.equal(s.index,0);assert.equal(s.seconds,before);
}
for(const invalid of [{x:NaN,z:-2920},{x:800},{x:Infinity,z:-2920},{x:'800',z:-2920}]){
 assert.equal(tickBuoyRace(state,s,.05,invalid).type,'running');
 assert.equal(s.index,0,'invalid coordinates must not advance the race');
}
for(let i=0;i<BUOY_RACE_CHECKPOINTS.length;i++){
 const result=tickBuoyRace(state,s,.05,BUOY_RACE_CHECKPOINTS[i]);
 if(i<BUOY_RACE_CHECKPOINTS.length-1){
  assert.equal(result.type,'checkpoint');assert.equal(result.number,i+1);
 }else{
  assert.equal(result.type,'finished');assert(result.payout>0);
  assert.equal(state.money,rentalMoney+result.payout);
 }
}
assert.equal(state.harborRace.completions,1);
assert.equal(state.harborRace.attempts,1);
assert(state.harborRace.bestSeconds>0);
assert.equal(tickBuoyRace(state,s,1).type,'inactive');
const earned=state.money;
const repeat=beginBuoyRace(state);assert(!repeat.error);
for(const mark of BUOY_RACE_CHECKPOINTS){
 const result=tickBuoyRace(state,repeat,.05,mark);
 if(result.type==='finished')assert.equal(result.payout,0,'only pay once each in-game day');
}
assert.equal(state.money,earned);
state.day++;
assert.equal(beginBuoyRace(state).error,'service-required');
assert(dockHarborBoat(state).ok);assert(boardHarborBoat(state).ok);
const nextDay=beginBuoyRace(state);assert(!nextDay.error);
for(const mark of BUOY_RACE_CHECKPOINTS){
 const outcome=tickBuoyRace(state,nextDay,.05,mark);
 if(outcome.type==='finished')assert(outcome.payout>0);
}
const rollbackMoney=state.money, paidDay=state.harborRace.lastPaidDay;
state.boating.owned=true; // Owned boats remain eligible across day changes.
state.day--;
const rollback=beginBuoyRace(state);
for(const mark of BUOY_RACE_CHECKPOINTS){
 const result=tickBuoyRace(state,rollback,.05,mark);
 if(result.type==='finished')assert.equal(result.payout,0);
}
assert.equal(state.money,rollbackMoney);
assert.equal(state.harborRace.lastPaidDay,paidDay);
state.day=paidDay+1;
const resumed=beginBuoyRace(state);
for(const mark of BUOY_RACE_CHECKPOINTS){
 const result=tickBuoyRace(state,resumed,.05,mark);
 if(result.type==='finished')assert(result.payout>0);
}
const certified=defaultState();
certified.education.certificates.push(MARINE_CERTIFICATE_ID);
assert(boardHarborBoat(certified).ok);
const course=beginBuoyRace(certified);
let academyBonus;
for(const mark of BUOY_RACE_CHECKPOINTS){
 const result=tickBuoyRace(certified,course,.05,mark);
 if(result.type==='finished')academyBonus=result.payout;
}
assert(academyBonus>0);
const untrained=defaultState();boardHarborBoat(untrained);
const practice=beginBuoyRace(untrained);
let standardPrize;
for(const mark of BUOY_RACE_CHECKPOINTS){
 const result=tickBuoyRace(untrained,practice,.05,mark);
 if(result.type==='finished')standardPrize=result.payout;
}
assert.equal(academyBonus-standardPrize,25,'certificate should reward navigation study');
const timeTrial=beginBuoyRace(certified);timeTrial.seconds=BUOY_RACE_TIME_LIMIT-.02;
const timeout=tickBuoyRace(certified,timeTrial,.05,{x:0,z:0});
assert.equal(timeout.type,'timeout');assert.equal(timeout.payout,0);
assert.equal(certified.harborRace.attempts,2);
const exact=beginBuoyRace(certified);
exact.index=BUOY_RACE_CHECKPOINTS.length-1;
exact.seconds=BUOY_RACE_TIME_LIMIT-.05;
const beforeDeadlineMoney=certified.money;
assert.equal(tickBuoyRace(certified,exact,.05,BUOY_RACE_CHECKPOINTS.at(-1)).type,'timeout');
assert.equal(certified.money,beforeDeadlineMoney,'finish at deadline must not pay');
const cancelled=beginBuoyRace(certified);
assert.equal(abortBuoyRace(cancelled).type,'aborted');
assert.equal(abortBuoyRace(cancelled).type,'inactive');
const damaged=defaultState();boardHarborBoat(damaged);
damaged.boating.hull=10;
assert.equal(beginBuoyRace(damaged).error,'service-required');
damaged.boating.hull=100;damaged.boating.z=-3200;
assert.equal(beginBuoyRace(damaged).error,'start-at-marina');
const migrated=normalizeHarborRaceRecord({attempts:-10,completions:9,bestSeconds:-5,lastPaidDay:-1});
assert.equal(migrated.attempts,0);assert.equal(migrated.completions,0);
assert.equal(normalizeHarborRaceRecord({attempts:2,completions:8,bestSeconds:.01}).bestSeconds,.1);
assert.equal(normalizeHarborRaceRecord({attempts:2,completions:8}).completions,2);
const instant=defaultState();boardHarborBoat(instant);
const instantRace=beginBuoyRace(instant);
for(const mark of BUOY_RACE_CHECKPOINTS)tickBuoyRace(instant,instantRace,.001,mark);
assert.equal(instant.harborRace.bestSeconds,.1);
assert.equal(normalizeHarborRaceRecord(instant.harborRace).bestSeconds,.1);assert.equal(migrated.bestSeconds,null);assert.equal(migrated.lastPaidDay,null);
assert.equal(normalizeHarborRaceRecord(JSON.parse(JSON.stringify(state.harborRace))).completions,5);
const main=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
assert.match(main,/createHarborBuoyCourse\(scene\)/);
assert.match(main,/beginBuoyRace\(state\)/);
assert.match(main,/tickBuoyRace\(state,buoyRaceSession,dt\)/);
assert.match(main,/controls\.consumePress\('b'\)/);
assert.match(main,/abortBuoyRace\(buoyRaceSession\)/);
assert(existsSync(new URL('../public/assets/models/generated/fishing-harbor/modular_prop/prop_harbor_buoy_a_v01.glb',import.meta.url)));
console.log('[buoy-race] authentic assets, water-safe course, timed six-marker navigation, payout once/day, certificate bonus, persistence, cancel and softlock checks passed');

const invalidService=defaultState();boardHarborBoat(invalidService);
for(const field of ['fuel','hull']){
 const original=invalidService.boating[field];
 for(const value of [NaN,Infinity,undefined,'100']){
  invalidService.boating[field]=value;
  assert.equal(beginBuoyRace(invalidService).error,'service-required');
 }
 invalidService.boating[field]=original;
}
assert(!beginBuoyRace(invalidService).error);

// Corrupt transient sessions must terminate without rewards or record changes.
for(const patch of [{index:-1},{index:6},{index:0.5},{seconds:NaN},{seconds:Infinity},{seconds:-1}]){
 const broken=beginBuoyRace(state);Object.assign(broken,patch);
 const before=JSON.stringify(state.harborRace), cash=state.money;
 assert.equal(tickBuoyRace(state,broken,.05,BUOY_RACE_CHECKPOINTS[0]).type,'invalid');
 assert.equal(tickBuoyRace(state,broken,.05).type,'inactive');
 assert.equal(JSON.stringify(state.harborRace),before);assert.equal(state.money,cash);
}

// Expiration immediately before the final marker must not award a prize.
const expiring=defaultState();assert(boardHarborBoat(expiring).ok);
const expiredRace=beginBuoyRace(expiring);assert(!expiredRace.error);
for(const mark of BUOY_RACE_CHECKPOINTS.slice(0,-1))tickBuoyRace(expiring,expiredRace,.05,mark);
const beforeExpiry=JSON.stringify(expiring.harborRace), expiryCash=expiring.money;
expiring.day++;
assert.equal(tickBuoyRace(expiring,expiredRace,.05,BUOY_RACE_CHECKPOINTS.at(-1)).type,'aborted');
assert.equal(tickBuoyRace(expiring,expiredRace,.05).type,'inactive');
assert.equal(expiring.money,expiryCash);
assert.equal(JSON.stringify(expiring.harborRace),beforeExpiry);
assert.equal(beginBuoyRace(expiring).error,'service-required');
assert(dockHarborBoat(expiring).ok);assert(boardHarborBoat(expiring).ok);
assert(!beginBuoyRace(expiring).error);
