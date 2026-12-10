import * as THREE from 'three';
import {createModularPlayerVisual,updateModularPlayerVisual,disposeModularPlayerVisual} from '../modularPlayer.js';
import {buildLineupHair} from './LineupHair.js';
const status=document.querySelector('#status'),views=document.querySelector('#views');
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(480,510,false);renderer.setPixelRatio(1);
renderer.setClearColor('#202633');renderer.outputColorSpace=THREE.SRGBColorSpace;
const setupScene=instance=>{
 const scene=new THREE.Scene();scene.background=new THREE.Color('#202633');
 scene.add(new THREE.HemisphereLight('#e8f1ff','#514032',2.3));
 const key=new THREE.DirectionalLight('#fff1dd',3.2);key.position.set(2,4,4);scene.add(key);
 const rim=new THREE.DirectionalLight('#b1caff',1.6);rim.position.set(-3,3,-3);scene.add(rim);
 scene.add(instance.group);return scene;
};
const camera=new THREE.PerspectiveCamera(31,480/510,.03,20);
function capture(scene,angle,target,full=false){
 const r=full?4.4:1.42;
 camera.position.set(target.x+Math.sin(angle)*r,target.y+.04,target.z+Math.cos(angle)*r);camera.lookAt(target);
 renderer.render(scene,camera);return renderer.domElement.toDataURL('image/png');
}
function add(label,src){
 const figure=document.createElement('figure'),caption=document.createElement('figcaption'),image=document.createElement('img');
 caption.textContent=label;image.alt=label;image.src=src;figure.append(caption,image);views.append(figure);
}
try{
 const custom={skin:'umber',hairColor:'jet',modularHair:'close-crop',hairTexture:'natural',modularTop:'tshirt',topTexture:'black',modularBottom:'jeans',bottomTexture:'blue',modularShoes:'basketball',shoesTexture:'white',jewelry:'cuban'};
 const reference=await createModularPlayerVisual({...custom},renderer);
 const selected={...custom,modularHair:'lineup'};
 const candidate=await createModularPlayerVisual(selected,renderer);
 if(!reference||!candidate)throw Error('Actual modular rig unavailable');
 const oldScene=setupScene(reference),newScene=setupScene(candidate);
 const art=candidate.reviewedHair;if(!art)throw Error('Shared runtime failed to mount lineup');
 const evidence=art.userData.fitEvidence;
 const center=new THREE.Vector3(...evidence.referenceCenter);
 const target=center.clone();target.y-=.11;
 for(const [label,angle] of [['Front',0],['Right profile',Math.PI/2],['Back',Math.PI],['Left profile',-Math.PI/2]]){
  add(label+' · Native reference',capture(oldScene,angle,target));
  add(label+' · Lineup candidate',capture(newScene,angle,target));
 }
 const fullTarget=new THREE.Vector3(0,.95,0);
 add('Full body · Native reference',capture(oldScene,0,fullTarget,true));
 add('Full body · Lineup candidate',capture(newScene,0,fullTarget,true));
 document.querySelector('#metrics').textContent=JSON.stringify(evidence,null,2);
 status.textContent='Rendered both real rigs. Human visual approval required.';
 await updateModularPlayerVisual(candidate,{...selected,modularHair:'close-crop'},renderer);
 if(candidate.reviewedHair||!candidate.model.getObjectByName('ZW_Hair_CloseCrop').visible)throw Error('Native crop did not return');
 await updateModularPlayerVisual(candidate,{...selected,hat:'beanie'},renderer);
 if(candidate.reviewedHair)throw Error('Lineup overlaps fitted hat');
 await updateModularPlayerVisual(candidate,JSON.parse(JSON.stringify(selected)),renderer);
 if(!candidate.reviewedHair||candidate.custom.modularHair!=='lineup')throw Error('Lineup failed to restore after hat or save reload');
 let count=0;candidate.model.traverse(n=>{if(n.name==='ZW_Lineup_ArtReview_001')count++;});
 if(count!==1)throw Error('Duplicate lineup geometry');
 window.ZW_ART_REVIEW={ready:true,evidence,views:views.children.length,runtimeSwitchesPassed:true};
}catch(e){status.textContent='Review failed: '+e.message;window.ZW_ART_REVIEW={ready:false,error:e.message};console.error(e);}
