// Structural and semantic triage for all repository GLBs. A pass here does
// NOT certify appearance; candidate templates require visual review.
import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const MODELS = join(ROOT, 'public/assets/models');
function walk(dir) {
  return readdirSync(dir,{withFileTypes:true}).flatMap(e=>{
    const path=join(dir,e.name);
    return e.isDirectory()?walk(path):/\.glb$/i.test(e.name)?[path]:[];
  });
}
export function readGlb(path){
  const b=readFileSync(path);
  if(b.length<20 || b.toString('ascii',0,4)!=='glTF' ||
    b.readUInt32LE(4)!==2 || b.readUInt32LE(8)!==b.length)throw Error('invalid GLB header or length');
  let offset=12,doc=null,binLength=null;
  while(offset<b.length){
    if(offset+8>b.length)throw Error('incomplete chunk header');
    const n=b.readUInt32LE(offset),type=b.readUInt32LE(offset+4);offset+=8;
    if(n%4||offset+n>b.length)throw Error('invalid chunk length');
    if(type===0x4e4f534a){
      if(doc||offset!==20)throw Error('invalid JSON chunk order');
      doc=JSON.parse(b.toString('utf8',offset,offset+n).trimEnd());
    }else if(type===0x004e4942){
      if(binLength!==null)throw Error('duplicate binary chunk');
      binLength=n;
    }
    offset+=n;
  }
  if(!doc||doc.asset?.version!=='2.0')throw Error('missing glTF 2.0 document');
  const buffers=doc.buffers||[],views=doc.bufferViews||[],accessors=doc.accessors||[];
  if(buffers[0]&&!buffers[0].uri&&((binLength===null&&buffers[0].byteLength>0)||
    (binLength!==null&&(buffers[0].byteLength>binLength||binLength-buffers[0].byteLength>3))))
    throw Error('invalid embedded buffer size');
  for(const v of views){
    const size=buffers[v.buffer]?.byteLength;
    if(!Number.isInteger(size)||!Number.isInteger(v.byteLength)||v.byteLength<0||
      !Number.isInteger(v.byteOffset??0)||(v.byteOffset??0)<0||(v.byteOffset??0)+v.byteLength>size)
      throw Error('out-of-bounds buffer view');
  }
  const meshes=doc.meshes||[],nodes=doc.nodes||[],materials=doc.materials||[];
  if(!meshes.length||!nodes.some(n=>Number.isInteger(n.mesh)))throw Error('no renderable mesh nodes');
  const counts={meshes:meshes.length,materials:materials.length,primitives:0,triangles:0};
  const shape=[];
  for(const m of meshes)for(const p of m.primitives||[]){
    const a=accessors[p.attributes?.POSITION];
    if(!a||a.type!=='VEC3'||!Number.isInteger(a.count)||a.count<=0)
      throw Error('primitive lacks valid position accessor');
    if(a.min&&a.max&&(!a.min.every(Number.isFinite)||!a.max.every(Number.isFinite)||
      a.min.some((x,i)=>x>a.max[i])))throw Error('invalid position bounds');
    const n=p.indices===undefined?a.count:accessors[p.indices]?.count;
    if(!Number.isInteger(n)||n<=0)throw Error('invalid primitive count');
    const mode=p.mode??4;
    if(mode===4)counts.triangles+=Math.floor(n/3);
    else if(mode===5||mode===6)counts.triangles+=Math.max(0,n-2);
    counts.primitives++;
    shape.push([mode,a.count,n]);
  }
  if(!counts.primitives)throw Error('no geometry primitives');
  const names=nodes.filter(n=>Number.isInteger(n.mesh)).map(n=>String(n.name||''));
  const templates=names.filter(n=>/qa_component_\d+/i.test(n));
  const genericCore=names.filter(n=>/__(?:primary_body|secondary_assembly|primary_massing|primary_span|enclosure|base_relationship)(?:\.\d+)?$/i.test(n));
  const signature=createHash('sha256').update(JSON.stringify([names.map(n=>n.replace(/\.\d+$/,'')).sort(),shape.sort()])).digest('hex');
  return {doc,names,counts,bytes:b.length,templateEvidence:templates.length>0&&genericCore.length>0,
    markerCount:templates.length,signature};
}

const REPAIRED = [
  ['modular_prop/vehicle_harbor_skiff_a_v01.glb',['shaped port and starboard hull','V bottom and chine','open fishing bench','outboard cowling']],
  ['modular_prop/vehicle_harbor_rental_boat_a_v01.glb',['shaped port and starboard hull','sloped windscreen','forward lounge cushion','outboard cowling']],
  ['modular_prop/vehicle_harbor_patrol_boat_a_v01.glb',['shaped port and starboard hull','wheelhouse canopy','radar array','outboard cowling']],
  ['modular_prop/prop_harbor_life_ring_a_v01.glb',['flotation section 0','perimeter grab rope','ring support bracket']],
  ['building_shell/building_breakwater_lighthouse_exterior_v01.glb',['tapered masonry band 0','gallery floor','Fresnel lens','tapered lantern roof']],
];
export function verifyHarborRepairs(){
  const signatures=new Set();
  for(const [path,required] of REPAIRED){
    const m=readGlb(join(MODELS,'generated/fishing-harbor',path));
    if(m.templateEvidence||m.markerCount)throw Error(path+': generic QA marker geometry returned');
    for(const name of required)if(!m.names.includes(name))throw Error(path+': missing '+name);
    if(m.counts.triangles<100||m.counts.materials<3)throw Error(path+': unexpectedly sparse geometry');
    if(signatures.has(m.signature))throw Error(path+': repeated mesh signature');
    signatures.add(m.signature);
  }
  return REPAIRED.length;
}
export function auditAll(){
  const paths=walk(MODELS),invalid=[],templateCandidates=[],groups=new Map();
  for(const path of paths){
    const rel=relative(ROOT,path).replaceAll('\\','/');
    try{
      const m=readGlb(path);
      if(m.templateEvidence)templateCandidates.push({path:rel,markers:m.markerCount,...m.counts});
      const bucket=groups.get(m.signature)||[];
      bucket.push(rel);groups.set(m.signature,bucket);
    }catch(e){invalid.push({path:rel,reason:e.message});}
  }
  const repeatedSignatures=[...groups.values()].filter(paths=>paths.length>1)
    .sort((a,b)=>b.length-a.length);
  const report={generatedAt:new Date().toISOString(),scope:'structural and template-risk triage; no aesthetic certification',
    totalGlbs:paths.length,structurallyReadable:paths.length-invalid.length,invalid,
    templateCandidateCount:templateCandidates.length,templateCandidates,
    repeatedSignatureGroupCount:repeatedSignatures.length,repeatedSignatures,
    repairedHarborVerified:verifyHarborRepairs()};
  const out=join(ROOT,'reports/asset-factory');
  mkdirSync(out,{recursive:true});
  writeFileSync(join(out,'model-identity-audit.json'),JSON.stringify(report,null,2)+'\n');
  console.log('[identity-audit]',JSON.stringify({totalGlbs:report.totalGlbs,invalid:invalid.length,templateCandidates:templateCandidates.length,
    repeatedSignatureGroups:repeatedSignatures.length,repairedHarborVerified:report.repairedHarborVerified}));
  return report;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  if(process.argv.includes('--harbor-only'))console.log('[identity-audit] verified '+verifyHarborRepairs()+' replacement maritime GLBs');
  else auditAll();
}
