import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {CURATED_STARTER_EXTERIORS, fitCuratedStarterExterior} from '../src/world/LargeStarterTown.js';
import {STARTER_TOWN_LOCATIONS} from '../src/config/starterTownRuntimePlan.js';
import {LANDMARKS,POLICE_POST} from '../src/config/mapConfig.js';
import * as THREE from 'three';
const parts={'police-station':['main_civic_block','police_badge','radio_mast'],'zaylins-prep':['classroom_wing','central_gable','school_clock_face'],'iron-city-gym':['industrial_training_hall','dumbbell_bar','weight_plate'],'chicken-spot':['order_pickup_wing','striped_entrance_awning','chicken_logo_roundel']};
Object.assign(parts,{
 frostbox:['jewelry_showroom','jewel_display_stand','silver_canopy'],
 'kicks-fits':['shoe_display_shelf','sneaker_upper','streetwear_marquee'],
 'block-supply':['reinforced_entry_surround','purple_sign_fascia','rear_service_door'],
 'auto-haus':['full_height_showroom_glass','display_vehicle_silhouette','dealer_marquee'],
 'city-garage':['roller_shutter','service_bay_frame','yellow_safety_column'],
 worktower:['office_tower_core','office_window','elevator_penthouse'],
 'zaylins-home':['main_pitched_roof','porch_post','chimney']
});
const hashes=new Set();
for(const [id,spec] of Object.entries(CURATED_STARTER_EXTERIORS)){
 const bytes=readFileSync(new URL('../public/assets/models/curated/starter-town/'+spec.file,import.meta.url));
 assert.equal(bytes.readUInt32LE(0),0x46546c67);assert.equal(bytes.readUInt32LE(4),2);assert.equal(bytes.readUInt32LE(8),bytes.length);
 const length=bytes.readUInt32LE(12),j=JSON.parse(bytes.subarray(20,20+length).toString());
 assert(j.meshes.length>=30 && j.materials.length>=4);
 for(const name of parts[id]) assert(j.nodes.some(n=>n.name===name),id+' missing '+name);
 const hash=createHash('sha256').update(bytes.subarray(28+length)).digest('hex');
 assert(!hashes.has(hash),'duplicated geometry '+id);hashes.add(hash);
 const scene=new THREE.Group();
 for(const node of j.nodes){const a=j.accessors[j.meshes[node.mesh].primitives[0].attributes.POSITION];
 const min=new THREE.Vector3(...a.min),max=new THREE.Vector3(...a.max),size=max.clone().sub(min);
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(...size.toArray()));mesh.position.copy(min.clone().add(max).multiplyScalar(.5));mesh.name=node.name;scene.add(mesh);}
 const location=STARTER_TOWN_LOCATIONS.find(x=>x.id===id);
 const legacy=spec.legacyId==='police'?POLICE_POST:LANDMARKS.find(x=>x.id===spec.legacyId);
 const scale=(location.category==='school'?34:20)/Math.max(legacy.w,legacy.d);
 const fit=fitCuratedStarterExterior(scene,location,()=>0);
 const bounds=new THREE.Box3().setFromObject(fit),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
 assert(Math.abs(size.x-legacy.w*scale)<.001 && Math.abs(size.z-legacy.d*scale)<.001);
 assert(Math.abs(center.x-location.position.x)<.001 && Math.abs(center.z-location.position.z)<.001);
 assert(Math.abs(bounds.min.y-.04)<.001);
}
console.log('Eleven unique curated Starter Town landmark models and collision-compatible placements verified');
