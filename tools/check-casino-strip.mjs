import assert from 'node:assert/strict';
import {ROADS,SITES,HERO_SITES,PARKS,validatePlan,walkable,onRoad,door,sidewalkSegments,TRAFFIC_ROUTES} from '../src/config/casinoStripPlan.js';
import * as L from '../src/runtime/CasinoStripLife.js';
import {CASINO_KEYS,RESERVED_GAME_KEYS,pedestrianPlan,pedestrianPose,trafficPlan,trafficPose} from '../src/config/casinoStripPopulation.js';
import {readFileSync} from 'node:fs';
assert.equal(CASINO_KEYS.n,'map');assert.equal(CASINO_KEYS.v,'camera');
assert.equal(RESERVED_GAME_KEYS.m,'monster mode');assert.equal(RESERVED_GAME_KEYS.c,'wardrobe');
for(const key of Object.keys(RESERVED_GAME_KEYS))assert(!Object.hasOwn(CASINO_KEYS,key),'reassigned '+key);
assert(!Object.values(CASINO_KEYS).some(a=>['lighting','rotate','destinations'].includes(a)));
const visitors=pedestrianPlan(),vehicles=trafficPlan();
assert(visitors.length>=900);assert(vehicles.length>=500);
assert.equal(new Set(visitors.map(n=>n.id)).size,visitors.length);
assert.equal(new Set(vehicles.map(n=>n.id)).size,vehicles.length);
for(const n of visitors){const p=pedestrianPose(n);assert(walkable(p.x,p.z,.4)&&!onRoad(p.x,p.z,.3),'pedestrian placement '+n.id);}
for(const n of vehicles){const p=trafficPose(n);assert(onRoad(p.x,p.z,-.5),'traffic placement '+n.id);}
const strip=vehicles.filter(n=>n.route.id==='strip');assert(strip.length>=300);assert.equal(new Set(strip.map(n=>n.lane)).size,2);
const main=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
assert(main.includes("if (k === 'm')")&&main.includes("toggleMonsterMode()"));
assert(main.includes("if (k === 'n')")&&main.includes("minimap.toggleExpand()"));
const html=readFileSync(new URL('../casino-strip.html',import.meta.url),'utf8');
assert(html.includes('Map (N)')&&!html.includes('N lighting')&&!html.includes('M map')&&!html.includes('C camera'));

assert.equal(ROADS.length,15);assert.equal(HERO_SITES.length,24);assert(SITES.length>=450);assert.deepEqual(validatePlan(),[]);
assert.equal(new Set(SITES.map(s=>s.id)).size,SITES.length);
// The entertainment corridors must remain metropolitan, not low-rise sprawl.
const skyline=SITES.filter(s=>s.skyline);
assert(skyline.length>=120,'missing metropolitan frontage');
assert(skyline.filter(s=>s.h>=38).length>=80,'missing skyline towers');
assert(new Set(skyline.map(s=>s.h)).size>=15,'repetitive skyline heights');
assert(HERO_SITES.find(s=>s.id==='grand-aurora').h>=150);
assert(HERO_SITES.find(s=>s.id==='starlight-hotel').h>=120);
assert(skyline.every(s=>['strip','hotel','arcade','studio'].includes(s.district)),'quiet districts should retain their character');
for(const site of SITES){const d=door(site);assert(walkable(d.x,d.z),'blocked entrance '+site.id);}
for(const p of PARKS){assert(!SITES.some(s=>Math.abs(s.x-p.x)<(s.w+p.w)/2&&Math.abs(s.z-p.z)<(s.d+p.d)/2),'park overlap');}
for(const s of sidewalkSegments())for(let t=0;t<=1;t+=.025){const x=s.a.x+(s.b.x-s.a.x)*t,z=s.a.z+(s.b.z-s.a.z)*t;assert(walkable(x,z,.8)&&!onRoad(x,z,.6),'sidewalk encroachment '+s.id);}
for(const r of TRAFFIC_ROUTES)for(let i=1;i<r.points.length;i++)for(let t=0;t<=1;t+=.05){const a=r.points[i-1],b=r.points[i];assert(onRoad(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t),'traffic off road');}
for(const [id,a] of Object.entries(L.ACTIVITIES)){const p={money:0,day:1};for(let j=0;j<4;j++){const s=L.startActivity(id);(a.sequence||a.questions).forEach((v,i)=>a.timed?L.rhythmHit(s,v,1+i*.85):L.answer(s,a.sequence?v:v[2]));const c=L.claim(p,s);assert(c);assert.equal(c.reward,j<3?a.reward:0);assert.equal(L.claim(p,s),null);}assert.equal(p.money,3*a.reward);}
const bad=L.startActivity('arcade');L.rhythmTick(bad,20);assert(bad.done);assert.equal(bad.correct,0);assert.equal(L.claim({money:0},bad),null);
const player={money:1000};assert(L.buyHome(player,'lofts'));assert.equal(player.money,150);assert(!L.buyHome(player,'lofts'));assert(!L.buyHome(player,'dorms'));assert.equal(L.ensureCasino(JSON.parse(JSON.stringify(player))).homes[0],'lofts');
console.log('[casino-strip] layout, doors, park reserves, traffic, sidewalk routes, skill rewards, missed beats and property persistence passed');
