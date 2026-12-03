import assert from 'node:assert/strict';
import {planHarborFrontage} from '../src/config/harborReferenceFrontage.js';
import {HARBOR_ROUTES,FISHING_HIGHWAY,HARBOR_PEDESTRIAN_LOOPS,HARBOR_SHIFT_Z} from '../src/config/fishingHarborPlan.js';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../src/world/FishingHarborAssets.js',import.meta.url),'utf8');
const reserved=[...source.matchAll(/asset\('([^']+)','[^']+','[^']+',(-?[\d.]+),(-?[\d.]+),([\d.]+),([\d.]+)/g)].map(m=>({id:m[1],x:+m[2],z:+m[3],w:+m[4],d:+m[5]}));
const options={roads:HARBOR_ROUTES,highway:FISHING_HIGHWAY,reserved,pedestrians:HARBOR_PEDESTRIAN_LOOPS,shift:HARBOR_SHIFT_Z};
const lots=planHarborFrontage(options);
assert(lots.length>=180,'dense named street frontages');
assert.equal(new Set(lots.map(l=>l.id)).size,lots.length);
assert.deepEqual(lots,planHarborFrontage(options),'deterministic master plan');
assert(new Set(lots.map(l=>l.district)).size>=9);
for(const a of lots){
 for(const b of lots)if(a!==b)assert(Math.abs(a.x-b.x)>=a.hw+b.hw+4.99||Math.abs(a.z-b.z)>=a.hd+b.hd+4.99,'overlapping lots '+a.id+' '+b.id);
 for(const b of reserved)assert(Math.abs(a.x-b.x)>=a.hw+b.w/2+4.99||Math.abs(a.z-b.z)>=a.hd+b.d/2+4.99,'landmark overlap '+a.id+' '+b.id);
 for(const r of [FISHING_HIGHWAY,...HARBOR_ROUTES])for(let i=1;i<r.points.length;i++){
  const p=r.points[i-1],q=r.points[i],dx=q.x-p.x,dz=q.z-p.z,t=Math.max(0,Math.min(1,((a.x-p.x)*dx+(a.z+HARBOR_SHIFT_Z-p.z)*dz)/(dx*dx+dz*dz||1)));
  assert(Math.hypot(a.x-p.x-dx*t,a.z+HARBOR_SHIFT_Z-p.z-dz*t)>=r.width/2+Math.hypot(a.w,a.d)/2+2.99,'road encroachment '+a.id);
 }
}
console.log('[harbor-reference] '+lots.length+' planned lots; unique IDs, deterministic frontage, landmark and road clearances passed');
