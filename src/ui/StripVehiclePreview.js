import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {buildCar} from '../vehicles.js';
// The showroom renders the exact geometry and paint used by the drivable car.
export function createStripVehiclePreview(){
 let renderer=null,scene=null,camera=null,model=null,target=null,angle=.55;
 function disposeModel(){if(!model)return;scene.remove(model);const geos=new Set(),mats=new Set();model.traverse(o=>{if(o.isMesh){geos.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])mats.add(m);}});geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());model=null;}
 function clear(){disposeModel();if(target)target.dispose();if(renderer){renderer.domElement.remove();renderer.dispose();renderer.forceContextLoss();}target=renderer=scene=camera=null;}
 function show(host,def){
  try{
   if(!renderer){renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setSize(540,320,false);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;scene=new THREE.Scene();scene.background=new THREE.Color('#242036');const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment();target=pmrem.fromScene(room,.06);scene.environment=target.texture;room.dispose();pmrem.dispose();scene.add(new THREE.HemisphereLight('#d9e9ff','#68516e',1.7));const key=new THREE.DirectionalLight('#fff2d9',3);key.position.set(4,7,5);scene.add(key);camera=new THREE.PerspectiveCamera(38,540/320,.1,50);renderer.domElement.style.cssText='width:100%;max-width:540px;height:auto;margin:auto;display:block;border-radius:10px';}
   disposeModel();model=buildCar(def.id,def.color);scene.add(model);const box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3());if(![size.x,size.y,size.z].every(v=>Number.isFinite(v)&&v>.1))throw Error('Invalid vehicle geometry');
   const draw=()=>{camera.position.set(Math.sin(angle)*5.7,2.3,Math.cos(angle)*5.7);camera.lookAt(0,.6,0);renderer.render(scene,camera);};angle=.66;draw();
   const turn=document.createElement('button');turn.textContent='Rotate actual model';turn.onclick=()=>{angle+=Math.PI/4;draw();};host.replaceChildren(renderer.domElement,turn);return true;
  }catch(e){host.textContent='Vehicle model preview unavailable. Purchase disabled.';return false;}
 }
 return {show,clear};
}
