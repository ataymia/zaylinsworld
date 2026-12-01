import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {createWorldCityNPCs,HARBOR_PEDESTRIAN_COUNT} from '../src/npc.js';
import {InteractionManager} from '../src/interaction.js';
import {LARGE_TOWN_PEDESTRIAN_ROUTES} from '../src/config/starterTownPedestrianRoutes.js';
import {HARBOR_PEDESTRIAN_LOOPS} from '../src/config/fishingHarborPlan.js';

const scene = new THREE.Group(), manager = new InteractionManager();
const harborRoutes = new Set(HARBOR_PEDESTRIAN_LOOPS.map(r=>r.id));
let previousIds = null;
let npcs = [];
let talked = null;
for (const [label,count,routes] of [
 ['new character compact',8,undefined],
 ['continue large world',22,LARGE_TOWN_PEDESTRIAN_ROUTES],
 ['graphics density rebuild',12,LARGE_TOWN_PEDESTRIAN_ROUTES],
 ['repeated registration',12,LARGE_TOWN_PEDESTRIAN_ROUTES],
]) {
 for(const npc of npcs)scene.remove(npc.av.group);
 npcs=createWorldCityNPCs(scene,count,routes);
 assert.equal(npcs.length,count+HARBOR_PEDESTRIAN_COUNT,label);
 assert.equal(npcs.filter(n=>n.townId==='starter-town').length,count);
 const harbor=npcs.filter(n=>n.townId==='fishing-harbor');
 assert.equal(harbor.length,HARBOR_PEDESTRIAN_COUNT);
 assert(harbor.every(n=>harborRoutes.has(n.routeId)));
 assert.equal(npcs[0].id,'citynpc-0');
 assert.equal(harbor[0].id,'fishing-harbor-citynpc-0');
 assert.equal(new Set(npcs.map(n=>n.id)).size,npcs.length);
 const harborIds=harbor.map(n=>n.id);
 if(previousIds)assert.deepEqual(harborIds,previousIds,'Harbor IDs stay stable across density settings');
 previousIds=harborIds;
 // Mirror the live registration contract and exercise the actual manager.
 manager.clear();
 for(const n of npcs)manager.register({id:'talk-'+n.id,area:'city',type:'talk',
   getPosition:()=>n.av.group.position,onInteract:()=>{talked=n.id;}});
 assert.equal(manager.snapshot().registered,npcs.length);
 for(const n of [npcs[0],harbor[0]]){
   const item=manager.items.get('talk-'+n.id);
   assert.equal(item.getPosition(),n.av.group.position);
   assert.equal((await manager.activate(item)).ok,true);
   assert.equal(talked,n.id);
 }
 // Do not weaken duplicate protection: a truly duplicate registration still fails.
 assert.throws(()=>manager.register({id:'talk-'+npcs[0].id,getPosition:()=>new THREE.Vector3(),onInteract:()=>{}}),/Duplicate interactable id/);
}
const main=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
assert.equal((main.match(/cityNPCs = createWorldCityNPCs\(/g)||[]).length,2,'initial entry and density rebuild must use the combined factory');
assert.match(main,/onEnter: \(\) => \{ wardrobeResume \? resumeFromWardrobe\(\) : enterWorld\(\); \}/);
assert.match(main,/onContinue: \(\) => \{[^\n]*enterWorld\(\); \}/);
assert.match(main,/cityNPCs.length !== targetN \+ HARBOR_PEDESTRIAN_COUNT/);
assert.match(main,/traffic.length !== targetT \+ HARBOR_TRAFFIC_COUNT/);
assert.match(main,/createTraffic\(scene, HARBOR_TRAFFIC_COUNT, HARBOR_TRAFFIC_LOOPS\)/);
console.log('World entry regression: unique talk IDs, both population namespaces, repeat registration, density rebuild, and both creator handler contracts verified.');
