import * as THREE from 'three';
import {loadModel,findAsset} from '../assets.js';

const generated=(folder,name)=>({path:'./assets/models/generated/fishing-harbor/'+folder+'/'+name+'.glb'});
const pack=(name,asset)=>({pack:name,asset});
const counter=generated('modular_furniture','furniture_harbor_market_counter_a_v01');
// Match the existing room fixtures, so art never moves the approved room layout.
export const HARBOR_INTERIOR_ART=Object.freeze({
 FH_reception:counter,
 FH_ice_display:generated('modular_prop','prop_market_ice_bin_a_v01'),
 FH_stock_display:pack('furniture','cabinet-medium'),
 FH_tool_bench:generated('modular_prop','prop_net_mending_table_a_v01'),
 FH_storage_crates:generated('modular_prop','prop_boat_tool_cart_a_v01'),
 FH_navigation_board:pack('classroom','blackboardbig'),
 FH_training_desk:pack('classroom','chairtable'),
 FH_table:pack('restaurant','table-square'),
 FH_diner_seat:pack('restaurant','chair-red'),
 FH_chowder_counter:pack('restaurant','counter-front'),
 FH_medical_cabinet:pack('furniture','cabinet-medium'),
 FH_bed_frame:pack('furniture','bed-double-a'),
 FH_wardrobe:pack('furniture','cabinet-medium'),
 FH_sofa:pack('furniture','couch'),
 FH_file_cabinet:pack('furniture','cabinet-medium-decorated'),
 FH_meeting_table:pack('furniture','table-medium-long'),
});
const pending=new WeakMap();
// Fit in the ORIGINAL footprint and retain its collider. No asset may block
// a doorway, change floor height or displace an interaction station.
export function fitHarborFixture(source,fixture){
 const object=source.clone(true);
 object.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(object);
 fixture.updateMatrixWorld(true);
 const target=new THREE.Box3().setFromObject(fixture);
 const size=bounds.getSize(new THREE.Vector3()),space=target.getSize(new THREE.Vector3());
 if(![size.x,size.y,size.z,space.x,space.y,space.z].every(v=>Number.isFinite(v)&&v>.001))return null;
 const s=Math.min(space.x/size.x,space.y/size.y,space.z/size.z);
 if(!Number.isFinite(s)||s<=0)return null;
 const center=bounds.getCenter(new THREE.Vector3()),destination=target.getCenter(new THREE.Vector3());
 const inner=new THREE.Group();inner.add(object);
 inner.position.set(-center.x,-bounds.min.y,-center.z);
 const fitted=new THREE.Group();fitted.add(inner);fitted.scale.setScalar(s);
 const local=fixture.parent.worldToLocal(new THREE.Vector3(destination.x,target.min.y,destination.z));
 fitted.position.copy(local);fitted.name='FH_authored_'+fixture.name;
 fitted.traverse(n=>{if(n.isMesh){n.castShadow=false;n.receiveShadow=true;}});
 return fitted;
}
async function resolveArt(spec,renderer){
 if(spec.path)return loadModel(spec.path,renderer);
 const entry=await findAsset('interiors',spec.pack,spec.asset);
 if(!entry||String(entry.name).toLowerCase()!==spec.asset.toLowerCase())return null;
 return loadModel('./assets/'+entry.path,renderer);
}
export function hydrateHarborInterior(room,renderer){
 if(!room?.id?.startsWith('fh-')||!room.group)return Promise.resolve(null);
 if(pending.has(room.group))return pending.get(room.group);
 const task=(async()=>{
 const fixtures=room.group.children.filter(n=>HARBOR_INTERIOR_ART[n.name]);
 const report={room:room.id,planned:fixtures.length,loaded:0,failed:[]};
 let cursor=0;
 async function worker(){
 while(cursor<fixtures.length){
 const fixture=fixtures[cursor++],spec=HARBOR_INTERIOR_ART[fixture.name];
 try{
 const loaded=await resolveArt(spec,renderer);
 const fitted=loaded?.scene&&fitHarborFixture(loaded.scene,fixture);
 if(!fitted)throw Error('asset unavailable or invalid bounds');
 fixture.parent.add(fitted);fixture.visible=false;
 if(fixture.name==='FH_bed_frame'){
 const linen=room.group.getObjectByName('FH_bed_linen');if(linen)linen.visible=false;
 }
 report.loaded++;
 }catch(error){report.failed.push({fixture:fixture.name,reason:String(error?.message||error)});}
 }
 }
 await Promise.all([worker(),worker()]);
 room.group.userData.harborArt=report;
 return report;
 })();
 pending.set(room.group,task);return task;
}
