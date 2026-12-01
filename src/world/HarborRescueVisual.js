import * as THREE from 'three';
import {loadModel} from '../assets.js';
import {HARBOR_BOAT_DOCK} from '../runtime/HarborBoatLife.js';
export function createHarborRescueVisual(scene){
 const root=new THREE.Group();root.name='FH_RescueMission';root.visible=false;scene.add(root);
 const hull=new THREE.Group();root.add(hull);
 const fallback=new THREE.Mesh(new THREE.BoxGeometry(5,1.2,11),
  new THREE.MeshStandardMaterial({color:'#d3af62'}));fallback.position.y=.35;hull.add(fallback);
 const light=new THREE.Mesh(new THREE.SphereGeometry(.6,12,8),new THREE.MeshBasicMaterial({color:'#ffb12c'}));
 light.position.y=3;hull.add(light);
 const marker=new THREE.Mesh(new THREE.RingGeometry(23,25,48),new THREE.MeshBasicMaterial({
  color:'#ffcc55',side:THREE.DoubleSide,transparent:true,opacity:.8,depthWrite:false}));
 marker.rotation.x=-Math.PI/2;root.add(marker);
 const lineGeometry=new THREE.BufferGeometry();
 lineGeometry.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(6),3));
 const line=new THREE.Line(lineGeometry,new THREE.LineBasicMaterial({color:'#ffe4aa'}));
 line.frustumCulled=false;root.add(line);
 let hydration=null;
 function hydrate(renderer){
  if(hydration)return hydration;
  hydration=loadModel('./assets/models/generated/fishing-harbor/modular_prop/vehicle_harbor_skiff_a_v01.glb',renderer).then(g=>{
   if(!g?.scene)return false;
   const object=g.scene.clone(true),bb=new THREE.Box3().setFromObject(object),size=bb.getSize(new THREE.Vector3());
   if(![size.x,size.y,size.z].every(n=>Number.isFinite(n)&&n>.001))return false;
   const center=bb.getCenter(new THREE.Vector3()),fit=new THREE.Group();
   object.position.sub(new THREE.Vector3(center.x,bb.min.y,center.z));
   fit.add(object);fit.scale.setScalar(Math.min(5/size.x,2.7/size.y,11/size.z));hull.add(fit);fallback.visible=false;return true;
  });
  return hydration;
 }
 function update(session,boat,time=0){
  root.visible=!!session&&!session.finished;
  if(!root.visible)return;
  hull.position.set(session.tow.x,.05,session.tow.z);
  light.visible=Math.sin(time*5)>0;
  const tow=session.phase==='tow',target=tow?HARBOR_BOAT_DOCK:session.target;
  marker.position.set(target.x,.12,target.z);
  line.visible=tow;
  if(tow){
   hull.rotation.y=Math.atan2(boat.x-session.tow.x,boat.z-session.tow.z);
   const p=lineGeometry.getAttribute('position');
   p.setXYZ(0,boat.x,.7,boat.z);p.setXYZ(1,session.tow.x,.6,session.tow.z);p.needsUpdate=true;
  }
 }
 return {group:root,hydrate,update};
}
