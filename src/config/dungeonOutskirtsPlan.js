// Dungeon Outskirts. Authored reference layout; +z south, dimensions in metres.
import {DISTRICTS} from './worldMapPlan.js';
export const ORIGIN=DISTRICTS.find(d=>d.id==='dungeon-outskirts').origin;
export const BOUNDS=1000;
export const SHAFT={x:0,z:190,rx:105,rz:100,depth:120};
export const worldPoint=p=>({x:ORIGIN.x+p.x,z:ORIGIN.z+p.z});
export function inShaft(x,z,pad=0){return ((x-SHAFT.x)/(SHAFT.rx+pad))**2+((z-SHAFT.z)/(SHAFT.rz+pad))**2<1;}
export function height(x,z){return 12+24*Math.exp(-(((x+72)/165)**2+((z+285)/100)**2))+18*Math.exp(-(((x-245)/120)**2+((z+260)/95)**2))+12*Math.exp(-(((x+275)/110)**2+((z-130)/105)**2))+18*Math.exp(-(((x-400)/150)**2+((z-220)/155)**2))+34*Math.exp(-(((x+500)/180)**2+((z+430)/200)**2))+2.2*Math.sin(x/46)*Math.cos(z/63)+.55*Math.sin(x/7+z/11)*Math.cos(z/9);}
const road=(id,name,width,points,foot=false)=>({id,name,width,points,foot});
export const ROADS=[
 road("arrival","Outskirts Road",12,[[-1000,0],[-440,-8],[-305,-35],[-225,-35],[-150,-15],[-65,-15],[0,-15]]),
 road("commons","Commons Loop",10,[[0,-15],[95,-15],[155,-65],[155,-150],[70,-205],[-72,-205],[-150,-135],[-225,-35]]),
 road("forge","Forge Lane",8,[[-225,-35],[-245,-100],[-220,-165],[-150,-135]]),
 road("cabins","Cabin Trail",7,[[-305,-35],[-305,40],[-260,95],[-195,112],[-155,60],[-150,-15]]),
 road("warden","Warden Ridge Road",8,[[155,-150],[220,-150],[285,-100],[285,20],[210,70],[165,70],[95,-15]]),
 road("canyon","Canyon Trail",10,[[70,-205],[35,-270],[0,-340],[0,-1000]]),
 road("wayfarer","Wayfarer Service Road",8,[[210,70],[250,135],[240,220],[170,285]]),
 road("gate","Gate Approach",8,[[0,-15],[0,20],[0,55]],true),
 road("shrine","Shrine Path",5,[[155,-150],[190,-215],[240,-245]],true),
 road("academy","Academy Path",6,[[-72,-205],[-72,-245]],true),
];
const site=(id,name,model,x,z,w,d,h,face,npc,activity)=>({id,name,model,x,z,w,d,h,face,npc,activity});
export const SITES=[
 site('academy','Adventurer Academy','building_adventurer_academy_exterior_v01',-72,-285,62,46,30,0,'Professor Rowan','rune'),
 site('guild','Guild Hall','building_dungeon_guild_hall_exterior_v01',47,-79,42,30,19,0,'Guildmaster Imani','briefing'),
 site('blacksmith','Ironroot Blacksmith','building_ironroot_blacksmith_exterior_v01',-275,-120,28,24,12,Math.PI/2,'Bram Ironroot','forge'),
 site('potions','Moonwort Potions','building_moonwort_potions_exterior_v01',-155,-80,24,18,12,0,'Tess Moonwort','potion'),
 site('appraiser','Relic Appraiser','building_relic_appraiser_exterior_v01',-115,-82,22,18,10,0,'Orin Vale','appraise'),
 site('stash','Stash House','building_outpost_workshop_loft_exterior_v01',-279,20,24,18,11,Math.PI,'Mira Reed','stash'),
 site('workshop','Workshops','building_outpost_workshop_loft_exterior_v01',-220,64,30,24,14,0,'Finn Ash','build'),
 site('cabin-a','Trail Cabin','building_outpost_cabin_a_v01',-280,118,14,11,8,Math.PI,'Ari Moss','rest'),
 site('cabin-b','Ridge Cabin','building_outpost_cabin_a_v01',-240,143,16,12,9,Math.PI,'June Flint','rest'),
 site('healer','Healer Lodge','building_healer_lodge_exterior_v01',190,-73,28,22,12,-Math.PI/2,'Healer Sable','heal'),
 site('shrine','Shrine of Return','building_shrine_of_return_exterior_v01',265,-263,30,24,20,0,'Keeper Nia','blessing'),
 site('warden','Warden Station','building_warden_station_exterior_v01',315,-25,34,24,17,-Math.PI/2,'Warden Ellis','warden'),
 site('fuel','Wayfarer Fuel & Supply','building_wayfarer_fuel_supply_exterior_v01',284,150,38,28,13,-Math.PI/2,'Cal Stone','supply'),
 site('merchant','Outpost Trading Post','building_outpost_workshop_loft_exterior_v01',-46,-65,26,20,12,0,'Merchant Ada','trade'),
 site('pet-keeper','Dustlight Companion Sanctuary','building_outpost_cabin_a_v01',204,-270,22,16,10,0,'Keeper Nia','pets'),
 site('gate','Dungeon Gate','building_dungeon_gate_exterior_v01',0,75,72,12,54,Math.PI,'Gatekeeper Sol','dive'),
];
export function entrance(s){return {x:s.x+Math.sin(s.face)*(s.d/2+8),z:s.z+Math.cos(s.face)*(s.d/2+8)};}
export function segmentDistance(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);}
export const roadDistance=(x,z,r)=>Math.min(...r.points.slice(1).map((b,i)=>segmentDistance(x,z,r.points[i],b)));
export function insidePlot(x,z,s,pad=0){const dx=x-s.x,dz=z-s.z,c=Math.cos(s.face),n=Math.sin(s.face);return Math.abs(dx*c-dz*n)<s.w/2+pad&&Math.abs(dx*n+dz*c)<s.d/2+pad;}
export function surfaceSafe(x,z,vehicle=false){return Math.abs(x)<BOUNDS&&Math.abs(z)<BOUNDS&&!inShaft(x,z,6)&&!SITES.some(s=>insidePlot(x,z,s,vehicle?4:1.5))&&!ROCK_SITES.some(s=>Math.hypot(x-s.x,z-s.z)<s.width/2+1)&&(!vehicle||ROADS.some(r=>!r.foot&&roadDistance(x,z,r)<r.width/2+3));}
export const CAMP={x:0,z:8};
export const ASSET_ROOT='./assets/models/generated/dungeon-outskirts/building_shell/';

// Fixed fixtures, placed along service paths and well away from travel lanes.
export const LANTERN_SITES=[[-420,3],[-300,-23],[-235,-22],[-152,-3],[-86,-3],[-10,-5],[10,20],[11,47],[105,-29],[166,-76],[167,-140],[-70,-193],[-60,-238],[-235,-105],[-294,40],[296,18],[212,82],[260,135],[231,-234]];
export const TUMBLEWEED_TRACKS=[[[-340,65],[-330,75],[-320,82]],[[-110,-166],[-90,-157],[-70,-148]],[[130,285],[150,295],[170,310]]];
export const ROCK_SITES=[{mesh:'Rock1',x:-132,z:183,height:9,width:12,yaw:.6},{mesh:'Rock2',x:-120,z:254,height:7,width:11,yaw:1.4},{mesh:'Rock3',x:-65,z:309,height:8,width:12,yaw:.4},{mesh:'Rock4',x:65,z:311,height:9,width:14,yaw:2},{mesh:'Rock5',x:125,z:190,height:12,width:16,yaw:1},{mesh:'Rock6',x:125,z:268,height:6,width:10,yaw:.2},{mesh:'Rock7',x:-210,z:-290,height:17,width:24,yaw:1.2},{mesh:'Rock8',x:120,z:-315,height:15,width:22,yaw:2.3}];
