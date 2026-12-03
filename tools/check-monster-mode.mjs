import assert from 'node:assert/strict';
import * as THREE from 'three';
import {buildCreatureRig,animateCreature,disposeCreature,CREATURE_TYPES} from '../src/world/CreatureRig.js';
import {spawnMonsters,updateMonsters,clearMonsters} from '../src/monsters.js';
import {blocksFootPosition,resolveFootMovement,registerWorldObject,clearWorldObjects} from '../src/worldCollision.js';
const rigs=['sentinel',...CREATURE_TYPES].map(buildCreatureRig);
for(const r of rigs){const b=new THREE.Box3().setFromObject(r.group);assert(b.max.y>2.2&&b.max.y<3.3);assert(b.min.y>-.12);assert(r.parts.anchors.right_hand);animateCreature(r,1.1,{moving:true,running:true});assert(Math.abs(r.legs[0].rotation.x)>0.05);animateCreature(r,1.1,{attack:1});assert(r.arms[1].rotation.x<-1);disposeCreature(r);}
const scene=new THREE.Scene(),pack=spawnMonsters(scene,new THREE.Vector3(600,0,700),7,null,p=>p.x>500);
assert.equal(pack.length,7);assert.equal(new Set(pack.map(m=>m.type)).size,3);
let hit=0;const m=pack[0],player=m.group.position.clone().add(new THREE.Vector3(1,0,0));
updateMonsters(pack,.1,1,player,{damagePlayer:n=>hit+=n});assert.equal(hit,0);
for(let i=0;i<5;i++)updateMonsters(pack,.1,1+i*.1,player,{damagePlayer:n=>hit+=n});assert(hit>0);
m.dead=true;updateMonsters(pack,.1,2,player);assert.equal(pack.length,6);
clearMonsters(scene,pack);assert.equal(pack.length,0);assert.equal(scene.children.length,0);
clearWorldObjects();registerWorldObject(null,10,10,{kind:'building',halfExtents:{x:4,z:4}});
assert(blocksFootPosition({x:10,z:10},.5));const previous=new THREE.Vector3(4,0,4),next=new THREE.Vector3(10,0,10);assert(resolveFootMovement(next,previous));assert(!blocksFootPosition(next,.5));clearWorldObjects();
console.log('[monster-mode] Four articulated creature variants, animation joints, attack windup, enemy cleanup and shared solid-building collision verified.');
