// Batched coastal architecture: one template per style/palette, not a unique draw call per house.
import * as THREE from 'three';
import {buildNeighborhoodArchitecture} from './NeighborhoodArchitecture.js';
import {planHarborFrontage} from '../config/harborReferenceFrontage.js';
import {HARBOR_ROUTES,FISHING_HIGHWAY,HARBOR_PEDESTRIAN_LOOPS,HARBOR_SHIFT_Z} from '../config/fishingHarborPlan.js';
import {HARBOR_PRODUCTION_SPECS} from './FishingHarborAssets.js';
export function buildReferenceFrontage(group,colliders){
 const reserved=[...HARBOR_PRODUCTION_SPECS,...colliders.map(b=>({x:(b.min.x+b.max.x)/2,z:(b.min.z+b.max.z)/2,w:b.max.x-b.min.x,d:b.max.z-b.min.z}))];
 const lots=planHarborFrontage({roads:HARBOR_ROUTES,highway:FISHING_HIGHWAY,pedestrians:HARBOR_PEDESTRIAN_LOOPS,reserved,shift:HARBOR_SHIFT_Z});
 const district=new THREE.Group();district.name='FH_ReferenceFrontage';group.add(district);
 const buckets=new Map(),names={mixed:'building_harbor_mixed_use',townhouse:'building_harbor_townhouse',cottage:'building_harbor_house_a',apartment:'building_harbor_apartment'};
 for(const lot of lots){
  const key=lot.type+'-'+lot.variant;
  if(!buckets.has(key))buckets.set(key,[]);
  buckets.get(key).push(lot);
  colliders.push(new THREE.Box3(new THREE.Vector3(lot.x-lot.hw,0,lot.z-lot.hd),new THREE.Vector3(lot.x+lot.hw,lot.h,lot.z+lot.hd)));
 }
 const dummy=new THREE.Object3D();
 for(const [key,sites] of buckets){
  const first=sites[0],type=first.type;
  const template=buildNeighborhoodArchitecture(names[type],first.variant,{compact:type==='mixed',type:type==='mixed'?'mixed-use':undefined,coastal:true});
  template.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(template),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
  if(Math.min(size.x,size.y,size.z)<=0)throw Error('Empty Harbor architecture: '+key);
  const origin=new THREE.Matrix4().makeTranslation(-center.x,-bounds.min.y,-center.z);
  template.traverse(part=>{
   if(!part.isMesh)return;
   const mesh=new THREE.InstancedMesh(part.geometry,part.material,sites.length);
   mesh.name='FH_frontage_'+key;mesh.receiveShadow=true;mesh.castShadow=false;
   sites.forEach((lot,i)=>{dummy.position.set(lot.x,0,lot.z);dummy.rotation.set(0,lot.yaw,0);dummy.updateMatrix();const normalization=new THREE.Matrix4().makeScale(lot.w/size.x,lot.h/size.y,lot.d/size.z).multiply(origin);mesh.setMatrixAt(i,new THREE.Matrix4().copy(dummy.matrix).multiply(normalization).multiply(part.matrixWorld));});
   mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();district.add(mesh);
  });
 }
 const paved=new THREE.InstancedMesh(new THREE.BoxGeometry(1,.05,1),new THREE.MeshStandardMaterial({color:'#b5ad9b',roughness:.94}),lots.length);
 paved.name='FH_front_door_walks';paved.receiveShadow=true;
 lots.forEach((l,i)=>{const depth=Math.max(2,l.curb-l.d/2-2.8);dummy.position.set(l.x+l.frontX*(l.d/2+depth/2),.028,l.z+l.frontZ*(l.d/2+depth/2));dummy.rotation.set(0,l.yaw,0);dummy.scale.set(l.type==='mixed'?l.w:2.5,1,depth);dummy.updateMatrix();paved.setMatrixAt(i,dummy.matrix);});
 paved.instanceMatrix.needsUpdate=true;paved.computeBoundingSphere();district.add(paved);
 const districts={};for(const l of lots)districts[l.district]=(districts[l.district]||0)+1;
 group.userData.referenceFrontage={lots:lots.length,districts,homes:lots.filter(l=>l.type!=='mixed').length};
 return group.userData.referenceFrontage;
}
