import assert from 'node:assert/strict';
import {WORLD_ROADS,REGIONAL_ROADS,WORLD_PARCELS,FAST_TRAVEL_NODES,ACTIVITY_RESERVES,WORLD_SURFACE_BOUNDS,surfaceValid,clampSurface,roadClear,activateNode,travelDestination,aqualumeEligible,townAt} from '../src/config/WorldSurfacePlan.js';
import {RoadNetwork} from '../src/world/RoadNetwork.js';
import {RoadGraph} from '../src/world/RoadGraph.js';
const roads=WORLD_ROADS.filter(r=>!r.footOnly),network=new RoadNetwork(roads),graph=new RoadGraph(network);
assert.equal(graph.components().length,1,'every drivable road must connect');
assert.equal(FAST_TRAVEL_NODES.length,8);assert.equal(REGIONAL_ROADS.length,15);assert.equal(REGIONAL_ROADS.filter(r=>r.from==='tech-city'||r.to==='tech-city').length,7);
assert(!WORLD_ROADS.some(r=>r.id.includes('aqualume')||r.from==='aqualume'||r.to==='aqualume'));assert.equal(townAt({x:3000,z:-7800}),null);assert(!aqualumeEligible({fishing:{discoveredSpecies:['bluegill']}}));assert(aqualumeEligible({fishing:{discoveredSpecies:['golden-gillyfish']}}));assert.equal(travelDestination({world:{fastTravelUnlocked:['aqualume']}},'aqualume'),null);
let pairCount=0,sampleCount=0;
for(const a of FAST_TRAVEL_NODES)for(const b of FAST_TRAVEL_NODES)if(a!==b){assert(graph.route(a,b,{allowService:true}),a.id+' -> '+b.id);pairCount++;}
for(const r of REGIONAL_ROADS){
 const id=r.id==='r-st-fh'?'starter-harbor-highway':r.id;
 graph.setClosure(id,true);
 for(const a of FAST_TRAVEL_NODES)assert(graph.route(FAST_TRAVEL_NODES[0],a,{allowService:true}),'alternate path missing: '+id+' '+a.id);
 graph.setClosure(id,false);
}
for(const r of roads)for(let i=1;i<r.points.length;i++){
 const a=r.points[i-1],b=r.points[i],steps=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/15);
 for(let j=0;j<=steps;j++){const t=j/Math.max(1,steps),p={x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t};assert(surfaceValid(p),'road outside surface '+r.id);sampleCount++;}
}
for(const p of WORLD_PARCELS.filter(p=>!p.existing))assert(roadClear(p,Math.hypot(p.w,p.d)/2+8),'new parcel intersects road '+p.id);
for(const r of ACTIVITY_RESERVES)for(let x=r.x-r.w/2;x<=r.x+r.w/2;x+=10)for(let z=r.z-r.d/2;z<=r.z+r.d/2;z+=10)assert(roadClear({x,z},0),'activity reserve intersects road '+r.id);
const state={world:{}};
for(const n of FAST_TRAVEL_NODES){assert(surfaceValid(n)&&roadClear(n,3.5));assert.equal(travelDestination(state,n.id),null);assert(activateNode(state,n));assert.equal(travelDestination(state,n.id),n);}
assert.deepEqual(clampSurface({x:250,z:-1350},{x:249,z:-1350}),{x:250,z:-1350});
assert.deepEqual(clampSurface({x:WORLD_SURFACE_BOUNDS.maxX+20,z:-5200},{x:WORLD_SURFACE_BOUNDS.maxX-5,z:-5200}),{x:WORLD_SURFACE_BOUNDS.maxX-2,z:-5200});
const previous={x:400,z:-2775};assert.deepEqual(clampSurface({x:400,z:-2850},previous),previous);
console.log(JSON.stringify({graph:graph.snapshot(),pairCount,sampleCount,links:REGIONAL_ROADS.length,parcels:WORLD_PARCELS.length,travelNodes:FAST_TRAVEL_NODES.length}));
