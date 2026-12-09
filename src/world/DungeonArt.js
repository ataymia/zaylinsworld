import * as THREE from 'three';
import {buildCreatureRig,animateCreature,disposeCreature} from './CreatureRig.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
// Intentional visual grammar for each floor family. No random asset placement.
const palette=['#777066','#526845','#64647c','#477e90','#92583c','#72567b'];
const accent=['#f7b35e','#8ac77b','#a99bef','#71edf2','#ff9d49','#e0bd72'];
const material=(color,emissive=null)=>new THREE.MeshStandardMaterial({color,roughness:.85,flatShading:true,...(emissive?{emissive,emissiveIntensity:1.1}:{})});
const mesh=(g,geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);g.add(o);return o;};
const box=(g,m,x,y,z,w,h,d)=>mesh(g,new THREE.BoxGeometry(w,h,d),m,x,y,z);
export function createDungeonDecor(root,rooms,walkable,floor){
 const family=Math.floor((floor-1)/4)%6,wall=material(palette[family]),trim=material('#383337'),light=material(accent[family],accent[family]),wood=material('#654735');
 // Boundary walls follow the same walkability map used by movement and shots.
 const cells=[],step=2;
 const minX=Math.floor((Math.min(...rooms.map(r=>r.x-r.w/2))-4)/step)*step,maxX=Math.max(...rooms.map(r=>r.x+r.w/2))+4,minZ=Math.floor((Math.min(...rooms.map(r=>r.z-r.d/2))-4)/step)*step,maxZ=Math.max(...rooms.map(r=>r.z+r.d/2))+4;
 for(let x=minX;x<maxX;x+=step)for(let z=minZ;z<maxZ;z+=step)if(walkable(x,z)){
 for(const [dx,dz] of [[2,0],[-2,0],[0,2],[0,-2]])if(!walkable(x+dx,z+dz))cells.push([x+dx*.5,z+dz*.5,dx?0:Math.PI/2]);
 }
 const obj=new THREE.InstancedMesh(new THREE.BoxGeometry(.7,3.8,2.1),wall,cells.length),dummy=new THREE.Object3D();cells.forEach(([x,z,r],i)=>{dummy.position.set(x,1.9,z);dummy.rotation.y=r;dummy.updateMatrix();obj.setMatrixAt(i,dummy.matrix);});root.add(obj);
 for(const r of rooms){
 const x=r.x,z=r.z,edge=r.w/2-3;
 for(const s of [-1,1]){
 box(root,trim,x+s*edge,1.9,z-4,.9,3.8,.9);
 const lamp=mesh(root,new THREE.OctahedronGeometry(.42),light,x+s*edge,3.6,z-4);lamp.rotation.y=.7;
 if(family===1){for(let i=0;i<4;i++){const vine=mesh(root,new THREE.CylinderGeometry(.18,.4,4,6),wood,x+s*(edge-1),2,z-9+i*2.4);vine.rotation.z=s*.35;}}
 if(family===2){for(let i=0;i<3;i++){box(root,wood,x+s*(edge-1),1.2,z-9+i*4,1.4,2.4,3);for(let j=0;j<3;j++)box(root,light,x+s*(edge-1),.45+j*.7,z-9+i*4,1.48,.1,3);}}
 if(family===3){for(let i=0;i<3;i++){const crystal=mesh(root,new THREE.ConeGeometry(.45+i*.15,1.5+i*.6,5),light,x+s*(edge-1),.8+i*.3,z-7+i*3);crystal.rotation.z=s*.17;}}
 if(family===4){for(let i=0;i<3;i++)box(root,light,x+s*(edge-1),.04,z-8+i*3,1.3,.08,2.4);box(root,trim,x+s*(edge-1),1,z+7,1.8,2,2.2);}
 if(family===5){box(root,light,x+s*edge,2.4,z+4,.15,2.4,2);box(root,trim,x+s*edge,1.1,z+4,.6,2.2,2.2);}
 }
 if(r.kind==='lore'){box(root,trim,x,.7,z,4,1.4,3);box(root,light,x,1.45,z,3,.12,2);}
 if(r.kind==='gather'){for(let i=0;i<5;i++)mesh(root,new THREE.DodecahedronGeometry(.7+i*.17),i%2?light:wall,x-4+i*2,.7,z-4);}
 if(r.kind==='rescue'){for(let i=0;i<4;i++)box(root,wood,x-4+i*2.5,1,z-4,.7,2,.7);}
 if(r.kind==='rune'){for(let i=0;i<4;i++)mesh(root,new THREE.OctahedronGeometry(.8),light,x-4.5+i*3,1,z-5);}
 if(r.kind==='stairs')for(let i=0;i<5;i++)box(root,trim,x,0.1+i*.23,z-2-i*1.2,8,.25+i*.46,1.2);
 }
 return {family,accent:accent[family]};
}
export function disposeFloor(root){root.traverse(o=>{if(o.userData?.sharedAsset)return;if(o.isMesh){o.geometry?.dispose();if(o.material?.userData?.dungeonOwned)o.material.dispose();}});root.clear();}
export function creatureVisual(e,loader,cache){
 const outer=new THREE.Group(),type=e.role==='tank'||e.role==='beast'?'brute':e.role==='hex'||e.role==='spirit'?'wraith':'stalker',rig=buildCreatureRig(type);outer.add(rig.group);
 const size=e.boss?2.4:e.role==='skitterer'?.66:1;outer.scale.setScalar(size);
 // Each imported PSX file has its own scene. Never mount the multi-character lineup.
 const index={skitterer:1,skeleton:2,beast:3,hex:4,tank:5,spirit:0}[e.role]??1;
 const url='./assets/models/characters/psx/character-monster'+(index?'-0'+index:'')+'.glb';
 if(!cache.has(url))cache.set(url,loader.loadAsync(url).catch(()=>null));
 const state={group:outer,rig,mixer:null,source:'procedural-creature-rig'};
 cache.get(url).then(gl=>{if(!outer.parent||!gl?.scene)return;const model=clone(gl.scene);model.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(model),v=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3());if(![v.x,v.y,v.z].every(Number.isFinite)||v.y<.001||v.x/v.y>2.8||v.z/v.y>2.8)return;const fit=new THREE.Group();model.position.sub(new THREE.Vector3(c.x,b.min.y,c.z));fit.add(model);fit.scale.setScalar(2.4/v.y);fit.traverse(o=>{o.userData.sharedAsset=true;});outer.add(fit);rig.group.visible=false;state.source=url;if(gl.animations?.length){state.mixer=new THREE.AnimationMixer(model);state.mixer.clipAction(gl.animations[0]).play();}});
 return state;
}
export function animateEnemy(state,e,dt,t,target){state.group.position.set(e.x,0,e.z);state.group.visible=e.hp>0;if(e.hp<=0)return;const dx=target.x-e.x,dz=target.z-e.z;state.group.rotation.y=Math.atan2(dx,dz);state.mixer?.update(dt);if(state.rig.group.visible)animateCreature(state.rig,t,{moving:Math.hypot(dx,dz)<26,running:true,attack:e.cd>1.1?.5:0});}
export function petVisual(pet){
 const g=new THREE.Group(),form=pet.form,color=form==='ward'?'#918e82':form==='prism'?'#86cbd4':form==='ember'?'#c76b3f':pet.id==='mothcat'?'#9486aa':pet.id==='duneling'?'#a58463':'#d39b5e',m=material(color),dark=material('#46382e'),eyes=material('#d8fbf1','#77d6c8');
 const body=mesh(g,new THREE.IcosahedronGeometry(1,1),m,0,.63,0);body.scale.set(.38,.38,.69);
 const head=mesh(g,new THREE.IcosahedronGeometry(.38,1),m,0,.94,.56);head.scale.set(1,1,1.13);for(const s of [-1,1]){const ear=mesh(g,new THREE.ConeGeometry(.14,.43,5),m,s*.22,1.27,.53);ear.rotation.z=-s*.25;mesh(g,new THREE.SphereGeometry(.045,8,6),eyes,s*.16,1.02,.87);}
 const legs=[];for(const s of [-1,1])for(const z of [-.38,.39]){const pivot=new THREE.Group();pivot.position.set(s*.24,.58,z);g.add(pivot);box(pivot,dark,0,-.28,0,.15,.56,.18);legs.push(pivot);}
 const tail=mesh(g,new THREE.ConeGeometry(.18,.8,7),m,0,.75,-.8);tail.rotation.x=-1.1;
 if(form==='ward')for(let i=0;i<4;i++)mesh(g,new THREE.DodecahedronGeometry(.22),dark,0,.95,-.39+i*.22);
 if(form==='prism')for(const s of [-1,1]){const wing=mesh(g,new THREE.OctahedronGeometry(.64),eyes,s*.55,.82,-.13);wing.scale.set(1.3,.2,.6);wing.rotation.z=s*.4;}
 if(form==='ember')for(const s of [-1,1]){const horn=mesh(g,new THREE.ConeGeometry(.13,.5,6),eyes,s*.22,1.35,.45);horn.rotation.z=s*.4;}
 return {group:g,legs,tail};
}
export function animatePet(p,t,moving){for(let i=0;i<p.legs.length;i++)p.legs[i].rotation.x=(moving?.55:.04)*Math.sin(t*8+(i%2)*Math.PI);p.tail.rotation.z=Math.sin(t*3)*.32;}
// Imported rock objects are individual authored mesh selections, never whole packs.
export async function placeRockCollection(root,loader,sites,height){const gl=await loader.loadAsync('./assets/models/props/rocks/rock-low-poly.glb').catch(()=>null);if(!gl)return {placed:0,failed:sites.length};gl.scene.updateMatrixWorld(true);let placed=0;for(const s of sites){const source=gl.scene.getObjectByName(s.mesh);if(!source?.isMesh)continue;const clone=source.clone(false);clone.geometry=source.geometry;clone.material=Array.isArray(source.material)?source.material.map(m=>m.clone()):source.material.clone();clone.position.set(0,0,0);clone.rotation.set(0,0,0);clone.scale.set(1,1,1);clone.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(clone),v=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3());if(!Number.isFinite(v.y)||v.y<.001||Math.max(v.x,v.z)<.001)continue;const group=new THREE.Group(),scale=Math.min(s.height/v.y,s.width/Math.max(v.x,v.z));clone.position.set(-c.x,-b.min.y,-c.z);group.add(clone);group.scale.setScalar(scale);group.position.set(s.x,height(s.x,s.z),s.z);group.rotation.y=s.yaw;group.userData.source='imported:rock-low-poly/'+s.mesh;root.add(group);placed++;}return {placed,failed:sites.length-placed};}
