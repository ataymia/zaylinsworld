// Original runtime tailored garments, fitted to the player's existing deform rig.
// No external garment binaries, duplicate skeletons or unweighted body parts.
// Garment topology follows the body fit template and retains only body morphs.
import * as THREE from 'three';
import {variantFor} from '../config/playerAvatarCatalog.js';

export const ORIGINAL_GARMENTS=Object.freeze({'suit-jacket':'top','polo':'top','oxford-shirt':'top','fleece-jacket':'top','puffer-jacket':'top','track-jacket':'top','tailored-slacks':'bottom','chinos':'bottom','track-pants':'bottom','dress-shoes':'shoes','work-boots':'shoes','trail-boots':'shoes','runner-shoes':'shoes','court-low':'shoes','court-high':'shoes','air-retro':'shoes','air-bubble':'shoes','air-knit':'shoes','skate-slipon':'shoes','penny-loafer':'shoes','oxford-shoes':'shoes','chelsea-boots':'shoes','ballet-flats':'shoes','platform-sneakers':'shoes','denim-jacket':'top','bomber-jacket':'top','crew-sweater':'top','cargo-pants':'bottom','wide-leg':'bottom','graphic-tee':'top'});
// Separate footwear cuts, not renamed colorways. Height and shell thickness
// are normalized to the shipped deform body; tread stays at the foot plane.
export const FOOTWEAR_PROFILES=Object.freeze({
 'court-low':{cut:.086,bulk:.017,sole:.036,toe:1.03,band:'court'},
 'court-high':{cut:.145,bulk:.020,sole:.037,toe:1.03,band:'court'},
 'air-retro':{cut:.097,bulk:.023,sole:.042,toe:1.05,band:'retro'},
 'air-bubble':{cut:.092,bulk:.026,sole:.048,toe:1.07,band:'bubble'},
 'air-knit':{cut:.115,bulk:.014,sole:.043,toe:1.02,band:'knit'},
 'skate-slipon':{cut:.072,bulk:.014,sole:.030,toe:1.02,band:'slip'},
 'penny-loafer':{cut:.065,bulk:.009,sole:.021,toe:1.02,band:'loafer'},
 'oxford-shoes':{cut:.083,bulk:.011,sole:.024,toe:1.06,band:'oxford'},
 'chelsea-boots':{cut:.185,bulk:.016,sole:.031,toe:1.04,band:'chelsea'},
 'ballet-flats':{cut:.055,bulk:.007,sole:.012,toe:1.00,band:'flat'},
 'platform-sneakers':{cut:.098,bulk:.024,sole:.052,toe:1.06,band:'platform'},
});
const isOriginal=id=>Object.hasOwn(ORIGINAL_GARMENTS,id);
const matches=(name,re)=>re.test(name.toLowerCase());
function weightScore(source,index,re){
 const joints=source.geometry.getAttribute('skinIndex'),weights=source.geometry.getAttribute('skinWeight');
 const keys=['getX','getY','getZ','getW'];let score=0;
 for(let i=0;i<4;i++){const bone=source.skeleton.bones[joints[keys[i]](index)];if(bone&&matches(bone.name,re))score+=weights[keys[i]](index);}
 return score;
}
function bodyTemplate(model){
 const root=model.getObjectByName('ZW_Player_Body');if(!root)return null;
 let best=null;root.traverse(n=>{if(n.isSkinnedMesh&&n.geometry?.getAttribute('skinIndex')&&(!best||n.geometry.attributes.position.count>best.geometry.attributes.position.count))best=n;});
 return best;
}
export function removeOriginalWearables(model){
 const old=[];model.traverse(n=>{if(n.userData.zwOriginalWearable)old.push(n);});
 for(const n of old){n.removeFromParent();n.geometry.dispose();for(const m of Array.isArray(n.material)?n.material:[n.material]){m.map?.dispose();m.dispose();}}
}
// Original print art, rendered from deterministic vector-like raster shapes.
// DataTexture works both in browser and in the headless rig regression.
function makeGraphicTexture(variant){
 const n=128,data=new Uint8Array(n*n*4),base=new THREE.Color(variant.swatch),ink=new THREE.Color(variant.accent||'#ffffff');
 const bg=[base.r,base.g,base.b].map(x=>Math.round(THREE.ColorManagement.convert(new THREE.Color(x,x,x),THREE.LinearSRGBColorSpace,THREE.SRGBColorSpace).r*255));
 const fg=[ink.r,ink.g,ink.b].map(x=>Math.round(THREE.ColorManagement.convert(new THREE.Color(x,x,x),THREE.LinearSRGBColorSpace,THREE.SRGBColorSpace).r*255));
 const stroke=(x,y,ax,ay,bx,by,w)=>{const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(x-ax-t*dx,y-ay-t*dy)<w;};
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=(i+.5)/n*2-1,y=(j+.5)/n*2-1,d=Math.hypot(x,y);
  let mark=false;
  switch(variant.print){
   case 'bolt':mark=stroke(x,y,.17,.75,-.27,.02,.095)||stroke(x,y,-.27,.02,.22,.02,.095)||stroke(x,y,.22,.02,-.18,-.75,.095);break;
   case 'wave':mark=Math.abs(x)<.76&&[-.33,0,.33].some(o=>Math.abs(y-o-.14*Math.sin(x*5.5))<.048);break;
   case 'sun':mark=(d<.52&&y>-.04)||([- .20,-.38,-.56].some(o=>Math.abs(y-o)<.035)&&Math.abs(x)<.64);break;
   case 'mountain':mark=stroke(x,y,-.78,-.48,-.19,.52,.065)||stroke(x,y,-.19,.52,.32,-.48,.065)||stroke(x,y,.03,-.08,.43,.37,.065)||stroke(x,y,.43,.37,.79,-.48,.065);break;
   default:mark=Math.abs(d-.53)<.052||Math.abs(Math.hypot(x*.67+y*.74,-x*.74+y*.67*2)-.55)<.045||d<.09;
  }
  const c=mark?fg:bg,k=(j*n+i)*4;data[k]=c[0];data[k+1]=c[1];data[k+2]=c[2];data[k+3]=255;
 }
 const tex=new THREE.DataTexture(data,n,n,THREE.RGBAFormat);tex.colorSpace=THREE.SRGBColorSpace;tex.magFilter=THREE.LinearFilter;tex.minFilter=THREE.LinearFilter;tex.needsUpdate=true;return tex;
}
function makeGarment(source,style,variant){
 const color=variant?.swatch||'#303b4b';
 const original=source.geometry,pos=original.attributes.position,norm=original.attributes.normal;
 if(!pos||!norm||!original.index||!source.skeleton)return null;
 const count=pos.count,xyz=new Float32Array(count*3),box=new THREE.Box3(),point=new THREE.Vector3();
 for(let i=0;i<count;i++){point.set(pos.getX(i),pos.getY(i),pos.getZ(i));box.expandByPoint(point);xyz.set(point.toArray(),i*3);}
 const size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
 if(!Number.isFinite(size.y)||size.y<=0)return null;
 const torso=/spine|chest|hips|pelvis/,arm=/upperarm|lowerarm|forearm|shoulder|clavicle/,leg=/upperleg|lowerleg|thigh|calf|hips|pelvis/,foot=/foot|toe/,hand=/hand|finger|thumb|index|middle|ring|pinky|little/;
 const scores=Array.from({length:count},(_,i)=>({y:(xyz[i*3+1]-box.min.y)/size.y,t:weightScore(source,i,torso),a:weightScore(source,i,arm),upper:weightScore(source,i,/upperarm|shoulder|clavicle/),l:weightScore(source,i,leg),f:weightScore(source,i,foot),h:weightScore(source,i,hand)}));
 const byMaterial=[[],[],[],[]],used=new Set(),index=original.index;
 const kind=ORIGINAL_GARMENTS[style],profile=FOOTWEAR_PROFILES[style],boot=style==='work-boots'||style==='trail-boots'||style==='chelsea-boots'||style==='court-high';
 const accepts=v=>kind==='top'?((v.y>.43&&v.y<.79&&v.t>.32)||(v.a>.42&&v.h<.42&&(!['polo','graphic-tee'].includes(style)||v.upper>.48))):kind==='bottom'?(v.y>.075&&v.y<.53&&v.l>.35&&v.a<.3):((v.y<(profile?.cut??(boot?.19:.12))&&v.f>.30)||(boot&&v.y<(profile?.cut??.19)&&v.l>.45));
 for(let i=0;i<index.count;i+=3){
  const ids=[index.getX(i),index.getX(i+1),index.getX(i+2)];if(!ids.every(j=>j<count)||ids.filter(j=>accepts(scores[j])).length<2)continue;
  const x=ids.reduce((sum,j)=>sum+xyz[j*3],0)/3-center.x,z=ids.reduce((sum,j)=>sum+xyz[j*3+2],0)/3-center.z,y=ids.reduce((sum,j)=>sum+scores[j].y,0)/3;
  let material=0;
  if(style==='graphic-tee'&&z>size.z*.10&&Math.abs(x)<size.x*.17&&y>.53&&y<.75)material=2;
  else if(kind==='shoes'&&variant?.accent&&y>(profile?.sole??.028)&&y<(profile?.sole??.028)+.020)material=1;
  else if(variant?.accent&&style==='track-jacket'&&Math.abs(x)>size.x*.20)material=1;
  else if(variant?.accent&&style==='track-pants'&&Math.abs(x)>size.x*.10)material=1;
  else if(style==='suit-jacket'&&z>size.z*.12&&Math.abs(x)<size.x*.105&&y>.52&&y<.77){
   const opening=(y-.52)*size.x*.22;
   if(Math.abs(x)<opening)material=Math.abs(x)<size.x*.012?2:1;
   else if(Math.abs(x)<opening+size.x*.018)material=3;
   }else if(kind==='shoes'&&y<(profile?.sole??.028))material=3;
  else if(profile&&['retro','bubble','knit','platform','court'].includes(profile.band)&&y<profile.sole+.014)material=1;
  else if(profile?.band==='bubble'&&y<profile.sole+.025)material=2;
  else if(profile?.band==='chelsea'&&y>.09&&Math.abs(x)>size.x*.11)material=3;
  else if(profile?.band==='loafer'&&y>.04&&z>size.z*.10)material=3;
  else if(profile?.band==='oxford'&&y>.045&&z>size.z*.08)material=3;
  else if(profile?.band==='slip'&&y>.045&&z>size.z*.10)material=1;
  else if(style==='denim-jacket'&&z>size.z*.10&&y>.49&&Math.abs(x)<size.x*.018)material=3;
  else if(style==='bomber-jacket'&&y>.48&&y<.53)material=3;
  else if(style==='bomber-jacket'&&Math.abs(x)>size.x*.25)material=1;
  else if(style==='cargo-pants'&&y>.23&&y<.35&&Math.abs(x)>size.x*.13)material=3;
  else if((style==='work-boots'||style==='trail-boots')&&y>.095&&y<.17)material=3;
  else if(style==='runner-shoes'&&z>size.z*.14&&y<.075)material=1;
  else if(style==='polo'&&z>size.z*.10&&y>.70&&Math.abs(x)<size.x*.12)material=3;
  else if(style==='oxford-shirt'&&z>size.z*.10&&y>.51&&Math.abs(x)<size.x*.016)material=1;
  else if(['fleece-jacket','puffer-jacket','track-jacket'].includes(style)&&z>size.z*.10&&Math.abs(x)<size.x*.013)material=3;
  else if(style==='puffer-jacket'&&Math.floor(y*75)%5===0)material=3;
  else if((style==='track-pants'||style==='track-jacket')&&Math.abs(x)>size.x*.24)material=1;
  byMaterial[material].push(...ids);ids.forEach(j=>used.add(j));
 }
 if(used.size<100)return null;
 for(const i of used){
  const y=scores[i].y;let thickness=size.y*(kind==='bottom'?.012:style==='puffer-jacket'?.033:style==='fleece-jacket'?.024:style==='polo'||style==='oxford-shirt'||style==='graphic-tee'?.009:boot?.024:.018);
  if(style==='suit-jacket'&&scores[i].a>.45)thickness*=.75;
  if(kind==='shoes')thickness=profile?size.y*profile.bulk:thickness*1.1;
  if(style==='wide-leg'&&y<.35)thickness*=1.55;
  if(style==='cargo-pants'&&y>.23&&y<.35)thickness*=1.4;
  if(style==='bomber-jacket')thickness*=1.25;
  if(style==='puffer-jacket')thickness*=1+.10*Math.sin(y*75*Math.PI/5);
  xyz[i*3]+=norm.getX(i)*thickness;
  xyz[i*3+1]+=norm.getY(i)*thickness;
  xyz[i*3+2]+=norm.getZ(i)*thickness;
  if(kind==='shoes'){xyz[i*3+1]=Math.max(box.min.y,xyz[i*3+1]);if(profile&&xyz[i*3+2]>center.z)xyz[i*3+2]=center.z+(xyz[i*3+2]-center.z)*profile.toe;}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(xyz,3));
 for(const key of ['skinIndex','skinWeight','uv'])if(original.getAttribute(key))g.setAttribute(key,original.getAttribute(key).clone());
 const idx=byMaterial.flat();g.setIndex(idx);let start=0;byMaterial.forEach((list,i)=>{if(list.length)g.addGroup(start,list.length,i);start+=list.length;});g.computeVertexNormals();
 g.morphTargetsRelative=original.morphTargetsRelative;
 const morphs=Object.entries(source.morphTargetDictionary||{}).filter(([name])=>/^Body_(Chubby|Skinny|Muscle)$/.test(name));
 for(const [attribute,values] of Object.entries(original.morphAttributes||{})){
  const chosen=morphs.map(([name,i])=>{if(!values[i])return null;const clone=values[i].clone();clone.name=name;return clone;}).filter(Boolean);
  if(chosen.length===morphs.length&&chosen.length)g.morphAttributes[attribute]=chosen;
 }
 const cloth=new THREE.Color(color),dark=cloth.clone().multiplyScalar(.63);
 const materials=[new THREE.MeshStandardMaterial({color:cloth,roughness:style==='dress-shoes'?.38:style==='puffer-jacket'?.48:style==='runner-shoes'?.65:.8}),new THREE.MeshStandardMaterial({color:'#f5f2ea',roughness:.82}),new THREE.MeshStandardMaterial({color:profile?.band==='bubble'?'#86bacb':'#733e49',roughness:profile?.band==='bubble'?.28:.65}),new THREE.MeshStandardMaterial({color:dark,roughness:.7})];
 if(variant?.accent){materials[1].color.set(variant.accent);if(kind==='shoes')materials[3].color.set(cloth.clone().multiplyScalar(.77));}
 if(style==='graphic-tee'&&variant?.print){
  // Project the design into body-local front-chest space, not the unrelated skin UV atlas.
  const uv=new Float32Array(count*2);for(let i=0;i<count;i++){uv[2*i]=.5+(xyz[3*i]-center.x)/(size.x*.34);uv[2*i+1]=((xyz[3*i+1]-box.min.y)/size.y-.53)/.22;}
  g.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  materials[2].color.set('#ffffff');materials[2].map=makeGraphicTexture(variant);
 }
 const mesh=new THREE.SkinnedMesh(g,materials);mesh.name='ZW_OriginalGarment_'+style;mesh.userData.zwOriginalWearable=true;
 mesh.position.copy(source.position);mesh.quaternion.copy(source.quaternion);mesh.scale.copy(source.scale);mesh.bindMode=source.bindMode;mesh.bind(source.skeleton,source.bindMatrix);
 for(const [name,i] of Object.entries(mesh.morphTargetDictionary||{}))mesh.morphTargetInfluences[i]=source.morphTargetInfluences?.[source.morphTargetDictionary[name]]||0;
 mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true;source.parent.add(mesh);return mesh;
}
export function applyOriginalWearables(instance,custom){
 const selected=[['modularTop','topTexture','ZW_Top_TShirt'],['modularBottom','bottomTexture','ZW_Bottom_Jeans'],['modularShoes','shoesTexture','ZW_Shoes_Basketball']];
 const source=bodyTemplate(instance.model);
 for(const [slot,texture,fallback] of selected){
  const style=custom[slot];if(!isOriginal(style))continue;
  let ok=false;try{if(source)ok=!!makeGarment(source,style,variantFor(style,custom[texture]));}catch(error){console.warn('[wearables] fit fallback',style,error);}
  if(!ok){const node=instance.model.getObjectByName(fallback);if(node)node.visible=true;}
 }
}
