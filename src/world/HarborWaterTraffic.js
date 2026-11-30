// Ambient NPC water traffic using authentic Harbor patrol and training boat GLBs.
import * as THREE from 'three';
import {loadModel} from '../assets.js';
import {createHarborWaterTrafficState,stepHarborWaterTraffic} from '../runtime/HarborWaterTraffic.js';

const ASSETS=Object.freeze({
 patrol:'./assets/models/generated/fishing-harbor/modular_prop/vehicle_harbor_patrol_boat_a_v01.glb',
 training:'./assets/models/generated/fishing-harbor/modular_prop/prop_school_pier_training_boat_a_v01.glb',
});
function fallbackBoat(kind){
 const group=new THREE.Group();
 const patrol=kind==='patrol';
 const hull=new THREE.Mesh(new THREE.BoxGeometry(patrol?7:5.5,.9,patrol?15:11),
  new THREE.MeshStandardMaterial({color:patrol?'#e9e8dc':'#e2d4a7',roughness:.72}));
 hull.position.y=.45;group.add(hull);
 const cabin=new THREE.Mesh(new THREE.BoxGeometry(patrol?4:3.4,1.5,patrol?5:3.8),
  new THREE.MeshStandardMaterial({color:patrol?'#28566d':'#367b86',roughness:.58}));
 cabin.position.set(0,1.45,-.4);group.add(cabin);
 return group;
}
function hydrateModel(gltf,node,fallback,name){
 if(!gltf?.scene)return false;
 const model=gltf.scene.clone(true);model.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3());
 if(Math.min(size.x,size.y,size.z)<.001||!Number.isFinite(size.x+size.y+size.z))return false;
 const scale=Math.min(14/size.x,5/size.y,18/size.z);
 model.scale.setScalar(scale);
 model.position.set(-((bounds.min.x+bounds.max.x)/2)*scale,
  -bounds.min.y*scale-.12,-((bounds.min.z+bounds.max.z)/2)*scale);
 model.name=name;node.add(model);fallback.visible=false;return true;
}
export function createHarborWaterTraffic(scene){
 const state=createHarborWaterTrafficState();
 const group=new THREE.Group();group.name='FH_Authored_NPC_Water_Traffic';
 const renderers=state.vessels.map(vessel=>{
  const node=new THREE.Group();node.name='FH_NPC_'+vessel.id;
  const fallback=fallbackBoat(vessel.model);node.add(fallback);group.add(node);
  return {node,fallback};
 });
 scene.add(group);
 let hydration=null,loadedCount=0;
 const hydrate=renderer=>{
  if(hydration)return hydration;
  hydration=Promise.all(state.vessels.map(async(vessel,index)=>{
   try{
    const gltf=await loadModel(ASSETS[vessel.model],renderer);
    const loaded=hydrateModel(gltf,renderers[index].node,renderers[index].fallback,
     'FH_Authentic_'+vessel.model+'_NPC_Boat');
    if(loaded)loadedCount++;
    return loaded;
   }catch{return false;}
  })).then(results=>results.every(Boolean)).catch(()=>false);
  return hydration;
 };
 const update=(dt,playerBoat=null,time=0)=>{
  stepHarborWaterTraffic(state,dt,playerBoat);
  for(let i=0;i<state.vessels.length;i++){
   const vessel=state.vessels[i],node=renderers[i].node;
   node.position.set(vessel.x,-.16+Math.sin(time*1.2+i*1.7)*.055,vessel.z);
   node.rotation.set(Math.sin(time*.7+i)*.008,vessel.yaw,Math.sin(time*.9+i)*.012);
  }
 };
 return {group,state,hydrate,update,get loadedCount(){return loadedCount;}};
}
