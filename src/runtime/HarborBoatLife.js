// One save-safe Harbor watercraft. No automobile road rules are used at sea.
import {onHarborFingerDock,headlandContains,HARBOR_MOORED_FLEET,HARBOR_FINGER_DOCKS,onHarborPier} from '../config/fishingHarborPlan.js';
export const HARBOR_BOAT_DOCK=Object.freeze({x:690,z:-2840});
export const HARBOR_BOAT_EXIT=Object.freeze({x:690,z:-2818});
export const HARBOR_WATER_BOUNDS=Object.freeze({minX:-1120,maxX:1120,minZ:-3470,maxZ:-2814});
export const BOAT_RENT_DREAMBUCKS=45,BOAT_BUY_DREAMBUCKS=450;
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const num=(v,d)=>{
 if(typeof v!=='number'&&(typeof v!=='string'||!v.trim()))return d;
 const n=Number(v);return Number.isFinite(n)?n:d;
};
// Preserve orientation across saves even after many complete turns.
const wrapYaw=y=>((y% (2*Math.PI))+2*Math.PI)%(2*Math.PI);
const moored=Object.freeze([{x:-375,z:-3145,r:25},{x:178,z:-3120,r:27},{x:550,z:-3180,r:25}]);
export const boatWaterPosition=p=>({
 x:clamp(num(p?.x,HARBOR_BOAT_DOCK.x),HARBOR_WATER_BOUNDS.minX,HARBOR_WATER_BOUNDS.maxX),
 z:clamp(num(p?.z,HARBOR_BOAT_DOCK.z),HARBOR_WATER_BOUNDS.minZ,HARBOR_WATER_BOUNDS.maxZ),
});
export function boatObstructed({x,z},ignoreId=null){
 if(onHarborFingerDock({x,z},10)||headlandContains({x,z},10)||(Math.abs(x-690)<=19&&z>=-2834&&z<=-2750))return true;
 if([-330,120,490].some(p=>Math.abs(x-p)<21&&z>=-3150&&z<=-2810))return true;
 return moored.some(p=>Math.hypot(x-p.x,z-p.z)<p.r)
   ||HARBOR_BOARDABLE_BOATS.some(p=>p.id!==ignoreId&&Math.hypot(x-p.x,z-p.z)<p.r);
}
export const HARBOR_BOARDABLE_BOATS=Object.freeze([
 ...HARBOR_MOORED_FLEET.map((v,i)=>Object.freeze({...v,name:['Netmaker Skiff','Trawler Tender','Market Launch','Landing Skiff','Patrol Tender','Charter Launch'][i],exit:{x:v.x,z:HARBOR_FINGER_DOCKS[i].z},yaw:i===2?Math.PI*1.5:v.z<HARBOR_FINGER_DOCKS[i].z?Math.PI:0})),
 ...[
  {id:'rental-skiff',name:'West Pier Skiff',x:-356,z:-2980,exit:{x:-330,z:-2980},color:'#e8e2cd'},
  {id:'rental-boat',name:'Central Pier Launch',x:146,z:-2930,exit:{x:120,z:-2930},color:'#d6af61'},
  {id:'patrol-boat',name:'East Pier Launch',x:516,z:-2955,exit:{x:490,z:-2955},color:'#637e94'},
 ].map(v=>Object.freeze({...v,yaw:Math.PI,r:12})),
]);
export const HARBOR_MARINA_BOARDING=Object.freeze({id:'marina',name:'Marina Rental',...HARBOR_BOAT_DOCK,exit:HARBOR_BOAT_EXIT,yaw:Math.PI});
export const HARBOR_ALL_BOARDABLE=Object.freeze([HARBOR_MARINA_BOARDING,...HARBOR_BOARDABLE_BOATS]);
// A player standing on the corresponding deck can board by the normal F key
// or E. Do not select through water or from the road on a distant berth.
export function nearestHarborBoarding(point,radius=14){
 if(!point||!onHarborPier(point))return null;
 let nearest=null,distance=radius;
 for(const vessel of HARBOR_ALL_BOARDABLE){
  const d=Math.hypot(point.x-vessel.exit.x,point.z-vessel.exit.z);
  if(d<=distance){nearest=vessel;distance=d;}
 }
 return nearest;
}
export function boatHome(id){return HARBOR_ALL_BOARDABLE.find(v=>v.id===id)||HARBOR_MARINA_BOARDING;}
export function normalizeBoatState(src={}){
 const p=src&&typeof src==='object'?src:{},home=boatHome(p.boatId),pos=boatWaterPosition({x:p.x??home.x,z:p.z??home.z});
 const valid=!boatObstructed(pos,home.id);
 const outside=!Number.isFinite(p.x)||!Number.isFinite(p.z)||
   p.x!==pos.x||p.z!==pos.z;
 const rentalDay=Number.isInteger(p.rentalDay)&&p.rentalDay>=1?p.rentalDay:null;
 const owned=p.owned===true;
 return {
   boatId:home.id,owned,rentalDay,fuel:clamp(num(p.fuel,100),0,100),hull:clamp(num(p.hull,100),0,100),
   x:valid?pos.x:home.x,z:valid?pos.z:home.z,
   yaw:wrapYaw(num(p.yaw,home.yaw)),
   speed:valid&&!outside?clamp(num(p.speed,0),-5,18):0,
   riding:p.riding===true&&(owned||rentalDay!==null),
 };
}
export function ensureBoatState(state){state.boating=normalizeBoatState(state.boating);return state.boating;}
export function canDockBoat(b){const home=boatHome(b.boatId);return Math.hypot(b.x-home.x,b.z-home.z)<=44&&Math.abs(b.speed)<2;}
export function normalizeBoatFleet(raw={}){const result={};for(const id of ['marina',...HARBOR_BOARDABLE_BOATS.map(v=>v.id)])if(raw?.[id])result[id]=normalizeBoatState({...raw[id],boatId:id,riding:false});return result;}
export function boardHarborBoat(state,{purchase=false,boatId='marina'}={}){
 if(!HARBOR_ALL_BOARDABLE.some(v=>v.id===boatId))return {ok:false,reason:'unknown-boat'};
 const previous=ensureBoatState(state),day=Math.max(1,Math.floor(num(state.day,1))),home=boatHome(boatId);
 if(previous.riding)return {ok:false,reason:'already-aboard'};
 const fleet=normalizeBoatFleet(state.boatFleet);
 const b=previous.boatId===home.id?{...previous}:normalizeBoatState({...fleet[home.id],boatId:home.id});
 let cost=0;
 if(purchase&&!b.owned){
   if((state.money||0)<BOAT_BUY_DREAMBUCKS)return {ok:false,reason:'need-purchase-funds'};
   cost=BOAT_BUY_DREAMBUCKS;state.money-=cost;b.owned=true;
 }
 if(!b.owned&&b.rentalDay!==day){
   if((state.money||0)<BOAT_RENT_DREAMBUCKS)return {ok:false,reason:'need-rental-funds'};
   cost+=BOAT_RENT_DREAMBUCKS;state.money-=BOAT_RENT_DREAMBUCKS;
   b.rentalDay=day;b.fuel=100;b.hull=100;
 }
 Object.assign(b,{x:home.x,z:home.z,yaw:home.yaw,speed:0,riding:true});
 fleet[previous.boatId]={...previous,riding:false};state.boatFleet=fleet;state.boating=b;
 return {ok:true,cost,owned:b.owned};
}
export function dockHarborBoat(state){
 const b=ensureBoatState(state);
 if(!b.riding||!canDockBoat(b))return {ok:false,reason:'return-to-marina'};
 const home=boatHome(b.boatId);Object.assign(b,{x:home.x,z:home.z,yaw:home.yaw,speed:0,riding:false});return {ok:true};
}
export function serviceDockedBoat(state){
 const b=ensureBoatState(state);
 if(b.riding||!canDockBoat(b))return {ok:false,reason:'return-to-marina'};
 if(!b.owned&&b.rentalDay===null)return {ok:false,reason:'no-boat'};
 const day=Math.max(1,Math.floor(num(state.day,1)));
 // A new rental already includes a fully serviced boat. Never charge for an expired rental.
 if(!b.owned&&b.rentalDay!==day)return {ok:true,cost:0};
 const cost=Math.ceil((100-b.fuel)*.8+(100-b.hull)*1.5);
 if(cost>0&&(state.money||0)<cost)return {ok:false,reason:'need-service-funds',cost};
 if(cost>0)state.money-=cost;
 b.fuel=100;b.hull=100;return {ok:true,cost};
}
// A no-softlock Harbor Patrol tow: even a player with zero DreamBucks can
// return safely when low fuel, disabled hull or an unfamiliar coastline traps them.
export function requestHarborBoatRescue(state){
 const b=ensureBoatState(state),home=boatHome(b.boatId);
 if(!b.riding)return {ok:false,reason:'not-aboard'};
 // An already safe, serviceable boat does not need another paid tow.
 if(canDockBoat(b)&&b.fuel>=25&&b.hull>=35){
   // A free safe-zone rescue still completes the return: canonicalize the
   // slip and cancel residual drift without disembarking the player.
   Object.assign(b,{x:home.x,z:home.z,yaw:home.yaw,speed:0});
   return {ok:true,fee:0};
 }
 const fee=(state.money||0)>=25?25:0;
 if(fee>0)state.money-=fee;
 Object.assign(b,{x:home.x,z:home.z,
   yaw:home.yaw,speed:0,fuel:Math.max(25,b.fuel),hull:Math.max(35,b.hull)});
 return {ok:true,fee};
}
export function stepHarborBoat(boat,input={},dt=0){
 if(!boat?.riding)return {moved:false};
 const t=typeof dt==='number'&&Number.isFinite(dt)?clamp(dt,0,.05):0;
 if(t===0)return {moved:false,collision:false,boundary:false,atDock:canDockBoat(boat)};
 const axis=v=>typeof v==='number'&&Number.isFinite(v)?clamp(v,-1,1):0;
 const f=axis(input?.f),
   s=axis(input?.s),usable=boat.fuel>0&&boat.hull>0;
 if(f&&usable){
   // Opposing throttle brakes to zero before reversing on the next frame.
   const next=boat.speed+f*12*t;
   boat.speed=boat.speed*f<0&&next*f>=-1e-9?0:next;
 }
 else boat.speed-=Math.sign(boat.speed)*Math.min(Math.abs(boat.speed),4*t);
 boat.speed=clamp(boat.speed,-5,18);
 if(usable&&s&&Math.abs(boat.speed)>.2)boat.yaw=wrapYaw(boat.yaw-s*1.25*t*Math.sign(boat.speed));
 const from={x:boat.x,z:boat.z};
 const proposed={x:boat.x+Math.sin(boat.yaw)*boat.speed*t,z:boat.z+Math.cos(boat.yaw)*boat.speed*t};
 const safe=boatWaterPosition(proposed),collision=boatObstructed(safe,boat.boatId),
   boundary=proposed.x!==safe.x||proposed.z!==safe.z;
 if(collision||boundary){
   if(collision){
     // Powered contact wears the hull even when collision response resets velocity.
     const damage=Math.max(Math.abs(boat.speed)>1?.15:0,usable?Math.abs(f)*3*t:0);
     boat.hull=clamp(boat.hull-damage,0,100);
   }
   boat.speed=0;
 }else{boat.x=safe.x;boat.z=safe.z;}
 // A running engine burns fuel even when a pier blocks its movement.
 if(usable&&(f!==0||Math.abs(boat.speed)>.1))boat.fuel=clamp(boat.fuel-t*(.018+Math.abs(boat.speed)*.002),0,100);
 return {moved:Math.hypot(boat.x-from.x,boat.z-from.z)>.01,collision,boundary,atDock:canDockBoat(boat)};
}
