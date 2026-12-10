// Headless geometry/rig regression, separate from visual browser acceptance.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {buildHair,HAIRSTYLES} from '../src/avatar.js';
import {PLAYER_AVATAR_CATALOG,ORIGINAL_HEADWEAR,ensurePlayerCustom} from '../src/config/playerAvatarCatalog.js';
import {ORIGINAL_GARMENTS,applyOriginalWearables,removeOriginalWearables} from '../src/runtime/OriginalWearables.js';

const finiteBox=object=>{
 object.updateMatrixWorld(true);
 const box=new THREE.Box3().setFromObject(object);
 assert(!box.isEmpty(),'geometry must not be empty');
 assert([...box.min.toArray(),...box.max.toArray()].every(Number.isFinite),'finite geometry bounds');
 return box;
};
for(const style of [...HAIRSTYLES,...ORIGINAL_HEADWEAR]){
 const hair=buildHair(style.id,'#34271f');
 const bounds=finiteBox(hair);
 assert(bounds.max.y>0,'hair/headwear must reach the crown: '+style.id);
 assert(bounds.min.y>-1.5&&bounds.max.y<1.5,'hair must stay within the authored head/shoulder envelope: '+style.id);
 hair.traverse(n=>{if(n.isMesh)n.geometry.dispose();});
}

// Remove texture bindings only for Node: keep the exact shipped mesh, joints,
// weights, morph attributes, and compressed geometry. No fake test body.
const bytes=await readFile(new URL('../public/assets/models/characters/player/sunbox-male-free.glb',import.meta.url));
const jsonSize=bytes.readUInt32LE(12),binaryHeader=20+jsonSize;
const gltf=JSON.parse(bytes.toString('utf8',20,binaryHeader).trim());
delete gltf.materials;delete gltf.textures;delete gltf.images;delete gltf.samplers;
for(const mesh of gltf.meshes||[])for(const primitive of mesh.primitives||[])delete primitive.material;
const text=Buffer.from(JSON.stringify(gltf),'utf8'),padded=Buffer.alloc(Math.ceil(text.length/4)*4,0x20);
text.copy(padded);
const binary=bytes.subarray(binaryHeader);
const header=Buffer.alloc(20);header.write('glTF',0,'ascii');header.writeUInt32LE(2,4);header.writeUInt32LE(header.length+padded.length+binary.length,8);header.writeUInt32LE(padded.length,12);header.writeUInt32LE(0x4e4f534a,16);
const buffer=Buffer.concat([header,padded,binary]);
await MeshoptDecoder.ready;
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const loaded=await loader.parseAsync(buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.byteLength),'');
const model=loaded.scene;
const body=model.getObjectByName('ZW_Player_Body');
assert(body,'shipped body rig must be present');
let source=null;
body.traverse(n=>{if(n.isSkinnedMesh&&n.geometry?.getAttribute('skinIndex')&&(!source||n.geometry.attributes.position.count>source.geometry.attributes.position.count))source=n;});
assert(source,'original garments require an actual weighted body mesh');
const mappings={top:['modularTop','topTexture'],bottom:['modularBottom','bottomTexture'],shoes:['modularShoes','shoesTexture']};
const choices=Object.entries(ORIGINAL_GARMENTS);
for(const [style,kind] of choices){
 const [slot,texture]=mappings[kind],variant=PLAYER_AVATAR_CATALOG.variants[style][0];
 const custom=ensurePlayerCustom({[slot]:style,[texture]:variant.id,retailUnlocks:[style+':'+variant.id]});
 for(const mass of [-1,0,1]){
  removeOriginalWearables(model);
  for(const [name,index] of Object.entries(source.morphTargetDictionary||{})){
   if(name==='Body_Chubby')source.morphTargetInfluences[index]=Math.max(0,mass);
   if(name==='Body_Skinny')source.morphTargetInfluences[index]=Math.max(0,-mass);
   if(name==='Body_Muscle')source.morphTargetInfluences[index]=.75;
  }
  applyOriginalWearables({model},custom);
  const matches=[];model.traverse(n=>{if(n.userData.zwOriginalWearable&&n.name==='ZW_OriginalGarment_'+style)matches.push(n);});
  assert.equal(matches.length,1,'one actual garment, not a fallback: '+style);
  const garment=matches[0];
  assert(garment.isSkinnedMesh&&garment.skeleton===source.skeleton,'share deform skeleton: '+style);
  assert(garment.geometry.index.count>=3,'nonempty garment triangles: '+style);
  assert(garment.geometry.attributes.position.array.every(Number.isFinite),'finite garment positions: '+style);
  if(style==='graphic-tee'){
   assert(garment.geometry.groups.some(g=>g.materialIndex===2&&g.count>0),'graphic must cover visible front-chest triangles');
   assert(garment.material[2].map?.isDataTexture,'graphic must be a rendered texture, not just a catalog label');
   const pixels=garment.material[2].map.image.data,first=pixels.slice(0,3);
   let different=false;for(let i=0;i<pixels.length;i+=4){if(pixels[i]!==first[0]||pixels[i+1]!==first[1]||pixels[i+2]!==first[2]){different=true;break;}}
   assert(different,'graphic must include actual ink and background colors');
  }
  for(const [name,index] of Object.entries(garment.morphTargetDictionary||{})){
   assert.equal(garment.morphTargetInfluences[index],source.morphTargetInfluences[source.morphTargetDictionary[name]],'body morph parity: '+style+' '+name);
  }
 }
}
// Verify Electric Pop uses both actual material colors on each selected shoe.
removeOriginalWearables(model);
const electric=PLAYER_AVATAR_CATALOG.variants['air-retro'].find(v=>v.id==='palette-electric');
applyOriginalWearables({model},ensurePlayerCustom({modularShoes:'air-retro',shoesTexture:electric.id,retailUnlocks:['air-retro:'+electric.id]}));
let electricMesh;model.traverse(n=>{if(n.name==='ZW_OriginalGarment_air-retro')electricMesh=n;});
assert(electricMesh&&electricMesh.material[0].color.getHexString()===electric.swatch.slice(1));
assert(electricMesh.material[1].color.getHexString()===electric.accent.slice(1));
assert(electricMesh.geometry.groups.some(g=>g.materialIndex===1&&g.count>0),'accent must have visible shoe geometry');
removeOriginalWearables(model);
let remaining=0;model.traverse(n=>{if(n.userData.zwOriginalWearable)remaining++;});
assert.equal(remaining,0,'outfit changes must remove old garment meshes');
console.log('[wearable-rig] '+choices.length+' garment styles across 3 body masses; headwear geometry and shared rig checked. Browser clipping and animations still require visual review.');
