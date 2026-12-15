import * as THREE from 'three';
import {ensureBank,bankTransfer,loseCarriedCash,serviceQuote,serviceVehicle,recoveryQuote,recoverVehicle,paymentBalance,debitPayment} from './runtime/WorldBank.js';
import {buildATM,planATMs} from './world/WorldATM.js';
import {buildStripFuelBay,inStripFuelBay,STRIP_FUEL_BAY} from './world/StripFuelBay.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {buildCasinoStrip} from './world/CasinoStripArt.js';
import {ROADS,HERO_SITES,SITES,ARRIVAL,door,walkable,BOUNDS,sidewalkSegments,TRAFFIC_ROUTES,onRoad} from './config/casinoStripPlan.js';
import {CASINO_KEYS,RESERVED_GAME_KEYS,pedestrianPlan,pedestrianPose,trafficPlan,trafficPose,mustYieldAtSignal} from './config/casinoStripPopulation.js';
import {loadState,saveState,defaultState} from './state.js';
import {PLAYER_AVATAR_CATALOG,ensurePlayerCustom} from './config/playerAvatarCatalog.js';
import {createStripCombat} from './runtime/CasinoStripCombat.js';
import {buildStripInterior} from './world/CasinoStripInteriors.js';
import {RETRO_GAMES} from './runtime/RetroArcade.js';
import {mountRetro} from './ui/RetroArcadeCabinet.js';
import {CHANCE_GAMES,CHANCE_RULES,settleChance,dealerReference,diceOdds} from './runtime/StripChanceGames.js';
import {chanceArt} from './ui/StripChanceArt.js';
import {sellAsset,resaleQuote,paidBasis,beginArcadeRun,settleArcadeRun,abandonArcadeRun} from './runtime/WorldEconomy.js';
import {DEALER_CARS} from './interiors.js';
import {HARBOR_HOME_PRICE} from './runtime/HarborTownServices.js';
import {buildAvatar,defaultCustom} from './avatar.js';
import {applyNpcSkins,applyPlayerSkin} from './avatarSkin.js';
import {createDrivableCar} from './npc.js';
import {buildCar} from './vehicles.js';
import {registerOwnedVehicle} from './runtime/StarterTownLife.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {challengeArt} from './ui/CasinoChallengeArt.js';
import {createClothingPreview} from './ui/ClothingPreview.js';
import {createStripVehiclePreview} from './ui/StripVehiclePreview.js';
import * as L from './runtime/CasinoStripLife.js';
import * as G from './runtime/CasinoStripChallenges.js';
import * as Q from './runtime/CasinoStripMissions.js';
import * as S from './runtime/CasinoStripCanonicalStory.js';
import {retailStock,buyAndEquipRetail} from './runtime/ClothingRetail.js';
const $=id=>document.getElementById(id),state=loadState();
const shared=!!state,game=state||defaultState();ensureBank(game);
const progress=L.ensureCasino(game),say=s=>$('notice').textContent=s;
let returning=false,exteriorReturn=null,interiorStaff=[];
const persist=()=>{if(!shared)return true;const p=exteriorReturn||position;progress.visit={active:!returning,x:p.x,z:p.z};return saveState(game);};
let panel=false,tracked=null,yaw=0,session=null,epoch=0,challengeInput=null;
const arrivalFromHarbor=new URLSearchParams(location.search).get('arrival')==='harbor';
if(arrivalFromHarbor){const url=new URL(location.href);url.searchParams.delete('arrival');history.replaceState(null,'',url.href);}
const savedVisit=progress.visit;const position=!arrivalFromHarbor&&savedVisit?.active&&walkable(savedVisit.x,savedVisit.z,.45)?{x:savedVisit.x,z:savedVisit.z}:{...ARRIVAL},keys=new Set();
if(shared&&game.world){game.world.discoveredTowns=[...new Set([...(game.world.discoveredTowns||[]),'casino-strip'])];}
const scene=new THREE.Scene();scene.background=new THREE.Color('#101022');scene.fog=new THREE.FogExp2('#101022',.00085);
const hemi=new THREE.HemisphereLight('#929bff','#61536d',1.15);scene.add(hemi);
const sun=new THREE.DirectionalLight('#bccaff',.85);sun.position.set(-180,220,100);scene.add(sun);
const fill=new THREE.PointLight('#c8b6ff',140,48,2);fill.position.set(0,8,0);scene.add(fill);
const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
let night=true,cameraMode='third',mapExpanded=false,bloom=null,composer=null;
function setNight(value){night=value;const color=value?'#101022':'#8ca3bd';scene.background.set(color);scene.fog.color.set(color);scene.fog.density=value?.00085:.00065;hemi.color.set(value?'#929bff':'#d8e6ff');hemi.intensity=value?1.15:2;sun.color.set(value?'#bccaff':'#ffe0b0');sun.intensity=value?.85:2;fill.intensity=value?140:0;if(bloom)bloom.strength=value?.25:.05;const b=$('lighting');if(b)b.textContent=value?'Day view':'Night view';}
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;document.body.prepend(renderer.domElement);
// Real PBR reflection environment, independent of the visible night sky.
try{const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment();const target=pmrem.fromScene(room,.06);scene.environment=target.texture;room.dispose();pmrem.dispose();}catch(e){console.warn('Strip reflection environment unavailable',e);}
const fittingRoom=createClothingPreview(),vehiclePreview=createStripVehiclePreview();
const camera=new THREE.PerspectiveCamera(65,innerWidth/innerHeight,.1,2400);scene.add(camera);
// Cap post-process resolution on high-DPI screens. Fall back to standard
// rendering if the device cannot construct the bloom pipeline.
try{composer=new EffectComposer(renderer);composer.setPixelRatio(Math.min(devicePixelRatio,1));composer.addPass(new RenderPass(scene,camera));bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.25,.42,.96);composer.addPass(bloom);composer.addPass(new OutputPass());}catch(e){console.warn('Casino bloom unavailable',e);composer=null;bloom=null;}
setNight(true);
const stripATMs=planATMs(HERO_SITES.map(s=>({id:s.id,...door(s)})),(x,z,r)=>walkable(x,z,r)&&!onRoad(x,z,1),{spacing:85,max:24});for(const p of stripATMs)buildATM(scene,p);buildStripFuelBay(scene);
const player=buildAvatar(game.custom||defaultCustom());scene.add(player.group);window.__ZW_ACTIVE_CUSTOM__=game.custom;
applyPlayerSkin(player,renderer).catch(()=>{});
const npcs=[],skinNames=['honey','umber','fair','tan','ebony','sand'],hairNames=['low-fade','lineup','taper-fade','bald-fade'];
for(let i=0;i<HERO_SITES.length;i++){const s=HERO_SITES[i],p=door(s),custom={...defaultCustom(),skin:skinNames[i%skinNames.length],hair:hairNames[i%hairNames.length],top:s.kind==='hotel'||s.kind==='gamehall'?'suit-navy':s.kind==='warehouse'?'workwear':s.kind==='civic'?'suit-charcoal':['hoodie-red','tee-white','jacket-tan','hoodie-blue'][i%4],bottom:s.kind==='hotel'||s.kind==='civic'?'slacks-navy':s.kind==='warehouse'?'work-pants':'jeans-blue',jewelry:'none',accessory:'none'};const av=buildAvatar(custom,{civilian:true});const offset=s.face==='east'||s.face==='west'?{x:0,z:2.8}:{x:2.8,z:0};av.group.position.set(p.x+offset.x,0,p.z+offset.z);av.group.rotation.y=s.face==='east'?Math.PI/2:s.face==='west'?-Math.PI/2:s.face==='north'?Math.PI:0;scene.add(av.group);npcs.push({id:'casino-'+s.id,name:s.npc,role:s.kind,townId:'casino-strip',av,site:s});}
// Logical actors cover the entire city; nearby actors receive reusable visual rigs.
// A fixed render budget keeps the busiest intersections from overwhelming WebGL.
// Place the canonical story leads beside their actual mission venues.
for(let i=0;i<Q.MISSIONS.length;i++){const m=Q.MISSIONS[i],s=HERO_SITES.find(v=>v.id===m.home),p=door(s),side=s.face==='east'||s.face==='west'?{x:0,z:-3.2}:{x:-3.2,z:0};const x=p.x+side.x,z=p.z+side.z;if(!walkable(x,z,.6)||onRoad(x,z,.3))continue;const custom={...defaultCustom(),skin:skinNames[(i+2)%skinNames.length],hair:hairNames[(i+1)%hairNames.length],top:['suit-navy','hoodie-blue','suit-charcoal','jacket-tan','tee-white'][i%5],bottom:'slacks-navy',jewelry:'none'};const av=buildAvatar(custom,{civilian:true});av.group.position.set(x,0,z);av.group.rotation.y=s.face==='east'?Math.PI/2:s.face==='west'?-Math.PI/2:s.face==='north'?Math.PI:0;scene.add(av.group);npcs.push({id:m.leadNpcId,name:m.leadNpcName,role:m.leadRole,townId:'casino-strip',av,site:s});}
const fixedNpcCount=npcs.length;
const walkers=pedestrianPlan(),traffic=trafficPlan();
const WALK_POOL=96,CAR_POOL=56,walkerSlots=[],carSlots=[];
const names=['Jaden','Ari','Kai','Lena','Noel','Rae','Sage','Robin','Micah','Remy','Cleo','Jules'];
for(let i=0;i<WALK_POOL;i++){
 const custom={...defaultCustom(),skin:skinNames[i%skinNames.length],hair:hairNames[(i+Math.floor(i/6))%hairNames.length],hairColor:['jet','brown','honey'][i%3],top:['tee-black','hoodie-blue','jacket-tan','tee-white','suit-charcoal','workwear','hoodie-red','suit-navy'][i%8],bottom:['jeans-blue','jeans-black','slacks-navy','cargo-tan'][Math.floor(i/3)%4],jewelry:'none'};
 const av=buildAvatar(custom,{civilian:true});av.group.visible=false;scene.add(av.group);
 const slot={id:'strip-visitor-rig-'+i,townId:'casino-strip',name:names[i%names.length],av,actor:null};walkerSlots.push(slot);npcs.push(slot);
}
for(let i=0;i<CAR_POOL;i++){const color=['#3c6387','#b86358','#e4d8c8','#4c5364','#d4ae5a','#1f2232','#f0f0f2','#692f66'][i%8],type=['sedan','coupe','sedan','super','hatch'][i%5];const g=buildCar(type,color);scene.add(g);g.visible=false;carSlots.push({c:{g,wheels:g.userData.wheels},actor:null});}
let cart=createDrivableCar(scene,6,1210,'#d4ae5a');let driving=false,interior=null;
const combat=createStripCombat({scene,camera,renderer,state:game,position,walkable,notify:say,persist,getPlayer:()=>player,canFight:()=>!panel&&!driving&&!interior,onDefeat:()=>{const lost=loseCarriedCash(game,'defeat');Object.assign(position,ARRIVAL);say('Recovered at Strip Transit. Lost '+lost+' carried DB. Bank safe.');}});
function selectStripCar(def,x,z){const old=cart.g;scene.remove(old);const g=buildCar(def.id,def.color);g.position.set(x,0,z);g.rotation.y=old.rotation.y;scene.add(g);const record=game.vehicleState?.stored?.[def.id];cart={g,wheels:g.userData.wheels,speed:0,damage:record?.damage??0,fuel:record?.fuel??100,stripSpeed:def.speed,vehicleId:def.id};}
const savedStripCar=Q.STRIP_CARS.find(v=>v.id===progress.activeCar&&progress.cars?.includes(v.id));if(savedStripCar){selectStripCar(savedStripCar,6,1210);if(shared)registerOwnedVehicle(game,savedStripCar.id,{name:savedStripCar.name,source:'gateway-motors',makeActive:!game.vehicleState?.activeVehicleId});}
if(shared)for(const id of progress.cars||[]){const def=Q.STRIP_CARS.find(v=>v.id===id);if(def&&!game.ownedCars?.includes(id))registerOwnedVehicle(game,id,{name:def.name,source:'gateway-motors',makeActive:false});}
function dealership(){
 open('Auto Haus · Gateway Motors','Inspect the actual car before purchasing. Customization bay is reserved for a future feature.');button('Sell owned vehicles',resaleMenu);
 const host=document.createElement('div');host.className='strip-car-preview';$('panel').append(host);
 const details=document.createElement('p');$('panel').append(details);
 let selected=null,method='cash';const pay=document.createElement('select');for(const m of ['cash','card']){const o=document.createElement('option');o.value=m;o.textContent=m==='cash'?'Cash':'DreamBank card';pay.append(o);}pay.onchange=()=>method=pay.value;$('panel').append(pay);
 const buy=button('Select a vehicle to inspect',()=>{
  const def=selected;if(!def||!Q.buyStripCar(game,def.id,method)){say('Not enough DreamBucks.');return;}
  if(shared)registerOwnedVehicle(game,def.id,{name:def.name,source:'gateway-motors',makeActive:true});
  const spot=ROADS.find(r=>r.id==='gateway').points[1];selectStripCar(def,spot[0]+3,spot[1]-3);
  tracked={x:cart.g.position.x,z:cart.g.position.z,name:def.name};persist();close();say(def.name+' ready at Gateway Road. Follow the marker and press F.');
 });buy.disabled=true;
 for(const def of Q.STRIP_CARS)button(def.name,()=>{selected=null;buy.disabled=true;const ok=vehiclePreview.show(host,def);if(!ok)return;selected=def;details.textContent=def.name+' · '+def.type+' · Top speed '+def.speed+' world units/s';buy.textContent=progress.cars?.includes(def.id)?'Select owned vehicle':'Buy · '+def.cost+' DB';buy.disabled=false;});
}
const animate=(av,gait)=>{if(!av.parts?.leftLeg)return;av.parts.leftLeg.rotation.x=gait;av.parts.rightLeg.rotation.x=-gait;av.parts.leftArm.rotation.x=-gait;av.parts.rightArm.rotation.x=gait;};
const distance2=p=>(p.x-position.x)**2+(p.z-position.z)**2;
function selectNearby(actors,slots,radius){
 const candidates=actors.filter(a=>a.pose&&distance2(a.pose)<radius*radius).sort((a,b)=>distance2(a.pose)-distance2(b.pose)).slice(0,slots.length),selected=new Set(candidates);
 const assigned=new Set();
 for(const s of slots){if(!selected.has(s.actor))s.actor=null;else assigned.add(s.actor);}
 let next=0;const unassigned=candidates.filter(a=>!assigned.has(a));
 for(const s of slots)if(!s.actor&&next<unassigned.length)s.actor=unassigned[next++];
}
const cellSize=12,cellKey=(x,z)=>Math.floor(x/cellSize)+':'+Math.floor(z/cellSize);
const buckets=new Map();
function put(v,p){const key=cellKey(p.x,p.z);let b=buckets.get(key);if(!b)buckets.set(key,b=new Set());b.add(v);}
function remove(v,p){const key=cellKey(p.x,p.z),b=buckets.get(key);if(b){b.delete(v);if(!b.size)buckets.delete(key);}}
function occupied(p,v,r=6.5){const ix=Math.floor(p.x/cellSize),iz=Math.floor(p.z/cellSize);for(let x=ix-1;x<=ix+1;x++)for(let z=iz-1;z<=iz+1;z++)for(const o of buckets.get(x+':'+z)||[]){if(o===v)continue;const d=(p.x-o.pose.x)**2+(p.z-o.pose.z)**2;if(d<r*r)return true;}return false;}
for(const v of traffic){v.pose=trafficPose(v);put(v,v.pose);}
let coverageTimer=1;
function stepPopulation(dt,time){
 for(const n of walkers){const {a,b}=n.route,d=Math.hypot(b.x-a.x,b.z-a.z);n.t+=n.dir*n.speed*dt/d;if(n.t>=1||n.t<=0){n.t=Math.max(0,Math.min(1,n.t));n.dir*=-1;}n.pose={x:a.x+(b.x-a.x)*n.t,z:a.z+(b.z-a.z)*n.t};}
 // Each car yields to occupied space ahead; crossing lanes remain separate.
 for(const v of traffic){const next=v.phase+v.speed*dt,p=trafficPose(v,next),look=trafficPose(v,next+6);const old=v.pose;
  const nearPlayer=distance2(p)<350*350;
  const signalBlocked=mustYieldAtSignal(old,p,time);
  const blocked=signalBlocked||occupied(look,v,3.3)||occupied(p,v,3.1)||(nearPlayer&&Math.hypot(p.x-position.x,p.z-position.z)<(driving?5.5:2.5));
  if(!blocked||!signalBlocked&&occupied(old,v,3.1)&&!occupied(p,v,2.6)){remove(v,old);v.phase=next;v.pose=p;put(v,p);}
 }
 coverageTimer+=dt;if(coverageTimer>.3){coverageTimer=0;selectNearby(walkers,walkerSlots,340);selectNearby(traffic,carSlots,460);}
 for(const slot of walkerSlots){const n=slot.actor;slot.av.group.visible=!!n;if(!n)continue;const p=pedestrianPose(n);slot.av.group.position.set(p.x,0,p.z);slot.av.group.rotation.y=p.yaw;animate(slot.av,Math.sin(time*7+n.t*20)*.48);}
 for(const slot of carSlots){const v=slot.actor;slot.c.g.visible=!!v;if(!v)continue;const p=v.pose;slot.c.g.position.set(p.x,0,p.z);slot.c.g.rotation.y=p.yaw;}
}
function toggleCart(){if(panel||interior||combat.transformed)return;if(driving){driving=false;player.group.visible=true;const side=[{x:position.x+3,z:position.z},{x:position.x-3,z:position.z},{x:position.x,z:position.z+3},{x:position.x,z:position.z-3}].find(p=>walkable(p.x,p.z,.7));if(side)Object.assign(position,side);return;}if(Math.hypot(position.x-cart.g.position.x,position.z-cart.g.position.z)<8){driving=true;player.group.visible=false;position.x=cart.g.position.x;position.z=cart.g.position.z;say('Local visitor car · WASD drive · F exit');}}
let assets=null;buildCasinoStrip(scene).then(v=>{assets=v;say(shared?'Welcome to the Strip. Your main save is connected.':'Preview mode: changes are not saved to the main game.');}).catch(e=>say('Town load failed: '+e.message));
applyNpcSkins(npcs,renderer).catch(()=>{});
let unmountRetro=null,classicTicket=null,classicStarted=0;
function close(){if(classicTicket){abandonArcadeRun(game,classicTicket,persist);classicTicket=null;}if(unmountRetro){const stop=unmountRetro;unmountRetro=null;stop();}combat.clearInput();epoch++;panel=false;session=null;challengeInput=null;fittingRoom.clear();vehiclePreview.clear();$('panel').style.display='none';$('panel').replaceChildren();}
function open(title,desc){close();keys.clear();panel=true;const el=$('panel');el.style.display='block';const h=document.createElement('h2');h.textContent=title;el.append(h);const p=document.createElement('p');p.textContent=desc;el.append(p);button('Close',close);}
function button(text,fn,parent=$('panel')){const b=document.createElement('button');b.textContent=text;b.onclick=fn;parent.append(b);return b;}
let activitySite=null,storyAssignment=null;
function recordWin(id){if(activitySite)Q.recordMissionWin(game,activitySite,id);if(storyAssignment){const arc=storyAssignment;storyAssignment=null;if(S.storyGameWin(game,arc,activitySite,id))say('Story objective recorded. Check Missions.');}}
function classicResult(id,score,goal,won){
 const t=classicTicket;if(!t)return false;classicTicket=null;const type=id==='claw'?'catch':id==='lanes'?'crossing':'rhythm';
 const r=settleArcadeRun(game,t,{id,type,score,goal,won,done:true,t:(performance.now()-classicStarted)/1000},persist);
 open('Cabinet results',t.practice?'Practice complete. No rewards.':r.ok?'Score '+score+'/'+goal+' · '+r.payout+' DB payout · net '+r.net+' DB':'Reward could not be saved.');
 button('Return to cabinet',()=>classicMenu(id));return true;
}
function classicMenu(id){
 const a=G.CHALLENGES[id]||L.ACTIVITIES[id];open(a.name,'Insert 1 DB for a paid run or practice for free.');
 const rows=progress.arcadeLeaderboard?.[id]||[];for(const [i,r] of rows.entries()){const d=document.createElement('p');d.textContent=(i+1)+'. '+r.score+'/'+r.goal+' · '+r.payout+' DB';$('panel').append(d);}
 button('Insert 1 DB and play',()=>activity(id,'ticket-town',null,false));button('Free practice (no rewards)',()=>activity(id,'ticket-town',null,true));
}
function startClassic(id,practice){const ticket=beginArcadeRun(game,id,{practice,persist});if(!ticket.ok){say('Cannot start: '+ticket.reason);return false;}classicTicket=ticket;classicStarted=performance.now();return true;}
function finish(s){if(classicResult(s.id,s.correct,s.index,s.correct>=Math.ceil(s.index*.75)))return;const result=L.claim(game,s);if(result)recordWin(s.id);if(result){if(!persist())say('Save failed. Return to Harbor without claiming further rewards.');else say(result.practice?'Practice completed. Daily reward limit reached.':'Earned '+result.reward+' DB and '+result.tickets+' tickets.');}else say('Practice again to score at least 75%.');open('Results',s.correct+' correct out of '+s.index+'. '+(result?'Reward recorded.':'Keep practicing.'));if(!result)button('Retry',()=>activity(s.id,activitySite,storyAssignment));}
function activity(id,site=near()?.id,storyId=null,classicPractice=null){activitySite=site;storyAssignment=storyId;if(G.CHALLENGES[id])return challenge(id,classicPractice);const a=L.ACTIVITIES[id];if(!a)return;open(a.name,'Free skill challenge. Earn fixed rewards for a score of at least 75%; three paid completions per game day.');if(classicPractice!==null&&!startClassic(id,classicPractice))return;const s=L.startActivity(id);session=s;
 if(a.timed){
 const instructions=document.createElement('p');instructions.textContent='Tap the matching pad when the beat ring lights. Late and incorrect hits count as misses. Early taps before the window are ignored.';$('panel').append(instructions);
 const grid=document.createElement('div');grid.className='pads';$('panel').append(grid);const colors=['#e746a5','#36c6d8','#efc45c','#7650bd'];const start=performance.now(),token=epoch;
 const pads=colors.map((color,i)=>{const b=button(['Pink','Cyan','Gold','Violet'][i],()=>{if(epoch!==token||session!==s)return;const t=(performance.now()-start)/1000;L.rhythmTick(s,t);if(!s.done)L.rhythmHit(s,i,t);if(s.done)finish(s);},grid);b.style.background=color;return b;});
 const tick=()=>{if(epoch!==token||session!==s)return;const t=(performance.now()-start)/1000;L.rhythmTick(s,t);if(s.done){finish(s);return;}const delta=1+s.index*.85-t;for(let i=0;i<pads.length;i++)pads[i].classList.toggle('active',i===a.sequence[s.index]&&Math.abs(delta)<=.26);instructions.textContent='Beat '+(s.index+1)+'/'+a.sequence.length+' · Hits '+s.correct+' · '+(Math.abs(delta)<=.26?'NOW':delta>0?'Get ready':'Missed');requestAnimationFrame(tick);};requestAnimationFrame(tick);return;
 }
 if(a.questions){const render=()=>{if(s.done){finish(s);return;}const q=a.questions[s.index];$('panel').replaceChildren();const h=document.createElement('h2');h.textContent=a.name+' · '+(s.index+1)+'/'+a.questions.length;$('panel').append(h);const p=document.createElement('p');p.textContent=q[0];$('panel').append(p);q[1].forEach((t,i)=>button(t,()=>{L.answer(s,i);render();}));button('Quit',close);};render();return;}
 const title=document.createElement('p');title.textContent='Watch the cue sequence, then repeat it.';$('panel').append(title);const grid=document.createElement('div');grid.className='pads';$('panel').append(grid);const colors=['#e746a5','#36c6d8','#efc45c','#7650bd'];let ready=false;const pads=colors.map((c,i)=>{const b=button(['Pink','Cyan','Gold','Violet'][i],()=>{if(!ready||session!==s)return;L.answer(s,i);title.textContent='Cue '+s.index+'/'+a.sequence.length;if(s.done)finish(s);},grid);b.style.background=c;b.disabled=true;return b;});const token=epoch;
 (async()=>{for(const i of a.sequence){if(epoch!==token||session!==s)return;pads[i].classList.add('active');await new Promise(r=>setTimeout(r,480));pads[i].classList.remove('active');await new Promise(r=>setTimeout(r,170));}if(epoch!==token||session!==s)return;ready=true;pads.forEach(b=>b.disabled=false);title.textContent='Your turn. Repeat the cues.';})();
}
function challenge(id,classicPractice=null){
 const a=G.CHALLENGES[id],s=G.startChallenge(id,Math.floor(performance.now()/1000));open(a.name,a.instructions);if(classicPractice!==null&&!startClassic(id,classicPractice))return;session=s;const token=epoch;
 const root=document.createElement('div');$('panel').append(root);
 const draw=()=>{
  if(session!==s||epoch!==token)return;
  if(s.done){if(classicResult(id,s.score,id==='claw'?3:20,s.won))return;const result=G.claimChallenge(game,s);if(result){recordWin(id);persist();}open(a.name+' · Results',s.won?'Success! '+result.reward+' DB · '+result.tickets+' tickets':'Try again. Score '+s.score);button('Retry',()=>activity(id,activitySite,storyAssignment));return;}
  root.replaceChildren();const info=document.createElement('p');info.textContent=id==='lanes'?'Road '+s.row+'/20 · Stars '+s.score+' · Damage '+s.damage+'/3':id==='claw'?'Prizes '+s.score+'/3 · Grabs '+s.attempts+'/6':id==='dispatch'?'Deliveries '+s.order+'/3 · Moves '+s.moves+'/55 · '+(s.carrying?'Deliver to suite':'Find bag'):'Moves '+s.moves+'/18';root.append(info);
  const board=document.createElement('div');board.className='casino-art-board';board.innerHTML=challengeArt(s);root.append(board);
  const commands=document.createElement('div');commands.className='casino-game-commands';root.append(commands);
  const act=v=>{if(session===s){G.moveChallenge(s,v);draw();}};
  if(id==='lanes'){button('◀ Steer left',()=>act('left'),commands);button('Steer right ▶',()=>act('right'),commands);}
  else if(id==='circuits'){for(let i=0;i<6;i++)button('Rotate '+(i+1),()=>act(String(i)),commands);}
  else {for(const [key,label] of [['up','▲'],['left','◀'],['down','▼'],['right','▶']])button(label,()=>act(key),commands);if(id==='claw')button('Lower claw / grab',()=>act('grab'),commands);}

 };
 challengeInput=key=>{const action={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'}[key];if(!action||id==='circuits'||id==='lanes'&& !['left','right'].includes(action))return false;G.moveChallenge(s,action);draw();return true;};
 draw();if(id==='lanes'){const timer=()=>{if(session!==s||epoch!==token||s.done)return;G.moveChallenge(s,'tick');draw();if(!s.done)setTimeout(timer,650);};setTimeout(timer,1100);}
}
function missionPanel(m,s){
 const p=Q.missionState(game,m.id);
 if(!p){open(m.name,m.leadNpcName+' · '+m.leadRole+'. '+m.premise);button('Accept training',()=>{if(Q.beginMission(game,m.id,s.id)){persist();missionPanel(m,s);}});return;}
 if(p.stage==='training'||p.stage==='assignment'){
  const target=Q.missionTarget(m,p),place=HERO_SITES.find(x=>x.id===target.site);open(m.name,p.stage==='training'?'Training: '+m.skill:m.complication+' · Your chosen route: '+(p.choice==='a'?m.routeA:m.routeB));
  if(s.id===target.site)button('Begin '+(G.CHALLENGES[target.game]||L.ACTIVITIES[target.game]).name,()=>activity(target.game,s.id));
  else button('Mark '+place.name,()=>{tracked={...door(place),name:place.name};close();});return;
 }
 if(p.stage==='choice'){open(m.name,m.leadNpcName+': '+m.complication);for(const key of ['a','b'])button(key==='a'?m.routeA:m.routeB,()=>{if(Q.chooseMission(game,m.id,s.id,key)){persist();missionPanel(m,s);}});return;}
 if(p.stage==='return'){open(m.name,'Assignment complete. Report to '+m.leadNpcName+'.');if(s.id===m.home)button('Report outcome',()=>{const reward=Q.finishMission(game,m.id,s.id);if(reward){persist();missionPanel(m,s);}});return;}
 open(m.name,'Completed · '+p.title+' · '+p.reward+' DB awarded. '+(p.choice==='a'?m.routeA:m.routeB));
}
function canonicalPanel(m,s){
 const p=S.chapterState(game,m.id),t=S.storyTarget(m,p),chapter=p?.chapter||1,quest=m.chapters[chapter-1];
 const site=HERO_SITES.find(x=>x.id===t.site);
 open(quest?.title||m.name+' · Repeatable contracts',quest?.summary||m.unlock);
 const change=(kind,arg)=>{if(S.storyEvent(game,m.id,s.id,kind,arg)){persist();canonicalPanel(m,s);}};
 if(!p){if(s.id===m.home)button('Meet '+m.leadNpcName,()=>{if(S.startStory(game,m.id,s.id)){persist();canonicalPanel(m,s);}});return;}
 const label=document.createElement('p');label.textContent='Chapter '+Math.min(chapter,8)+'/8 · '+(p.choice?'Route '+p.choice.toUpperCase():'Undecided');$('panel').append(label);
 if(s.id!==t.site){button('Mark '+site.name,()=>{tracked={...door(site),name:site.name};close();});return;}
 if(t.kind==='game'||t.kind==='repeat'){button('Begin '+(G.CHALLENGES[t.game]||L.ACTIVITIES[t.game]).name,()=>activity(t.game,s.id,m.id));return;}
 if(t.kind==='rules'){const d=document.createElement('p');d.textContent=m.leadNpcName+': Our work requires '+m.skill+'. Follow the instructions, keep the rules clear, and never pressure a guest.';$('panel').append(d);button('Discuss the rules',()=>change('rules'));return;}
 if(t.kind==='clue'){const [,,line]=m.evidence[t.index],d=document.createElement('p');d.textContent=m.evidence[t.index][1]+': '+line;$('panel').append(d);button('Record this evidence',()=>change('clue',t.index));return;}
 if(t.kind==='compare'){for(const [,name,line] of m.evidence){const d=document.createElement('p');d.textContent=name+': '+line;$('panel').append(d);}button('Compare accounts with '+m.leadNpcName,()=>change('compare'));return;}
 if(t.kind==='choose'){for(const choice of ['a','b']){const effect=choice==='a'?m.consequence.routeA:m.consequence.routeB;button(effect.label+' · '+(choice==='a'?'Build trust':'Risk public trust'),()=>change('choose',choice));}return;}
 if(t.kind==='confirm'){const effect=p.choice==='a'?m.consequence.routeA:m.consequence.routeB;const d=document.createElement('p');d.textContent=effect.longTermWorldChange;$('panel').append(d);button('Confirm the outcome',()=>change('confirm'));return;}
 if(t.kind==='aftermath'){const effect=p.choice==='a'?m.consequence.routeA:m.consequence.routeB;const d=document.createElement('p');d.textContent=m.leadNpcName+': '+effect.immediateDialogue;$('panel').append(d);button('Discuss what changed',()=>change('aftermath'));return;}
 if(t.kind==='register')button('Unlock '+m.unlock,()=>change('register'));
}
function journal(){
 open('Strip mission journal',S.storySummary(game).completed+'/80 canonical chapters completed. Track the next physical objective.');
 for(const m of S.STORY_ARCS){const p=S.chapterState(game,m.id),t=S.storyTarget(m,p),site=HERO_SITES.find(x=>x.id===t.site);button(m.name+' · '+(p?.chapter===9?'Complete':p?'Chapter '+p.chapter:'Available')+' → '+site.name,()=>{tracked={...door(site),name:site.name};close();});}
 for(const m of Q.MISSIONS){const p=Q.missionState(game,m.id),target=Q.missionTarget(m,p),site=HERO_SITES.find(x=>x.id===(target?.site||m.home));button(m.name+' · '+(p?.stage||'Available')+' → '+site.name,()=>{tracked={...door(site),name:site.name};close();});}
}
function boutique(){
 open('Plaza Boutique','Try on the actual skinned garment first. Previewing does not charge or change your outfit.');
 const host=document.createElement('div');host.className='strip-fitting-room';$('panel').append(host);const details=document.createElement('p');$('panel').append(details);
 let selected=null,request=0,method='cash';const pay=document.createElement('select');for(const m of ['cash','card']){const o=document.createElement('option');o.value=m;o.textContent=m==='cash'?'Cash':'DreamBank card';pay.append(o);}pay.onchange=()=>method=pay.value;$('panel').append(pay);const token=epoch;
 const buy=button('Select an item to try on',async()=>{
  const item=selected;if(!item||epoch!==token)return;buy.disabled=true;
  const oldCustom=JSON.parse(JSON.stringify(game.custom)),oldMoney=game.money,oldBank=JSON.parse(JSON.stringify(ensureBank(game)));
  const r=buyAndEquipRetail(game,item.id,'casino-strip',method);if(!r.ok){say('Not enough DreamBucks.');buy.disabled=false;return;}
  window.__ZW_ACTIVE_CUSTOM__=game.custom;
  const fit=await applyPlayerSkin(player,renderer);
  const slot=item.group==='tailored-slacks'?'modularBottom':['oxford-shoes','platform-sneakers'].includes(item.group)?'modularShoes':'modularTop';
  if(!fit||!player.modularPlayer?.wearableAudit?.[slot]?.fitted){game.custom=oldCustom;game.money=oldMoney;game.bank=oldBank;window.__ZW_ACTIVE_CUSTOM__=oldCustom;await applyPlayerSkin(player,renderer);say('Item could not be fitted. No charge.');if(epoch===token)buy.disabled=false;return;}
  if(!persist()){game.custom=oldCustom;game.money=oldMoney;game.bank=oldBank;window.__ZW_ACTIVE_CUSTOM__=oldCustom;await applyPlayerSkin(player,renderer);say('Save failed. Purchase reversed.');if(epoch===token)buy.disabled=false;return;}
  say(item.name+' equipped');if(epoch===token)boutique();
 });buy.disabled=true;
 const items=['formal','tops','shoes','bottoms'].flatMap(x=>retailStock(x,'casino-strip')).filter(v=>v.town==='casino-strip');
 for(const item of new Map(items.map(v=>[v.id,v])).values()){
  const owned=game.custom?.retailUnlocks?.includes(item.id);
  button(item.name+' · '+(owned?'Owned':item.price+' DB'),async()=>{
   const seq=++request;selected=null;buy.disabled=true;const trial={money:1e9,custom:JSON.parse(JSON.stringify(game.custom))};
   if(!buyAndEquipRetail(trial,item.id,'casino-strip').ok)return;
   const slot=item.group==='tailored-slacks'?'modularBottom':['oxford-shoes','platform-sneakers'].includes(item.group)?'modularShoes':'modularTop';
   details.textContent=item.name+' · '+item.price+' DB';const ok=await fittingRoom.show(host,trial.custom,slot);
   if(epoch!==token||seq!==request||!ok)return;
   selected=item;buy.textContent=owned?'Equip owned item':'Buy and equip · '+item.price+' DB';buy.disabled=false;
  });
 }
}
function prizes(){
 open('Prize counter',progress.tickets+' tickets · Earned through free skill games.');
 for(const p of Q.PRIZES)button(p.name+' · '+(progress.prizes?.includes(p.id)?'Collected':p.cost+' tickets'),()=>{if(Q.redeemPrize(game,p.id)){persist();prizes();}else say('Already collected or insufficient tickets.');});
}
function enterInterior(s){
 if(driving||interior)return;combat.stop();close();exteriorReturn={...position};interior=buildStripInterior(scene,s);interiorStaff=npcs.slice(0,fixedNpcCount).filter(n=>n.site?.id===s.id).map((n,i)=>{const g=n.av.group,old=g.position.clone(),yaw=g.rotation.y;g.position.set(interior.service.x+(i===0?0:2.1),0,interior.service.z-3.7);g.rotation.y=0;return {g,old,yaw};});Object.assign(position,interior.spawn);say('Inside '+s.name+' · approach the service desk.');
}
function leaveInterior(){
 if(!interior)return;close();for(const {g,old,yaw} of interiorStaff){g.position.copy(old);g.rotation.y=yaw;}interiorStaff=[];interior.dispose();interior=null;Object.assign(position,exteriorReturn||ARRIVAL);exteriorReturn=null;say('Returned to street.');
}
function near(){if(interior)return Math.hypot(position.x-interior.service.x,position.z-interior.service.z)<5?interior.site:null;return HERO_SITES.map(s=>({s,d:Math.hypot(position.x-door(s).x,position.z-door(s).z)})).filter(x=>x.d<13).sort((a,b)=>a.d-b.d)[0]?.s;}
function harbor(){combat.stop();returning=true;if(shared&&!persist()){returning=false;say('Could not save. Try again.');return;}location.href=new URL('./index.html',document.baseURI).href;}
function interact(){if(panel){close();return;}if(driving&&!inStripFuelBay(position.x,position.z))return;if(!interior&&!driving&&stripATMs.some(p=>Math.hypot(position.x-p.x,position.z-p.z)<3)){bankMenu();return;}if(driving&&inStripFuelBay(position.x,position.z)){stripService();return;}if(interior?.cabinets?.length){const cab=interior.cabinets.map(c=>({c,d:Math.hypot(position.x-c.x,position.z-c.z)})).sort((a,b)=>a.d-b.d)[0];if(cab.d<1.8){playRetro(cab.c.id);return;}}if(interior&&Math.hypot(position.x-interior.exit.x,position.z-interior.exit.z)<2.5){leaveInterior();return;}const s=near();if(!s){say('Approach a named entrance.');return;}open(s.name,s.npc+': '+({bellhop:'Welcome to Grand Aurora. Help our guests find their rooms.',arcade:'Ready for a skill challenge?',odds:'Learn probability without risking your money.',cue:'The show is almost ready. We need your timing.',repair:'We keep the Strip’s lights running.',transit:'The Harbor shuttle is ready.',housing:'A quieter place to call home.'}[s.activity]||'Welcome to the Strip. How can we help?'));
 if(!interior)button('Enter '+s.name,()=>enterInterior(s));else button('Return to street',leaveInterior);
 for(const m of S.STORY_ARCS){const p=S.chapterState(game,m.id),target=S.storyTarget(m,p);if(m.home===s.id||target?.site===s.id&&p)button('Story · '+m.name,()=>canonicalPanel(m,s));}
 for(const m of Q.MISSIONS){const p=Q.missionState(game,m.id),target=Q.missionTarget(m,p);if(p&&(m.home===s.id||target?.site===s.id))button('Legacy assignment · '+m.name,()=>missionPanel(m,s));}
 if(L.ACTIVITIES[s.activity])button('Start '+L.ACTIVITIES[s.activity].name,()=>s.id==='ticket-town'?classicMenu(s.activity):activity(s.activity,s.id));
 if(s.id==='ticket-town')button('Retro Arcade · 24 cabinets',retroMenu);
 if(['grand-chance','royal-spin','exchange'].includes(s.id))button('Family chance games',chanceMenu);
 if(['exchange','parking'].includes(s.id))button('Sell owned equipment, vehicles or property',resaleMenu);
 const extra={'ticket-town':['claw','lanes'],'grand-aurora':['dispatch'],'operations':['circuits']}[s.id]||[];for(const id of extra)button('Play '+G.CHALLENGES[id].name,()=>s.id==='ticket-town'?classicMenu(id):activity(id,s.id));
 if(s.activity==='fashion')button('Shop exclusive fashion and shoes',boutique);
 if(s.activity==='security')button('Safety training',()=>activity('pattern',s.id));
 if(s.activity==='parking'){button('Parking dispatch training',()=>activity('bellhop',s.id));button('Shop Strip vehicles',dealership);}
 if(s.activity==='transit')button('Return to Fishing Harbor',harbor);
 if(s.activity==='housing'){const cost=L.HOMES[s.id],owned=progress.homes.includes(s.id);if(owned){button('Rest at home',()=>{L.rest(game);persist();close();});button('Sleep until next game day',()=>{L.rest(game);game.day=(game.day||1)+1;game.timeMin=480;persist();close();});}else for(const method of ['cash','card'])button('Buy home · '+cost+' DB · '+method,()=>{if(!L.buyHome(game,s.id,method)){say('Insufficient '+method+' funds.');return;}game.properties??={owned:[]};game.properties.owned=[...new Set([...(game.properties.owned||[]),'casino-strip:'+s.id])];persist();close();say('Home purchased.');});}
 if(['hotel','clinic'].includes(s.activity))button('Rest / recover energy',()=>{L.rest(game);persist();close();say('Energy restored.');});
 if(s.activity==='fuel'){button('DreamBank ATM',bankMenu);button('Vehicle fuel and repairs',stripService);button('Auto Haus service desk',dealership);}
 if(s.id==='exchange')button('DreamBank branch',bankMenu);
 if(s.activity==='fuel')for(const method of ['cash','card'])button('Market snack · 10 DB · '+method,()=>{if(!debitPayment(game,10,method))return say('Insufficient '+method+' funds.');game.stats.hunger=Math.min(100,(game.stats.hunger||0)+25);persist();close();say('Snack purchased.');});
 if(['prizes','exchange'].includes(s.activity))button('Redeem tickets and view prizes',prizes);
}
function bankMenu(){
 const b=ensureBank(game);open('DreamBank ATM','Wallet '+game.money+' DB · Protected bank '+b.balance+' DB. Banked funds survive defeat or arrest.');
 const field=document.createElement('input');field.type='number';field.min='1';field.step='1';field.placeholder='DreamBucks amount';$('panel').append(field);
 for(const kind of ['deposit','withdraw']){
 const apply=amount=>{const r=bankTransfer(game,kind,amount,persist);say(r.ok?'Transfer complete.':r.reason);bankMenu();};
 button(kind==='deposit'?'Deposit amount':'Withdraw amount',()=>apply(Number(field.value)));
 button(kind==='deposit'?'Deposit all':'Withdraw all',()=>apply(Math.floor(kind==='deposit'?game.money:b.balance)));
 }
}
function stripService(){
 const s=HERO_SITES.find(s=>s.id==='luckyline'),d=door(s);
 if(!inStripFuelBay(cart.g.position.x,cart.g.position.z)){tracked={x:STRIP_FUEL_BAY.x,z:STRIP_FUEL_BAY.z,name:'LuckyLine fuel & repair'};say('Drive into the marked LuckyLine fuel & repair bay.');return;}
 open('LuckyLine Fuel & Repair','Fuel '+Math.round(cart.fuel??100)+'% · Damage '+Math.round(cart.damage??0)+'%.');
 for(const kind of ['fuel','repair','both'])for(const method of ['cash','card'])button(kind+' · '+serviceQuote(cart,kind)+' DB · '+method,()=>{
 const r=serviceVehicle(game,cart,kind,()=>{const record=game.vehicleState?.stored?.[cart.vehicleId];if(record){record.fuel=cart.fuel;record.damage=cart.damage;}return persist();},method);
 say(r.ok?'Vehicle serviced · '+r.cost+' DB':r.reason);stripService();
 });
}
function retroMenu(){
 open('Ticket Town Retro Arcade','24 original cabinets · 12 gameplay families. Insert 1 DB per paid run. Reach the minimum score to earn a payout. Free practice never earns DreamBucks.');
 for(const def of RETRO_GAMES)button(def.name+' · '+def.type,()=>playRetro(def.id));
}
function playRetro(id){
 const def=RETRO_GAMES.find(g=>g.id===id);if(!def)return;
 open(def.name,def.instructions+' · Wallet: '+game.money+' DB. Paid runs cost 1 DB. Quitting forfeits the coin.');
 button('Back to arcade',retroMenu);button('Insert 1 DB and play',()=>runRetro(def,false));button('Free practice (no rewards)',()=>runRetro(def,true));
 const rows=progress.arcadeLeaderboard?.[id]||[];const h=document.createElement('h3');h.textContent='Personal high scores';$('panel').append(h);for(const [i,r] of rows.entries()){const d=document.createElement('p');d.textContent=(i+1)+'. '+r.score+'/'+r.goal+' · '+r.seconds+'s · '+r.payout+' DB';$('panel').append(d);}
}
function runRetro(def,practice){
 open(def.name,def.instructions);button('Back to cabinet',()=>playRetro(def.id));unmountRetro=mountRetro($('panel'),def,game,{persist,practice,onResult:(result,pay)=>{say(practice?'Practice complete':pay?'Earned '+pay+' DB':'No payout');button('Return to cabinet',()=>playRetro(def.id));}});
}
function chanceMenu(){
 open('Family chance games','Paid rounds wager DreamBucks from your saved wallet. Practice is free and never changes your balance. Fixed public odds; no real cash or cash-out.');
 for(const def of CHANCE_GAMES)button(def.name,()=>chanceTable(def.id));
}
function chanceTable(id){
 const def=CHANCE_GAMES.find(g=>g.id===id);if(!def)return;open(def.name,def.description+' '+def.odds);
 button('Back to game hall',chanceMenu);
 const choices=id==='rocket-dice'?[['Lower','low'],['Higher','high']]:['star-reels','constellation-reels'].includes(id)?[['Symbols',null]]:id==='fish-match'?[['Moonfish',0],['Sunfish',1],['Starfish',2],['Reef fish',3]]:[['Cyan',0],['Gold',1],['Pink',2],['Violet',3]];
 let choice=choices[0][1],stake=5,reference=id==='rocket-dice'?dealerReference():null;
 const selector=document.createElement('div');selector.className='retro-buttons';$('panel').append(selector);
 const customStake=document.createElement('input');customStake.type='number';customStake.min='1';customStake.step='1';customStake.placeholder='Custom DB stake';selector.append(customStake);customStake.oninput=()=>{stake=Number(customStake.value);refresh();};
 const selection=document.createElement('p');$('panel').append(selection);
 const chart=document.createElement('div');chart.className='chance-paytable';$('panel').append(chart);
 const refresh=()=>{selection.textContent=(reference!==null?'Dealer reference: '+reference+' · ':'')+'Selection: '+choices.find(v=>v[1]===choice)[0]+' · Stake '+stake+' DB';chart.replaceChildren();
 const line=(t)=>{const p=document.createElement('p');p.textContent=t;chart.append(p);};
 const n=Number.isSafeInteger(stake)&&stake>0?stake:0;
 if(id==='star-reels'||id==='constellation-reels'){const unit=id==='constellation-reels'?n/5:n;line('Payout chart'+(id==='constellation-reels'?' · per line; total stake split across five lines':''));if(id==='constellation-reels'&&n%5)line('Enter a multiple of 5 DB.');line('Three matching: '+unit*6+' DB');line('Exactly two matching: '+unit+' DB');line('All different: 0 DB');}
 if(id==='rocket-dice'){const o=diceOdds(reference,choice);line('Correct prediction: '+Math.floor(n*o.numerator/o.denominator)+' DB · '+o.win+'/36 outcomes');line('Equal: '+n+' DB returned · '+o.tie+'/36');line('Wrong: 0 DB · '+o.lose+'/36');}
 };
 for(const [name,val] of choices)button(name,()=>{choice=val;refresh();},selector);
 for(const n of CHANCE_RULES.stakes)button(n+' DB',()=>{stake=n;customStake.value=String(n);refresh();},selector);
 const board=document.createElement('div');board.className='chance-board';board.setAttribute('aria-live','polite');board.innerHTML=chanceArt(id);$('panel').append(board);
 const round=practice=>{const result=settleChance(game,id,id==='rocket-dice'?{reference,direction:choice}:choice,stake,{practice,persist});if(!result.ok){board.textContent='Round unavailable: '+result.reason.replaceAll('-',' ');return;}
  board.innerHTML=chanceArt(id,result);
  const d=document.createElement('p');d.textContent=(result.sum?'Total '+result.sum+' · ':'')+(practice?'Practice result · '+result.multiplier+'×':(result.net>=0?'+':'')+result.net+' DB · Balance '+game.money);board.append(d);if(id==='rocket-dice'){reference=dealerReference();refresh();}};
 refresh();button('Free practice round',()=>round(true));
 {button('Wager selected DreamBucks',()=>round(false));const d=document.createElement('p');d.textContent='No daily round limit. Only wallet cash may be wagered; bank savings and borrowed money are not available to games.';$('panel').append(d);}
}
function resaleMenu(){
 open('Resale counter','Sell an owned asset for less than its purchase price. Your primary residence and bare fists cannot be sold.');
 const assets=[];
 for(const id of game.ownedWeapons||[]){const w=combat.weaponById(id);if(w&&w.price>0)assets.push({kind:'weapon',id,name:w.name,price:w.price});}
 for(const id of new Set([...(game.ownedCars||[]),...(progress.cars||[])])){const v=Q.STRIP_CARS.find(v=>v.id===id)||DEALER_CARS.find(v=>v.id===id);if(v)assets.push({kind:'vehicle',id,name:v.name,price:v.cost??v.price,condition:100-(game.vehicleState?.stored?.[id]?.damage||0)});}
 for(const id of progress.homes){assets.push({kind:'property',id:'casino-strip:'+id,name:id==='lofts'?'Neon Lofts':'BrightHouse Dorms',price:L.HOMES[id]});}
 if(game.fishing?.harborHome)assets.push({kind:'property',id:'fishing-harbor:residence',name:'Harbor residence',price:HARBOR_HOME_PRICE});
 for(const a of assets){const quote=resaleQuote(a.kind,paidBasis(game,a.kind,a.id,a.price),a.condition);
  button('Sell '+a.name+' · '+quote+' DB',()=>{open('Confirm resale','Permanently sell '+a.name+' for '+quote+' DB?');button('Cancel',resaleMenu);button('Confirm sale',()=>{const active=progress.activeCar===a.id;const result=sellAsset(game,a,persist);if(!result.ok){say('Sale refused: '+result.reason);resaleMenu();return;}if(a.kind==='weapon'&&combat.currentWeapon()?.id===a.id)combat.equipWeapon('fists');if(a.kind==='vehicle'&&active){scene.remove(cart.g);cart=createDrivableCar(scene,6,1210,'#d4ae5a');}say('Sold '+a.name+' for '+result.value+' DB');resaleMenu();});});}
 if(!assets.length){const d=document.createElement('p');d.textContent='No eligible assets to sell.';$('panel').append(d);}
}
function inventory(){
 open('Inventory','Shared weapons, wardrobe and collectibles. Equipped weapon: '+(combat.currentWeapon()?.name||'Fists'));button('Resale counter',resaleMenu);
 for(const id of game.ownedWeapons||['fists'])button(combat.weaponById(id)?.name||id,()=>{combat.equipWeapon(id);persist();close();});
 for(const p of Q.PRIZES.filter(p=>progress.prizes?.includes(p.id))){const d=document.createElement('p');d.textContent=p.name;$('panel').append(d);}
 for(const id of game.ownedCars||[]){const d=document.createElement('p');d.textContent=game.vehicleState?.stored?.[id]?.name||id;$('panel').append(d);}
}
function wardrobe(){
 if(combat.transformed){say('Return to human form to change clothes.');return;}
 open('Wardrobe','Equip owned clothes using the shared avatar catalog.');const host=document.createElement('div');host.className='strip-fitting-room';$('panel').append(host);
 fittingRoom.show(host,game.custom);
 const token=epoch;let busy=false;
 for(const [category,slot,texture] of [['top','modularTop','topTexture'],['bottom','modularBottom','bottomTexture'],['shoes','modularShoes','shoesTexture']]){
  const heading=document.createElement('h3');heading.textContent=category;$('panel').append(heading);
  for(const group of PLAYER_AVATAR_CATALOG.slots[category]){
   for(const v of PLAYER_AVATAR_CATALOG.variants[group.id]||[]){
    if(v.retail&&!game.custom.retailUnlocks?.includes(group.id+':'+v.id))continue;
    button(v.name,async()=>{if(busy||epoch!==token)return;busy=true;const old=game.custom,next=ensurePlayerCustom({...old,[slot]:group.id,[texture]:v.id});window.__ZW_ACTIVE_CUSTOM__=next;
     const ok=await applyPlayerSkin(player,renderer);if(ok&&(!player.modularPlayer?.wearableAudit?.[slot]||player.modularPlayer.wearableAudit[slot].fitted)){game.custom=next;if(persist()){say(v.name+' equipped');if(epoch===token)fittingRoom.show(host,next);busy=false;return;}}
     game.custom=old;window.__ZW_ACTIVE_CUSTOM__=old;await applyPlayerSkin(player,renderer);say('Could not fit or save outfit. Previous outfit restored.');busy=false;
    });
   }
  }
 }
}
function summonCar(method=null){
 if(driving||interior||combat.transformed)return;
 if(!progress.activeCar||!progress.cars?.includes(progress.activeCar)){say('Select an owned Strip vehicle at Gateway Motors first.');return;}
 const def=Q.STRIP_CARS.find(v=>v.id===progress.activeCar);if(!def)return;
 let best=null,dist=Infinity;for(const r of ROADS)for(let i=1;i<r.points.length;i++){const a=r.points[i-1],b=r.points[i],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((position.x-a[0])*dx+(position.z-a[1])*dz)/(dx*dx+dz*dz))),p={x:a[0]+dx*t,z:a[1]+dz*t},d=Math.hypot(p.x-position.x,p.z-position.z);if(d<dist&&walkable(p.x,p.z,2)&&onRoad(p.x,p.z,-2)){best={...p,yaw:Math.atan2(dx,dz)};dist=d;}}
 if(!best||dist>100){say('Approach a road before summoning.');return;}const record=game.vehicleState?.stored?.[def.id]||{fuel:100,damage:0};const q=recoveryQuote(record);if(q.cost&&method===null){open('Auto Haus · emergency recovery','Repair/refuel fee: '+q.cost+' DB.');for(const m of ['cash','card'])button('Pay '+q.cost+' DB · '+m,()=>summonCar(m));return;}if(q.cost){const r=recoverVehicle(game,record,method,persist);if(!r.ok){say('Recovery refused: '+r.reason);return;}}close();selectStripCar(def,best.x,best.z);cart.g.rotation.y=best.yaw;say(def.name+' is nearby. F to enter.');
}
function destinations(){open('Strip destinations','Choose a landmark to mark on the map.');button('LuckyLine Fuel & Repair',()=>{tracked={x:STRIP_FUEL_BAY.x,z:STRIP_FUEL_BAY.z,name:'Fuel & repair'};close();});for(const p of stripATMs)button('ATM · '+p.id,()=>{tracked={x:p.x,z:p.z,name:'DreamBank ATM'};close();});for(const s of HERO_SITES)button(s.name,()=>{tracked={...door(s),name:s.name};close();});}
const k=s=>({ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d'}[s]||s.toLowerCase());
function toggleMap(){mapExpanded=!mapExpanded;$('map').classList.toggle('expanded',mapExpanded);$('map-toggle').setAttribute('aria-expanded',String(mapExpanded));radar();}
function cycleCamera(){cameraMode=cameraMode==='third'?'first':cameraMode==='first'?'overhead':'third';$('camera-mode').textContent='Camera: '+cameraMode;say('Camera: '+cameraMode);}
addEventListener('keydown',e=>{
 if(e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement||e.target instanceof HTMLSelectElement||e.target?.isContentEditable||e.ctrlKey||e.metaKey||e.altKey)return;
 if(panel&&challengeInput?.(e.key)){e.preventDefault();return;}
 const v=k(e.key),action=CASINO_KEYS[v];if(!action){if(!panel&&!e.repeat){if(v==='c'&&!driving)wardrobe();else if(v==='i')inventory();else if(v==='b')summonCar();else if(!combat.key(v)&&Object.hasOwn(RESERVED_GAME_KEYS,v))say(RESERVED_GAME_KEYS[v]+' is not yet connected to Strip policing.');}return;}
 if(panel){if(action==='close'&&!e.repeat){e.preventDefault();close();}return;}
 if(['forward','back','left','right','sprint'].includes(action)){keys.add(v);e.preventDefault();return;}
 if(e.repeat)return;e.preventDefault();
 if(action==='interact'&&(!driving||inStripFuelBay(position.x,position.z)))interact();if(action==='vehicle')toggleCart();if(action==='map')toggleMap();if(action==='camera')cycleCamera();if(action==='close'&&mapExpanded)toggleMap();
});
addEventListener('keyup',e=>keys.delete(k(e.key)));addEventListener('blur',()=>keys.clear());
for(const b of document.querySelectorAll('[data-key]')){b.onpointerdown=e=>{keys.add(b.dataset.key);b.setPointerCapture(e.pointerId);};for(const type of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(type,()=>keys.delete(b.dataset.key));}
$('interact').onclick=interact;$('monster').onclick=()=>{if(!panel)combat.toggle();};$('transform').onclick=()=>{if(!panel)combat.transform();};$('wardrobe').onclick=()=>{if(!panel&&!driving)wardrobe();};$('inventory').onclick=()=>{if(!panel)inventory();};$('journal').onclick=()=>{if(!panel)journal();};$('destinations').onclick=()=>{if(!panel)destinations();};$('map-toggle').onclick=()=>{if(!panel)toggleMap();};$('view').onclick=()=>{if(!panel)yaw+=Math.PI/2;};$('lighting').onclick=()=>{if(!panel)setNight(!night);};$('camera-mode').onclick=()=>{if(!panel)cycleCamera();};$('return').onclick=()=>{open('Harbor shuttle','Return to your saved Harbor position.');button('Travel',harbor);};
function radar(){const c=$('radar'),ctx=c.getContext('2d');if(interior){ctx.fillStyle='#211b32';ctx.fillRect(0,0,160,160);ctx.strokeStyle='#d6b675';ctx.strokeRect(20,20,120,120);ctx.fillStyle='#36c6d8';ctx.fillRect(77,35,6,6);ctx.fillStyle='#fff';ctx.fillRect(80+(position.x-5000)*5,80+position.z*5,4,4);$('target').textContent=interior.site.name+' · service desk north';return;}const scale=mapExpanded?.05:.067,X=x=>80+(x-position.x)*scale,Z=z=>80+(z-position.z)*scale;ctx.fillStyle='#211b32';ctx.fillRect(0,0,160,160);ctx.strokeStyle='#a5a0aa';ctx.lineWidth=1.5;for(const r of ROADS){ctx.beginPath();r.points.forEach(([x,z],i)=>i?ctx.lineTo(X(x),Z(z)):ctx.moveTo(X(x),Z(z)));ctx.stroke();}for(const s of HERO_SITES){ctx.fillStyle='#d6b675';ctx.fillRect(X(s.x)-1.5,Z(s.z)-1.5,3,3);}for(const p of stripATMs){ctx.fillStyle='#80dfc8';ctx.fillRect(X(p.x)-2,Z(p.z)-2,4,4);}if(tracked){ctx.fillStyle='#36c6d8';ctx.fillRect(X(tracked.x)-3,Z(tracked.z)-3,6,6);$('target').textContent=tracked.name+' · '+Math.round(Math.hypot(tracked.x-position.x,tracked.z-position.z))+'m';}ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(80,80,3,0,Math.PI*2);ctx.fill();}
const frameSamples=[];let last=performance.now(),time=0,frames=0,saveClock=0;
addEventListener('pagehide',()=>{if(!returning)persist();});function frame(now){requestAnimationFrame(frame);const raw=now-last;if(raw>0&&raw<1000){frameSamples.push(raw);if(frameSamples.length>240)frameSamples.shift();}const dt=Math.min(.05,raw/1000);last=now;time+=dt;if(!panel){game.timeMin=(game.timeMin||0)+dt*.6;if(game.timeMin>=1440){game.timeMin-=1440;game.day=(game.day||1)+1;}}saveClock+=dt;if(saveClock>=15){saveClock=0;persist();}let x=0,z=0;if(!panel){x=(keys.has('d')?1:0)-(keys.has('a')?1:0);z=(keys.has('s')?1:0)-(keys.has('w')?1:0);const l=Math.hypot(x,z);if(l){const speed=interior?5:driving?((cart.fuel??100)>0?(cart.stripSpeed||36):0):combat.transformed?(keys.has('shift')?38:19):keys.has('shift')?28:12,dx=x/l*speed*dt,dz=z/l*speed*dt,valid=(x,z)=>interior?interior.walkable(x,z):walkable(x,z,driving?2:.45)&&(!driving||onRoad(x,z,-1.8)||(inStripFuelBay(x,z)&&x>-30));const oldX=position.x,oldZ=position.z;if(valid(position.x+dx,position.z))position.x+=dx;if(valid(position.x,position.z+dz))position.z+=dz;if(driving){cart.fuel=Math.max(0,(cart.fuel??100)-Math.hypot(position.x-oldX,position.z-oldZ)*.018);const record=game.vehicleState?.stored?.[cart.vehicleId];if(record)record.fuel=cart.fuel;}player.group.rotation.y=Math.atan2(x,z);if(driving)cart.g.rotation.y=player.group.rotation.y;}}
 if(!interior)stepPopulation(dt,time);if(driving)cart.g.position.set(position.x,0,position.z);player.group.position.set(position.x,0,position.z);const gait=x||z?Math.sin(time*9)*.55:0;if(player.parts?.leftLeg){player.parts.leftLeg.rotation.x=gait;player.parts.rightLeg.rotation.x=-gait;player.parts.leftArm.rotation.x=-gait;player.parts.rightArm.rotation.x=gait;}
 player.group.visible=!driving&&cameraMode!=='first'&&!combat.transformed;
 combat.tick(dt,time,{moving:!!(x||z),running:keys.has('shift'),firstPerson:cameraMode==='first',visible:!driving&&!interior});
 if(cameraMode==='first'){const heading=driving?cart.g.rotation.y:player.group.rotation.y;camera.position.set(position.x,driving?2.7:1.7,position.z);camera.lookAt(position.x+Math.sin(heading)*25,driving?3:2.1,position.z+Math.cos(heading)*25);}
 else{const overhead=cameraMode==='overhead',distance=interior?(overhead?8:7):overhead?30:13,height=interior?(overhead?12:5):overhead?42:5.8;const target=new THREE.Vector3(position.x,interior?1.3:overhead?3:2.2,position.z);camera.position.set(position.x+Math.sin(yaw)*distance,height,position.z+Math.cos(yaw)*distance);camera.lookAt(target);}
 fill.position.set(position.x,8,position.z);assets?.updateSpectacle(time,reducedMotion.matches);
 if(frames++%8===0){radar();$('stats').textContent=Math.floor(game.money)+' DB wallet · '+ensureBank(game).balance+' DB bank · '+progress.tickets+' tickets · Day '+game.day+' · HP '+Math.round(game.stats.health??100)+' · '+(shared?'Shared save':'Preview');$('hint').textContent=driving?(inStripFuelBay(position.x,position.z)?'E · Fuel & repair · F exit':'WASD · F exit vehicle'):Math.hypot(position.x-cart.g.position.x,position.z-cart.g.position.z)<8?'F · Drive visitor car':near()?'E · '+near().name:'Follow the streets or choose a destination on the map.';}if(composer)composer.render();else renderer.render(scene,camera);}
requestAnimationFrame(frame);addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);if(composer)composer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();});
window.__casinoStrip={get report(){return assets?{...assets.assetReport,sites:assets.sites,roads:assets.roads,npcs:fixedNpcCount+walkers.length,walkers:walkers.length,traffic:traffic.length,visibleWalkers:walkerSlots.filter(s=>s.actor).length,visibleTraffic:carSlots.filter(s=>s.actor).length,renderBudget:{walkers:WALK_POOL,cars:CAR_POOL}}:null;},get position(){return {...position}},get shared(){return shared},get progress(){return {...progress}},get driving(){return driving;},get monster(){return {active:game.monsterMode,transformed:combat.transformed,count:combat.count,health:game.stats.health};},get story(){return S.storySummary(game);},get interior(){return interior?.site.id||null;},get performance(){const a=[...frameSamples].sort((a,b)=>a-b);return {samples:a.length,medianMs:a[Math.floor(a.length/2)]||0,p95Ms:a[Math.floor(a.length*.95)]||0,drawCalls:renderer.info.render.calls};},get money(){return game.money;},get bank(){return ensureBank(game).balance;},get atms(){return stripATMs.map(p=>({...p}));},...(import.meta.env.DEV?{testATM(id){const a=stripATMs.find(p=>p.id===id);if(!a||driving)return false;if(interior)leaveInterior();close();Object.assign(position,{x:a.x,z:a.z});return true;},testVisit(id){const site=HERO_SITES.find(s=>s.id===id);if(!site||driving)return false;if(interior)leaveInterior();const d=door(site);if(!walkable(d.x,d.z))return false;Object.assign(position,d);return true;},testInterior(id){const s=HERO_SITES.find(v=>v.id===id);if(!s||driving)return false;if(interior)leaveInterior();enterInterior(s);return interior.walkable(interior.spawn.x,interior.spawn.z)&&interior.walkable(interior.service.x,interior.service.z);}}:{})};
