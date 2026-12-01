// Source: approved Starter Town concept board (Live · Work · Play · Belong).
// Gameplay IDs and coordinates remain canonical; these are public-space designs.
import {STARTER_TOWN_RUNTIME_PLAN} from './starterTownRuntimePlan.js';
import {ROAD_TIERS} from './worldMapPlan.js';
export const STARTER_CONCEPT_ZONES=Object.freeze([
 {id:'dreamdrop-square',district:'dreamdrop-district',kind:'square',centers:[[100,-55],[100,-210],[-100,140]],w:42,d:42},
 {id:'scholar-athletics',district:'scholars-quarter',kind:'athletics',centers:[[-830,-165],[-830,-220],[-830,-100],[-870,-70],[-840,-235]],w:82,d:54},
 {id:'parkside-courts',district:'parkside-commons',kind:'courts',centers:[[365,710],[480,608],[365,615],[540,610]],w:36,d:38},
 {id:'parkside-pond',district:'parkside-commons',kind:'pond',centers:[[365,535],[470,550],[520,560],[520,620]],w:37,d:30},
 {id:'parkside-play',district:'parkside-commons',kind:'play',centers:[[470,525],[365,565],[365,610],[510,600]],w:27,d:26},
 {id:'civic-gardens',district:'civic-heights',kind:'formal',centers:[[455,-160],[500,-170],[480,-75]],w:48,d:38},
 {id:'westside-court',district:'westside-blocks',kind:'courts',centers:[[-808,625],[-795,665],[-800,710],[-775,635]],w:36,d:38},
 {id:'northworks-service-yard',district:'northworks-auto-row',kind:'yard',centers:[[-700,-420],[-735,-435],[-755,-450]],w:50,d:24},
]);
export function conceptRoadClear(x,z,w,d,routes=STARTER_TOWN_RUNTIME_PLAN.routes,margin=3){
 const radius=Math.hypot(w,d)/2;
 return routes.every(r=>r.points.slice(1).every((b,i)=>{
  const a=r.points[i],dx=b.x-a.x,dz=b.z-a.z;
  const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));
  return Math.hypot(x-a.x-dx*t,z-a.z-dz*t)>radius+(r.width||ROAD_TIERS[r.tier]?.width||12)/2+margin;
 }));
}
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
// Keep all live parcels and gateway pavement level until full graded driving,
// AI, collision and save-height migration are tested together. Sculpt the
// surrounding landscape, not invisible hills under the flat physics world.
export function starterConceptHeight(x,z){
 const edge=Math.max(Math.abs(x),Math.abs(z));
 if(edge<=1000)return 0;
 const gateway=Math.min(Math.abs(x),Math.abs(z));
 const northGate=z<0?Math.abs(x):Infinity;
 const eastGate=x>0?Math.abs(z):Infinity;
 const gate=smooth((Math.min(northGate,eastGate)-85)/100);
 const envelope=smooth((edge-1000)/150)*gate;
 const hills=24+16*Math.sin(x*.004+z*.003)+12*Math.cos(z*.006-x*.002);
 return Math.max(0,hills)*envelope;
}
export function resolveConceptZones({buildings=[],locations=STARTER_TOWN_RUNTIME_PLAN.locations}={}){
 const zones=[];
 const overlaps=(x,z,w,d,bx,bz,bw,bd,gap=4)=>Math.abs(x-bx)<(w+bw)/2+gap&&Math.abs(z-bz)<(d+bd)/2+gap;
 for(const def of STARTER_CONCEPT_ZONES){
  for(const [x,z] of def.centers){
   if(!conceptRoadClear(x,z,def.w,def.d))continue;
   if(locations.some(l=>l.id!=='dreamdrop-park'&&overlaps(x,z,def.w,def.d,l.position.x,l.position.z,l.category==='school'?38:30,32,8)))continue;
   if(buildings.some(b=>overlaps(x,z,def.w,def.d,b.position.x,b.position.z,b.size.x,b.size.z)))continue;
   if(zones.some(b=>overlaps(x,z,def.w,def.d,b.x,b.z,b.w,b.d)))continue;
   zones.push({...def,x,z});break;
  }
 }
 return zones;
}
