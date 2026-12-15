// Casino Strip population and input contract, independent of Three.js.
import {ROADS,sidewalkSegments,TRAFFIC_ROUTES,onRoad,walkable} from './casinoStripPlan.js';
export const CASINO_KEYS=Object.freeze({w:'forward',a:'left',s:'back',d:'right',shift:'sprint',e:'interact',f:'vehicle',n:'map',v:'camera',escape:'close'});
export const RESERVED_GAME_KEYS=Object.freeze({m:'monster mode',c:'wardrobe',i:'inventory',t:'transform',b:'summon car',r:'reload',q:'previous weapon',x:'next weapon',g:'robbery'});
export const CORE_ROADS=new Set(['strip','hotel','arcade','studio','show']);
export function pedestrianPlan(){
 const out=[];
 for(const route of sidewalkSegments()){
  const road=route.id.split('-')[0],length=Math.hypot(route.b.x-route.a.x,route.b.z-route.a.z);
  const spacing=road==='strip'?12:CORE_ROADS.has(road)?17:road==='gateway'||road==='civic'?32:55;
  const count=Math.max(1,Math.floor(length/spacing));
  for(let i=0;i<count;i++)out.push({id:'visitor-'+route.id+'-'+i,route,t:(i+.5)/count,dir:i%2?1:-1,speed:1.25+(i%4)*.12,lane:i%2?-.6:.6});
 }
 return out;
}
export function pedestrianPose(n){
 const {a,b}=n.route,dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz);
 const x=a.x+dx*n.t/l*l-dz/l*n.lane,z=a.z+dz*n.t/l*l+dx/l*n.lane;
 const safe=walkable(x,z,.45)&&!onRoad(x,z,.3);
 return {x:safe?x:a.x+dx*n.t,z:safe?z:a.z+dz*n.t,yaw:Math.atan2(dx*n.dir,dz*n.dir)};
}
export function routeMetrics(r){
 const lengths=r.points.slice(1).map((b,i)=>Math.hypot(b[0]-r.points[i][0],b[1]-r.points[i][1]));
 return {lengths,total:lengths.reduce((a,b)=>a+b,0)};
}
export function trafficPlan(){
 const out=[];
 for(const route of TRAFFIC_ROUTES){
  const r=ROADS.find(v=>v.id===route.id),metrics=routeMetrics(route),spacing=r.id==='strip'?32:CORE_ROADS.has(r.id)?45:r.tier==='main'?65:110;
  const lanes=r.id==='strip'?[2.3,6.5]:[2.3];
  for(const lane of lanes){
   const count=Math.max(2,Math.floor(2*metrics.total/spacing));
   for(let i=0;i<count;i++)out.push({id:'traffic-'+r.id+'-'+lane+'-'+i,route,metrics,lane,phase:2*metrics.total*(i+.5)/count,speed:r.id==='strip'?8:CORE_ROADS.has(r.id)?7:6});
  }
 }
 return out;
}
export function trafficPose(v,phase=v.phase){
 const {lengths,total}=v.metrics,p=((phase%(2*total))+2*total)%(2*total),dir=p<total?1:-1;
 let d=dir===1?p:2*total-p,i=0;while(i<lengths.length-1&&d>lengths[i])d-=lengths[i++];
 const a=v.route.points[i],b=v.route.points[i+1],l=lengths[i],dx=b[0]-a[0],dz=b[1]-a[1],t=d/l;
 const x=a[0]+dx*t-dz/l*v.lane*dir,z=a[1]+dz*t+dx/l*v.lane*dir;
 return {x,z,yaw:Math.atan2(dx*dir,dz*dir)};
}

export const STRIP_SIGNALS=Object.freeze([[0,940],[-18,360],[0,100],[26,-510],[26,-850]]);
export function signalPhase(index,time,axis='ns'){
 const t=((time+index*4)%26+26)%26;
 if(axis==='ns')return t<10?'green':t<12?'amber':'red';
 return t>=13&&t<23?'green':t>=23&&t<25?'amber':'red';
}
export function mustYieldAtSignal(p,next,time){
 const axis=Math.abs(Math.cos(p.yaw))>=Math.abs(Math.sin(p.yaw))?'ns':'ew';
 return STRIP_SIGNALS.some(([x,z],i)=>{const d=Math.hypot(p.x-x,p.z-z),n=Math.hypot(next.x-x,next.z-z);return d>14&&d<29&&n<d&&signalPhase(i,time,axis)!=='green';});
}
