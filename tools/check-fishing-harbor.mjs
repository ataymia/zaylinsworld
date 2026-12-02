import assert from 'node:assert/strict';
import {DISTRICTS} from '../src/config/worldMapPlan.js';
import {STARTER_TOWN_RUNTIME_PLAN} from '../src/config/starterTownRuntimePlan.js';
import {FISHING_HIGHWAY,HARBOR_ROUTES,HARBOR_ACTIONS,FISHING_SPOTS,
 inFishingHarbor,onFishingHighway,onHarborPier,harborSafePoint,HARBOR_SHUTTLE_LANDING} from '../src/config/fishingHarborPlan.js';
import {RoadNetwork} from '../src/world/RoadNetwork.js';
import {RoadGraph} from '../src/world/RoadGraph.js';
import {defaultState} from '../src/state.js';
import {ensureFishingState,startFishing,tickFishing,pressFishing,landFishingCatch,
 fishingLevel,buyFishingBait,sellFishingCatch,FISHING_SPOT_CATCH_WEIGHTS} from '../src/runtime/FishingHarborLife.js';
import {readFileSync,existsSync} from 'node:fs';
import { HARBOR_TRAFFIC_LOOPS,HARBOR_PEDESTRIAN_LOOPS } from '../src/config/fishingHarborPlan.js';

assert.equal(DISTRICTS.filter(t=>t.playable).length,2,'only Starter Town and Harbor ship now');
const harbor=DISTRICTS.find(t=>t.id==='fishing-harbor');
assert(harbor.playable);
assert.equal(harbor.origin.z,-2600);
assert.equal(FISHING_SPOTS.length,3);
assert.equal(HARBOR_ACTIONS.filter(a=>a.kind!=='fish').length,8);
assert(HARBOR_ROUTES.length>=10);
assert(onFishingHighway({x:0,z:-1350}),'short highway must join Starter and Harbor');
assert(inFishingHarbor({x:0,z:-2600}),'waterfront must be accessible');
assert(onHarborPier(FISHING_SPOTS[0]),'pier action must be on walkable deck');
assert(!onHarborPier({x:800,z:-3020}),'open water must not be a pier');
assert(harborSafePoint({x:800,z:-3030}).z>=-2780,'player cannot walk on open sea');
assert(inFishingHarbor(HARBOR_SHUTTLE_LANDING),'shuttle destination must be within Harbor');
assert(onHarborPier(HARBOR_SHUTTLE_LANDING),'shuttle destination must be a walkable pier');
assert.deepEqual(harborSafePoint(HARBOR_SHUTTLE_LANDING),HARBOR_SHUTTLE_LANDING,
 'shuttle should not be clamped off the pier');

const network=new RoadNetwork([...STARTER_TOWN_RUNTIME_PLAN.routes,FISHING_HIGHWAY,...HARBOR_ROUTES]);
const graph=new RoadGraph(network);
const route=graph.route({x:0,z:-1120},{x:0,z:-2630});
assert(route?.nodes?.length>6,'cross-town directions must connect the Starter gateway to the harbor');
assert.equal(graph.components().length,1,'all new harbor roads must join the original playable road network');
assert(Math.hypot(FISHING_HIGHWAY.points[0].x,FISHING_HIGHWAY.points[0].z+1200)<1);
assert(Math.hypot(FISHING_HIGHWAY.points.at(-1).x,FISHING_HIGHWAY.points.at(-1).z+1500)<1);

// Visual-world regression: real production GLBs must exist and actually have
// authored placement references in the runtime, not remain unused in a folder.
const production=readFileSync(new URL('../src/world/FishingHarborAssets.js',import.meta.url),'utf8');
const sourceAssets=[...production.matchAll(/asset\('[^']+','([^']+)','([^']+)'/g)];
assert(sourceAssets.length>=45,'Harbor needs a full authored GLB town rather than bare boxes');
assert.match(production,/addRealNeighborhoods\(group,renderer,report\)/,
 'ordinary cottages must switch to real themed GLBs alongside the named landmarks');
assert.match(production,/harborStreetlightSites\(\)/,
 'Harbor must sample authentic streetlight meshes along all road edges');
assert.match(production,/roadWidth|width\/2\+4\.2/,
 'streetlight positions must be tested against cross-street clearance');
for(const [,name,category] of sourceAssets)
 assert(existsSync(new URL('../public/assets/models/generated/fishing-harbor/'+category+'/'+name+'.glb',import.meta.url)),
  'production Harbor model missing: '+category+'/'+name);
assert(HARBOR_TRAFFIC_LOOPS.length>=4,'Harbor needs separate car-service routes');
assert(HARBOR_PEDESTRIAN_LOOPS.length>=5,'Harbor needs local resident/school/patrol schedules');
const sceneCode=readFileSync(new URL('../src/world/FishingHarbor.js',import.meta.url),'utf8');
assert.match(sceneCode,/populateHarborAssets/,'scene must instantiate real Harbor models');
assert.match(sceneCode,/buildHarborSignals/,'town needs traffic signals rather than empty road crossings');
assert.match(sceneCode,/FH_Crownwater_OpenSea/,'Harbor needs a visible ocean');

const productionFootprints=[...production.matchAll(
 /asset\('([^']+)','([^']+)','([^']+)',(-?[\d.]+),(-?[\d.]+),([\d.]+),([\d.]+)/g,
)].map(m=>({id:m[1],kind:m[3],x:Number(m[4]),z:Number(m[5]),
 w:Number(m[6]),d:Number(m[7])}));
let checkedRoadFootprints=0;
for(const model of productionFootprints){
 if(model.id.startsWith('pier-ramp'))continue; // walking ramps meet service-road heads
 const radius=Math.hypot(model.w,model.d)/2;
 for(const road of HARBOR_ROUTES){
  const roadWidth=road.width||12;
  for(let i=1;i<road.points.length;i++){
   const a=road.points[i-1],b=road.points[i],dx=b.x-a.x,dz=b.z-a.z,ll=dx*dx+dz*dz;
   const t=ll?Math.max(0,Math.min(1,((model.x-a.x)*dx+(model.z+2600-a.z)*dz)/ll)):0;
   const distance=Math.hypot(model.x-a.x-dx*t,model.z+2600-a.z-dz*t);
   assert(distance>=roadWidth/2+radius+3.5,
    'Harbor asset '+model.id+' crosses '+road.id+' drivable road/sidewalk');
   checkedRoadFootprints++;
  }
 }
}
assert(checkedRoadFootprints>500,'test all asset footprints across full roadway segments');
// Public piers remain playable, while East Pier has genuinely rare catches.
assert.equal(FISHING_SPOT_CATCH_WEIGHTS['western-pier']['golden-gillyfish']||0,0);
assert.equal(FISHING_SPOT_CATCH_WEIGHTS['central-pier']['golden-gillyfish']||0,0);
assert(FISHING_SPOT_CATCH_WEIGHTS['eastern-pier']['golden-gillyfish']>0);
const permitState=defaultState();
const initialBait=ensureFishingState(permitState).bait;
assert.equal(startFishing(permitState,{spotId:'eastern-pier'}).error,'permit-required');
assert.equal(permitState.fishing.bait,initialBait,'denied deep-water cast must not consume bait');
const west=startFishing(permitState,{spotId:'western-pier',random:()=>0.99999});
assert.equal(west.species.id,'speckled-trout','public pier should not award deep-water rare fish');
permitState.fishing.permit=true;
const east=startFishing(permitState,{spotId:'eastern-pier',random:()=>0.99999});
assert.equal(east.species.id,'golden-gillyfish','rare catch belongs to licensed deep-water pier');
assert.equal(ensureFishingState(JSON.parse(JSON.stringify(permitState))).permit,true,
 'deep-water permit must survive save/load');
const malformed=defaultState();
malformed.fishing={...malformed.fishing,bait:999999,xp:-5,
 catches:[{id:'made-up-species',value:1e9}]};
assert.equal(ensureFishingState(malformed).bait,999);
assert.equal(malformed.fishing.xp,0);
assert.equal(malformed.fishing.catches.length,0);
const state=defaultState();
assert.equal(ensureFishingState(state).bait,8);
const first=startFishing(state,{random:()=>0.01,spotId:FISHING_SPOTS[0].id});
assert.equal(first.phase,'waiting');assert.equal(state.fishing.bait,7);
assert.equal(pressFishing(first,state).type,'early');
for(let i=0;i<50 && first.phase==='waiting';i++)tickFishing(first,0.12);
assert.equal(first.phase,'bite','fish should bite after deterministic waiting');
assert.equal(pressFishing(first,state).type,'hooked');
// Holding SPACE with no aiming cannot win. Line tension must matter.
const reckless=startFishing(defaultState(),{random:()=>.05});
for(let i=0;i<60&&reckless.phase==='waiting';i++)tickFishing(reckless,.12);
assert.equal(pressFishing(reckless).type,'hooked');
for(let i=0;i<250&&reckless.phase==='reeling';i++)
 tickFishing(reckless,.10,{rodX:-1,reel:true});
assert.equal(reckless.phase,'escaped','blindly holding/repeatedly pressing SPACE must not catch fish');
assert.equal(reckless.escapedReason,'line snapped');
// A skillful player aligns the rod to the moving fish and releases the reel
// whenever the line becomes risky; only then can they land the catch.
let landed=null,frames=0,released=false;
while(first.phase==='reeling'&&frames++<850){
 const reel=first.tension<70;
 if(!reel)released=true;
 landed=tickFishing(first,.05,{rodX:first.fishX,reel});
}
assert.equal(landed?.type,'landed','steering and tension management must land the fish');
assert(released,'player should have to release the reel to cool the line');
const caught=landFishingCatch(first,state,{random:()=>0.6});
assert.equal(caught.type,'caught');
assert.equal(landFishingCatch(first,state).type,'inactive','claiming same catch twice must not duplicate');
assert.equal(state.fishing.totalCaught,1);
assert.equal(state.fishing.catches.length,1);
assert(fishingLevel(state.fishing)>=1);
const sold=sellFishingCatch(state);
assert.equal(sold.count,1);assert(sold.earnings>0);
assert.equal(state.money,500+sold.earnings);
assert.equal(state.fishing.catches.length,0);
const bait=state.fishing.bait;
assert(buyFishingBait(state));
assert.equal(state.fishing.bait,bait+8);
state.fishing.rod='composite-rod';
assert.equal(ensureFishingState(state).rod,'composite-rod','purchased rod must persist');
const upgraded=startFishing(state,{random:()=>0,spotId:'central-pier'});
assert(upgraded.hookWindow>first.hookWindow,'academy rod must improve the bite window');
const saved=JSON.parse(JSON.stringify(state));
assert.equal(saved.fishing.rod,'composite-rod');
assert.equal(saved.fishing.totalCaught,1);
assert.equal(saved.fishing.bait,bait+7);
const main=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
const scene=readFileSync(new URL('../src/world/FishingHarbor.js',import.meta.url),'utf8');
assert.match(main,/buildFishingHarbor\(scene\)/);
assert.match(main,/enforceLiveStarterTownBoundary/);
assert.match(main,/updateHarborFishing\(dt\)/);
assert.match(main,/getFishingPanelInput\(\)/,'rod aim and held reel must feed the live scene');
assert.match(main,/landFishingCatch\(fishingSession,state\)/,'only a landed fish should award money and inventory');
const panel=readFileSync(new URL('../src/ui/FishingHarborPanel.js',import.meta.url),'utf8');
assert.match(panel,/pointerdown/,'fishing must support touch and mouse interaction');
assert.match(panel,/getFishingPanelInput/,'fishing must have actual independent minigame controls');
assert.match(main,/if\(fishingSession\)/);
assert.match(main,/crossTownNavigation\.routePoints/);
assert.match(scene,/FH_pier_deck_/);
assert.match(scene,/FH_ocean/);
assert.match(scene,/FH_approach_verge/);
assert.match(main,/boardHarborBoat\(state,\{purchase:/,
 'Harbor boat terminal must board the player on real owned or rented craft');
assert.match(main,/createHarborRentalBoat\(scene\)/,
 'the active Harbor scene must create a controllable boat');
assert.doesNotMatch(main,/player\.group\.position\.set\(120,0,-5530\)/,
 'legacy shuttle coordinates must never return');
assert.match(main,/renderedTownMarkers!==townId/,
 'harbor map markers should follow displayed town changes');
assert.match(main,/if\(!townChanged\)return/,
 'same-town boundary checks must not reset map icons');
assert.match(main,/case 'patrol':\s*if\(\(state\.wanted\|\|0\)>0\)/,
 'Harbor Patrol must check wanted status before granting a permit');
assert.match(main,/session\.error==='permit-required'/,
 'deep-water permit denial must give the player instructions');
console.log('[fishing-harbor] connected shortened highway, 11 harbor roads, 3 fishing piers and 8 services verified');
console.log('[fishing-harbor] '+sourceAssets.length+' existing harbor GLB paths, '+checkedRoadFootprints+' roadway-footprint clearance checks and runtime wiring passed');
console.log('[fishing-harbor] cast, bite timing, reel, catch, market sale, bait, progression and save continuity verified');

// Real Harbor service progression and actual entrance catalog.
import {HARBOR_ROOMS,HARBOR_HOME_PRICE,buyHarborHome,restHarborHome} from '../src/runtime/HarborTownServices.js';
assert.equal(HARBOR_ROOMS.length,17);
assert.equal(new Set(HARBOR_ROOMS.map(r=>r.id)).size,HARBOR_ROOMS.length);
assert.equal(new Set(HARBOR_ROOMS.map(r=>r.npc)).size,HARBOR_ROOMS.length);
for(const room of HARBOR_ROOMS){
 const asset=productionFootprints.find(a=>a.id===room.assetId);
 assert(asset,'Missing authored exterior for '+room.id);
 assert.equal(room.x,asset.x);
 assert.equal(room.z,asset.z+2600+asset.d/2+4);
 assert(inFishingHarbor(room),'Door outside Harbor: '+room.id);
 assert.deepEqual(harborSafePoint(room),{x:room.x,z:room.z},'Door must be on dry land');
 assert(room.actions.length&&room.text.length>35);
 for(const a of room.actions)assert(main.includes("case '"+a.id+"':"),'Unwired service '+a.id);
}
const resident=defaultState(),initialCash=resident.money;
assert.equal(restHarborHome(resident),false);
assert.equal(buyHarborHome(resident).ok,true);
assert.equal(resident.money,initialCash-HARBOR_HOME_PRICE);
assert.equal(buyHarborHome(resident).reason,'owned');
assert.equal(resident.money,initialCash-HARBOR_HOME_PRICE);
const reloaded=JSON.parse(JSON.stringify(resident));
reloaded.stats.energy=3;reloaded.stats.hygiene=4;reloaded.stats.health=20;
assert.equal(ensureFishingState(reloaded).harborHome,true);
assert.equal(restHarborHome(reloaded),true);
assert.equal(reloaded.stats.energy,100);assert.equal(reloaded.stats.hygiene,100);assert.equal(reloaded.stats.health,55);
const broke=defaultState();broke.money=0;assert.equal(buyHarborHome(broke).reason,'money');
assert.equal(broke.fishing.harborHome,undefined);
const roomsSource=readFileSync(new URL('../src/interiors.js',import.meta.url),'utf8');
const uiSource=readFileSync(new URL('../src/ui.js',import.meta.url),'utf8');
assert.match(roomsSource,/for \(const \[index, definition\] of HARBOR_ROOMS.entries\(\)\)/);
assert.match(main,/entranceMap\[room.id\]=\{doorPos:new THREE.Vector3/);
assert.match(main,/if\(door\)\{/);
assert.match(main,/window\.__ZW_ACTIVE_CUSTOM__ = state.custom/);
assert.match(uiSource,/handlers.hasSave && !handlers.wardrobe/);
assert.match(uiSource,/reset.onclick = handlers.wardrobe \? null/);
console.log('[harbor-town-services] seventeen authored building entrances, named service dialogue, housing persistence, wardrobe and room lifecycle wiring passed');

import {HARBOR_BOAT_DOCK,boatObstructed,boardHarborBoat} from '../src/runtime/HarborBoatLife.js';
import {RESCUE_SITES,startHarborRescue,stepHarborRescue,actHarborRescue,cancelHarborRescue,rescueRecord,advanceHarborStory,harborStoryStatus} from '../src/runtime/HarborRescueMission.js';
{
const rescueState=defaultState();boardHarborBoat(rescueState);
assert.equal(startHarborRescue(rescueState).error,'certificate');
rescueState.marineAcademy={...rescueState.marineAcademy,certified:true};
for(const site of RESCUE_SITES)assert.equal(boatObstructed(site),false);
let rescue=startHarborRescue(rescueState);assert.equal(rescue.phase,'approach');
assert.equal(actHarborRescue(rescueState,rescue,rescueState.boating).type,'not-ready');
const b=rescueState.boating;Object.assign(b,rescue.target,{speed:5});
assert.equal(actHarborRescue(rescueState,rescue,b).type,'not-ready');
b.speed=0;assert.equal(actHarborRescue(rescueState,rescue,b).type,'attached');
const len=Math.hypot(HARBOR_BOAT_DOCK.x-b.x,HARBOR_BOAT_DOCK.z-b.z),frames=Math.ceil(len/8/.05);
const start={x:b.x,z:b.z};
for(let i=1;i<=frames;i++){
 b.x=start.x+(HARBOR_BOAT_DOCK.x-start.x)*i/frames;
 b.z=start.z+(HARBOR_BOAT_DOCK.z-start.z)*i/frames;b.speed=8;
 assert.equal(stepHarborRescue(rescueState,rescue,b,.05).type,'running');
}
b.speed=0;
for(let i=0;i<60;i++)stepHarborRescue(rescueState,rescue,b,.05);
const cash=rescueState.money,done=actHarborRescue(rescueState,rescue,b);
assert.equal(done.success,true);assert(done.payout>0);assert.equal(rescueState.money,cash+done.payout);
assert.equal(actHarborRescue(rescueState,rescue,b).type,'inactive');
assert.equal(startHarborRescue(rescueState).error,'already-worked');
assert.equal(rescueRecord(JSON.parse(JSON.stringify(rescueState))).completed,1);
const failed=defaultState();failed.marineAcademy={certified:true};boardHarborBoat(failed);
const abandoned=startHarborRescue(failed);cancelHarborRescue(abandoned);
assert.equal(rescueRecord(failed).lastDay,null);
const timeout=startHarborRescue(failed);timeout.remaining=.01;
assert.equal(stepHarborRescue(failed,timeout,failed.boating,.05).payout,0);
const storyPlayer=defaultState();assert.equal(advanceHarborStory(storyPlayer).type,'started');
assert.equal(advanceHarborStory(storyPlayer).type,'not-ready');
storyPlayer.fishing.totalCaught=3;assert.equal(advanceHarborStory(storyPlayer).type,'advanced');
storyPlayer.fishing.permit=true;assert.equal(advanceHarborStory(storyPlayer).type,'advanced');
storyPlayer.marineAcademy={certified:true};assert.equal(advanceHarborStory(storyPlayer).type,'advanced');
storyPlayer.fishing.harborRescue={completed:1};const storyCash=storyPlayer.money;
assert.equal(advanceHarborStory(storyPlayer).payout,175);assert.equal(storyPlayer.money,storyCash+175);
assert.equal(advanceHarborStory(storyPlayer).payout,0);assert.equal(harborStoryStatus(JSON.parse(JSON.stringify(storyPlayer))).complete,true);
assert.match(main,/stepHarborRescue\(state,harborRescueSession,boat,dt,result\)/);
assert.match(main,/onClick:beginRescueMission/);assert.match(main,/onClick:doRescueAction/);
console.log('[harbor-rescue-story] actual tow simulation, safety gate, failure, payout, replay lockout and four-stage story passed');

}

import {CRANE_LOADS,startDockCrane,stepDockCrane,actDockCrane,cancelDockCrane,craneRecord,craneLoadPosition} from '../src/runtime/HarborDockCrane.js';
{
 const state=defaultState(),money=state.money,s=startDockCrane(state);
 assert.equal(actDockCrane(state,s).type,'inactive');
 for(let i=0;i<61;i++)stepDockCrane(state,s,.05);
 assert.equal(s.phase,'active');
 const step=(input={})=>stepDockCrane(state,s,.05,input);
 const settle=()=>{for(let i=0;i<60;i++)step();};
 const moveTo=(point)=>{
  for(let i=0;i<600;i++){
   const dx=point.x-s.x,dy=point.y-s.y;
   if(Math.hypot(dx,dy)<.5)break;
   step({x:Math.max(-1,Math.min(1,dx/14)),y:Math.max(-1,Math.min(1,dy/14))});
  }
  settle();
  assert(Math.hypot(s.x-point.x,s.y-point.y)<2,`Crane did not reach target: ${JSON.stringify({point,x:s.x,y:s.y,height:s.height,remaining:s.remaining,phase:s.phase})}`);
 };
 const raise=()=>{for(let i=0;i<36;i++)step({hoist:1});settle();assert(s.height>45);};
 const lower=()=>{for(let i=0;i<60;i++)step({hoist:-1});settle();assert(s.height<8);};
 for(const [i,load] of CRANE_LOADS.entries()){
  moveTo(load.source);assert.equal(actDockCrane(state,s).type,'attached');
  raise();moveTo(load.target);lower();
  const result=actDockCrane(state,s);
  if(i===2){assert.equal(result.type,'finished');assert(result.success);assert(result.payout>0);assert.equal(state.money,money+result.payout);}
  else assert.equal(result.type,'delivered');
 }
 assert.equal(startDockCrane(state).error,'already-worked');
 assert.equal(craneRecord(JSON.parse(JSON.stringify(state))).completed,1);
 assert.equal(actDockCrane(state,s).type,'inactive');
 const failed=defaultState(),bad=startDockCrane(failed),cash=failed.money;
 for(let i=0;i<61;i++)stepDockCrane(failed,bad,.05);
 assert.equal(actDockCrane(failed,bad).type,'attached');
 for(let i=0;i<50;i++)stepDockCrane(failed,bad,.05,{x:1});
 assert(bad.collisions>0);assert(bad.quality<100);assert(bad.x<50);
 bad.remaining=.01;assert.equal(stepDockCrane(failed,bad,.05).payout,0);assert.equal(failed.money,cash);
 const cancelled=defaultState(),cancelledShift=startDockCrane(cancelled);cancelDockCrane(cancelledShift);
 assert.equal(craneRecord(cancelled).lastDay,null);
 assert.match(main,/stepDockCrane\(state,dockCraneSession,dt/);
 assert.match(main,/case 'dock-crane': beginDockCraneJob/);
 console.log('[harbor-dock-crane] continuous controls, simulated transport, low clearance collision, payout, timeout and save continuity passed');
}
