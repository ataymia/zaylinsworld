// ─────────────────────────────────────────────────────────────────────────────
// StarterTownBuildingAssets.js — production GLBs for non-functional parcels.
//
// DistrictMassing owns the stable filler-building layout. This layer keeps those
// placements but replaces the colored boxes with the real modular building
// shells produced by the asset factory. A compact fallback shell is retained so
// a failed model can never punch a hole into the town.
// ─────────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import { assetRuntimeRegistry } from '../runtime/AssetRuntimeRegistry.js';
import { loadRegisteredAsset } from '../assets.js';
import { registerWorldObject } from '../worldCollision.js';
import {buildNeighborhoodArchitecture} from './NeighborhoodArchitecture.js';
import {architectureScaleForParcel} from '../config/worldArchitectureScale.js';
import {RoadNetwork} from './RoadNetwork.js';
import {STARTER_TOWN_RUNTIME_PLAN} from '../config/starterTownRuntimePlan.js';
const frontageNetwork=new RoadNetwork(STARTER_TOWN_RUNTIME_PLAN.routes);

const assetId = (name) => `library:buildings:zta-free-asset-factory:${name.replaceAll('_', '-')}`;

const ASSET_POOLS = Object.freeze({
  'residential-row': Object.freeze([
    'building_starter_house_a_v01',
    'building_starter_house_b_v01',
    'building_starter_house_c_v01',
    'building_starter_townhouse_a_v01',
    'building_starter_duplex_a_v01',
  ]),
  'residential-block': Object.freeze([
    'building_starter_apartment_small_a_v01',
    'building_starter_apartment_mid_a_v01',
    'building_starter_townhouse_a_v01',
  ]),
  'commercial-row': Object.freeze([
    'building_starter_rowshop_a_v01',
    'building_starter_stripmall_module_a_v01',
    'building_starter_corner_store_shell_a_v01',
  ]),
  commercial: Object.freeze([
    'building_starter_corner_store_shell_a_v01',
    'building_starter_barbershop_shell_a_v01',
    'building_starter_laundromat_shell_a_v01',
    'building_starter_pharmacy_shell_a_v01',
    'building_starter_motel_shell_a_v01',
  ]),
  'mixed-use': Object.freeze([
    'building_starter_rowshop_a_v01',
    'building_starter_apartment_mid_a_v01',
    'building_starter_small_office_a_v01',
  ]),
  industrial: Object.freeze([
    'building_starter_warehouse_a_v01',
    'building_starter_warehouse_b_v01',
    'building_starter_utility_shed_a_v01',
  ]),
  office: Object.freeze([
    'building_starter_small_office_a_v01',
    'building_starter_cityhall_annex_shell_a_v01',
    'building_starter_library_shell_a_v01',
  ]),
  civic: Object.freeze([
    'building_starter_cityhall_annex_shell_a_v01',
    'building_starter_library_shell_a_v01',
    'building_starter_fire_rescue_bay_shell_a_v01',
  ]),
  'parking-structure': Object.freeze([
    'building_starter_warehouse_b_v01',
    'building_starter_apartment_mid_a_v01',
  ]),
});

function stableIndex(seed, length) {
  let value = 2166136261;
  for (let index = 0; index < String(seed).length; index++) {
    value ^= String(seed).charCodeAt(index);
    value = Math.imul(value, 16777619);
  }
  return length ? (value >>> 0) % length : 0;
}

function normalizedTemplate(scene) {
  scene.updateWorldMatrix(true, true);
  const box = new THREE.Box3().setFromObject(scene);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  if (![size.x, size.y, size.z].every((value) => Number.isFinite(value) && value > 0.001)) return null;
  const anchor = new THREE.Group();
  scene.position.set(-center.x, -box.min.y, -center.z);
  anchor.add(scene);
  anchor.userData.sourceSize = Object.freeze({ x: size.x, y: size.y, z: size.z });
  return anchor;
}

function fallbackBuilding(placement) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: '#7b7467', roughness: 0.9, metalness: 0.02 }),
  );
  body.position.y = 0.5;
  group.add(body);
  group.userData.sourceSize = Object.freeze({ x: 1, y: 1, z: 1 });
  group.userData.placeholder = true;
  group.userData.fallbackFor = placement.type;
  return group;
}

async function loadTemplates(renderer) {
  // Avoid the known geometry-cloned generated catalog for neighborhood shells.
  const names = [...new Set(Object.values(ASSET_POOLS).flat())];
  const templates = new Map();
  for(const name of names){
    const model=buildNeighborhoodArchitecture(name,stableIndex(name,6));
    const template=normalizedTemplate(model);
    if(template){
      template.userData.assetId=model.userData.assetId;
      templates.set(name,template);
    }
  }
  return templates;
}

function fitToPlacement(object, placement) {
  const source = object.userData.sourceSize || { x: 1, y: 1, z: 1 };
  const target = placement.size;
  const straightFit = Math.min(target.x / source.x, target.z / source.z);
  const rotatedFit = Math.min(target.x / source.z, target.z / source.x);
  const rotate = rotatedFit > straightFit * 1.04;
  const footprintFit = rotate ? rotatedFit : straightFit;
  const heightFit = target.y / source.y;
  const scale = Math.max(0.01, Math.min(footprintFit * 0.92, heightFit * 1.12));
  const nearest=frontageNetwork.nearest(placement.position);
  const dx=(nearest?.point.x??placement.position.x)-placement.position.x;
  const dz=(nearest?.point.z??placement.position.z)-placement.position.z;
  const yaw=Math.abs(dx)>Math.abs(dz)?(dx>0?Math.PI/2:-Math.PI/2):(dz>=0?0:Math.PI);
  const across=Math.abs(Math.sin(yaw))>.5;
  object.rotation.y=yaw;
  const physical=architectureScaleForParcel(source,target,across);
  if(!physical)return null;
  object.scale.set(physical.x,physical.y,physical.z);
  return { rotate:across, scale:1, yaw };
}

export async function buildStarterTownBuildingAssets({
  renderer = null,
  placements = [],
  heightAt = () => 0,
} = {}) {
  const group = new THREE.Group();
  group.name = 'ZW_StarterTownProductionBuildings';
  const templates = await loadTemplates(renderer);
  const report = { placed: 0, productionInstances: 0, fallbackInstances: 0, authoredNeighborhoodInstances:0, uniqueAssets: [] };
  const usedAssets = new Set();
  const renderedPlacements=[];

  for (const placement of placements) {
    const pool = ASSET_POOLS[placement.type] || ASSET_POOLS.commercial;
    const name = pool[stableIndex(placement.id, pool.length)];
    const variant=stableIndex(placement.id,6);
    const styleDistrict=['dreamdrop-district','civic-heights'].includes(placement.districtId)?placement.districtId:'standard';
    const styleFloors=/office/.test(name)?Math.max(3,Math.min(6,placement.floors||3)):0;
    const compact=placement.parcelId.startsWith('dense-block-');
    const key=compact?'compact:'+placement.type+':'+variant:name+':'+styleDistrict+':'+placement.type+':'+variant+':'+styleFloors;
    if(!templates.has(key)){
      const authored=buildNeighborhoodArchitecture(name,variant,{district:placement.districtId,type:placement.type,floors:placement.floors,compact});
      const normalized=normalizedTemplate(authored);
      if(normalized){normalized.userData.assetId=authored.userData.assetId;templates.set(key,normalized);}
    }
    let template=templates.get(key)||templates.get(name);
    let object=template?.clone(true) || fallbackBuilding(placement);
    object.name = `ZW_ProductionBuilding_${placement.id}`;
    let fit = fitToPlacement(object, placement);
    if(!fit){
      // Try another native footprint in the same land-use class; do not shrink doors.
      for(const alternate of pool){const t=templates.get(alternate);if(!t)continue;
        const candidate=t.clone(true);const next=fitToPlacement(candidate,placement);
        if(next){template=t;object=candidate;fit=next;break;}}
    }
    if(!fit)continue; // leave a real yard rather than squeezing a house into a toy
    object.name = `ZW_ProductionBuilding_${placement.id}`;
    object.position.set(
      placement.position.x,
      Number(heightAt(placement.position.x, placement.position.z)) || 0,
      placement.position.z,
    );
    object.userData.placementId = placement.id;
    object.userData.parcelId = placement.parcelId;
    object.userData.districtId = placement.districtId;
    object.userData.assetId = template?.userData.assetId || 'procedural-building-fallback';
    object.userData.fit = fit;
    object.traverse((node) => {
      if (!node.isMesh) return;
      node.castShadow = true;
      node.receiveShadow = true;
    });
    group.add(object);
    object.updateWorldMatrix(true,true);
    const bounds=new THREE.Box3().setFromObject(object),actual=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
    renderedPlacements.push({...placement,position:{x:center.x,z:center.z},size:{x:actual.x,y:actual.y,z:actual.z},yaw:fit.yaw??object.rotation.y});
    report.placed += 1;
    if (template) {
      report.productionInstances += 1;
      report.authoredNeighborhoodInstances += 1;
      usedAssets.add(template.userData.assetId);
    } else {
      report.fallbackInstances += 1;
    }
  }

  // Chunked instancing for repeats, then merge the leftover one-off meshes
  // by material and cell. Detach all original scene graph nodes after baking:
  // thousands of hidden mesh transforms otherwise still cost CPU each frame.
  group.updateWorldMatrix(true,true);
  const originals=[...group.children],batches=new Map(),singles=new Map();
  for(const building of originals){
    const cell=Math.floor(building.position.x/160)+':'+Math.floor(building.position.z/160);
    building.traverse(node=>{
      if(!node.isMesh||Array.isArray(node.material))return;
      const key=node.geometry.uuid+':'+node.material.uuid+':'+cell;
      if(!batches.has(key))batches.set(key,{geometry:node.geometry,material:node.material,nodes:[],cell});
      batches.get(key).nodes.push(node);
    });
  }
  let instancedParts=0,mergedParts=0;
  for(const b of batches.values()){
    if(b.nodes.length>=2){
      const mesh=new THREE.InstancedMesh(b.geometry,b.material,b.nodes.length);
      mesh.name='ZW_ArchitectureBatch_'+instancedParts;mesh.castShadow=true;mesh.receiveShadow=true;
      b.nodes.forEach((node,i)=>mesh.setMatrixAt(i,node.matrixWorld));
      mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();group.add(mesh);instancedParts+=b.nodes.length;
    }else{
      const n=b.nodes[0],m=b.material,key=b.cell+':'+m.color?.getHexString()+':'+m.roughness+':'+m.metalness;
      if(!singles.has(key))singles.set(key,{material:m,nodes:[]});
      singles.get(key).nodes.push(n);
    }
  }
  for(const {material,nodes} of singles.values()){
    const gs=nodes.map(n=>(n.geometry.index?n.geometry.toNonIndexed():n.geometry.clone()).applyMatrix4(n.matrixWorld));
    const geometry=mergeGeometries(gs,false);gs.forEach(g=>g.dispose());
    if(geometry){geometry.computeBoundingSphere();const mesh=new THREE.Mesh(geometry,material);mesh.name='ZW_ArchitectureChunk_'+mergedParts;mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);mergedParts+=nodes.length;}
    else for(const n of nodes){const mesh=new THREE.Mesh(n.geometry,n.material);mesh.matrixAutoUpdate=false;mesh.matrix.copy(n.matrixWorld);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);}
  }
  originals.forEach(o=>group.remove(o));
  report.instancedParts=instancedParts;report.mergedParts=mergedParts;report.renderBatches=group.children.length;
  report.uniqueAssets = [...usedAssets].sort();
  const snapshot = Object.freeze({
    ...report,
    uniqueAssets: Object.freeze([...report.uniqueAssets]),
  });
  group.userData.report = snapshot;
  group.userData.snapshot = () => snapshot;
  let collisionsActive = false;
  const activateCollisions = () => {
    if (collisionsActive) return 0;
    collisionsActive = true;
    group.updateWorldMatrix(true,true);
    for(const placement of renderedPlacements){
      registerWorldObject(null,placement.position.x,placement.position.z,{
        id:'building:'+placement.id,kind:'building',halfExtents:{x:placement.size.x/2,z:placement.size.z/2}
      });
    }
    return renderedPlacements.length;
  };
  group.userData.activateCollisions = activateCollisions;
  return { group, report: snapshot, templates, renderedPlacements, activateCollisions };
}

export { ASSET_POOLS as STARTER_TOWN_BUILDING_ASSET_POOLS };
export default buildStarterTownBuildingAssets;
