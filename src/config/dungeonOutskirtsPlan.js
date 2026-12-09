// Dungeon Outskirts. Authored reference layout; +z south, dimensions in metres.
import {DISTRICTS} from './worldMapPlan.js';
export const ORIGIN=DISTRICTS.find(d=>d.id==='dungeon-outskirts').origin;
export const BOUNDS=1000;
export const SHAFT={x:0,z:405,rx:220,rz:210,depth:155};
export const worldPoint=p=>({x:ORIGIN.x+p.x,z:ORIGIN.z+p.z});
export function inShaft(x,z,pad=0){return ((x-SHAFT.x)/(SHAFT.rx+pad))**2+((z-SHAFT.z)/(SHAFT.rz+pad))**2<1;}
export function height(x,z){return 12+38*Math.exp(-(((x+220)/380)**2+((z+570)/370)**2))+24*Math.exp(-(((x-650)/270)**2+((z+440)/410)**2))+16*Math.exp(-(((x+700)/300)**2+((z-400)/330)**2))+2.2*Math.sin(x/115)*Math.cos(z/140);}
const road=(id,name,width,points,foot=false)=>({id,name,width,points,foot});
export const ROADS=[
 road('arrival','Outskirts Road',12,[[-1000,0],[-800,-20],[-650,-100],[-480,-100],[-300,-70],[0,-70]]),
 road('commons','Commons Loop',10,[[0,-70],[230,-70],[390,-150],[390,-380],[150,-470],[-180,-470],[-400,-320],[-480,-100]]),
 road('forge','Forge Lane',8,[[-650,-100],[-670,-280],[-600,-420],[-400,-320]]),
 road('cabins','Cabin Trail',7,[[-800,-20],[-800,170],[-650,285],[-460,300],[-380,170],[-300,-70]]),
 road('warden','Warden Ridge Road',8,[[390,-380],[590,-340],[750,-210],[750,20],[600,150],[460,150],[230,-70]]),
 road('canyon','Canyon Trail',10,[[150,-470],[100,-650],[0,-800],[0,-1000]]),
 road('wayfarer','Wayfarer Service Road',8,[[600,150],[650,330],[620,550],[480,690]]),
 road('gate','Gate Approach',8,[[0,-70],[0,35],[0,125]],true),
 road('shrine','Shrine Path',5,[[390,-380],[490,-510],[650,-550]],true),
 road('academy','Academy Path',6,[[-180,-470],[-180,-600]],true),
];
const site=(id,name,model,x,z,w,d,h,face,npc,activity)=>({id,name,model,x,z,w,d,h,face,npc,activity});
export const SITES=[
 site('academy','Adventurer Academy','building_adventurer_academy_exterior_v01',-180,-675,62,46,26,0,'Professor Rowan','rune'),
 site('guild','Guild Hall','building_dungeon_guild_hall_exterior_v01',75,-205,42,30,18,0,'Guildmaster Imani','briefing'),
 site('blacksmith','Ironroot Blacksmith','building_ironroot_blacksmith_exterior_v01',-760,-340,28,24,12,Math.PI/2,'Bram Ironroot','forge'),
 site('potions','Moonwort Potions','building_moonwort_potions_exterior_v01',-535,-225,24,18,12,0,'Tess Moonwort','potion'),
 site('appraiser','Relic Appraiser','building_relic_appraiser_exterior_v01',-350,-205,22,18,10,0,'Orin Vale','appraise'),
 site('stash','Stash House','building_outpost_workshop_loft_exterior_v01',-700,90,24,18,11,Math.PI,'Mira Reed','stash'),
 site('workshop','Workshops','building_outpost_workshop_loft_exterior_v01',-500,190,30,24,14,0,'Finn Ash','build'),
 site('cabin-a','Trail Cabin','building_outpost_cabin_a_v01',-725,360,14,11,8,Math.PI,'Ari Moss','rest'),
 site('cabin-b','Ridge Cabin','building_outpost_cabin_a_v01',-575,385,16,12,9,Math.PI,'June Flint','rest'),
 site('healer','Healer Lodge','building_healer_lodge_exterior_v01',500,-235,28,22,12,-Math.PI/2,'Healer Sable','heal'),
 site('shrine','Shrine of Return','building_shrine_of_return_exterior_v01',680,-620,30,24,20,0,'Keeper Nia','blessing'),
 site('warden','Warden Station','building_warden_station_exterior_v01',850,-60,34,24,17,-Math.PI/2,'Warden Ellis','warden'),
 site('fuel','Wayfarer Fuel & Supply','building_wayfarer_fuel_supply_exterior_v01',710,430,38,28,13,-Math.PI/2,'Cal Stone','supply'),
 site('merchant','Outpost Trading Post','building_outpost_workshop_loft_exterior_v01',-125,-190,26,20,12,0,'Merchant Ada','trade'),
 site('pet-keeper','Dustlight Companion Sanctuary','building_outpost_cabin_a_v01',535,-620,22,16,10,0,'Keeper Nia','pets'),
 site('gate','Dungeon Gate','building_dungeon_gate_exterior_v01',0,174,126,28,90,Math.PI,'Gatekeeper Sol','dive'),
];
export function entrance(s){return {x:s.x+Math.sin(s.face)*(s.d/2+8),z:s.z+Math.cos(s.face)*(s.d/2+8)};}
export function segmentDistance(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);}
export const roadDistance=(x,z,r)=>Math.min(...r.points.slice(1).map((b,i)=>segmentDistance(x,z,r.points[i],b)));
export function insidePlot(x,z,s,pad=0){const dx=x-s.x,dz=z-s.z,c=Math.cos(s.face),n=Math.sin(s.face);return Math.abs(dx*c-dz*n)<s.w/2+pad&&Math.abs(dx*n+dz*c)<s.d/2+pad;}
export function surfaceSafe(x,z,vehicle=false){return Math.abs(x)<BOUNDS&&Math.abs(z)<BOUNDS&&!inShaft(x,z,6)&&!SITES.some(s=>insidePlot(x,z,s,vehicle?4:1.5))&&!ROCK_SITES.some(s=>Math.hypot(x-s.x,z-s.z)<s.width/2+1)&&(!vehicle||ROADS.some(r=>!r.foot&&roadDistance(x,z,r)<r.width/2+3));}
export const CAMP={x:0,z:-35};
export const ASSET_ROOT='./assets/models/generated/dungeon-outskirts/building_shell/';

// Fixed fixtures, placed along service paths and well away from travel lanes.
export const LANTERN_SITES=[[-975,12],[-820,-7],[-635,-83],[-465,-84],[-285,-52],[-20,-55],[20,15],[20,100],[245,-52],[406,-165],[406,-365],[-195,-453],[-166,-594],[-685,-272],[-782,165],[735,25],[610,170],[664,327],[635,-530]];
export const TUMBLEWEED_TRACKS=[[[-930,460],[-790,460],[-650,470]],[[-260,-810],[-100,-810],[45,-810]],[[430,805],[550,805],[700,810]]];

export const ROCK_SITES=[{"mesh":"Rock1","x":-280,"z":375,"height":9,"width":12,"yaw":0.6},{"mesh":"Rock2","x":-255,"z":495,"height":7,"width":11,"yaw":1.4},{"mesh":"Rock3","x":-140,"z":655,"height":8,"width":12,"yaw":0.4},{"mesh":"Rock4","x":125,"z":660,"height":9,"width":14,"yaw":2},{"mesh":"Rock5","x":278,"z":420,"height":12,"width":16,"yaw":1},{"mesh":"Rock6","x":260,"z":540,"height":6,"width":10,"yaw":0.2},{"mesh":"Rock7","x":-520,"z":-740,"height":17,"width":24,"yaw":1.2},{"mesh":"Rock8","x":390,"z":-790,"height":15,"width":22,"yaw":2.3}];
