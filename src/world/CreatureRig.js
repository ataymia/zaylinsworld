import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const SPECS={sentinel:['#303b52','#171f30','#36eaff','#b8c7ce',2.48,1.12],brute:['#764c43','#34292b','#ffb45d','#c3a88b',2.85,1.28],stalker:['#385650','#1e3535','#a6ff77','#c5d9b9',2.38,.83],wraith:['#51476d','#252337','#d7a4ff','#b6a7d3',2.62,.94]};
export const CREATURE_TYPES=Object.freeze(['brute','stalker','wraith']);
export function buildCreatureRig(type='sentinel'){
 const [skinColor,armorColor,eyeColor,hornColor,height,width]=SPECS[type]||SPECS.sentinel;
 const group=new THREE.Group();group.name='creature:'+type;
 const skin=new THREE.MeshStandardMaterial({color:skinColor,roughness:.78,flatShading:true}),armor=new THREE.MeshStandardMaterial({color:armorColor,roughness:.56,metalness:.12,flatShading:true}),horn=new THREE.MeshStandardMaterial({color:hornColor,roughness:.62,flatShading:true}),eyes=new THREE.MeshStandardMaterial({color:eyeColor,emissive:eyeColor,emissiveIntensity:2.2}),mouth=new THREE.MeshStandardMaterial({color:'#14151a'}),crystal=new THREE.MeshStandardMaterial({color:eyeColor,emissive:eyeColor,emissiveIntensity:.6});
 const v=(x,y,z)=>new THREE.Vector3(x,y,z);
 const mesh=(p,g,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o;};
 const poly=(p,m,x,y,z,sx,sy,sz,d=0)=>{const o=mesh(p,new THREE.IcosahedronGeometry(1,d),m,x,y,z);o.scale.set(sx,sy,sz);return o;};
 const joint=(p,x,y,z)=>{const g=new THREE.Group();g.position.set(x,y,z);p.add(g);return g;};
 const taper=(p,m,a,b,r0,r1,n=7)=>{const A=v(...a),B=v(...b),d=B.clone().sub(A);const o=mesh(p,new THREE.CylinderGeometry(r1,r0,d.length(),n),m);o.position.copy(A).add(B).multiplyScalar(.5);o.quaternion.setFromUnitVectors(v(0,1,0),d.normalize());return o;};
 const spike=(p,a,b,c,r)=>{taper(p,horn,a,b,r,r*.53);taper(p,horn,b,c,r*.53,.012);};
 const torso=joint(group,0,1.36,0);
 poly(torso,skin,0,.13,0,.38*width,.55,.27,1);poly(torso,armor,0,.39,.02,.55*width,.39,.32,1);poly(torso,skin,0,-.27,0,.30*width,.26,.24);
 for(const s of [-1,1]){poly(torso,armor,s*.25*width,.35,.25,.26,.25,.12);
  for(let i=0;i<3;i++){const plate=poly(torso,armor,s*.20*width,.12-i*.14,.22,.20,.09,.11);plate.rotation.z=s*.26;}
  poly(torso,crystal,s*.11,.30,.35,.055,.15,.025);}
 for(let i=0;i<5;i++)spike(torso,[0,.53-i*.15,-.22],[0,.66-i*.14,-.42],[0,.79-i*.14,-.51],.095);
 const headGroup=joint(group,0,2.00,.13);
 poly(headGroup,skin,0,.03,0,.28,.29,.31,1);poly(headGroup,armor,0,.12,.085,.28,.17,.24);poly(headGroup,skin,0,-.12,.23,.23,.16,.22);poly(headGroup,mouth,0,-.19,.29,.20,.07,.14);
 for(const s of [-1,1]){
  const eye=poly(headGroup,eyes,s*.135,.075,.276,.083,.039,.033);eye.rotation.z=s*.22;
  const brow=poly(headGroup,armor,s*.13,.14,.25,.15,.06,.10);brow.rotation.z=s*.20;
  poly(headGroup,armor,s*.25,-.02,.10,.13,.18,.16);
  spike(headGroup,[s*.20,.19,-.03],[s*.32,.36,-.09],[s*.26,.54,-.16],.105);
  spike(headGroup,[s*.23,-.04,-.10],[s*.37,.02,-.23],[s*.40,.12,-.32],.07);
  for(let j=0;j<3;j++)taper(headGroup,horn,[s*(.06+j*.055),-.16,.38],[s*(.06+j*.055),-.245,.38],.025,.003,5);
 }
 const arms=[],legs=[],knees=[],elbows=[];
 for(const s of [-1,1]){
  const arm=joint(group,s*.49*width,1.76,.01);arms.push(arm);
  poly(arm,armor,0,0,0,.24,.28,.25,1);spike(arm,[s*.12,.10,-.03],[s*.28,.22,-.08],[s*.33,.32,-.15],.10);
  taper(arm,skin,[0,-.06,0],[s*.06,-.43,.015],.15,.12);
  const elbow=joint(arm,s*.06,-.43,.015);elbows.push(elbow);
  poly(elbow,armor,0,-.14,.015,.17,.23,.17,1);taper(elbow,skin,[0,-.1,0],[0,-.43,.08],.14,.095);poly(elbow,skin,0,-.46,.10,.13,.14,.11);
  for(let j=0;j<4;j++)spike(elbow,[(j-1.5)*.062,-.49,.12],[(j-1.5)*.07,-.62,.18],[(j-1.5)*.07,-.69,.12],.035);
  const leg=joint(group,s*.22*width,1.06,0);legs.push(leg);
  taper(leg,skin,[0,0,0],[s*.025,-.47,.09],.20,.13);
  const knee=joint(leg,s*.025,-.47,.09);knees.push(knee);
  poly(knee,armor,0,.02,.05,.15,.16,.16);taper(knee,skin,[0,0,0],[0,-.43,-.07],.13,.09);poly(knee,armor,0,-.47,.05,.16,.13,.25);
  for(let j=0;j<3;j++)spike(knee,[(j-1)*.075,-.48,.19],[(j-1)*.075,-.49,.30],[(j-1)*.075,-.51,.35],.033);
 }
 const tail=joint(group,0,1.21,-.23);
 if(type==='stalker'||type==='wraith'){taper(tail,skin,[0,0,0],[0,-.16,-.42],.12,.075);taper(tail,armor,[0,-.16,-.42],[0,-.09,-.86],.075,.025);spike(tail,[0,-.09,-.78],[0,.01,-.95],[0,.10,-1.02],.065);}
 if(type==='brute'){for(const arm of arms)arm.scale.set(1.18,1.04,1.16);torso.scale.set(1.1,1,1.08);}
 if(type==='stalker'){for(const leg of legs)leg.scale.set(.83,1, .87);for(const elbow of elbows)elbow.scale.set(.82,1.13,.9);}
 if(type==='wraith'){for(let i=0;i<4;i++)spike(headGroup,[(i-1.5)*.10,.21,-.10],[(i-1.5)*.13,.43,-.16],[(i-1.5)*.15,.54,-.31],.055);}
 // Merge each rigid joint's same-material pieces, keeping all animated pivots.
 const pivots=[];group.traverse(o=>{if(o.isGroup)pivots.push(o);});
 for(const pivot of pivots){const byMaterial=new Map();for(const o of pivot.children.filter(o=>o.isMesh)){if(!byMaterial.has(o.material))byMaterial.set(o.material,[]);byMaterial.get(o.material).push(o);}
  for(const [material,meshes] of byMaterial){if(meshes.length<2)continue;const gs=meshes.map(o=>{o.updateMatrix();return (o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrix);});const geometry=mergeGeometries(gs,false);gs.forEach(g=>g.dispose());if(!geometry)continue;for(const o of meshes){pivot.remove(o);o.geometry.dispose();}mesh(pivot,geometry,material);}
 }
 const hand=joint(elbows[1],0,-.48,.13);hand.name='anchor:right_hand';group.scale.setScalar(height/2.54);
 return {group,parts:{leftArm:arms[0],rightArm:arms[1],leftLeg:legs[0],rightLeg:legs[1],headGroup,torso,anchors:{right_hand:hand}},eyeHeight:2.15*height/2.54,height,type,arms,legs,knees,elbows,tail,materials:[skin,armor,horn,eyes,mouth,crystal]};
}
export function animateCreature(rig,t,{moving=false,running=false,attack=0,hit=0,firstPerson=false}={}){
 const amp=moving?(running?.95:.56):0,phase=t*(running?11:6.4),swing=Math.sin(phase)*amp;
 for(let i=0;i<2;i++){const sign=i===0?1:-1;rig.legs[i].rotation.x=swing*sign;rig.knees[i].rotation.x=Math.max(0,-swing*sign)*.82;rig.arms[i].rotation.x=-swing*sign*.86-attack*(i===1?1.5:.7);rig.arms[i].rotation.z=(i===0?.12:-.12)*(1+amp);rig.elbows[i].rotation.x=-.24-Math.max(0,swing*sign)*.46-attack*.43;}
 rig.parts.torso.rotation.x=(running?.19:.06)+attack*.18;rig.parts.torso.rotation.y=Math.sin(phase)*amp*.10;rig.parts.headGroup.rotation.x=-rig.parts.torso.rotation.x*.7;rig.parts.headGroup.visible=!firstPerson;rig.tail.rotation.y=Math.sin(phase*.6)*(.13+amp*.27);
 rig.materials[0].emissive.set(hit>0?'#542e18':'#000000');rig.materials[0].emissiveIntensity=hit>0?.65:0;
}
export function disposeCreature(rig){const own=new Set(rig.materials);rig.group.traverse(o=>{if(o.isMesh&&own.has(o.material))o.geometry.dispose();});rig.materials.forEach(m=>m.dispose());}
