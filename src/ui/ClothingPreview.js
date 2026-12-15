// On-demand fitting room: use the same rig and wardrobe path as live gameplay,
// never charge or modify the player's appearance just to preview a SKU.
import * as THREE from 'three';
import {poseModularPreview} from '../avatarSkin.js';
import {createModularPlayerVisual,disposeModularPlayerVisual} from '../modularPlayer.js';
export function createClothingPreview(){
 let renderer=null,scene=null,camera=null,instance=null,token=0;
 function clear(){
  token++;
  if(instance){scene?.remove(instance.group);disposeModularPlayerVisual(instance);instance=null;}
  if(renderer){renderer.domElement.remove();renderer.dispose();renderer.forceContextLoss();renderer=null;}
  scene=null;camera=null;
 }
 async function show(host,custom,requiredSlot=null){
  const request=++token;
  host.textContent='Loading your fitting room…';
  try{
   if(!renderer){
    renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power',preserveDrawingBuffer:true});
    renderer.setPixelRatio(Math.min(2,globalThis.devicePixelRatio||1));renderer.setSize(320,400,false);
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.domElement.style.cssText='width:min(100%,320px);height:auto;display:block;margin:auto;border-radius:12px';
    scene=new THREE.Scene();scene.background=new THREE.Color('#242a36');
    scene.add(new THREE.HemisphereLight('#f2f5ff','#56515a',2.2));
    const key=new THREE.DirectionalLight('#fff3df',3);key.position.set(3,5,4);scene.add(key);
    camera=new THREE.PerspectiveCamera(32,320/400,.05,20);camera.position.set(0,.98,3.7);camera.lookAt(0,.9,0);
   }
   const usedRenderer=renderer;
   const model=await createModularPlayerVisual(custom,usedRenderer,{name:'retail-fitting-room'});
   if(request!==token||renderer!==usedRenderer){if(model)disposeModularPlayerVisual(model);return false;}
   if(!model)throw Error('Avatar model unavailable');
   if(requiredSlot&&!model.wearableAudit?.[requiredSlot]?.fitted){disposeModularPlayerVisual(model);throw Error('Requested garment did not fit');}
   if(instance){scene.remove(instance.group);disposeModularPlayerVisual(instance);}
   instance=model;scene.add(instance.group);poseModularPreview(instance);instance.group.rotation.y=.28;
   let shoeView=false;const draw=()=>{camera.position.set(0,shoeView?.28:.98,shoeView?1.15:3.7);camera.lookAt(0,shoeView?.17:.9,0);usedRenderer.render(scene,camera);};draw();
   const rotate=document.createElement('button');rotate.textContent='Rotate outfit';rotate.onclick=()=>{if(request!==token)return;instance.group.rotation.y+=Math.PI/2;draw();};
   const zoom=document.createElement('button');zoom.textContent='Shoe close-up';zoom.onclick=()=>{if(request!==token)return;shoeView=!shoeView;zoom.textContent=shoeView?'Full outfit':'Shoe close-up';draw();};
   host.replaceChildren(usedRenderer.domElement,rotate,zoom);return true;
  }catch(error){if(request===token)host.textContent='Preview unavailable. Your money and outfit are unchanged.';return false;}
 }
 return {show,clear};
}
