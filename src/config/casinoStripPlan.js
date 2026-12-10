// Casino Strip: authored district geometry, local coordinates (+Z south).
// The current worldMapPlan reserves origin (0,-10400); do not use the obsolete
// origin in the original written blueprint. All placement uses these routes.
export const ORIGIN={x:0,z:-10400};
export const BOUNDS={x:1100,z:1300};
const road=(id,name,width,points,tier='local')=>({id,name,width,points,tier});
export const ROADS=[
 road('strip','Main Strip Boulevard',22,[[0,1300],[0,940],[-18,680],[-18,360],[0,100],[0,-220],[26,-510],[26,-850],[0,-1300]],'main'),
 road('gateway','Gateway Road',14,[[-680,940],[-430,970],[-220,940],[0,940],[220,940],[500,870],[760,870]],'main'),
 road('civic','Civic Way',13,[[-730,360],[-390,390],[-180,360],[-18,360],[230,360],[430,310],[730,310]],'main'),
 road('arcade','Arcade Avenue',14,[[0,100],[180,100],[340,40],[520,40],[670,-50]],'main'),
 road('hotel','Hotel Loop',15,[[-630,-510],[-420,-570],[-220,-510],[26,-510],[230,-510],[410,-590],[650,-590]],'main'),
 road('studio','Studio Boulevard',16,[[-560,-850],[-290,-900],[26,-850],[280,-850],[520,-940],[760,-940]],'main'),
 road('service','Service Road West',10,[[-680,940],[-730,680],[-730,360],[-690,70],[-630,-220],[-630,-510],[-560,-850]],'service'),
 road('backlot','Backstage Crescent',9,[[-630,-220],[-455,-260],[-315,-210],[-205,-220],[0,-220]],'service'),
 road('residential','Lantern Lane',10,[[760,870],[820,650],[730,310],[760,100],[670,-50]],'local'),
 road('park','Marigold Crescent',9,[[500,870],[530,675],[480,555],[430,310]],'local'),
 road('terrace','Terrace Drive',9,[[670,-50],[720,-270],[650,-590],[760,-940]],'local'),
 road('lofts','Loft Court',8,[[530,675],[650,650],[680,555]],'local'),
 road('staff','Staff Court',8,[[-730,680],[-520,650],[-390,700]],'local'),
 road('show','Showhouse Lane',9,[[-560,-850],[-650,-1060],[-490,-1140],[-240,-1140]],'local'),
 road('garden','Garden Court',8,[[720,-270],[530,-290],[470,-370]],'local'),
];
export const ARRIVAL={x:0,z:1210};
export const DEPARTURE={x:0,z:1240};
export const PALETTE={sky:'#171128',road:'#24212c',plum:'#2b1d3c',cyan:'#36c6d8',magenta:'#e746a5',gold:'#efc45c',cream:'#d7c9b0',navy:'#263751',service:'#62636b'};
const site=(id,name,district,kind,x,z,w,d,h,face,activity,npc,asset=null)=>({id,name,district,kind,x,z,w,d,h,face,activity,npc,asset});
export const HERO_SITES=[
 site('luckyline','LuckyLine Fuel & Market','gateway','fuel',-125,830,95,75,14,'east','fuel','Cal Reyes','building_luckyline_fuel_market_exterior_v01'),
 site('transit','Strip Transit Terminal','gateway','transit',145,815,102,60,18,'west','transit','Nora Miles','building_strip_transit_terminal_exterior_v01'),
 site('police','Casino Strip Police','gateway','civic',-145,565,82,60,22,'east','security','Officer Imani','building_casino_strip_police_exterior_v01'),
 site('parking','Gateway Parking','gateway','garage',-350,820,125,90,27,'south','parking','Devin Park'),
 site('academy','BrightHouse Hospitality & Games Institute','civic','academy',155,510,110,85,30,'west','odds','Professor Ellis','building_brighthouse_institute_exterior_v01'),
 site('clinic','NeonCare Clinic','civic','civic',-355,485,76,54,18,'south','clinic','Dr. Mira Bell'),
 site('grand-chance','Grand Chance Game Hall','core','gamehall',-155,180,115,110,37,'east','table','Rafael Cruz','building_grand_chance_gamehall_exterior_v01'),
 site('royal-spin','Royal Spin Game Hall','core','gamehall',155,-65,112,100,34,'west','pattern','Asha King','building_royal_spin_gamehall_exterior_v01'),
 site('ticket-town','Ticket Town Arcade','arcade','arcade',365,160,150,98,26,'north','arcade','Jules Vega','building_ticket_town_arcade_exterior_v01'),
 site('prize-pavilion','Prize Pavilion','core','pavilion',150,215,75,55,15,'west','prizes','Maya Chen'),
 site('exchange','Chip & Ticket Exchange','core','retail',-100,-75,66,52,15,'east','exchange','Sam Patel'),
 site('grand-aurora','Grand Aurora Hotel','hotel','hotel',-150,-375,140,120,168,'east','bellhop','Camille Laurent','building_grand_aurora_hotel_exterior_v01'),
 site('starlight-hotel','Starlight Suites','hotel','hotel',175,-685,112,105,132,'west','hotel','Eden Brooks'),
 site('showhouse','Strip Showhouse','show','show',-170,-705,155,110,40,'east','cue','Darius Reed','building_strip_showhouse_exterior_v01'),
 site('rehearsal','Rehearsal Hall','show','warehouse',-370,-1010,115,74,20,'south','cue','Riley Torres'),
 site('operations','Service Quarter Operations','service','warehouse',-545,125,130,100,24,'west','repair','Morgan Hayes','building_service_quarter_operations_exterior_v01'),
 site('laundry','Aurora Laundry & Supply','service','warehouse',-515,485,104,84,19,'west','sort','Amari Lewis'),
 site('fire','Strip Fire & Rescue','service','civic',-520,-380,100,62,18,'west','rescue','Captain Jo'),
 site('grocery','Marigold Market','residential','retail',620,455,78,54,13,'west','sort','Lena Moss'),
 site('lofts','Neon Lofts','residential','apartment',620,750,84,70,45,'west','housing','Avery Cole'),
 site('dorms','BrightHouse Dorms','residential','apartment',320,495,84,72,30,'west','housing','Kai James'),
 site('cafe','Lantern Cafe','residential','retail',850,435,66,50,12,'west','cafe','Zoe Brooks'),
 site('boutique','Plaza Boutique','core','retail',155,-350,76,62,19,'west','fashion','Imani West'),
 site('stage','Neon Plaza Stage','core','pavilion',-275,-105,65,48,12,'east','cue','Nico Ray'),
];
export const segmentDistance=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);};
export const roadDistance=(x,z,r)=>Math.min(...r.points.slice(1).map((b,i)=>segmentDistance(x,z,r.points[i],b)));
export const onRoad=(x,z,pad=0)=>ROADS.some(r=>roadDistance(x,z,r)<r.width/2+pad);
export const rect=s=>({minX:s.x-s.w/2,maxX:s.x+s.w/2,minZ:s.z-s.d/2,maxZ:s.z+s.d/2});
export const inside=(x,z,s,pad=0)=>Math.abs(x-s.x)<s.w/2+pad&&Math.abs(z-s.z)<s.d/2+pad;
const overlap=(a,b,pad=0)=>Math.abs(a.x-b.x)<(a.w+b.w)/2+pad&&Math.abs(a.z-b.z)<(a.d+b.d)/2+pad;
// Conservative rectangle sampling of the whole footprint, not just its center.
export function roadClear(s,pad=6){for(let x=s.x-s.w/2;x<=s.x+s.w/2+.001;x+=Math.max(1,s.w/Math.ceil(s.w/5)))for(let z=s.z-s.d/2;z<=s.z+s.d/2+.001;z+=Math.max(1,s.d/Math.ceil(s.d/5)))if(onRoad(x,z,pad+3.6))return false;return true;}
export const door=s=>({x:s.x+(s.face==='east'?s.w/2+3:s.face==='west'?-s.w/2-3:0),z:s.z+(s.face==='south'?s.d/2+3:s.face==='north'?-s.d/2-3:0)});
export const PARKS=[{id:'marigold-park',x:610,z:570,w:74,d:82},{id:'plaza-garden',x:325,z:-175,w:82,d:82}];
export const SITE_RESERVES=[...HERO_SITES,...PARKS];
export function frontage(){
 const out=[];
 // Residential streets deliberately vary lot width, depth, setbacks and height.
 // Main Strip fills the gaps between individually authored landmarks with skyline frontage.
 for(const id of ['strip','gateway','civic','arcade','hotel','studio','backlot','residential','park','lofts','staff','terrace','garden','show','service']){
  const r=ROADS.find(r=>r.id===id);
  for(let i=1;i<r.points.length;i++){
   const a=r.points[i-1],b=r.points[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
   for(let t=35,k=0;t<len-24;t+=32,k++)for(const side of [-1,1]){
    const w=20+(k%3)*5,d=22+(k%4)*4,off=r.width/2+Math.hypot(w,d)/2+10+(k%3)*4;
    const x=a[0]+dx*t/len-side*dz/len*off,z=a[1]+dz*t/len+side*dx/len*off;
    const face=Math.abs(dz)>Math.abs(dx)?(x>(a[0]+dx*t/len)?'west':'east'):(z>(a[1]+dz*t/len)?'north':'south');
    const commercial=['strip','gateway','civic','arcade','hotel','studio','backlot'].includes(id);
    const kind=id==='service'||id==='backlot'?'warehouse':commercial?(k%3===0?'apartment':'retail'):id==='show'||id==='terrace'?'apartment':k%4===0?'apartment':'townhome';
    const skyline=['strip','hotel','studio','arcade'].includes(id)&&Math.abs(z)<900;
    const tower=skyline&&(k%3!==1);
    const style=tower?'apartment':kind;
    const h=tower?38+((k*17+i*23+(side===1?19:0))%62):skyline?16+(k%4)*5:kind==='apartment'?15+(k%4)*5:kind==='warehouse'?9:kind==='retail'?8+(k%3)*3:8+(k%2)*3;
    const names=['Velvet','Mirage','Moonbeam','Prism','Silver','Electric','Golden','Nova'];
    const suffix=style==='apartment'?' Towers':style==='retail'?[' Eats',' Arcade',' Market',' Gifts'][k%4]:'';
    const s={id:'lot-'+id+'-'+i+'-'+k+'-'+side,name:skyline?names[(k+i+(side===1?3:0))%names.length]+suffix:kind==='warehouse'?'Service workshop':kind==='apartment'?'City apartments':kind==='retail'?'Strip storefront':'Lantern townhome',district:id,kind:style,x,z,w,d,h,face,skyline};
    if(Math.abs(x)+w/2>BOUNDS.x-30||Math.abs(z)+d/2>BOUNDS.z-30||!roadClear(s)||[...SITE_RESERVES,...out].some(v=>overlap(s,v,7)))continue;
    out.push(s);
   }
  }
 }
 return out;
}
export const LOTS=frontage();
export function nearestRoadPoint(x,z){let best=null;for(const r of ROADS)for(let i=1;i<r.points.length;i++){const a=r.points[i-1],b=r.points[i],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1))),q={x:a[0]+dx*t,z:a[1]+dz*t},d=Math.hypot(q.x-x,q.z-z);if(!best||d<best.d)best={...q,d,width:r.width};}return best;}
export function entryPath(s){const d=door(s),r=nearestRoadPoint(d.x,d.z);if(!r||r.d<r.width/2+4)return null;const dist=r.d-r.width/2-2.5,end={x:d.x+(r.x-d.x)*dist/r.d,z:d.z+(r.z-d.z)*dist/r.d};for(let t=0;t<=1;t+=.04)if(!walkable(d.x+(end.x-d.x)*t,d.z+(end.z-d.z)*t,1.5))return null;return {a:d,b:end};}
export const TRAFFIC_ROUTES=ROADS.filter(r=>r.tier!=='service').map(r=>({id:r.id,points:r.points}));
export function sidewalkSegments(){const out=[];for(const r of ROADS){if(r.tier==='service')continue;for(let i=1;i<r.points.length;i++){const a=r.points[i-1],b=r.points[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<60)continue;for(const side of [-1,1]){const off=side*(r.width/2+2.7),p={x:a[0]+dx*15/l-dz/l*off,z:a[1]+dz*15/l+dx/l*off},q={x:b[0]-dx*15/l-dz/l*off,z:b[1]-dz*15/l+dx/l*off};let good=true;for(let t=0;t<=1;t+=.025){const x=p.x+(q.x-p.x)*t,z=p.z+(q.z-p.z)*t;if(onRoad(x,z,.6)||!walkable(x,z,.8)){good=false;break;}}if(good)out.push({id:r.id+'-'+i+'-'+side,a:p,b:q});}}}return out;}

export const SITES=[...HERO_SITES,...LOTS];
export function walkable(x,z,r=.45){return Math.abs(x)<BOUNDS.x-r&&Math.abs(z)<BOUNDS.z-r&&!SITES.some(s=>inside(x,z,s,r));}
export function validatePlan(){const errors=[];for(const s of SITES){if(!roadClear(s))errors.push('road:'+s.id);const d=door(s);if(!walkable(d.x,d.z))errors.push('door:'+s.id);}for(let i=0;i<SITES.length;i++)for(let j=0;j<i;j++)if(overlap(SITES[i],SITES[j],2))errors.push('overlap:'+SITES[i].id+':'+SITES[j].id);return errors;}
