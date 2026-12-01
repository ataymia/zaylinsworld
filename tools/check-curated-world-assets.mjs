import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync,existsSync,mkdirSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {CURATED_HARBOR_MODELS,harborModelPath} from '../src/config/curatedHarborAssets.js';
import {pushOffRoad,clearOfRoads} from '../src/config/placementRules.js';
const root=path.resolve('public/assets/models');
const hash=b=>createHash('sha256').update(b).digest('hex');
function walk(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]);}
function parseGLB(file){
 const b=readFileSync(file);assert(b.length>=20,'short GLB');
 assert.equal(b.readUInt32LE(0),0x46546c67,'bad GLB magic');assert.equal(b.readUInt32LE(4),2,'unsupported GLB version');assert.equal(b.readUInt32LE(8),b.length,'length mismatch');
 let j=null,bin=null;for(let off=12;off<b.length;){
  assert(off+8<=b.length,'truncated chunk header');const n=b.readUInt32LE(off),kind=b.readUInt32LE(off+4);assert(n%4===0&&off+8+n<=b.length,'invalid chunk length');const chunk=b.subarray(off+8,off+8+n);
  if(kind===0x4e4f534a){assert(!j&&off===12,'invalid JSON chunk');j=JSON.parse(chunk.toString('utf8'));}
  if(kind===0x004e4942){assert(!bin,'duplicate BIN chunk');bin=chunk;}off+=n+8;
 }
 assert(j?.asset?.version==='2.0','missing glTF version');return {j,bin};
}
function validate(file,j,bin){
 assert(j?.asset?.version==='2.0','missing glTF version');
 const buffers=(j.buffers||[]).map((b,i)=>{
  let size;if(!b.uri){assert(i===0&&bin,'missing binary data');size=bin.length;}
  else if(b.uri.startsWith('data:'))size=Buffer.from(b.uri.split(',')[1],'base64').length;
  else {assert(!/^https?:/i.test(b.uri),'remote dependency');const f=path.resolve(path.dirname(file),decodeURIComponent(b.uri));assert(f.startsWith(root+path.sep)&&existsSync(f),'missing or unsafe buffer URI');size=statSync(f).size;}
  assert(size>=b.byteLength,'short buffer');return size;
 });
 for(const v of j.bufferViews||[]){assert(Number.isInteger(v.buffer)&&buffers[v.buffer]!==undefined,'bad buffer index');assert((v.byteOffset||0)+v.byteLength<=buffers[v.buffer],'bufferView out of bounds');}
 for(const a of j.accessors||[]){assert(Number.isInteger(a.count)&&a.count>0,'invalid accessor count');if(a.bufferView!==undefined)assert(j.bufferViews?.[a.bufferView],'missing accessor view');}
 for(const im of j.images||[]){if(im.bufferView!==undefined)assert(j.bufferViews?.[im.bufferView],'bad image view');if(im.uri&&!im.uri.startsWith('data:')){const f=path.resolve(path.dirname(file),decodeURIComponent(im.uri));assert(f.startsWith(root+path.sep)&&existsSync(f),'missing or unsafe image URI');}}
 for(const node of j.nodes||[])if(node.mesh!==undefined)assert(j.meshes?.[node.mesh],'missing node mesh');
 for(const mesh of j.meshes||[])for(const p of mesh.primitives||[]){assert(j.accessors?.[p.attributes?.POSITION],'missing positions');if(p.indices!==undefined)assert(j.accessors?.[p.indices],'missing indices');if(p.material!==undefined)assert(j.materials?.[p.material],'missing material');}
}
function signature(j,bin){
 const g={nodes:(j.nodes||[]).map(({name,extras,...n})=>n),meshes:(j.meshes||[]).map(m=>(m.primitives||[]).map(({material,extras,...p})=>p)),accessors:j.accessors,bufferViews:j.bufferViews};
 return hash(Buffer.concat([Buffer.from(JSON.stringify(g)),bin||Buffer.alloc(0)]));
}
const models=walk(root).filter(f=>/\.(glb|gltf)$/i.test(f));const invalid=[],duplicates=new Map(),curated=new Map();
for(const file of models){const rel=path.relative(root,file).split(path.sep).join('/');try{
 const {j,bin}=file.endsWith('.glb')?parseGLB(file):{j:JSON.parse(readFileSync(file,'utf8')),bin:null};
 validate(file,j,bin);
 if(bin&&j.meshes?.length){const sig=signature(j,bin);if(!duplicates.has(sig))duplicates.set(sig,[]);duplicates.get(sig).push(rel);
  if(rel.startsWith('curated/')){assert(j.meshes.length>=3&&j.materials?.length>=2,'curated asset lacks component/material variation');curated.set(rel,sig);}
 }
 }catch(error){invalid.push({file:rel,error:error.message});}}
const groups=[...duplicates.values()].filter(g=>g.length>1).sort((a,b)=>b.length-a.length);
mkdirSync('reports',{recursive:true});writeFileSync('reports/world-geometry-audit.json',JSON.stringify({models:models.length,invalid,duplicateGeometryGroups:groups,curated:[...curated.keys()]},null,2));
console.log('Geometry audit:',models.length,'models;',invalid.length,'format/dependency findings;',groups.length,'duplicate geometry groups');
for(const group of groups.slice(0,10))console.log(group.length,'models share geometry:',group.slice(0,4).join(', '));
const required=[...CURATED_HARBOR_MODELS.map(name=>harborModelPath(name,'unused').replace('./assets/models/','')),...['police-station','zaylins-prep','iron-city-gym','chicken-spot','frostbox','kicks-fits','block-supply','auto-haus','city-garage','worktower','zaylins-home'].map(id=>'curated/starter-town/'+id+'.glb')];
for(const rel of required)assert(curated.has(rel),'invalid or missing curated model '+rel);
assert.equal(new Set(required.map(p=>curated.get(p))).size,required.length,'required curated models must not duplicate geometry');
for(let x=-32;x<=32;x++)for(let z=-32;z<=32;z++){const p=pushOffRoad(x,z);assert(clearOfRoads(p.x,p.z,2.89),'road crossing projection failed '+x+','+z);}
console.log('Sixteen required curated models and 4,225 road-clearance checks passed.');
// Legacy findings are diagnostic until individually resolved. Curated regressions fail CI.
