// ─────────────────────────────────────────────────────────────────────────────
// StreetscapeLayer.js — Phase 6C ready-asset placement with safe fallbacks.
//
// The layer searches the live Asset Lab registry by stable aliases. A generated
// GLB is used only when it is indexed and loadable. Missing pieces become compact
// procedural stand-ins and are listed in the placement report for the final pass.
// ─────────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';
import { assetRuntimeRegistry } from '../runtime/AssetRuntimeRegistry.js';
import { loadRegisteredAsset } from '../assets.js';
import { RoadNetwork } from './RoadNetwork.js';
import { STARTER_TOWN_RUNTIME_PLAN } from '../config/starterTownRuntimePlan.js';
const STREET_NETWORK=new RoadNetwork(STARTER_TOWN_RUNTIME_PLAN.routes);
export function streetscapeRoadClear(x,z,radius=3){
 return STREET_NETWORK.segments.every(segment=>{
   const dx=segment.end.x-segment.start.x,dz=segment.end.z-segment.start.z,ll=dx*dx+dz*dz;
   const t=ll?Math.max(0,Math.min(1,((x-segment.start.x)*dx+
       (z-segment.start.z)*dz)/ll)):0;
   return Math.hypot(x-segment.start.x-t*dx,z-segment.start.z-t*dz)>
     segment.width/2+radius;
 });
}
export function placeStreetscapeSafely(placement){
 const radius=placement.type==='districtSign'?5:
   placement.type==='shelter'?3:placement.type==='loadingCrate'?3:1.8;
 if(streetscapeRoadClear(placement.x,placement.z,radius))return placement;
 const bearings=[[0,-1],[0,1],[-1,0],[1,0],[-1,-1],[1,1],[1,-1],[-1,1]];
 for(const distance of [14,22,30,42,56,75])for(const [dx,dz]of bearings){
   const x=placement.x+dx*distance,z=placement.z+dz*distance;
   if(Math.abs(x)>980||Math.abs(z)>980)continue;
   if(streetscapeRoadClear(x,z,radius+1.5))return {...placement,x,z,relocated:true};
 }
 return null; // Never leave a sign in a travel lane.
}


const TYPES = Object.freeze({
  hydrant: Object.freeze({ aliases: ['starter-town-fire-hydrant', 'fire hydrant', 'fire-hydrant', 'hydrant'], targetHeight: 0.9, color: '#b83d32' }),
  shelter: Object.freeze({ aliases: ['starter-town-bus-shelter', 'bus shelter', 'bus-shelter'], targetHeight: 2.7, color: '#4d6674' }),
  districtSign: Object.freeze({ aliases: ['starter-town-district-sign', 'district sign', 'district-sign'], targetHeight: 2.4, color: '#7a6345' }),
  mailbox: Object.freeze({ aliases: ['starter-town-mailbox', 'mailbox'], targetHeight: 1.15, color: '#405b78' }),
  bollard: Object.freeze({ aliases: ['starter-town-bollard', 'bollard'], targetHeight: 0.9, color: '#6e747c' }),
  fuelPump: Object.freeze({ aliases: ['starter-town-fuel-pump', 'fuel pump', 'fuel-pump'], targetHeight: 1.8, color: '#c2b05d' }),
  guardrail: Object.freeze({ aliases: ['starter-town-guardrail', 'guardrail'], targetHeight: 0.75, color: '#969ca2' }),
  loadingCrate: Object.freeze({ aliases: ['starter-town-loading-crate', 'loading crate', 'loading-crate'], targetHeight: 1.1, color: '#8a6545' }),
});

const PLACEMENTS = Object.freeze([
  // District entry markers
  { id: 'sign-dreamdrop-west', type: 'districtSign', x: -345, z: -120, rotationY: Math.PI / 2 },
  { id: 'sign-market-north', type: 'districtSign', x: -110, z: 235, rotationY: 0 },
  { id: 'sign-northworks-south', type: 'districtSign', x: -450, z: -365, rotationY: 0 },
  { id: 'sign-scholar-east', type: 'districtSign', x: -365, z: -35, rotationY: Math.PI / 2 },
  { id: 'sign-civic-west', type: 'districtSign', x: 225, z: -280, rotationY: Math.PI / 2 },
  { id: 'sign-eastgate-west', type: 'districtSign', x: 365, z: 250, rotationY: Math.PI / 2 },
  { id: 'sign-parkside-north', type: 'districtSign', x: 420, z: 425, rotationY: 0 },
  { id: 'sign-willowbend-north', type: 'districtSign', x: 0, z: 625, rotationY: 0 },
  { id: 'sign-westside-east', type: 'districtSign', x: -365, z: 470, rotationY: Math.PI / 2 },

  // Hydrants near functional parcels and crossings
  { id: 'hydrant-frostbox', type: 'hydrant', x: -143, z: -104 },
  { id: 'hydrant-chicken', type: 'hydrant', x: 165, z: -130 },
  { id: 'hydrant-school', type: 'hydrant', x: -655, z: 15 },
  { id: 'hydrant-police', type: 'hydrant', x: 565, z: -260 },
  { id: 'hydrant-market', type: 'hydrant', x: -25, z: 320 },
  { id: 'hydrant-parkside', type: 'hydrant', x: 500, z: 430 },

  // Transit shelters on major routes
  { id: 'shelter-dreamdrop-west', type: 'shelter', x: -430, z: -90, rotationY: Math.PI / 2 },
  { id: 'shelter-dreamdrop-east', type: 'shelter', x: 430, z: -150, rotationY: -Math.PI / 2 },
  { id: 'shelter-market', type: 'shelter', x: 25, z: 390, rotationY: Math.PI },
  { id: 'shelter-civic', type: 'shelter', x: 520, z: -145, rotationY: 0 },
  { id: 'shelter-eastgate', type: 'shelter', x: 710, z: 55, rotationY: Math.PI },

  // Willowbend mailboxes
  { id: 'mailbox-home', type: 'mailbox', x: 30, z: 800, rotationY: Math.PI },
  { id: 'mailbox-willow-west', type: 'mailbox', x: -175, z: 735, rotationY: Math.PI },
  { id: 'mailbox-willow-east', type: 'mailbox', x: 125, z: 790, rotationY: Math.PI },

  // Civic/market bollards
  ...[-2, -1, 0, 1, 2].map((index) => ({ id: `bollard-police-${index}`, type: 'bollard', x: 600 + index * 4, z: -258 })),
  ...[-2, -1, 0, 1, 2].map((index) => ({ id: `bollard-market-${index}`, type: 'bollard', x: -35 + index * 4, z: 300 })),

  // 6twelve pumps
  ...[-3, -1, 1, 3].map((index) => ({ id: `pump-6twelve-${index}`, type: 'fuelPump', x: 832 + index * 8, z: 205, rotationY: Math.PI / 2 })),

  // Gateway guardrail samples
  ...[-3, -2, -1, 0, 1, 2, 3].map((index) => ({ id: `guardrail-north-${index}`, type: 'guardrail', x: 18, z: -930 - index * 26, rotationY: 0, scaleZ: 1.8 })),
  ...[-3, -2, -1, 0, 1, 2, 3].map((index) => ({ id: `guardrail-east-${index}`, type: 'guardrail', x: 930 + index * 26, z: -18, rotationY: Math.PI / 2, scaleZ: 1.8 })),

  // Service/loading crates
  { id: 'crate-chicken-1', type: 'loadingCrate', x: 205, z: -105 },
  { id: 'crate-market-1', type: 'loadingCrate', x: -100, z: 500 },
  { id: 'crate-block-supply-1', type: 'loadingCrate', x: -535, z: 315 },
  { id: 'crate-garage-1', type: 'loadingCrate', x: -70, z: -600 },
]);

function resolveModel(type) {
  const config = TYPES[type];
  if (!config) return null;
  for (const alias of config.aliases) {
    const direct = assetRuntimeRegistry.resolve(alias);
    if (direct?.kind === 'model') return direct;
  }
  const terms = config.aliases.map((value) => value.toLowerCase().replace(/[^a-z0-9]/g, ''));
  return [...assetRuntimeRegistry.records.values()].find((record) => {
    if (record.kind !== 'model') return false;
    const haystack = `${record.id} ${record.name} ${record.path}`.toLowerCase().replace(/[^a-z0-9]/g, '');
    return terms.some((term) => term && haystack.includes(term));
  }) || null;
}

function fallback(type) {
  // Recognizable grounded street furniture; no anonymous box or cylinder clones.
  const group=new THREE.Group();group.name='ZW_StreetscapeFallback_'+type;group.userData.placeholder=true;
  const material=c=>new THREE.MeshStandardMaterial({color:c,roughness:.82});
  const box=(w,h,d,x,y,z,c)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material(c));m.position.set(x,y,z);group.add(m);return m;};
  const cyl=(r,h,x,y,z,c)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,12),material(c));m.position.set(x,y,z);group.add(m);return m;};
  const dark='#41484b',silver='#a9b2b5',red='#b83d32',blue='#315d83';
  if(type==='hydrant'){
    cyl(.22,.12,0,.06,0,red);cyl(.16,.62,0,.37,0,red);cyl(.21,.12,0,.72,0,red);
    for(const sign of [-1,1]){const n=cyl(.11,.21,sign*.19,.43,0,red);n.rotation.z=Math.PI/2;}
    cyl(.08,.06,0,.81,0,silver);
  }else if(type==='bollard'){
    cyl(.17,.1,0,.05,0,dark);cyl(.11,.72,0,.46,0,dark);cyl(.115,.1,0,.68,0,'#f5c952');
  }else if(type==='mailbox'){
    cyl(.065,.7,0,.35,0,dark);box(.46,.34,.62,0,.87,0,blue);box(.46,.12,.62,0,1.10,0,blue);
    box(.30,.025,.035,0,.96,.324,dark);box(.04,.18,.12,.25,.98,0,red);
  }else if(type==='fuelPump'){
    box(.72,.12,.65,0,.06,0,dark);box(.62,1.52,.45,0,.88,0,'#e0d9cb');
    box(.47,.35,.025,0,1.25,.238,dark);box(.26,.1,.03,0,1.26,.257,'#89b5ae');
    box(.09,.6,.12,.37,.65,.05,dark);box(.35,.16,.48,0,1.72,0,red);
  }else if(type==='guardrail'){
    for(const z of [-2,0,2])box(.13,.78,.14,0,.39,z,silver);
    box(.18,.24,5,0,.61,0,silver);box(.19,.06,5,0,.73,0,dark);
  }else if(type==='loadingCrate'){
    box(.95,.85,.95,0,.48,0,'#8c6846');
    for(const x of [-.39,.39])for(const z of [-.39,.39])box(.13,.95,.13,x,.49,z,'#b38c60');
    for(const y of [.1,.8]){box(1,.12,.12,0,y,.48,'#b38c60');box(1,.12,.12,0,y,-.48,'#b38c60');}
  }else if(type==='shelter'){
    for(const x of [-1.75,1.75])for(const z of [-.55,.55])box(.1,2.5,.1,x,1.25,z,dark);
    box(3.8,.15,1.55,0,2.55,0,blue);box(3.5,1.5,.06,0,1.5,-.58,'#9dbac1');
    box(2.6,.12,.45,0,.52,-.25,'#8a6647');for(const x of [-1,1])box(.12,.52,.33,x,.26,-.25,dark);
  }else{
    for(const x of [-.65,.65])box(.12,2,.12,x,1,0,dark);
    box(1.8,.85,.14,0,1.85,0,'#365e68');box(1.55,.07,.02,0,2.13,.08,'#e9d6a4');
    box(1.25,.07,.02,0,1.9,.08,'#e9d6a4');
  }
  return group;
}

function normalize(model, targetHeight) {
  model.updateWorldMatrix(true, true);
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  if (!Number.isFinite(size.y) || size.y < 0.001) return false;
  const scale = targetHeight / size.y;
  model.scale.multiplyScalar(scale);
  model.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
  model.updateWorldMatrix(true, true);
  return true;
}

async function templateFor(type, renderer, report) {
  const record = resolveModel(type);
  // The legacy generated library contains geometry clones across unrelated types.
  // Use the purpose-built local furniture until a curated asset is supplied.
  if (record && /\/curated\//.test(record.path || '')) {
    const loaded = await loadRegisteredAsset(record.id, renderer);
    if (loaded?.scene) {
      const template = loaded.scene.clone(true);
      if (normalize(template, TYPES[type].targetHeight)) {
        report.assetTypes[type] = record.id;
        return template;
      }
    }
    report.failedAssets.push(record.id);
  }
  report.fallbackTypes.push(type);
  const procedural = fallback(type);
  normalize(procedural, TYPES[type].targetHeight);
  return procedural;
}

export async function buildStreetscapeLayer({
  renderer = null,
  placements = PLACEMENTS,
  heightAt = () => 0,
} = {}) {
  await assetRuntimeRegistry.load();
  const group = new THREE.Group();
  group.name = 'ZW_StarterStreetscape';
  const report = { placed: 0, assetInstances: 0, fallbackInstances: 0, assetTypes: {}, fallbackTypes: [], failedAssets: [] };
  const templates = new Map();

  for (const type of [...new Set(placements.map((placement) => placement.type))]) {
    templates.set(type, await templateFor(type, renderer, report));
  }

  report.relocated=0;report.skippedUnsafe=0;
  for (const original of placements) {
    const placement=placeStreetscapeSafely(original);
    if(!placement){report.skippedUnsafe++;continue;}
    if(placement.relocated)report.relocated++;
    const source = templates.get(placement.type);
    if (!source) continue;
    const object = source.clone(true);
    object.name = `ZW_Streetscape_${placement.id}`;
    object.position.x += placement.x;
    object.position.y += Number(heightAt(placement.x, placement.z)) || 0;
    object.position.z += placement.z;
    object.rotation.y += placement.rotationY || 0;
    if (placement.scaleZ) object.scale.z *= placement.scaleZ;
    object.userData.placementId = placement.id;
    object.userData.streetscapeType = placement.type;
    object.traverse((node) => {
      if (!node.isMesh) return;
      node.castShadow = false;
      node.receiveShadow = true;
    });
    // Check the loaded object's ACTUAL footprint after its transform, not a guessed radius.
    object.updateWorldMatrix(true,true);
    const bounds=new THREE.Box3().setFromObject(object);
    const size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
    if(!streetscapeRoadClear(center.x,center.z,Math.hypot(size.x,size.z)/2+0.5)){
      report.skippedUnsafe++;continue;
    }
    group.add(object);
    report.placed += 1;
    if (object.userData.placeholder || source.userData.placeholder) report.fallbackInstances += 1;
    else report.assetInstances += 1;
  }

  report.fallbackTypes = [...new Set(report.fallbackTypes)];
  report.failedAssets = [...new Set(report.failedAssets)];
  group.userData.placementReport = report;
  group.userData.snapshot = () => Object.freeze({ ...report, assetTypes: { ...report.assetTypes }, fallbackTypes: [...report.fallbackTypes], failedAssets: [...report.failedAssets] });
  return { group, report, templates };
}

export { PLACEMENTS as STARTER_TOWN_STREETSCAPE_PLACEMENTS, TYPES as STREETSCAPE_ASSET_TYPES };
export default buildStreetscapeLayer;
