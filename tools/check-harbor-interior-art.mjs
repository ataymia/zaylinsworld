import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {HARBOR_INTERIOR_ART,fitHarborFixture} from '../src/world/HarborInteriorAssets.js';
import * as THREE from 'three';
const index=JSON.parse(readFileSync(new URL('../public/assets/models/asset-index-v2.json',import.meta.url),'utf8'));
for(const [fixture,spec] of Object.entries(HARBOR_INTERIOR_ART)){
 if(spec.path)assert(existsSync(new URL('../public/'+spec.path.slice(2),import.meta.url)),fixture+' asset missing');
 else {
 const entry=index.interiors?.[spec.pack]?.find(e=>String(e.name).toLowerCase()===spec.asset.toLowerCase());
 assert(entry,fixture+' exact pack asset missing');
 assert(existsSync(new URL('../public/assets/'+entry.path,import.meta.url)),fixture+' model missing');
 }
}
const room=new THREE.Group();
room.position.set(100,0,50);
const fixture=new THREE.Mesh(new THREE.BoxGeometry(4,2,3),new THREE.MeshBasicMaterial());
fixture.position.set(2,1,4);room.add(fixture);room.updateMatrixWorld(true);
const source=new THREE.Group();
const mesh=new THREE.Mesh(new THREE.BoxGeometry(20,8,5),new THREE.MeshBasicMaterial());
mesh.position.set(12,-3,7);source.add(mesh);
const fitted=fitHarborFixture(source,fixture);assert(fitted);room.add(fitted);room.updateMatrixWorld(true);
const target=new THREE.Box3().setFromObject(fixture),actual=new THREE.Box3().setFromObject(fitted);
assert(target.clone().expandByScalar(1e-6).containsBox(actual));
assert(Math.abs(actual.min.y-target.min.y)<1e-6);
assert.equal(fitHarborFixture(new THREE.Group(),fixture),null);
assert.equal(fixture.visible,true);
const main=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
assert.match(main,/hydrateHarborInterior\(intr,renderer\)/);
console.log('[harbor-interior-art] authored fixture sources exist; offset, grounding, fitting and lazy entry wiring passed');
