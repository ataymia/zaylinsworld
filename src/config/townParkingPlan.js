import {ROAD_TIERS} from './worldMapPlan.js';
import {STARTER_TOWN_RENDER_PARCELS} from './starterTownParcelPlan.js';
import {STARTER_TOWN_RUNTIME_PLAN} from './starterTownRuntimePlan.js';
import {HARBOR_ROUTES,FISHING_HIGHWAY,HARBOR_ACTIONS,HARBOR_SHIFT_Z} from './fishingHarborPlan.js';

export function parkingRoadClear(x,z,routes,margin=4.5){
 return routes.every(route=>route.points.slice(1).every((b,i)=>{
  const a=route.points[i],dx=b.x-a.x,dz=b.z-a.z;
  const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));
  return Math.hypot(x-a.x-t*dx,z-a.z-t*dz)>(route.width||ROAD_TIERS[route.tier]?.width||12)/2+margin;
 }));
}
export function townParkingSites({starter=true,harbor=true}={}){
 const sites=[];
 const addRow=(id,x,z,count,spacing,town,routes)=>{
  for(let i=0;i<count;i++){
   const px=x+(i-(count-1)/2)*spacing;
   if(!parkingRoadClear(px,z,routes))continue;
   if(sites.some(s=>Math.hypot(px-s.x,z-s.z)<5))continue;
   sites.push({id:id+':'+i,x:px,z,yaw:0,town});
  }
 };
 if(starter)for(const p of STARTER_TOWN_RENDER_PARCELS.filter(p=>p.type==='parking'&&!p.locationId)){
  const {x,z,w,d}=p.bounds;
  const n=Math.min(8,Math.max(2,Math.floor(w*.72/6)));
  addRow(p.id+':south',x,z+d*.27,n,6,'starter-town',STARTER_TOWN_RUNTIME_PLAN.routes);
  addRow(p.id+':north',x,z-d*.27,n,6,'starter-town',STARTER_TOWN_RUNTIME_PLAN.routes);
 }
 if(harbor){
  const roads=[FISHING_HIGHWAY,...HARBOR_ROUTES];
  // Dedicated waterfront parking rows, clear of road lanes and building centers.
  for(const [id,x,z] of [['market',-485,-5184],['marina',625,-5314],['academy',690,-4660],['patrol',-795,-4910],['village',935,-5010]]){
   addRow('harbor-'+id,x,z+HARBOR_SHIFT_Z,5,6,'fishing-harbor',roads);
  }
 }
 return sites.filter(s=>s.town!=='fishing-harbor'||HARBOR_ACTIONS.every(a=>Math.hypot(a.x-s.x,a.z-s.z)>25));
}
