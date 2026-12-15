import assert from 'node:assert/strict';
import * as THREE from 'three';
import {buildCar} from '../src/vehicles.js';
import {STRIP_CARS} from '../src/config/stripVehicleCatalog.js';
const signatures=new Set();
for(const def of STRIP_CARS){
 const car=buildCar(def.id,def.color);car.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(car),size=bounds.getSize(new THREE.Vector3());
 assert(size.x>1.6&&size.x<2.8&&size.y>.7&&size.y<2&&size.z>4&&size.z<6,def.id+' dimensions');
 assert(Math.abs(bounds.min.y)<.08,def.id+' ground clearance');
 assert.equal(car.userData.wheels.length,4);assert.equal(car.userData.type,def.id);
 let meshCount=0,vertices=0;car.traverse(o=>{if(!o.isMesh)return;meshCount++;const p=o.geometry.getAttribute('position');vertices+=p.count;for(let i=0;i<p.array.length;i++)assert(Number.isFinite(p.array[i]),def.id+' geometry');});
 assert(meshCount>35&&vertices>1000,def.id+' incomplete model');
 assert(car.getObjectByName('strip-door-handle'));assert(car.getObjectByName('strip-brake-caliper'));
 const sig=Array.from(car.children[0].geometry.attributes.position.array).map(v=>v.toFixed(4)).join(',');
 assert(!signatures.has(sig),'reused body geometry');signatures.add(sig);
 console.log(def.name,{meshes:meshCount,vertices,width:size.x,height:size.y,length:size.z});
}
console.log('Strip vehicle geometry acceptance passed');
