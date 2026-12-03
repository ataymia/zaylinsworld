// ─────────────────────────────────────────────────────────────────────────────
// starterTownParcelPlan.js — stable Phase 5G parcel IDs and no-build contracts.
//
// Parcels are gameplay locations, filler massing, parking, parks, purposeful empty
// lots, and future-update reserves. Asset swaps never change these IDs.
// ─────────────────────────────────────────────────────────────────────────────

import { STARTER_TOWN_DISTRICTS, STARTER_TOWN_ROUTES } from './starterTownRuntimePlan.js';
import {resolveConceptZones} from './starterTownConceptPlan.js';
import {ROAD_TIERS} from './worldMapPlan.js';

const freeze = (value) => Object.freeze(value);
const rect = (x, z, w, d) => freeze({ x, z, w, d });
const parcel = (id, districtId, type, x, z, w, d, extra = {}) => freeze({
  id, townId: 'starter-town', districtId, type, bounds: rect(x, z, w, d), ...extra,
});

export const STARTER_TOWN_NO_BUILD_BUFFERS = freeze([
  freeze({ id: 'north-gateway-buffer', type: 'gateway', bounds: rect(0, -1080, 260, 240) }),
  freeze({ id: 'east-gateway-buffer', type: 'gateway', bounds: rect(1080, 0, 240, 260) }),
  freeze({ id: 'beltway-inner-clearance', type: 'road-loop', routeId: 'dreamdrop-beltway', clearance: 22 }),
  freeze({ id: 'northworks-expressway-clearance', type: 'road', routeId: 'northworks-expressway', clearance: 26 }),
  freeze({ id: 'school-loop-safety', type: 'school-zone', routeId: 'school-loop', clearance: 18 }),
  freeze({ id: 'parkside-roundabout-clearance', type: 'roundabout', center: freeze({ x: 420, z: 568 }), radius: 56 }),
]);

export const STARTER_TOWN_FUNCTIONAL_PARCELS = freeze([
  parcel('parcel-frostbox', 'dreamdrop-district', 'commercial', -168, -88, 42, 34, { locationId: 'frostbox', frontageRoute: 'dreamdrop-boulevard', parking: 4, serviceAccess: 'dreamdrop-alley' }),
  parcel('parcel-chicken-spot', 'dreamdrop-district', 'commercial', 192, -152, 46, 38, { locationId: 'chicken-spot', frontageRoute: 'dreamdrop-boulevard', parking: 5, serviceAccess: 'dreamdrop-alley' }),
  parcel('parcel-kicks-fits', 'market-mile', 'commercial', -72, 352, 50, 40, { locationId: 'kicks-fits', frontageRoute: 'kicks-frontage-street', parking: 8, serviceAccess: 'market-service-road' }),
  parcel('parcel-block-supply', 'westside-blocks', 'commercial', -568, 280, 72, 56, { locationId: 'block-supply', frontageRoute: 'block-supply-frontage', parking: 10, loadingBays: 2 }),
  parcel('parcel-auto-haus', 'northworks-auto-row', 'vehicle', -448, -660, 150, 110, { locationId: 'auto-haus', frontageRoute: 'northworks-expressway', parking: 30, loadingBays: 2, testDriveAccess: true }),
  parcel('parcel-city-garage', 'northworks-auto-row', 'service', -112, -616, 110, 86, { locationId: 'city-garage', frontageRoute: 'auto-row-frontage', parking: 12, loadingBays: 4, towAccess: true }),
  parcel('parcel-zaylins-prep', 'scholars-quarter', 'school-campus', -724, 72, 250, 190, { locationId: 'zaylins-prep', frontageRoute: 'scholar-road', parking: 36, dropOffBays: 10, fields: 2 }),
  parcel('parcel-police-station', 'civic-heights', 'civic', 632, -312, 150, 120, { locationId: 'police-station', frontageRoute: 'public-safety-drive', parking: 24, secureParking: 12, serviceAccess: 'civic-service-road' }),
  parcel('parcel-worktower', 'civic-heights', 'office', 664, -20, 120, 100, { locationId: 'worktower', frontageRoute: 'eastgate-parkway', parking: 24, serviceAccess: 'civic-service-road' }),
  parcel('parcel-iron-city-gym', 'parkside-commons', 'recreation', 448, 448, 110, 86, { locationId: 'iron-city-gym', frontageRoute: 'parkside-crescent', parking: 20, trailAccess: true }),
  parcel('parcel-6twelve', 'eastgate-corridor', 'fuel', 832, 232, 150, 110, { locationId: '6twelve', frontageRoute: 'eastgate-frontage-road', parking: 12, fuelPumps: 8, chargingPads: 4, loadingBays: 1 }),
  parcel('parcel-zaylins-home', 'willowbend-residential', 'residential', 48, 828, 42, 48, { locationId: 'zaylins-home', frontageRoute: 'willowbend-home-street', parking: 2, mailbox: true, upgradeable: true }),
  parcel('parcel-dreamdrop-park', 'parkside-commons', 'park', 420, 568, 250, 210, { locationId: 'dreamdrop-park', frontageRoute: 'parkside-crescent', parking: 18, pedestrianPriority: true }),
]);

export const STARTER_TOWN_FILLER_PARCELS = freeze([
  // Dreamdrop mixed-use blocks
  parcel('dd-block-nw-01', 'dreamdrop-district', 'mixed-use', -270, -250, 130, 90, { floors: [3, 7], storefronts: true }),
  parcel('dd-block-n-02', 'dreamdrop-district', 'mixed-use', -40, -250, 150, 92, { floors: [4, 8], storefronts: true }),
  parcel('dd-block-ne-03', 'dreamdrop-district', 'mixed-use', 250, -255, 120, 88, { floors: [2, 6], storefronts: true }),
  parcel('dd-block-w-04', 'dreamdrop-district', 'mixed-use', -280, 5, 120, 120, { floors: [3, 6], courtyard: true }),
  parcel('dd-block-e-05', 'dreamdrop-district', 'mixed-use', 285, 20, 112, 118, { floors: [3, 7], courtyard: true }),

  // Market Mile retail rows and parking
  parcel('mm-retail-west-01', 'market-mile', 'commercial-row', -275, 315, 120, 70, { floors: [1, 4], storefronts: true }),
  parcel('mm-retail-center-02', 'market-mile', 'commercial-row', 60, 315, 150, 70, { floors: [1, 5], storefronts: true }),
  parcel('mm-retail-east-03', 'market-mile', 'commercial-row', 175, 435, 80, 90, { floors: [1, 4], storefronts: true }),
  parcel('mm-parking-west', 'market-mile', 'parking', -255, 520, 150, 70, { stalls: 34 }),
  parcel('mm-parking-east', 'market-mile', 'parking', 95, 525, 160, 70, { stalls: 38 }),

  // Northworks industrial and vehicle service massing
  parcel('nw-yard-west-01', 'northworks-auto-row', 'industrial', -760, -650, 220, 140, { floors: [1, 3], loadingBays: 6 }),
  parcel('nw-yard-central-02', 'northworks-auto-row', 'industrial', -260, -470, 170, 110, { floors: [1, 4], loadingBays: 4 }),
  parcel('nw-yard-east-03', 'northworks-auto-row', 'industrial', 120, -560, 150, 120, { floors: [1, 4], loadingBays: 4 }),
  parcel('nw-truck-lot', 'northworks-auto-row', 'parking', -700, -420, 230, 100, { stalls: 24, heavyVehicle: true }),

  // Scholar's Quarter campus support and housing
  parcel('sq-library-01', 'scholars-quarter', 'civic', -480, -80, 100, 80, { floors: [2, 5], educationSupport: true }),
  parcel('sq-housing-north-02', 'scholars-quarter', 'residential-block', -520, -250, 180, 90, { floors: [2, 4] }),
  parcel('sq-field-support-03', 'scholars-quarter', 'recreation', -860, 190, 140, 90, { fields: 1 }),

  // Civic Heights offices, public space, and structured parking
  parcel('ch-civic-plaza-01', 'civic-heights', 'civic-plaza', 455, -160, 130, 105, { pedestrianPriority: true }),
  parcel('ch-office-north-02', 'civic-heights', 'office', 560, -650, 140, 110, { floors: [5, 12] }),
  parcel('ch-office-east-03', 'civic-heights', 'office', 835, -180, 120, 120, { floors: [4, 10] }),
  parcel('ch-parking-structure', 'civic-heights', 'parking-structure', 790, -500, 110, 90, { floors: [3, 5], stalls: 160 }),

  // Eastgate travel corridor
  parcel('eg-travel-plaza-01', 'eastgate-corridor', 'commercial', 520, 310, 120, 76, { floors: [1, 3], parking: 24 }),
  parcel('eg-roadside-row-02', 'eastgate-corridor', 'commercial-row', 705, 345, 130, 70, { floors: [1, 3] }),
  parcel('eg-park-ride', 'eastgate-corridor', 'parking', 930, 330, 110, 85, { stalls: 42 }),

  // Parkside recreation and low-density edges
  parcel('pc-rec-hall-01', 'parkside-commons', 'recreation', 690, 530, 110, 85, { floors: [1, 3] }),
  parcel('pc-trailhead-02', 'parkside-commons', 'park-support', 300, 760, 80, 60, { parking: 10 }),
  parcel('pc-housing-edge-03', 'parkside-commons', 'residential-block', 770, 790, 150, 100, { floors: [2, 4] }),

  // Willowbend homes and neighborhood services
  parcel('wb-homes-west-01', 'willowbend-residential', 'residential-row', -270, 790, 180, 100, { lots: 6, floors: [1, 2] }),
  parcel('wb-homes-north-02', 'willowbend-residential', 'residential-row', -60, 690, 170, 90, { lots: 5, floors: [1, 2] }),
  parcel('wb-homes-east-03', 'willowbend-residential', 'residential-row', 145, 850, 120, 100, { lots: 4, floors: [1, 2] }),
  parcel('wb-neighborhood-shop', 'willowbend-residential', 'commercial', -250, 655, 70, 55, { floors: [1, 2], parking: 6 }),

  // Westside working neighborhood and alleys
  parcel('ws-walkups-north-01', 'westside-blocks', 'residential-block', -730, 285, 180, 105, { floors: [3, 6] }),
  parcel('ws-walkups-south-02', 'westside-blocks', 'residential-block', -690, 620, 190, 120, { floors: [2, 5] }),
  parcel('ws-corner-row-03', 'westside-blocks', 'mixed-use', -430, 520, 100, 110, { floors: [2, 5], storefronts: true }),
  parcel('ws-community-court', 'westside-blocks', 'recreation', -860, 620, 110, 90, { courts: 2 }),
]);

export const STARTER_TOWN_RESERVE_PARCELS = freeze([
  parcel('reserve-dreamdrop-west', 'dreamdrop-district', 'future-update', -345, 160, 90, 70, { purpose: 'future tutorial or social service' }),
  parcel('reserve-northworks-east', 'northworks-auto-row', 'future-update', 160, -820, 170, 110, { purpose: 'future industrial career' }),
  parcel('reserve-civic-north', 'civic-heights', 'future-update', 790, -780, 140, 110, { purpose: 'future civic expansion' }),
  parcel('reserve-eastgate-gateway', 'eastgate-corridor', 'future-update', 950, 120, 90, 70, { purpose: 'future travel service' }),
  parcel('reserve-parkside-south', 'parkside-commons', 'purposeful-empty', 660, 900, 180, 90, { purpose: 'open event lawn' }),
  parcel('reserve-westside-lot', 'westside-blocks', 'purposeful-empty', -470, 840, 120, 90, { purpose: 'vacant lot and future community build' }),
]);

// Deterministic infill occupies unused plots, not existing functional buildings,
// reserved lots, active streets, or the park/school access buffers.
const INFILL_TYPES = Object.freeze({
  'dreamdrop-district':      ['mixed-use', 54, 44, 83, 11],
  'market-mile':             ['commercial', 46, 42, 90, 7],
  'northworks-auto-row':     ['industrial', 62, 52, 111, 8],
  'scholars-quarter':        ['residential-block', 46, 40, 92, 8],
  'civic-heights':           ['office', 52, 46, 96, 9],
  'eastgate-corridor':       ['commercial', 46, 38, 98, 5],
  'parkside-commons':        ['residential-row', 42, 35, 116, 5],
  'willowbend-residential':  ['residential-row', 40, 34, 82, 9],
  'westside-blocks':         ['residential-block', 48, 42, 92, 11],
});
const existingPlots = [
  ...STARTER_TOWN_FUNCTIONAL_PARCELS,
  ...STARTER_TOWN_FILLER_PARCELS,
  ...STARTER_TOWN_RESERVE_PARCELS,
  ...STARTER_TOWN_NO_BUILD_BUFFERS.filter(p => p.bounds),
];
const overlaps = (a, b, margin = 13) =>
  Math.abs(a.x - b.x) < (a.w + b.w) / 2 + margin &&
  Math.abs(a.z - b.z) < (a.d + b.d) / 2 + margin;
function segmentDistance(x, z, p, q) {
  const dx = q.x - p.x, dz = q.z - p.z, d = dx * dx + dz * dz;
  const t = d ? Math.max(0, Math.min(1, ((x - p.x) * dx + (z - p.z) * dz) / d)) : 0;
  return Math.hypot(x - (p.x + t * dx), z - (p.z + t * dz));
}
function hasStreetClearance(box) {
  const cornerRadius = Math.hypot(box.w, box.d) * 0.5;
  for (const route of STARTER_TOWN_ROUTES) {
    const width = Number(route.width) || (['highway', 'expressway'].includes(route.tier) ? 22 : 12);
    for (let i = 1; i < route.points.length; i++) {
      if (segmentDistance(box.x, box.z, route.points[i-1], route.points[i]) <
        cornerRadius + width/2 + 6) return false;
    }
  }
  return true;
}
function makeInfill() {
  const result = [];
  for (const district of STARTER_TOWN_DISTRICTS) {
    const spec = INFILL_TYPES[district.id];
    if (!spec) continue;
    const [type, w, d, pitch, target] = spec;
    const xs = district.polygon.map(p => p.x), zs = district.polygon.map(p => p.z);
    const xMin = Math.max(-990, Math.min(...xs) + w / 2 + 18);
    const xMax = Math.min(990, Math.max(...xs) - w / 2 - 18);
    const zMin = Math.max(-990, Math.min(...zs) + d / 2 + 18);
    const zMax = Math.min(990, Math.max(...zs) - d / 2 - 18);
    let placed = 0;
    for (let row = 0, z = zMin; z <= zMax && placed < target; row++, z += pitch) {
      for (let x = xMin + (row % 2 ? pitch * 0.35 : 0); x <= xMax && placed < target; x += pitch) {
        const box = rect(Math.round(x), Math.round(z), w, d);
        if (existingPlots.some(p => overlaps(box, p.bounds))) continue;
        if (result.some(p => overlaps(box, p.bounds))) continue;
        if (!hasStreetClearance(box)) continue;
        result.push(parcel('infill-' + district.id + '-' + String(placed).padStart(2, '0'),
          district.id, type, box.x, box.z, w, d, {
            lots: 1, infill: true, floors: type === 'industrial' ? [1, 3]
              : type === 'residential-row' ? [1, 2] : [2, 5],
          }));
        placed++;
      }
    }
  }
  return freeze(result);
}
// Frontage infill is deliberately sampled along actual streets. New lots form
// continuous neighborhood and retail rows, rather than a scatter across fields.
export function makeFrontageInfill(existing=makeInfill()){
 const result=[],reserved=resolveConceptZones().map(z=>({bounds:rect(z.x,z.z,z.w+10,z.d+10)}));
 const targets={'dreamdrop-district':24,'market-mile':20,'northworks-auto-row':18,'scholars-quarter':16,'civic-heights':16,'eastgate-corridor':14,'parkside-commons':18,'willowbend-residential':32,'westside-blocks':26};
 const routePriority=r=>r.tier==='local'?0:r.tier==='main'?1:r.tier==='parkway'?2:3;
 const routes=STARTER_TOWN_ROUTES.filter(r=>['main','local','parkway','service'].includes(r.tier)&&!r.gatewayId).slice().sort((a,b)=>routePriority(a)-routePriority(b));
 for(const district of STARTER_TOWN_DISTRICTS){
   let n=0;const xs=district.polygon.map(p=>p.x),zs=district.polygon.map(p=>p.z);
   const residential=['willowbend-residential','parkside-commons','scholars-quarter','westside-blocks'].includes(district.id);
   const type=residential?'residential-row':INFILL_TYPES[district.id]?.[0]||'commercial';
   const along=residential?28:type==='industrial'?48:35,depth=residential?29:type==='industrial'?42:33;
   for(const r of routes)for(let j=1;j<r.points.length;j++){
     if(n>=targets[district.id])break;
     const a=r.points[j-1],b=r.points[j],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
     if(len<30)continue;
     const horizontal=Math.abs(dx)>=Math.abs(dz),w=horizontal?along:depth,d=horizontal?depth:along;
     const lateral=(r.width||ROAD_TIERS[r.tier]?.width||12)/2+Math.hypot(w,d)/2+8;
     for(let t=along/2+12;t<len-along/2&&n<targets[district.id];t+=along+6)for(const side of [-1,1]){
       const x=Math.round(a.x+dx*t/len-dz/len*lateral*side),z=Math.round(a.z+dz*t/len+dx/len*lateral*side);
       const box=rect(x,z,w,d);
       if(x-w/2<Math.min(...xs)+5||x+w/2>Math.max(...xs)-5||z-d/2<Math.min(...zs)+5||z+d/2>Math.max(...zs)-5)continue;
       if([...existingPlots,...existing,...reserved].some(p=>overlaps(box,p.bounds,6)))continue;
       if(result.some(p=>overlaps(box,p.bounds,4))||!hasStreetClearance(box))continue;
       result.push(parcel('frontage-'+district.id+'-'+n,district.id,type,x,z,w,d,{
         lots:1,infill:true,frontageRoute:r.id,frontage:true,floors:residential?[1,2]:type==='industrial'?[1,2]:[2,4]
       }));n++;
     }
   }
 }
 return freeze(result);
}
const GRID_INFILL=makeInfill();
export const STARTER_TOWN_FRONTAGE_PARCELS=makeFrontageInfill(GRID_INFILL);
// A second, smaller frontage pass fills remaining buildable gaps using
// compact lots, not new random terrain grid positions. Preserve first-pass IDs.
function makeCompactFrontage(existing){
 const result=[],reserved=resolveConceptZones().map(z=>({bounds:rect(z.x,z.z,z.w+10,z.d+10)}));
 for(const district of STARTER_TOWN_DISTRICTS){
  const residential=['willowbend-residential','parkside-commons','scholars-quarter','westside-blocks'].includes(district.id);
  const type=residential?'residential-row':district.id==='northworks-auto-row'?'industrial':district.id==='civic-heights'?'office':district.id==='dreamdrop-district'?'mixed-use':'commercial';
  const along=residential?22:type==='industrial'?36:26,depth=residential?24:type==='industrial'?32:26;
  const xs=district.polygon.map(p=>p.x),zs=district.polygon.map(p=>p.z);let n=0;const perRoute=new Map();
  for(const r of STARTER_TOWN_ROUTES.filter(r=>['main','local','parkway'].includes(r.tier)&&!r.gatewayId))for(let j=1;j<r.points.length;j++){
   if(n>=12)break;
   if((perRoute.get(r.id)||0)>=4)continue;
   const a=r.points[j-1],b=r.points[j],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
   if(len<35)continue;
   const horizontal=Math.abs(dx)>=Math.abs(dz),w=horizontal?along:depth,d=horizontal?depth:along;
   const support=Math.abs(dz/len)*w/2+Math.abs(dx/len)*d/2;
   const lateral=(r.width||ROAD_TIERS[r.tier]?.width||12)/2+support+5;
   for(let t=along/2+10;t<len-along/2&&n<12;t+=Math.max(12,along*.65))for(const side of [-1,1])for(const setback of [0,8,18]){
    if(n>=12||(perRoute.get(r.id)||0)>=4)break;
    const x=Math.round(a.x+dx*t/len-dz/len*(lateral+setback)*side),z=Math.round(a.z+dz*t/len+dx/len*(lateral+setback)*side),box=rect(x,z,w,d);
    if(x-w/2<Math.min(...xs)+4||x+w/2>Math.max(...xs)-4||z-d/2<Math.min(...zs)+4||z+d/2>Math.max(...zs)-4)continue;
    if([...existingPlots,...existing,...reserved].some(p=>overlaps(box,p.bounds,4)))continue;
    if(result.some(p=>overlaps(box,p.bounds,3)))continue;
    if(STARTER_TOWN_ROUTES.some(o=>o.points.slice(1).some((q,k)=>{const a=o.points[k],vx=q.x-a.x,vz=q.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*vx+(z-a.z)*vz)/(vx*vx+vz*vz||1))),rx=x-a.x-vx*t,rz=z-a.z-vz*t,dist=Math.hypot(rx,rz);return dist<(o.width||ROAD_TIERS[o.tier]?.width||12)/2+(dist?Math.abs(rx/dist)*w/2+Math.abs(rz/dist)*d/2:Math.hypot(w,d)/2)+4;})))continue;
    result.push(parcel('compact-frontage-'+district.id+'-'+n++,district.id,type,x,z,w,d,{lots:1,infill:true,frontageRoute:r.id,frontage:true,floors:residential?[1,2]:[2,3]}));perRoute.set(r.id,(perRoute.get(r.id)||0)+1);
   }
  }
 }
 return freeze(result);
}
export const STARTER_TOWN_COMPACT_FRONTAGE_PARCELS=makeCompactFrontage([...GRID_INFILL,...STARTER_TOWN_FRONTAGE_PARCELS]);
// Final dense city blocks: contiguous road-facing plots first, then compact
// back-of-block plots within developed districts. All canonical sites stay fixed.
function denseCityBlocks(existing){
 const result=[],reserved=[...existingPlots,...existing,...resolveConceptZones().map(z=>({bounds:rect(z.x,z.z,z.w+12,z.d+12)}))];
 const routes=STARTER_TOWN_ROUTES.filter(r=>['main','local','parkway','service'].includes(r.tier)&&!r.gatewayId);
 const segments=STARTER_TOWN_ROUTES.flatMap(r=>r.points.slice(1).map((b,i)=>({a:r.points[i],b,w:r.width||ROAD_TIERS[r.tier]?.width||12})));
 const index=new Map(),cell=48;
 function cells(b){const out=[];for(let x=Math.floor((b.x-b.w/2-3)/cell);x<=Math.floor((b.x+b.w/2+3)/cell);x++)for(let z=Math.floor((b.z-b.d/2-3)/cell);z<=Math.floor((b.z+b.d/2+3)/cell);z++)out.push(x+':'+z);return out;}
 function add(b){for(const k of cells(b)){if(!index.has(k))index.set(k,[]);index.get(k).push(b);}}
 reserved.forEach(p=>add(p.bounds));
 function clear(b){if(cells(b).some(k=>(index.get(k)||[]).some(p=>overlaps(b,p,2.2))))return false;
  for(const {a,q,b:en,w} of segments){const dx=en.x-a.x,dz=en.z-a.z,t=Math.max(0,Math.min(1,((b.x-a.x)*dx+(b.z-a.z)*dz)/(dx*dx+dz*dz||1))),rx=b.x-a.x-t*dx,rz=b.z-a.z-t*dz,d=Math.hypot(rx,rz);
   if(d<w/2+(d?Math.abs(rx/d)*b.w/2+Math.abs(rz/d)*b.d/2:Math.hypot(b.w,b.d)/2)+4.5)return false;}
  return true;
 }
 for(const district of STARTER_TOWN_DISTRICTS){
  const residential=['willowbend-residential','parkside-commons','scholars-quarter','westside-blocks'].includes(district.id);
  const type=residential?'residential-row':district.id==='northworks-auto-row'?'industrial':district.id==='civic-heights'?'office':district.id==='dreamdrop-district'?'mixed-use':'commercial';
  const along=residential?19:type==='industrial'?29:23,depth=residential?19:type==='industrial'?27:23;
  const xs=district.polygon.map(p=>p.x),zs=district.polygon.map(p=>p.z),minX=Math.max(-980,Math.min(...xs)),maxX=Math.min(980,Math.max(...xs)),minZ=Math.max(-980,Math.min(...zs)),maxZ=Math.min(980,Math.max(...zs));
  let n=0;const target=type==='industrial'?115:145;
  function tryLot(x,z,w,d,routeId){const b=rect(Math.round(x),Math.round(z),w,d);
   if(n>=target||b.x-w/2<minX+3||b.x+w/2>maxX-3||b.z-d/2<minZ+3||b.z+d/2>maxZ-3||!clear(b))return;
   add(b);result.push(parcel('dense-block-'+district.id+'-'+n++,district.id,type,b.x,b.z,w,d,{lots:1,infill:true,frontage:true,frontageRoute:routeId,floors:residential?[1,2]:type==='industrial'?[1,2]:[2,4]}));
  }
  for(const r of routes)for(let j=1;j<r.points.length;j++){
   const a=r.points[j-1],b=r.points[j],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);if(len<25)continue;
   const horizontal=Math.abs(dx)>=Math.abs(dz),w=horizontal?along:depth,d=horizontal?depth:along;
   const support=Math.abs(dz/len)*w/2+Math.abs(dx/len)*d/2;
   const offset=(r.width||ROAD_TIERS[r.tier]?.width||12)/2+support+5;
   for(let t=along/2+8;t<len-along/2&&n<target;t+=along+2.5)for(const side of [-1,1])tryLot(a.x+dx*t/len-dz/len*offset*side,a.z+dz*t/len+dx/len*offset*side,w,d,r.id);
  }
  // Extend block interiors only where a nearby street exists; keep hill belt open.
  for(let z=minZ+depth/2+8;z<maxZ-depth/2&&n<target;z+=depth+3)for(let x=minX+along/2+8;x<maxX-along/2&&n<target;x+=along+3){
   let best=null;for(const r of routes)for(let j=1;j<r.points.length;j++){const dist=segmentDistance(x,z,r.points[j-1],r.points[j]);if(!best||dist<best.dist)best={dist,id:r.id};}
   if(best&&best.dist<95)tryLot(x,z,along,depth,best.id);
  }
 }
 return freeze(result);
}
export const STARTER_TOWN_DENSE_BLOCK_PARCELS=denseCityBlocks([...GRID_INFILL,...STARTER_TOWN_FRONTAGE_PARCELS,...STARTER_TOWN_COMPACT_FRONTAGE_PARCELS]);
export const STARTER_TOWN_INFILL_PARCELS=freeze([...GRID_INFILL,...STARTER_TOWN_FRONTAGE_PARCELS,...STARTER_TOWN_COMPACT_FRONTAGE_PARCELS,...STARTER_TOWN_DENSE_BLOCK_PARCELS]);

// Keep the 54 authored construction parcels immutable for saves, registry,
// phase audits and planned future-use IDs. New decorative infill stays in a
// separate render-only list and cannot change canonical parcel ownership.
export const STARTER_TOWN_PARCELS = freeze([
  ...STARTER_TOWN_FUNCTIONAL_PARCELS,
  ...STARTER_TOWN_FILLER_PARCELS,
  ...STARTER_TOWN_RESERVE_PARCELS,
]);
export const STARTER_TOWN_RENDER_PARCELS = freeze([
  ...STARTER_TOWN_PARCELS,
  ...STARTER_TOWN_INFILL_PARCELS,
]);

export const PARCEL_BY_ID = freeze(Object.fromEntries(STARTER_TOWN_PARCELS.map((entry) => [entry.id, entry])));
export const PARCEL_BY_LOCATION_ID = freeze(Object.fromEntries(
  STARTER_TOWN_FUNCTIONAL_PARCELS.filter((entry) => entry.locationId).map((entry) => [entry.locationId, entry]),
));

export function parcelsForDistrict(districtId) {
  return STARTER_TOWN_PARCELS.filter((entry) => entry.districtId === districtId);
}

export default STARTER_TOWN_PARCELS;
