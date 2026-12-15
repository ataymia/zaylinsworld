// Canonical surface infrastructure: keep authored town coordinates and never
// pretend unfinished buildings are complete. All roads use world X/Z metres.
import {DISTRICTS,ROAD_TIERS} from './worldMapPlan.js';
import {STARTER_TOWN_RUNTIME_PLAN} from './starterTownRuntimePlan.js';
import {FISHING_HIGHWAY,HARBOR_ROUTES,HARBOR_LOCATIONS,FISHING_SPOTS,HARBOR_SHORE_Z,inFishingHarbor,onHarborPier,headlandContains} from './fishingHarborPlan.js';
import {STARTER_TOWN_RENDER_PARCELS} from './starterTownParcelPlan.js';
import {ROADS as STRIP_ROADS,HERO_SITES as STRIP_SITES} from './casinoStripPlan.js';
import {ROADS as DUNGEON_ROADS,SITES as DUNGEON_SITES,SHAFT} from './dungeonOutskirtsPlan.js';

export const WORLD_SURFACE_BOUNDS=Object.freeze({minX:-1900,maxX:12100,minZ:-17400,maxZ:1800});
const byId=id=>DISTRICTS.find(t=>t.id===id);
const pt=(x,z)=>({x,z,y:0});
const road=(id,name,tier,points,width=ROAD_TIERS[tier]?.width||12,extra={})=>({id,name,tier,width,points:points.map(([x,z])=>pt(x,z)),...extra});
const localRoad=(town,id,name,tier,points,width,extra={})=>road(town.id+':'+id,name,tier,points.map(([x,z])=>[x+town.origin.x,z+town.origin.z]),width,extra);
const convert=(town,r)=>localRoad(town,r.id,r.name,r.foot?'local':r.tier||'main',r.points,r.width,{footOnly:!!r.foot});
const region=(id,name,tier,a,b,points)=>road(id,name,tier,points, tier==='bridge'?24:tier==='expressway'?28:tier==='highway'?22:18,{from:a,to:b,regional:true});

// The first two towns retain their live street networks. Additional connectors
// use real road endpoints instead of a second conflicting grid.
export const REGIONAL_ROADS=[
 region('r-st-fh','Harbor Highway','highway','starter-town','fishing-harbor',[[0,-1200],[0,-1500]]),
 region('r-st-rh','East Valley Parkway','expressway','starter-town','rich-hills',[[1200,0],[1850,0],[2350,260],[2900,260],[3500,0],[4000,0]]),
 region('r-st-tc','Innovation Freeway','expressway','starter-town','tech-city',[[1200,0],[1550,-500],[2200,-1300],[2800,-2700],[3500,-3900],[4000,-5200]]),
 region('r-fh-tc','Seaglass Connector','highway','fishing-harbor','tech-city',[[930,-2110],[1400,-2110],[1950,-2500],[2550,-3600],[3250,-4700],[4000,-5200]]),
 region('r-fh-cs','Crownwater Coast Bridge','bridge','fishing-harbor','casino-strip',[[930,-2110],[1250,-2110],[1450,-2600],[1450,-3900],[1200,-5600],[1200,-7200],[850,-8200],[0,-9100]]),
 region('r-rh-tc','Crestline Highway','highway','rich-hills','tech-city',[[5200,-1200],[5500,-1850],[5500,-2850],[5200,-3500],[5200,-4000]]),
 region('r-rh-do','Foothills Expressway','expressway','rich-hills','dungeon-outskirts',[[6400,0],[7400,-500],[8400,-1500],[9100,-3000],[9400,-4200],[9400,-5200]]),
 region('r-tc-do','Ironroot Highway','highway','tech-city','dungeon-outskirts',[[6400,-5200],[7200,-5400],[8200,-5400],[9400,-5200]]),
 region('r-tc-cs','Neon Crossway','highway','tech-city','casino-strip',[[4000,-5200],[3350,-5600],[2200,-6100],[1200,-7200],[850,-8200],[0,-9100]]),
 region('r-do-oc','Ranger Canyon Road','highway','dungeon-outskirts','obby-canyon',[[10400,-6200],[10800,-6900],[10800,-8000],[10400,-9200]]),
 region('r-tc-oc','Mesa Bypass','expressway','tech-city','obby-canyon',[[6400,-5200],[7100,-6500],[7900,-7900],[8700,-9300],[9200,-10400]]),
 region('r-cs-oc','Marigold Mesa Highway','highway','casino-strip','obby-canyon',[[760,-11340],[1400,-11500],[3200,-11200],[4700,-11400],[6800,-11000],[8200,-10400],[9200,-10400]]),
 region('r-cs-sl','Starlight Boulevard','expressway','casino-strip','starline-city',[[0,-11700],[-400,-12600],[-400,-13600],[0,-14300]]),
 region('r-oc-sl','Sunset Scenic Freeway','expressway','obby-canyon','starline-city',[[10400,-11600],[9700,-12900],[7900,-13900],[5900,-14700],[3600,-15100],[1300,-15600]]),
 // Aqualume retains its future underwater gameplay. These are surface access
 // roads to the moonpool reserve, not a claim of functioning submerged cars.
 region('r-tc-aq','Moonpool Access Parkway','highway','tech-city','aqualume',[[4000,-5200],[3700,-5650],[3000,-6300]]),
 region('r-aq-cs','Tideglass Causeway','bridge','aqualume','casino-strip',[[1500,-7800],[1200,-7900],[850,-8200],[0,-9100]]),
];

const newTowns=['rich-hills','tech-city','obby-canyon','starline-city','aqualume'];
const names={
 'rich-hills':['Crestline Boulevard','Estate Drive','Country Club Parkway','Marina Crescent','Legacy Lane'],
 'tech-city':['Voltbyte Avenue','Innovation Boulevard','Circuit Parkway','Pixel Lane','Campus Drive'],
 'obby-canyon':['Ranger Parkway','Checkpoint Road','Mesa Loop','Camp Lane','Trailhead Way'],
 'starline-city':['Premiere Boulevard','Studio Avenue','Sunset Parkway','Backlot Lane','Talent Drive'],
 'aqualume':['Moonpool Access','Tideglass Boulevard','Coral Loop','Reefside Lane','Bluecore Way']
};
function townRoads(t){
 const [a,b,c,d,e]=names[t.id],w=t.bounds.w/2,h=t.bounds.h/2;
 const obby=t.id==='obby-canyon',q=obby?850:820;
 const L=(id,name,tier,points,width)=>localRoad(t,id,name,tier,points,width);
 const routes=[
 L('ring',c,'parkway',[[-q,-q],[0,-q],[q,-q],[q,0],[q,q],[0,q],[-q,q],[-q,0],[-q,-q]],20),
 L('east-west',b,'main',[[-w,0],[-q,0],[0,0],[q,0],[w,0]],18),
 L('south',a,'main',[[0,h],[0,q],[0,0]],18),
 L('north',a,'main',obby?[[0,-h],[0,-q]]:[[0,0],[0,-q],[0,-h]],18),
 L('south-neighborhood',d,'local',[[-q,420],[-410,420],[0,420],[410,420],[q,420]],12),
 L('west-neighborhood',e,'local',[[-410,0],[-410,420],[-410,q]],11),
 L('east-neighborhood',e+' East','local',[[410,0],[410,420],[410,q]],11)
 ];
 if(!obby)routes.push(L('north-neighborhood',d+' North','local',[[-q,-420],[-410,-420],[0,-420],[410,-420],[q,-420]],12),L('north-west',e+' North','local',[[-410,-q],[-410,-420],[-410,0]],11),L('north-east',e+' Northeast','local',[[410,-q],[410,-420],[410,0]],11));
 return routes;
}
const authored=[
 ...STARTER_TOWN_RUNTIME_PLAN.routes,
 FISHING_HIGHWAY,...HARBOR_ROUTES,
 ...STRIP_ROADS.map(r=>convert(byId('casino-strip'),r)),
 ...DUNGEON_ROADS.map(r=>convert(byId('dungeon-outskirts'),r)),
 ...newTowns.flatMap(id=>townRoads(byId(id)))
];
// The first highway already exists in the Harbor renderer; do not double render.
export const WORLD_ROADS=[...authored,...REGIONAL_ROADS.filter(r=>r.id!=='r-st-fh')];
export const FOUNDATION_ROADS=[...WORLD_ROADS.filter(r=>r.regional||newTowns.some(id=>r.id.startsWith(id+':'))||r.id.startsWith('casino-strip:')||r.id.startsWith('dungeon-outskirts:'))];

const segmentDistance=(p,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(p.x-a.x-dx*t,p.z-a.z-dz*t);};
export function roadClear(p,radius=0,roads=WORLD_ROADS){return roads.every(r=>r.points.slice(1).every((b,i)=>segmentDistance(p,r.points[i],b)>(r.width||ROAD_TIERS[r.tier]?.width||12)/2+radius));}
export function onRegionalDeck(p,pad=0){return REGIONAL_ROADS.some(r=>r.tier==='bridge'&&r.points.slice(1).some((b,i)=>segmentDistance(p,r.points[i],b)<=r.width/2+pad));}
export function townAt(p){return DISTRICTS.find(t=>Math.abs(p.x-t.origin.x)<=t.bounds.w/2&&Math.abs(p.z-t.origin.z)<=t.bounds.h/2)||null;}
export function surfaceValid(p){return Number.isFinite(p?.x)&&Number.isFinite(p?.z)&&p.x>=WORLD_SURFACE_BOUNDS.minX&&p.x<=WORLD_SURFACE_BOUNDS.maxX&&p.z>=WORLD_SURFACE_BOUNDS.minZ&&p.z<=WORLD_SURFACE_BOUNDS.maxZ&&(!inFishingHarbor(p)||p.z>=HARBOR_SHORE_Z-8||onHarborPier(p)||headlandContains(p)||onRegionalDeck(p));}
export function clampSurface(p,previous){const b=WORLD_SURFACE_BOUNDS;const next={x:Math.max(b.minX+2,Math.min(b.maxX-2,p.x)),z:Math.max(b.minZ+2,Math.min(b.maxZ-2,p.z))};if(surfaceValid(next))return next;if(previous&&surfaceValid(previous))return {x:previous.x,z:previous.z};return {x:next.x,z:HARBOR_SHORE_Z+4};}

// Stable reserved parcels. These are blueprint footprints, not placed buildings.
const useNames={
 'rich-hills':['Luxury Auto Haus','CrestFuel','DreamBank','Luxury Real Estate','Designer Fashion','Legacy Academy','Private Clinic','Country Club','Public Safety','Marina Reserve','Estate Homes','Estate Motor Gallery','Fine Dining','Market Hall','Residential ATM'],
 'tech-city':['VoltFuel','Auto Haus','DreamBank','Voltbyte Academy','Electronics Market','Drone Shop','Gadget Lab','Co-working Campus','Metro Security','Transit Hub','Pixel Apartments','Circuit Motor Works','Tech Clinic','Food Hall','Campus ATM'],
 'obby-canyon':['Checkpoint Fuel','Auto Haus','DreamBank','Momentum Academy','Ranger Station','Course Registration','Medical Aid','Equipment Shop','Residential Camp','Ranger Motor Works','Trailside Diner','Camp Market','Checkpoint ATM'],
 'starline-city':['StarStop Fuel','Auto Haus','DreamBank','Premiere Academy','Starline Police','Starline Studios','Talent Agency','Music Hall','Salon','Premiere Hotel','Luxury Residences','Premiere Motor Gallery','Starline Clinic','Backlot Cafe','Studio ATM'],
 'aqualume':['Moonpool Gateway','Tideglass Academy','Current Guard','Coral Market','Bluecore Transit','Reefside Housing','Surface Fuel','Auto Haus','DreamBank','Tideglass Service Garage','Surface Clinic','Marina Cafe','Transit ATM']
};
export const ACTIVITY_RESERVES=[
 {id:'obby-main-course',town:'obby-canyon',name:'Obby Canyon course reserve',x:10400,z:-10830,w:1300,d:650,kind:'pedestrian-course'},
 {id:'obby-training',town:'obby-canyon',name:'Checkpoint practice course',x:11040,z:-10180,w:150,d:140,kind:'pedestrian-course'},
 {id:'dungeon-shaft',town:'dungeon-outskirts',name:'Dungeon shaft reserve',x:10400+SHAFT.x,z:-5200+SHAFT.z,w:SHAFT.rx*2,d:SHAFT.rz*2,kind:'future-dungeon'},
 {id:'aqualume-moonpool',town:'aqualume',name:'Future submerged access reserve',x:3205,z:-7590,w:160,d:160,kind:'future-underwater'}
];
const overlap=(a,b,p=12)=>Math.abs(a.x-b.x)<(a.w+b.w)/2+p&&Math.abs(a.z-b.z)<(a.d+b.d)/2+p;
const fixedLots=[
 ...STARTER_TOWN_RENDER_PARCELS.filter(p=>!p.locationId).map(p=>({id:p.id,town:'starter-town',name:p.type,x:p.bounds.x,z:p.bounds.z,w:p.bounds.w,d:p.bounds.d,kind:p.type,existing:true})),
 ...HARBOR_LOCATIONS.map(p=>({id:p.id,town:'fishing-harbor',name:p.name,x:p.x,z:p.z,w:34,d:27,kind:p.kind,existing:true})),
 ...FISHING_SPOTS.map(p=>({id:p.id,town:'fishing-harbor',name:p.name,x:p.x,z:p.z,w:18,d:20,kind:'fishing',existing:true})),
 ...STARTER_TOWN_RUNTIME_PLAN.locations.map(s=>({id:s.id,town:'starter-town',name:s.name,x:s.position.x,z:s.position.z,w:30,d:30,kind:s.category,existing:true})),
 ...STRIP_SITES.map(s=>({...s,x:s.x,z:s.z-10400,town:'casino-strip',existing:true})),
 ...DUNGEON_SITES.map(s=>({...s,x:s.x+10400,z:s.z-5200,town:'dungeon-outskirts',existing:true}))
];
function lotsFor(t){
 const out=[],candidates=[];
 for(const z of [-640,-220,210,640])for(const x of [-640,-220,220,640])for(const dx of [-70,70])for(const dz of [-65,65]){
  const p={x:t.origin.x+x+dx,z:t.origin.z+z+dz,w:90,d:78};
  if(roadClear(p,Math.hypot(p.w,p.d)/2+8)&&!ACTIVITY_RESERVES.some(a=>overlap(a,p,18)))candidates.push(p);
 }
 for(const [i,name] of useNames[t.id].entries()){
  const targets=[[-640,640],[640,640],[-220,210],[-640,-220],[220,-220],[-640,-640],[640,210],[640,-640],[-220,640],[220,640],[640,-220],[220,210],[-640,210],[220,-640],[-220,-640]];const [tx,tz]=targets[i%targets.length];const p=candidates.filter(p=>out.every(b=>!overlap(b,p))).sort((a,b)=>Math.hypot(a.x-t.origin.x-tx,a.z-t.origin.z-tz)-Math.hypot(b.x-t.origin.x-tx,b.z-t.origin.z-tz))[0];if(!p)throw Error('No parcel for '+name);
  out.push({...p,id:t.id+':site-'+i,town:t.id,name,kind:'reserved-service'});
 }
 for(const p of candidates){if(out.some(b=>overlap(b,p)))continue;out.push({...p,id:t.id+':lot-'+out.length,town:t.id,name:'Neighborhood frontage',kind:'reserved-infill'});}
 return out;
}
export const WORLD_PARCELS=[...fixedLots,...newTowns.flatMap(id=>lotsFor(byId(id)))];
export const NEIGHBORHOODS=Object.freeze(newTowns.flatMap(id=>{const t=byId(id),n=names[id];return [[-1,-1,n[0]+' district'],[1,-1,n[1]+' district'],[-1,1,n[3]+' neighborhood'],[1,1,n[4]+' neighborhood']].map(([sx,sz,name])=>({id:id+':'+sx+':'+sz,town:id,name,x:t.origin.x+sx*420,z:t.origin.z+sz*420,w:800,d:800}));}));
// Reserved underwater topology; this separate layer is never exposed to normal cars.
export const UNDERWATER_RESERVES=[{id:'aq-fishing-trench',name:'Fishing Harbor dive route',points:[{x:850,z:-3300},{x:2100,z:-7000},{x:3000,z:-7800}],unlock:'gillyfish-gills'},{id:'aq-rich-subroute',name:'Rich Hills submersible route',points:[{x:4200,z:-900},{x:3900,z:-7000},{x:3000,z:-7800}],unlock:'aqualume-discovered'}];

// Arrival beacons use road-side open ground, not the center of a road.
const beacon=(id,x,z)=>({id,town:id,name:byId(id).name,x,z});
export const FAST_TRAVEL_NODES=[
 beacon('starter-town',24,0),beacon('fishing-harbor',24,-1750),beacon('rich-hills',5180,35),
 beacon('tech-city',5180,-5165),beacon('casino-strip',25,-9190),beacon('dungeon-outskirts',10330,-5200),
 beacon('obby-canyon',10365,-10365),beacon('starline-city',-35,-15565),beacon('aqualume',2965,-7765)
];
export function unlockedNodes(state){return FAST_TRAVEL_NODES.filter(n=>(state.world?.fastTravelUnlocked||[]).includes(n.id));}
export function activateNode(state,p){const node=FAST_TRAVEL_NODES.find(n=>Math.hypot(n.x-p.x,n.z-p.z)<=5);if(!node)return null;state.world??={};state.world.fastTravelUnlocked??=[];if(!state.world.fastTravelUnlocked.includes(node.id))state.world.fastTravelUnlocked.push(node.id);return node;}
export function travelDestination(state,id){return unlockedNodes(state).find(n=>n.id===id)||null;}
