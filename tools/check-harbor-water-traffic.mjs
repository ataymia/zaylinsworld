import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {HARBOR_WATER_BOUNDS,boatObstructed} from '../src/runtime/HarborBoatLife.js';
import {HARBOR_WATER_TRAFFIC_ROUTES,HARBOR_WATER_TRAFFIC_FLEET,
 createHarborWaterTrafficState,stepHarborWaterTraffic}
 from '../src/runtime/HarborWaterTraffic.js';

assert.equal(HARBOR_WATER_TRAFFIC_FLEET.length,2);
assert.equal(new Set(HARBOR_WATER_TRAFFIC_FLEET.map(v=>v.model)).size,2,
 'Harbor traffic must include distinct authored vessel types');
for(const [routeId,points] of Object.entries(HARBOR_WATER_TRAFFIC_ROUTES)){
 assert(points.length>=7,routeId+' needs a continuous multi-waypoint route');
 for(const p of points){
  assert(p.x>=HARBOR_WATER_BOUNDS.minX&&p.x<=HARBOR_WATER_BOUNDS.maxX);
  assert(p.z>=HARBOR_WATER_BOUNDS.minZ&&p.z<=HARBOR_WATER_BOUNDS.maxZ);
  assert.equal(boatObstructed(p),false,routeId+' waypoint must avoid piers and moorings');
 }
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i];
  for(let step=1;step<40;step++){
   const t=step/40,p={x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t};
   assert.equal(boatObstructed(p),false,routeId+' segment must clear every pier and mooring');
  }
 }
 assert.deepEqual(points[0],points.at(-1),'water routes must close into a continuous loop');
}
const fresh=createHarborWaterTrafficState();
assert.equal(fresh.vessels.length,2);
assert.deepEqual(fresh.vessels.map(v=>v.id),['harbor-patrol-one','harbor-training-launch']);
assert(fresh.vessels.every(v=>v.speed===0&&v.waypointIndex===1));
for(const dt of [0,-1,NaN,Infinity,'0.05',true,null]){
 const state=createHarborWaterTrafficState(),before=JSON.stringify(state);
 assert.deepEqual(stepHarborWaterTraffic(state,dt),{type:'paused',moved:0});
 assert.equal(JSON.stringify(state),before,'paused traffic ticks must be inert');
}
const moving=createHarborWaterTrafficState();
for(let i=0;i<1600;i++)stepHarborWaterTraffic(moving,.05);
assert(moving.vessels.every(v=>v.speed>0&&Number.isFinite(v.x+v.z+v.yaw)));
assert(moving.vessels.every(v=>v.x>=HARBOR_WATER_BOUNDS.minX&&v.x<=HARBOR_WATER_BOUNDS.maxX
 &&v.z>=HARBOR_WATER_BOUNDS.minZ&&v.z<=HARBOR_WATER_BOUNDS.maxZ));
assert(moving.vessels.every(v=>!boatObstructed(v)),'NPC vessels must never enter a pier or mooring');
assert(moving.vessels.every(v=>v.waypointIndex>=0&&v.waypointIndex<HARBOR_WATER_TRAFFIC_ROUTES[v.routeId].length));
const avoided=createHarborWaterTrafficState(),vessel=avoided.vessels[0];
const route=HARBOR_WATER_TRAFFIC_ROUTES[vessel.routeId],target=route[vessel.waypointIndex];
const dx=target.x-vessel.x,dz=target.z-vessel.z,length=Math.hypot(dx,dz);
const playerBoat={x:vessel.x+dx/length*28,z:vessel.z+dz/length*28};
for(let i=0;i<240;i++)stepHarborWaterTraffic(avoided,.05,playerBoat);
assert(Math.hypot(vessel.x-playerBoat.x,vessel.z-playerBoat.z)>=17.9,
 'NPC helmsman must brake before reaching the player boat');
const other=createHarborWaterTrafficState();
other.vessels[1].routeId='east';other.vessels[1].waypointIndex=1;
other.vessels[1].x=other.vessels[0].x+24;other.vessels[1].z=other.vessels[0].z;
other.vessels[1].yaw=other.vessels[0].yaw;
other.vessels[0].speed=8;other.vessels[1].speed=8;
stepHarborWaterTraffic(other,.05);
assert(other.vessels.every(v=>v.speed<8),'both helmsmen must brake when another vessel is within the safety envelope');
assert(Math.hypot(other.vessels[0].x-other.vessels[1].x,other.vessels[0].z-other.vessels[1].z)>=17.9,
 'NPC helmsmen must maintain separation from one another');
const world=readFileSync(new URL('../src/world/HarborWaterTraffic.js',import.meta.url),'utf8');
const main=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
for(const path of [
 '../public/assets/models/generated/fishing-harbor/modular_prop/vehicle_harbor_patrol_boat_a_v01.glb',
 '../public/assets/models/generated/fishing-harbor/modular_prop/prop_school_pier_training_boat_a_v01.glb',
])assert(existsSync(new URL(path,import.meta.url)),'authentic Harbor boat GLB must exist: '+path);
assert.match(world,/vehicle_harbor_patrol_boat_a_v01\.glb/);
assert.match(world,/prop_school_pier_training_boat_a_v01\.glb/);
assert.match(world,/fallbackBoat/,'traffic must remain visible while GLBs load or fail');
assert.match(main,/createHarborWaterTraffic\(scene\)/);
assert.match(main,/harborWaterTraffic\?\.hydrate\(renderer\)/);
assert.match(main,/harborWaterTraffic\?\.update\?\.\(dt,inBoat\?state\.boating:null/);
console.log('[harbor-water-traffic] two authentic NPC vessel types, closed collision-safe water routes, player/NPC separation, paused-step safety and main-loop GLB wiring passed');
