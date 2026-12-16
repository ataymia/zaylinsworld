// First playable expansion outside Starter Town. World coordinates use +z south.
import { ROAD_TIERS } from './worldMapPlan.js';

// The harbor keeps its original authored local geometry. A world translation
// removes 2,600 meters of empty travel; old saves are migrated in state.js.
export const HARBOR_SHIFT_Z=2600;
export const HARBOR_BOUNDS = Object.freeze({ minX:-1200, maxX:1200, minZ:-3700, maxZ:-1500 });
export const HARBOR_SHORE_Z = -2780;
export const FISHING_HIGHWAY = Object.freeze({
  id:'starter-harbor-highway', name:'Fishing Harbor Highway', tier:'highway', width:22,
  points:Object.freeze([{x:0,z:-1200},{x:0,z:-1300},{x:0,z:-1400},{x:0,z:-1500}]),
});
const route=(id,name,tier,coords,extra={})=>Object.freeze({
  id,name,tier,width:ROAD_TIERS[tier]?.width||12,...extra,
  points:Object.freeze(coords.map(([x,z])=>Object.freeze({x,z:z+HARBOR_SHIFT_Z,y:0}))),
});
export const HARBOR_ROUTES=Object.freeze([
  route('harbor-arrival','Harbor Arrival Road','main',[[0,-4100],[0,-4144],[42,-4200],[0,-4256],[0,-4300],[0,-4380],[0,-4500],[0,-4546],[-42,-4605],[0,-4664],[0,-4710],[0,-4750],[0,-4794],[42,-4850],[0,-4906],[0,-4950],[0,-5000],[0,-5048],[42,-5110],[0,-5172],[0,-5220],[0,-5240]]),
  route('coastal-drive','Coastal Drive','main',[[-1030,-4710],[-946,-4710],[-840,-4668],[-734,-4710],[-650,-4710],[-575,-4710],[-480,-4752],[-385,-4710],[-310,-4710],[-300,-4710],[-234,-4710],[-150,-4668],[-66,-4710],[0,-4710],[70,-4710],[160,-4752],[250,-4710],[320,-4710],[380,-4710],[477,-4710],[600,-4668],[723,-4710],[820,-4710],[930,-4710]]),
  route('netmakers-avenue','Netmakers Avenue','local',[[-880,-4950],[-829,-4950],[-765,-4992],[-701,-4950],[-650,-4950],[-550,-4950],[-497,-4950],[-430,-4908],[-363,-4950],[-310,-4950],[-250,-4950],[-195,-4950],[-125,-4992],[-55,-4950],[0,-4950],[66,-4950],[150,-4908],[234,-4950],[300,-4950],[320,-4950],[430,-4950],[570,-4992],[710,-4950],[820,-4950],[830,-4950]]),
  route('dockside-drive','Dockside Drive','main',[[-1020,-5220],[-939,-5220],[-835,-5178],[-731,-5220],[-650,-5220],[-630,-5220],[-560,-5220],[-470,-5262],[-380,-5220],[-310,-5220],[-242,-5220],[-155,-5178],[-68,-5220],[0,-5220],[70,-5220],[160,-5262],[250,-5220],[320,-5220],[430,-5220],[570,-5178],[710,-5220],[820,-5220],[920,-5220]]),
  route('west-wharf-road','West Wharf Road','local',[[-650,-4490],[-650,-4538],[-692,-4600],[-650,-4662],[-650,-4710],[-650,-4763],[-608,-4830],[-650,-4897],[-650,-4950],[-650,-5009],[-692,-5085],[-650,-5161],[-650,-5220]]),
  route('tackle-lane','Tackle Lane','local',[[-310,-4480],[-310,-4531],[-268,-4595],[-310,-4659],[-310,-4710],[-310,-4763],[-352,-4830],[-310,-4897],[-310,-4950],[-310,-5009],[-352,-5085],[-310,-5161],[-310,-5220]]),
  route('sea-glass-way','Sea Glass Way','local',[[320,-4380],[320,-4453],[278,-4545],[320,-4637],[320,-4710],[320,-4763],[362,-4830],[320,-4897],[320,-4950],[320,-5009],[278,-5085],[320,-5161],[320,-5220]]),
  route('east-quay-street','East Quay Street','local',[[820,-4560],[820,-4593],[862,-4635],[820,-4677],[820,-4710],[820,-4950],[820,-5009],[778,-5085],[820,-5161],[820,-5220]]),
  route('harbor-ferry-approach','Ferry Approach','service',[[0,-5220],[120,-5300],[120,-5355]]),
  route('west-pier-access','West Pier Access','service',[[-310,-5220],[-330,-5300],[-330,-5355]]),
  route('east-pier-access','East Pier Access','service',[[320,-5220],[490,-5300],[490,-5355]]),
  route('saltgrass-bend','Saltgrass Bend','local',[[-650,-4490],[-590,-4430],[-520,-4350],[-390,-4310],[-250,-4300],[0,-4300]]),
  route('seaglass-crescent','Seaglass Crescent','local',[[0,-4380],[70,-4350],[120,-4330],[220,-4350],[320,-4380]]),
  route('oyster-court','Oyster Court','local',[[-250,-4300],[-280,-4240],[-250,-4180]],{culDeSac:true}),
  route('driftwood-court','Driftwood Court','local',[[120,-4330],[155,-4270],[155,-4200]],{culDeSac:true}),
  route('gull-court','Gull Court','local',[[-1030,-4710],[-1050,-4640],[-1090,-4540],[-1030,-4450]],{culDeSac:true}),
  route('cedar-bend','Cedar Bend','local',[[-520,-4350],[-555,-4290],[-620,-4230],[-720,-4210]],{culDeSac:true}),
  route('saltmarsh-lane','Saltmarsh Lane','local',[[320,-4380],[390,-4345],[480,-4380],[550,-4440]],{culDeSac:true}),
  route('quayside-court','Quayside Court','local',[[820,-4560],[865,-4510],[970,-4490],[1045,-4510]],{culDeSac:true}),
  route('netmakers-court','Netmakers Court','local',[[-550,-4950],[-565,-4880],[-500,-4840],[-430,-4840]],{culDeSac:true}),
]);
export const ALL_FISHING_ROUTES=Object.freeze([FISHING_HIGHWAY,...HARBOR_ROUTES]);

const localLoop=(id,activity,coords)=>Object.freeze({
 id,activity,scheduleId:'retail-daytime',
 loop:Object.freeze(coords.map(([x,z])=>Object.freeze([x,z+HARBOR_SHIFT_Z]))),
});
export const HARBOR_PEDESTRIAN_LOOPS=Object.freeze([
 localLoop('harbor-market-workers','retail',[
   [-620,-5140],[-400,-5140],[-400,-5035],[-620,-5035]]),
 localLoop('harbor-boardwalk-residents','park',[
   [-560,-5335],[-150,-5335],[-150,-5260],[-560,-5260]]),
 localLoop('harbor-academy-students','school',[
   [625,-4635],[735,-4635],[735,-4530],[625,-4530]]),
 localLoop('harbor-patrol-beat','civic',[
   [-875,-4870],[-770,-4870],[-770,-4770],[-875,-4770]]),
 localLoop('harbor-village-neighbors','residential',[
   [650,-5050],[960,-5050],[960,-4800],[650,-4800]]),
 localLoop('harbor-boatworks-shift','industrial',[
   [-1050,-4970],[-750,-4970],[-750,-4800],[-1050,-4800]]),
]);
// Traffic loops are authored along the actual connected curved road centerlines.
const trafficLoop=(id,name,coords,trafficKind='ambient',baseSpeed=9.5)=>Object.freeze({
 id,name,trafficKind,baseSpeed,
 loop:Object.freeze(coords.map(([x,z])=>Object.freeze([x,z+HARBOR_SHIFT_Z]))),
});
export const HARBOR_TRAFFIC_LOOPS=Object.freeze([
 trafficLoop('harbor-central-traffic','Harbor Center Traffic',[[-650,-4710],[-575,-4710],[-480,-4752],[-385,-4710],[-310,-4710],[-300,-4710],[-234,-4710],[-150,-4668],[-66,-4710],[0,-4710],[0,-4750],[0,-4794],[42,-4850],[0,-4906],[0,-4950],[0,-5000],[0,-5048],[42,-5110],[0,-5172],[0,-5220],[-68,-5220],[-155,-5178],[-242,-5220],[-310,-5220],[-380,-5220],[-470,-5262],[-560,-5220],[-630,-5220],[-650,-5220],[-650,-5161],[-692,-5085],[-650,-5009],[-650,-4950],[-650,-4897],[-608,-4830],[-650,-4763]]),
 trafficLoop('harbor-marina-traffic','Marina District Traffic',[[0,-4710],[70,-4710],[160,-4752],[250,-4710],[320,-4710],[380,-4710],[477,-4710],[600,-4668],[723,-4710],[820,-4710],[820,-4950],[820,-5009],[778,-5085],[820,-5161],[820,-5220],[710,-5220],[570,-5178],[430,-5220],[320,-5220],[250,-5220],[160,-5262],[70,-5220],[0,-5220],[0,-5172],[42,-5110],[0,-5048],[0,-5000],[0,-4950],[0,-4906],[42,-4850],[0,-4794],[0,-4750]]),
 trafficLoop('harbor-village-traffic','Village Delivery Loop',[[-310,-4710],[-300,-4710],[-234,-4710],[-150,-4668],[-66,-4710],[0,-4710],[70,-4710],[160,-4752],[250,-4710],[320,-4710],[320,-4763],[362,-4830],[320,-4897],[320,-4950],[300,-4950],[234,-4950],[150,-4908],[66,-4950],[0,-4950],[-55,-4950],[-125,-4992],[-195,-4950],[-250,-4950],[-310,-4950],[-310,-4897],[-352,-4830],[-310,-4763]],'service'),
 trafficLoop('harbor-market-delivery','Market Wharf Delivery',[[-650,-4710],[-575,-4710],[-480,-4752],[-385,-4710],[-310,-4710],[-310,-4763],[-352,-4830],[-310,-4897],[-310,-4950],[-363,-4950],[-430,-4908],[-497,-4950],[-550,-4950],[-650,-4950],[-650,-4897],[-608,-4830],[-650,-4763]],'service'),
 trafficLoop('harbor-saltgrass-residential','Saltgrass Neighborhood',[[-650,-4710],[-650,-4662],[-692,-4600],[-650,-4538],[-650,-4490],[-590,-4430],[-520,-4350],[-390,-4310],[-250,-4300],[0,-4300],[0,-4380],[0,-4500],[0,-4546],[-42,-4605],[0,-4664],[0,-4710],[-66,-4710],[-150,-4668],[-234,-4710],[-300,-4710],[-310,-4710],[-385,-4710],[-480,-4752],[-575,-4710]],'neighborhood',6),
 trafficLoop('harbor-seaglass-residential','Seaglass Neighborhood',[[0,-4710],[0,-4664],[-42,-4605],[0,-4546],[0,-4500],[0,-4380],[70,-4350],[120,-4330],[220,-4350],[320,-4380],[320,-4453],[278,-4545],[320,-4637],[320,-4710],[250,-4710],[160,-4752],[70,-4710]],'neighborhood',6),
]);

const ORIGINAL_HARBOR_LOCATIONS=Object.freeze([
  {id:'bait-tackle',name:'Bluefin Bait & Tackle',kind:'bait',x:-240,z:-5070,color:'#df9b4d'},
  {id:'seafood-market',name:'Harbor Catch Market',kind:'sell',x:-570,z:-5100,color:'#378caf'},
  {id:'harbor-master',name:'Harbor Master',kind:'master',x:-35,z:-5075,color:'#e6cd79'},
  {id:'dockside-diner',name:'Dockside Diner',kind:'diner',x:435,z:-5070,color:'#db7463'},
  {id:'boat-rental',name:'Bay Boat Rentals',kind:'boats',x:610,z:-5280,color:'#67b3c2'},
  {id:'harbor-patrol',name:'Harbor Patrol',kind:'patrol',x:-820,z:-4820,color:'#51779d'},
  {id:'harbor-academy',name:'Maritime Academy',kind:'academy',x:680,z:-4590,color:'#cebc8d'},
  {id:'tidefuel',name:'Tidefuel',kind:'fuel',x:120,z:-4590,color:'#68b5a6'},
]);
export const HARBOR_LOCATIONS=Object.freeze(ORIGINAL_HARBOR_LOCATIONS.map(a=>Object.freeze({...a,z:a.z+HARBOR_SHIFT_Z})));
const ORIGINAL_FISHING_SPOTS=Object.freeze([
  {id:'western-pier',name:'West Fishing Pier',kind:'fish',x:-330,z:-5620,water:'inshore'},
  {id:'central-pier',name:'Central Fishing Pier',kind:'fish',x:120,z:-5590,water:'harbor'},
  {id:'eastern-pier',name:'East Fishing Pier',kind:'fish',x:490,z:-5600,water:'deep'},
]);
export const FISHING_SPOTS=Object.freeze(ORIGINAL_FISHING_SPOTS.map(a=>Object.freeze({...a,z:a.z+HARBOR_SHIFT_Z})));
// Shore shuttle arrival follows the relocated central pier, not old world coordinates.
export const HARBOR_SHUTTLE_LANDING=Object.freeze({
 x:FISHING_SPOTS[1].x,z:FISHING_SPOTS[1].z+60,
});
export const HARBOR_ACTIONS=Object.freeze([...HARBOR_LOCATIONS,...FISHING_SPOTS]);
export function inFishingHarbor(point){return !!point && point.x>=-1200 && point.x<=1200 && point.z>=-3700 && point.z<=-1500;}
export const HIGHWAY_COUNTRYSIDE=Object.freeze({minX:-450,maxX:450,minZ:-1500,maxZ:-980});
export function onFishingHighway(point){const b=HIGHWAY_COUNTRYSIDE;return !!point&&point.x>=b.minX&&point.x<=b.maxX&&point.z>=b.minZ&&point.z<=b.maxZ;}
export function clampHighwayEdge(point){if(!point||point.z> -980||point.z< -1500||Math.abs(point.x)>465)return null;return {x:Math.max(-448,Math.min(448,point.x)),z:point.z};}
// Grounded departure plaza on the Harbor Master approach, not in the roadway.
export const STRIP_SHUTTLE=Object.freeze({id:'casino-strip-shuttle',name:'Casino Strip Shuttle',x:-35,z:-2450,radius:12});
// Continuous gateway across the former 20-metre boundary gap.
export function isHarborTravelCorridor(point){return !!point && Math.abs(point.x)<=35 && point.z>=-1560 && point.z<=-980;}
// Shared deck geometry, expressed in world coordinates. Rendering, pedestrian
// access and watercraft collision all consume the same authored slips.
export const HARBOR_FINGER_DOCKS=Object.freeze([
 {
  "id": "west-netmakers",
  "pierX": -330,
  "x": -369,
  "z": -2865,
  "w": 66,
  "d": 12
 },
 {
  "id": "west-trawlers",
  "pierX": -330,
  "x": -291,
  "z": -2935,
  "w": 66,
  "d": 12
 },
 {
  "id": "central-market",
  "pierX": 120,
  "x": 81,
  "z": -2865,
  "w": 66,
  "d": 12
 },
 {
  "id": "central-landing",
  "pierX": 120,
  "x": 81,
  "z": -2940,
  "w": 66,
  "d": 12
 },
 {
  "id": "east-patrol",
  "pierX": 490,
  "x": 451,
  "z": -2865,
  "w": 66,
  "d": 12
 },
 {
  "id": "east-charters",
  "pierX": 490,
  "x": 529,
  "z": -2920,
  "w": 66,
  "d": 12
 }
].map(Object.freeze));
// Visible ambient craft and navigation obstacles share the same world positions.
// Port-side boats face along the dock, not across the walkable deck.
export const HARBOR_MOORED_FLEET=Object.freeze(HARBOR_FINGER_DOCKS.map((dock,i)=>Object.freeze({
 id:dock.id+'-vessel',dockId:dock.id,x:dock.x,z:dock.z+(i===5?18:-18),
 yaw:Math.PI/2,r:12,
 color:['#e8e2cd','#b74c3b','#2b7588','#d6af61','#637e94','#d9e6e8'][i],
})));
export function onHarborFingerDock(point,padding=0){
 return !!point&&HARBOR_FINGER_DOCKS.some(d=>Math.abs(point.x-d.x)<=d.w/2+padding&&Math.abs(point.z-d.z)<=d.d/2+padding);
}
// The reference lighthouse sits on a rocky headland rather than in open water.
// One polygon governs visible terrain, walking and boat collisions.
export const HARBOR_LIGHTHOUSE_HEADLAND=Object.freeze([[-1170,-2760],[-990,-2760],[-1000,-2800],[-1012,-2848],[-1042,-2874],[-1100,-2880],[-1147,-2858],[-1170,-2820]].map(Object.freeze));
export function headlandContains(point,padding=0){
 if(!point||!Number.isFinite(point.x)||!Number.isFinite(point.z))return false;
 let inside=false;
 for(let i=0,j=HARBOR_LIGHTHOUSE_HEADLAND.length-1;i<HARBOR_LIGHTHOUSE_HEADLAND.length;j=i++){
  const [ax,az]=HARBOR_LIGHTHOUSE_HEADLAND[j],[bx,bz]=HARBOR_LIGHTHOUSE_HEADLAND[i];
  const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((point.x-ax)*dx+(point.z-az)*dz)/(dx*dx+dz*dz||1)));
  if(Math.hypot(point.x-ax-dx*t,point.z-az-dz*t)<=padding+1e-8)return true;
  if((az>point.z)!==(bz>point.z)&&point.x<(bx-ax)*(point.z-az)/(bz-az)+ax)inside=!inside;
 }
 return inside;
}
export function onHarborPier(point) {
 return !!point && ((Math.abs(point.x-690)<=9&&point.z>=-2824&&point.z<=-2750)||onHarborFingerDock(point) || (point.z<=-2730 && point.z>=-3110
   && [-330,120,490].some(x=>Math.abs(point.x-x)<=9.5)));
}
// Non-pier ocean is visible but not walkable/drivable: stay on solid land/deck.
export function harborSafePoint(point) {
 // The approach and highway overlap on purpose: neither direction may be clamped.
 if(isHarborTravelCorridor(point))return {x:point.x,z:point.z};
 if(!inFishingHarbor(point))return {x:0,z:-1550};
 return {x:Math.max(-1170,Math.min(1170,point.x)),
   z:point.z<HARBOR_SHORE_Z-8 && !onHarborPier(point) && !headlandContains(point)?HARBOR_SHORE_Z+4:Math.max(-3650,Math.min(-1500,point.z))};
}
