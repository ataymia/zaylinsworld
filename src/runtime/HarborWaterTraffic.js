// Save-independent NPC vessel traffic for Fishing Harbor.
// Routes stay in the authored water corridor and use existing production boat GLBs.
import {HARBOR_WATER_BOUNDS,boatObstructed} from './HarborBoatLife.js';

const point=(x,z)=>Object.freeze({x,z});
const route=points=>Object.freeze(points.map(([x,z])=>point(x,z)));
export const HARBOR_WATER_TRAFFIC_ROUTES=Object.freeze({
 east:route([[760,-2860],[1020,-2940],[1040,-3200],[930,-3420],[680,-3400],[620,-3180],[680,-2920],[760,-2860]]),
 west:route([[-760,-2860],[-1020,-2940],[-1040,-3200],[-930,-3420],[-680,-3400],[-620,-3180],[-680,-2920],[-760,-2860]]),
});
export const HARBOR_WATER_TRAFFIC_FLEET=Object.freeze([
 Object.freeze({id:'harbor-patrol-one',model:'patrol',routeId:'east',cruiseSpeed:10,turnRate:1.25,acceleration:7}),
 Object.freeze({id:'harbor-training-launch',model:'training',routeId:'west',cruiseSpeed:7.5,turnRate:1.05,acceleration:5.5}),
]);
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const wrapAngle=value=>((value+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;
const rotateToward=(from,to,maxStep)=>{
 const delta=wrapAngle(to-from);
 return wrapAngle(from+clamp(delta,-maxStep,maxStep));
};
const insideWater=position=>position.x>=HARBOR_WATER_BOUNDS.minX
 &&position.x<=HARBOR_WATER_BOUNDS.maxX
 &&position.z>=HARBOR_WATER_BOUNDS.minZ
 &&position.z<=HARBOR_WATER_BOUNDS.maxZ;
const validPosition=position=>insideWater(position)&&!boatObstructed(position);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const SAFETY_RADIUS=18;
const violatesSeparation=(position,vessel,state,playerBoat)=>{
 if(playerBoat&&Number.isFinite(playerBoat.x)&&Number.isFinite(playerBoat.z)
   &&distance(position,playerBoat)<SAFETY_RADIUS)return true;
 return state.vessels.some(other=>other!==vessel&&Number.isFinite(other.x)&&Number.isFinite(other.z)
   &&distance(position,other)<SAFETY_RADIUS);
};
const moveToward=(value,target,step)=>value<target
 ?Math.min(target,value+step):Math.max(target,value-step);

export function createHarborWaterTrafficState(){
 return {vessels:HARBOR_WATER_TRAFFIC_FLEET.map(spec=>{
  const points=HARBOR_WATER_TRAFFIC_ROUTES[spec.routeId];
  const start=points[0],next=points[1];
  return {...spec,x:start.x,z:start.z,yaw:Math.atan2(next.x-start.x,next.z-start.z),
   speed:0,waypointIndex:1};
 })};
}

// NPC helmsmen slow for the player and one another, then resume their authored
// loop. Invalid/paused frame steps are inert, matching the player-boat contract.
export function stepHarborWaterTraffic(state,dt,playerBoat=null){
 if(!state||!Array.isArray(state.vessels)||typeof dt!=='number'||!Number.isFinite(dt)||dt<=0)
  return {type:'paused',moved:0};
 const step=Math.min(.05,dt);
 let moved=0;
 for(const vessel of state.vessels){
  const points=HARBOR_WATER_TRAFFIC_ROUTES[vessel.routeId];
  if(!points||!Number.isFinite(vessel.x)||!Number.isFinite(vessel.z)
    ||!Number.isFinite(vessel.yaw)||!Number.isInteger(vessel.waypointIndex))continue;
  let target=points[vessel.waypointIndex];
  if(!target){vessel.waypointIndex=0;target=points[0];}
  let dx=target.x-vessel.x,dz=target.z-vessel.z;
  let targetDistance=Math.hypot(dx,dz);
  if(targetDistance<=18){
   vessel.waypointIndex=(vessel.waypointIndex+1)%points.length;
   target=points[vessel.waypointIndex];dx=target.x-vessel.x;dz=target.z-vessel.z;
   targetDistance=Math.hypot(dx,dz);
  }
  if(targetDistance>0.001){
   const desired=Math.atan2(dx,dz);
   vessel.yaw=rotateToward(vessel.yaw,desired,vessel.turnRate*step);
  }
  let nearest=Infinity;
  if(playerBoat&&Number.isFinite(playerBoat.x)&&Number.isFinite(playerBoat.z))
   nearest=distance(vessel,playerBoat);
  for(const other of state.vessels){
   if(other===vessel||!Number.isFinite(other.x)||!Number.isFinite(other.z))continue;
   nearest=Math.min(nearest,distance(vessel,other));
  }
  // Immediate separation guard handles a player save/reload that appears beside
  // an NPC; the braking curve keeps normal approaches smooth at ordinary speeds.
  if(nearest<SAFETY_RADIUS){vessel.speed=0;continue;}
  const safeSpeed=Math.min(vessel.cruiseSpeed,Number.isFinite(nearest)?Math.max(0,(nearest-SAFETY_RADIUS)*.55):vessel.cruiseSpeed);
  vessel.speed=moveToward(vessel.speed,safeSpeed,vessel.acceleration*step);
  const proposed={x:vessel.x+Math.sin(vessel.yaw)*vessel.speed*step,
   z:vessel.z+Math.cos(vessel.yaw)*vessel.speed*step};
  // Acceleration-limited braking alone can cross the safety radius in one frame
  // when a fast vessel approaches a nearby player or NPC. Reject that final
  // step so the 18 m envelope is a hard invariant, not just a speed target.
  if(!validPosition(proposed)||violatesSeparation(proposed,vessel,state,playerBoat)){
   vessel.speed=0;
   continue;
  }
  const oldX=vessel.x,oldZ=vessel.z;
  vessel.x=proposed.x;vessel.z=proposed.z;
  if(Math.hypot(vessel.x-oldX,vessel.z-oldZ)>.001)moved++;
  const remaining=Math.hypot(target.x-vessel.x,target.z-vessel.z);
  if(remaining<=18)vessel.waypointIndex=(vessel.waypointIndex+1)%points.length;
 }
 return {type:'running',moved};
}
