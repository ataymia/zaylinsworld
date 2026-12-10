import assert from 'node:assert/strict';
import {defaultState} from '../src/state.js';
import {HARBOR_BOAT_DOCK,HARBOR_BOAT_EXIT,HARBOR_WATER_BOUNDS,BOAT_RENT_DREAMBUCKS,
 HARBOR_ALL_BOARDABLE,nearestHarborBoarding,BOAT_BUY_DREAMBUCKS,normalizeBoatState,ensureBoatState,boatWaterPosition,boatObstructed,
 boardHarborBoat,dockHarborBoat,canDockBoat,serviceDockedBoat,stepHarborBoat,requestHarborBoatRescue}
 from '../src/runtime/HarborBoatLife.js';
import {inFishingHarbor,harborSafePoint,HARBOR_MOORED_FLEET,HARBOR_FINGER_DOCKS,onHarborPier} from '../src/config/fishingHarborPlan.js';
import {readFileSync,existsSync} from 'node:fs';
assert(inFishingHarbor(HARBOR_BOAT_DOCK));
assert(!boatObstructed(HARBOR_BOAT_DOCK));
assert.equal(HARBOR_MOORED_FLEET.length,HARBOR_FINGER_DOCKS.length);
for(const vessel of HARBOR_MOORED_FLEET){
 assert(inFishingHarbor(vessel),'moored craft must remain in Harbor');
 assert(!onHarborPier(vessel),'moored hull center must not occupy pedestrian deck');
 assert(boatObstructed(vessel),'visible hull must have navigation collision');
 assert(vessel.z>=HARBOR_WATER_BOUNDS.minZ&&vessel.z<=HARBOR_WATER_BOUNDS.maxZ);
}
assert.deepEqual(harborSafePoint(HARBOR_BOAT_EXIT),HARBOR_BOAT_EXIT);
const state=defaultState(),startCash=state.money;
assert.equal(ensureBoatState(state).fuel,100);
assert(boardHarborBoat(state).ok);
assert.equal(state.money,startCash-BOAT_RENT_DREAMBUCKS);
const startZ=state.boating.z;
assert(stepHarborBoat(state.boating,{f:1},.05).moved);
assert(state.boating.z<startZ);
for(let i=0;i<160;i++)stepHarborBoat(state.boating,{f:1},.05);
assert(state.boating.z<startZ-25);
assert(!dockHarborBoat(state).ok,'boat away from slip must not disembark');
assert.equal(boatWaterPosition({x:9000,z:-8000}).x,HARBOR_WATER_BOUNDS.maxX);
assert.equal(boatWaterPosition({x:9000,z:-8000}).z,HARBOR_WATER_BOUNDS.minZ);
assert(boatObstructed({x:120,z:-2900}));
assert(boatObstructed({x:550,z:-3180}));
Object.assign(state.boating,{x:HARBOR_BOAT_DOCK.x,z:HARBOR_BOAT_DOCK.z,speed:0});
Object.assign(state.boating,{x:HARBOR_BOAT_DOCK.x+30,z:HARBOR_BOAT_DOCK.z-10,yaw:0,speed:1});
assert(canDockBoat(state.boating));assert(dockHarborBoat(state).ok);
assert.deepEqual({x:state.boating.x,z:state.boating.z},HARBOR_BOAT_DOCK);
assert.equal(state.boating.yaw,Math.PI);
assert.equal(state.boating.speed,0);
assert.equal(state.boating.riding,false);
assert.deepEqual(normalizeBoatState(JSON.parse(JSON.stringify(state.boating))),state.boating);
const m=state.money;assert(boardHarborBoat(state).ok);assert.equal(state.money,m);
assert(dockHarborBoat(state).ok);state.day=2;
const m2=state.money;assert(boardHarborBoat(state).ok);
assert.equal(state.money,m2-BOAT_RENT_DREAMBUCKS);assert(dockHarborBoat(state).ok);
state.boating.fuel=20;state.boating.hull=80;
const service=serviceDockedBoat(state);
assert(service.ok&&service.cost>0&&state.boating.fuel===100&&state.boating.hull===100);
state.day=3;
state.boating.fuel=10;state.boating.hull=40;
const expiredCash=state.money;
assert.deepEqual(serviceDockedBoat(state),{ok:true,cost:0});
assert.equal(state.money,expiredCash);
assert(boardHarborBoat(state).ok);
assert.equal(state.money,expiredCash-BOAT_RENT_DREAMBUCKS);
assert.equal(state.boating.fuel,100);
assert.equal(state.boating.hull,100);
const freeService=defaultState();
freeService.boating=normalizeBoatState({owned:true});
delete freeService.money;
assert.deepEqual(serviceDockedBoat(freeService),{ok:true,cost:0});
assert.equal(freeService.money,undefined,'free service must not corrupt a missing legacy balance');
const indebted=defaultState();
indebted.money=-20;
indebted.boating=normalizeBoatState({owned:true});
assert.deepEqual(serviceDockedBoat(indebted),{ok:true,cost:0});
assert.equal(indebted.money,-20);
indebted.boating.fuel=90;
assert.equal(serviceDockedBoat(indebted).reason,'need-service-funds');
assert.equal(indebted.money,-20);
assert.equal(indebted.boating.fuel,90);
const poor=defaultState();poor.money=0;
assert.equal(boardHarborBoat(poor).reason,'need-rental-funds');
assert.equal(poor.boating.riding,false);
const buyer=defaultState();assert(boardHarborBoat(buyer,{purchase:true}).ok);
assert.equal(buyer.money,500-BOAT_BUY_DREAMBUCKS);assert(buyer.boating.owned);
assert(normalizeBoatState(JSON.parse(JSON.stringify(buyer.boating))).riding);
assert(!normalizeBoatState({riding:true}).riding);
// Corrupt/legacy saves that put a moving boat inside a pier must not
// respawn at the marina with stale velocity and drift into another obstacle.
const recoveredPier=normalizeBoatState({owned:true,riding:true,x:550,z:-3180,speed:18});
assert.deepEqual({x:recoveredPier.x,z:recoveredPier.z},HARBOR_BOAT_DOCK);
assert.equal(recoveredPier.speed,0,'invalid saved boat position must cancel momentum');
assert.equal(recoveredPier.riding,true,'recovery must preserve occupied boat');
assert.equal(normalizeBoatState({owned:true,riding:true,x:400,z:-3410,speed:4}).speed,4,
 'valid mid-water saves must preserve speed');
const recoveredBoundary=normalizeBoatState({owned:true,riding:true,x:9000,z:-8000,speed:18});
assert.deepEqual({x:recoveredBoundary.x,z:recoveredBoundary.z},{x:HARBOR_WATER_BOUNDS.maxX,z:HARBOR_WATER_BOUNDS.minZ});
assert.equal(recoveredBoundary.speed,0,'clamped saves must cancel stale momentum');
assert.equal(recoveredBoundary.riding,true);
for(const coords of [{x:undefined,z:-3410},{x:400,z:null},{x:'9000',z:-3410},{x:400,z:NaN}]){
 const recovered=normalizeBoatState({owned:true,riding:true,speed:12,...coords});
 assert.equal(recovered.speed,0,'malformed coordinates must cancel momentum');
 assert.equal(recovered.riding,true);
 assert(Number.isFinite(recovered.x)&&Number.isFinite(recovered.z));
}
// Never strand an owner or renter at sea after damage, exhaustion or an old save.
const stranded=defaultState();
stranded.money=0;
stranded.boating={...normalizeBoatState({owned:true,riding:true,x:400,z:-3410,fuel:0,hull:0})};
assert.equal(dockHarborBoat(stranded).ok,false);
const rescue=requestHarborBoatRescue(stranded);
assert(rescue.ok&&rescue.fee===0);
assert(canDockBoat(stranded.boating));
assert(stranded.boating.fuel>=25&&stranded.boating.hull>=35);
assert(stranded.boating.riding,'rescue must preserve vehicle occupancy until F disembark');
assert(dockHarborBoat(stranded).ok);
// Free emergency assistance must not erase debt or create a legacy balance.
for(const balance of [-20,0,24,undefined]){
 const player=defaultState();
 player.money=balance;
 player.boating=normalizeBoatState({owned:true,riding:true,x:400,z:-3410,fuel:0,hull:0});
 assert.deepEqual(requestHarborBoatRescue(player),{ok:true,fee:0});
 assert.equal(player.money,balance);
 assert(canDockBoat(player.boating));
 assert(player.boating.fuel>=25&&player.boating.hull>=35);
}
// A serviceable boat already inside the dock envelope must finish a free rescue
// at the canonical slip, not report success while retaining offset position/drift.
const nearSlip=defaultState();
const nearSlipCash=nearSlip.money;
nearSlip.boating=normalizeBoatState({owned:true,riding:true,
 x:HARBOR_BOAT_DOCK.x+30,z:HARBOR_BOAT_DOCK.z-10,yaw:.4,speed:1.5,fuel:100,hull:100});
assert(canDockBoat(nearSlip.boating));
assert.deepEqual(requestHarborBoatRescue(nearSlip),{ok:true,fee:0});
assert.deepEqual({x:nearSlip.boating.x,z:nearSlip.boating.z},HARBOR_BOAT_DOCK,
 'safe-zone rescue must canonicalize the mooring position');
assert.equal(nearSlip.boating.yaw,Math.PI,'safe-zone rescue must normalize dock heading');
assert.equal(nearSlip.boating.speed,0,'safe-zone rescue must cancel residual drift');
assert.equal(nearSlip.boating.riding,true,'safe-zone rescue must preserve occupancy until disembark');
assert.equal(nearSlip.money,nearSlipCash,'safe-zone rescue must remain free');
const rescuer=defaultState();
rescuer.boating={...normalizeBoatState({owned:true,riding:true,x:-500,z:-3400})};
const rescueCash=rescuer.money;
assert.equal(requestHarborBoatRescue(rescuer).fee,25);
assert.equal(rescuer.money,rescueCash-25);
assert.equal(requestHarborBoatRescue(rescuer).fee,0,'repeat tow at safe marina must not charge');
assert.equal(rescuer.money,rescueCash-25);
rescuer.boating.fuel=0;
assert.equal(requestHarborBoatRescue(rescuer).fee,25,'disabled boat at marina still receives assistance');
assert.equal(rescuer.boating.fuel,25);
assert.equal(normalizeBoatState({fuel:999,hull:-1}).fuel,100);
const braking=normalizeBoatState({owned:true,riding:true,x:400,z:-3410,speed:.2});
stepHarborBoat(braking,{f:-1},.05);
assert.equal(braking.speed,0,'opposing throttle must stop before reversing');
stepHarborBoat(braking,{f:-1},.05);
assert(braking.speed<0,'held reverse must still engage after stopping');
braking.speed=-.2;
stepHarborBoat(braking,{f:1},.05);
assert.equal(braking.speed,0,'forward throttle must stop reverse momentum first');
stepHarborBoat(braking,{f:1},.05);
assert(braking.speed>0);
// Sustained powered contact must wear the hull at both frame rates.
for(const dt of [.05,.01]){
 const b=normalizeBoatState({owned:true,riding:true,x:99,z:-2900,yaw:Math.PI/2});
 for(let i=0;i<Math.round(1/dt);i++)stepHarborBoat(b,{f:1},dt);
 assert(Math.abs(b.hull-97)<1e-8,'powered contact damage must scale with elapsed time');
 assert(Math.abs(b.fuel-99.982)<1e-8,'blocked powered engine must consume fuel');
 const idleFuel=b.fuel;
 stepHarborBoat(b,{},dt);
 assert.equal(b.fuel,idleFuel,'idle blocked boat must not consume fuel');
 assert(Math.abs(b.hull-97)<1e-8,'idle contact must not damage hull');
 stepHarborBoat(b,{f:-1},dt);
 assert(b.x<99,'reverse must escape pier');
 assert(Math.abs(b.hull-97)<1e-8);
}
// Even sub-centimeter outward motion must stop at the water boundary.
for(const dt of [.05,.01,.001]){
 const b=normalizeBoatState({owned:true,riding:true,x:HARBOR_WATER_BOUNDS.maxX,z:-3400,yaw:Math.PI/2});
 assert.equal(stepHarborBoat(b,{f:1},dt).boundary,true);
 assert.equal(b.speed,0);
 assert.equal(b.x,HARBOR_WATER_BOUNDS.maxX);
 stepHarborBoat(b,{f:-1},dt);
 assert(b.x<HARBOR_WATER_BOUNDS.maxX,'reverse must escape boundary');
}
// Paused ticks must not resolve collisions or damage an occupied boat.
for(const dt of [0,-1,NaN,Infinity,'0.05',true,null]){
 const b=normalizeBoatState({owned:true,riding:true,x:99,z:-2900,speed:8});
 b.x=120; // transient contact with a pier
 const before={...b};
 assert.equal(stepHarborBoat(b,{f:1,s:1},dt).moved,false);
 assert.deepEqual(b,before,'invalid or paused tick must preserve boat state');
}
// A disconnected control source must behave exactly like neutral controls.
for(const input of [null,undefined]){
 const b=normalizeBoatState({owned:true,riding:true,x:400,z:-3410,speed:4});
 const expected={...b};
 stepHarborBoat(expected,{},.05);
 stepHarborBoat(b,input,.05);
 assert.deepEqual(b,expected);
}
// Heading must remain equivalent after long steering sessions and reload.
for(const yaw of [101*Math.PI+.3,-101*Math.PI-.3]){
 const b=normalizeBoatState({owned:true,riding:true,x:400,z:-3410,yaw,speed:4});
 assert(Math.abs(Math.sin(b.yaw)-Math.sin(yaw))<1e-10);
 assert(Math.abs(Math.cos(b.yaw)-Math.cos(yaw))<1e-10);
 assert(b.yaw>=0&&b.yaw<2*Math.PI);
}
// Disabled craft coast without powered steering until serviced or rescued.
for(const condition of [{fuel:0},{hull:0}]){
 const b=normalizeBoatState({owned:true,riding:true,x:400,z:-3410,yaw:Math.PI,speed:4,...condition});
 const yaw=b.yaw;
 stepHarborBoat(b,{f:1,s:1},.05);
 assert.equal(b.yaw,yaw);
 assert(b.speed<4&&b.speed>0);
}
const turning=normalizeBoatState({owned:true,riding:true,x:400,z:-3410,yaw:.01,speed:4});
stepHarborBoat(turning,{f:1,s:1},.05);
assert(turning.yaw>6&&turning.yaw<2*Math.PI);
assert(Math.abs(normalizeBoatState(JSON.parse(JSON.stringify(turning))).yaw-turning.yaw)<1e-10);
const main=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
assert.match(main,/stepHarborBoat\(boat,input,dt\)/);
assert.match(main,/nearestHarborBoarding\(player.group.position\)/);
assert.match(main,/if\(inBoat\) updateHarborBoat\(dt\)/);
assert.match(main,/const savedPosition=inBoat\?/);
assert.match(main,/case 'boats':/);
assert.match(main,/requestHarborBoatRescue\(state\)/,'player must be able to call water rescue from input');
assert(existsSync(new URL('../public/assets/models/generated/fishing-harbor/modular_prop/vehicle_harbor_rental_boat_a_v01.glb',import.meta.url)));
console.log('[harbor-boats] water physics, pier collisions, boat purchase/rent, service, saves and existing authored GLB checks passed');

// Malformed control axes must behave as neutral, not accelerate or throw.
for(const value of [true,false,'1',[],[1],{},Symbol('axis'),NaN,Infinity,null,undefined]){
 const b=normalizeBoatState({owned:true,riding:true,x:400,z:-3410,speed:4});
 const expected={...b};
 stepHarborBoat(expected,{},.05);
 stepHarborBoat(b,{f:value,s:value},.05);
 assert.deepEqual(b,expected);
}

// Null/blank legacy fields must recover defaults rather than strand the player.
for(const value of [null,undefined,'','  ',false,[],{},Symbol('legacy')]){
 const boat=normalizeBoatState({owned:true,riding:true,x:value,z:value,fuel:value,hull:value,yaw:value,speed:value});
 assert.deepEqual({x:boat.x,z:boat.z},HARBOR_BOAT_DOCK);
 assert.equal(boat.fuel,100);assert.equal(boat.hull,100);
 assert.equal(boat.yaw,Math.PI);assert.equal(boat.speed,0);
}
assert.equal(normalizeBoatState({fuel:'25'}).fuel,25);
assert.equal(normalizeBoatState({fuel:0}).fuel,0);

// Exact braking at common frame intervals must not leave residual reverse momentum.
for(const f of [-1,1]){
 const b=normalizeBoatState({owned:true,riding:true,x:400,z:-3410,speed:-f*.6});
 stepHarborBoat(b,{f},.05);
 assert.equal(b.speed,0,'exact braking must reach zero');
 stepHarborBoat(b,{f},.05);
 assert(b.speed*f>0,'next frame must engage requested direction');
}

assert.equal(HARBOR_ALL_BOARDABLE.length,10);
for(const vessel of HARBOR_ALL_BOARDABLE){
 assert.equal(nearestHarborBoarding(vessel.exit)?.id,vessel.id);
 assert.deepEqual(harborSafePoint(vessel.exit),vessel.exit);
 assert(!boatObstructed(vessel,vessel.id),'clear spawn '+vessel.id);
 const state={day:1,money:500};
 assert(boardHarborBoat(state,{boatId:vessel.id}).ok);
 let hits=0;
 for(let i=0;i<100;i++)if(stepHarborBoat(ensureBoatState(state),{f:1,s:0},.05).collision)hits++;
 assert.equal(hits,0,'straight departure '+vessel.id);
 assert(Math.hypot(state.boating.x-vessel.x,state.boating.z-vessel.z)>60);
 assert(requestHarborBoatRescue(state).ok);
 assert(dockHarborBoat(state).ok);
}
console.log('[harbor-boats] ten reachable, clear, drivable berths');
