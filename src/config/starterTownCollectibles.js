import {STARTER_TOWN_RUNTIME_PLAN} from './starterTownRuntimePlan.js';
import {STARTER_TOWN_RENDER_PARCELS} from './starterTownParcelPlan.js';
import {ROAD_TIERS} from './worldMapPlan.js';
export const GEM_REWARD=10;
export const RARE_GEM_REWARD=25;
export const GEM_RESPAWN_SECONDS=1800;
export function starterTownGemSites(){
 const sites=[],routes=STARTER_TOWN_RUNTIME_PLAN.routes;
 const distance=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a.x-dx*t,z-a.z-dz*t);};
 for(const district of STARTER_TOWN_RUNTIME_PLAN.districts){
  const xs=district.polygon.map(p=>p.x),zs=district.polygon.map(p=>p.z);
  let n=0;
  for(const r of routes.filter(r=>['local','main','parkway'].includes(r.tier)))for(let j=1;j<r.points.length;j++){
   if(n>=9)break;
   const a=r.points[j-1],b=r.points[j],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
   const half=(r.width||ROAD_TIERS[r.tier].width)/2;
   for(let t=20;t<len-15&&n<9;t+=43)for(const side of [-1,1]){
    if(n>=9)break;
    const x=a.x+dx*t/len-dz/len*(half+2.05)*side,z=a.z+dz*t/len+dx/len*(half+2.05)*side;
    if(x<Math.min(...xs)+5||x>Math.max(...xs)-5||z<Math.min(...zs)+5||z>Math.max(...zs)-5)continue;
    if(routes.some(o=>o.points.slice(1).some((q,k)=>distance(x,z,o.points[k],q)<(o.width||ROAD_TIERS[o.tier].width)/2+.8)))continue;
    if(STARTER_TOWN_RENDER_PARCELS.some(p=>Math.abs(x-p.bounds.x)<p.bounds.w/2+1&&Math.abs(z-p.bounds.z)<p.bounds.d/2+1))continue;
    if(sites.some(p=>Math.hypot(x-p.x,z-p.z)<27))continue;
    sites.push({id:district.id+':gem:'+n,x,z,value:n===8?RARE_GEM_REWARD:GEM_REWARD,scale:n===8?1.05:.85});n++;
   }
  }
 }
 return sites;
}
