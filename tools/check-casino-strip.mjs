import assert from 'node:assert/strict';
import {ROADS,SITES,HERO_SITES,PARKS,validatePlan,walkable,onRoad,door,sidewalkSegments,TRAFFIC_ROUTES} from '../src/config/casinoStripPlan.js';
import * as L from '../src/runtime/CasinoStripLife.js';
import {CASINO_KEYS,RESERVED_GAME_KEYS,pedestrianPlan,pedestrianPose,trafficPlan,trafficPose,signalPhase,mustYieldAtSignal,STRIP_SIGNALS} from '../src/config/casinoStripPopulation.js';
import {readFileSync} from 'node:fs';
assert.equal(CASINO_KEYS.n,'map');assert.equal(CASINO_KEYS.v,'camera');
assert.equal(RESERVED_GAME_KEYS.m,'monster mode');assert.equal(RESERVED_GAME_KEYS.c,'wardrobe');
for(const key of Object.keys(RESERVED_GAME_KEYS))assert(!Object.hasOwn(CASINO_KEYS,key),'reassigned '+key);
assert(!Object.values(CASINO_KEYS).some(a=>['lighting','rotate','destinations'].includes(a)));
const visitors=pedestrianPlan(),vehicles=trafficPlan();
assert(visitors.length>=900);assert(vehicles.length>=500);
assert.equal(new Set(visitors.map(n=>n.id)).size,visitors.length);
assert.equal(new Set(vehicles.map(n=>n.id)).size,vehicles.length);
for(const n of visitors){const p=pedestrianPose(n);assert(walkable(p.x,p.z,.4)&&!onRoad(p.x,p.z,.3),'pedestrian placement '+n.id);}
for(const n of vehicles){const p=trafficPose(n);assert(onRoad(p.x,p.z,-.5),'traffic placement '+n.id);}
const strip=vehicles.filter(n=>n.route.id==='strip');assert(strip.length>=300);assert.equal(new Set(strip.map(n=>n.lane)).size,2);
const main=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
assert(main.includes("if (k === 'm')")&&main.includes("toggleMonsterMode()"));
assert(main.includes("if (k === 'n')")&&main.includes("minimap.toggleExpand()"));
const html=readFileSync(new URL('../casino-strip.html',import.meta.url),'utf8');
assert(html.includes('Map (N)')&&!html.includes('N lighting')&&!html.includes('M map')&&!html.includes('C camera'));

assert.equal(ROADS.length,15);assert.equal(HERO_SITES.length,24);assert(SITES.length>=450);assert.deepEqual(validatePlan(),[]);
assert.equal(new Set(SITES.map(s=>s.id)).size,SITES.length);
// The entertainment corridors must remain metropolitan, not low-rise sprawl.
const skyline=SITES.filter(s=>s.skyline);
assert(skyline.length>=120,'missing metropolitan frontage');
assert(skyline.filter(s=>s.h>=38).length>=80,'missing skyline towers');
assert(new Set(skyline.map(s=>s.h)).size>=15,'repetitive skyline heights');
assert(HERO_SITES.find(s=>s.id==='grand-aurora').h>=150);
assert(HERO_SITES.find(s=>s.id==='starlight-hotel').h>=120);
assert(skyline.every(s=>['strip','hotel','arcade','studio'].includes(s.district)),'quiet districts should retain their character');
for(const site of SITES){const d=door(site);assert(walkable(d.x,d.z),'blocked entrance '+site.id);}
for(const p of PARKS){assert(!SITES.some(s=>Math.abs(s.x-p.x)<(s.w+p.w)/2&&Math.abs(s.z-p.z)<(s.d+p.d)/2),'park overlap');}
for(const s of sidewalkSegments())for(let t=0;t<=1;t+=.025){const x=s.a.x+(s.b.x-s.a.x)*t,z=s.a.z+(s.b.z-s.a.z)*t;assert(walkable(x,z,.8)&&!onRoad(x,z,.6),'sidewalk encroachment '+s.id);}
for(const r of TRAFFIC_ROUTES)for(let i=1;i<r.points.length;i++)for(let t=0;t<=1;t+=.05){const a=r.points[i-1],b=r.points[i];assert(onRoad(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t),'traffic off road');}
for(const [id,a] of Object.entries(L.ACTIVITIES)){const p={money:0,day:1};for(let j=0;j<4;j++){const s=L.startActivity(id);(a.sequence||a.questions).forEach((v,i)=>a.timed?L.rhythmHit(s,v,1+i*.85):L.answer(s,a.sequence?v:v[2]));const c=L.claim(p,s);assert(c);assert.equal(c.reward,j<3?a.reward:0);assert.equal(L.claim(p,s),null);}assert.equal(p.money,3*a.reward);}
const bad=L.startActivity('arcade');L.rhythmTick(bad,20);assert(bad.done);assert.equal(bad.correct,0);assert.equal(L.claim({money:0},bad),null);
const player={money:L.HOMES.lofts+150};assert(L.buyHome(player,'lofts'));assert.equal(player.money,150);assert(!L.buyHome(player,'lofts'));assert(!L.buyHome(player,'dorms'));assert.equal(L.ensureCasino(JSON.parse(JSON.stringify(player))).homes[0],'lofts');
console.log('[casino-strip] layout, doors, park reserves, traffic, sidewalk routes, skill rewards, missed beats and property persistence passed');

import * as G from '../src/runtime/CasinoStripChallenges.js';
import * as Q from '../src/runtime/CasinoStripMissions.js';
import {retailStock,buyAndEquipRetail} from '../src/runtime/ClothingRetail.js';
const play=(id,seed=0)=>{
 const s=G.startChallenge(id,seed);
 const move=a=>G.moveChallenge(s,a);
 if(id==='claw'){while(s.targets.length){const [x,y]=s.targets[0];while(s.x!==x)move(s.x<x?'right':'left');while(s.y!==y)move(s.y<y?'down':'up');move('grab');}}
 if(id==='lanes'){while(!s.done){const {star}=G.laneRow(s);while(s.lane!==star)move(s.lane<star?'right':'left');move('tick');}}
 if(id==='circuits'){for(let i=0;i<6&&!s.done;i++){let n=0;while(s.tiles[i]!==s.goal[i]&&!s.done&&n++<4)move(String(i));}assert(G.circuitPower(s).connected);}
 if(id==='dispatch'){while(!s.done){const goal=(s.carrying?s.rooms:s.bags)[s.order],queue=[[s.x,s.y,[]]],seen=new Set();let path=null;while(queue.length){const [x,y,steps]=queue.shift();if(seen.has(x+','+y))continue;seen.add(x+','+y);if(x===goal[0]&&y===goal[1]){path=steps;break;}for(const [key,dx,dy] of [['up',0,-1],['down',0,1],['left',-1,0],['right',1,0]]){const a=x+dx,b=y+dy;if(a>=0&&a<5&&b>=0&&b<5&&!s.walls.some(w=>w[0]===a&&w[1]===b))queue.push([a,b,[...steps,key]]);}}assert(path);for(const a of path)move(a);}}
 assert(s.done&&s.won,id+' win');return s;
};
for(const id of Object.keys(G.CHALLENGES))for(let seed=0;seed<8;seed++){const p={money:0,day:1};for(let j=0;j<4;j++){const s=play(id,seed),r=G.claimChallenge(p,s);assert(r);assert.equal(r.reward,j<3?G.CHALLENGES[id].reward:0);assert.equal(G.claimChallenge(p,s),null);}}
const failed=G.startChallenge('claw');for(let i=0;i<6;i++)G.moveChallenge(failed,'grab');assert(failed.done&&!failed.won);assert.equal(G.claimChallenge({money:0},failed),null);
const racer=G.startChallenge('lanes');while(!racer.done){const {obstacle}=G.laneRow(racer);while(racer.lane!==obstacle)G.moveChallenge(racer,racer.lane<obstacle?'right':'left');G.moveChallenge(racer,'tick');}assert(!racer.won);
assert.equal(Q.MISSIONS.length,10);
for(const m of Q.MISSIONS)for(const choice of ['a','b']){
 let p={money:0};assert(!Q.beginMission(p,m.id,'invalid'));assert(Q.beginMission(p,m.id,m.home));assert(!Q.chooseMission(p,m.id,m.home,choice));assert(Q.recordMissionWin(p,m.home,m.training).includes(m.id));assert(Q.chooseMission(p,m.id,m.home,choice));p=JSON.parse(JSON.stringify(p));const target=Q.missionTarget(m,Q.missionState(p,m.id));assert(HERO_SITES.some(s=>s.id===target.site));assert(G.CHALLENGES[target.game]||L.ACTIVITIES[target.game]);assert(!Q.finishMission(p,m.id,m.home));assert(Q.recordMissionWin(p,target.site,target.game).includes(m.id));assert(Q.finishMission(p,m.id,m.home));assert.equal(Q.finishMission(p,m.id,m.home),null);assert.equal(Q.missionState(p,m.id).choice,choice);
}
const collector={money:Q.STRIP_CARS[0].cost+3200,casinoStrip:{tickets:30}};assert(Q.redeemPrize(collector,'neon-star'));assert(!Q.redeemPrize(collector,'neon-star'));assert.equal(collector.casinoStrip.tickets,18);assert(Q.buyStripCar(collector,'aurora-executive'));assert.equal(collector.money,3200);assert(Q.buyStripCar(collector,'aurora-executive'));assert.equal(collector.money,3200);
const fashion=['formal','tops','bottoms','shoes'].flatMap(k=>retailStock(k,'casino-strip')).filter(v=>v.town==='casino-strip');const unique=[...new Map(fashion.map(v=>[v.id,v])).values()];assert.equal(unique.length,6);for(const item of unique){const p={money:1000,custom:{}};assert(!buyAndEquipRetail(p,item.id).ok);assert(buyAndEquipRetail(p,item.id,'casino-strip').ok);assert(p.custom.retailUnlocks.includes(item.id));}
console.log('[casino-strip] four challenge families, both routes of ten local missions, reward limits, prizes, vehicle purchases and exclusive fashion verified');

for(const [index,[x,z]] of STRIP_SIGNALS.entries()){
 for(let t=0;t<52;t+=.25)assert(!(signalPhase(index,t,'ns')==='green'&&signalPhase(index,t,'ew')==='green'));
 const offset=index*4;assert(mustYieldAtSignal({x,z:z+23,yaw:Math.PI},{x,z:z+22.9},15-offset));assert(!mustYieldAtSignal({x,z:z+23,yaw:Math.PI},{x,z:z+22.9},2-offset));
}
for(const m of Q.MISSIONS){const s=HERO_SITES.find(v=>v.id===m.home),d=door(s),x=d.x+(s.face==='east'||s.face==='west'?0:-3.2),z=d.z+(s.face==='east'||s.face==='west'?-3.2:0);assert(walkable(x,z,.6)&&!onRoad(x,z,.3),'story lead placement '+m.id);}

import {challengeArt} from '../src/ui/CasinoChallengeArt.js';
for(let seed=0;seed<97;seed++){
 const s=play('circuits',seed);assert(G.circuitPower(s).connected);assert(s.moves<=18);
 const claw=play('claw',seed);assert(claw.moves<=30);
 for(const id of Object.keys(G.CHALLENGES)){const state=G.startChallenge(id,seed),svg=challengeArt(state);assert(svg.includes('viewBox="0 0 360 334"'));assert(!/NaN|undefined/.test(svg));}
}
const cstate=G.startChallenge('circuits',0);assert(!G.moveChallenge(cstate,''));assert(!G.moveChallenge(cstate,null));const exhausted=G.startChallenge('claw');for(let i=0;i<30;i++)G.moveChallenge(exhausted,i%2?'left':'right');assert(exhausted.done&&!exhausted.won);
console.log('[casino-strip] actual game board output and 97 seeded crane/circuit solutions verified');

import * as Canon from '../src/runtime/CasinoStripCanonicalStory.js';
import {STRIP_INTERIOR_IDS} from '../src/world/CasinoStripInteriors.js';
assert.deepEqual([...STRIP_INTERIOR_IDS].sort(),HERO_SITES.map(s=>s.id).sort());
for(const choice of ['a','b']){
 let state={money:0,day:1};
 for(const m of Canon.STORY_ARCS){
  assert.equal(m.chapters.length,8);assert(!Canon.startStory(state,m.id,'invalid'));assert(Canon.startStory(state,m.id,m.home));assert(!Canon.startStory(state,m.id,m.home));
  let steps=0;
  while(Canon.chapterState(state,m.id).chapter<9){
   assert(++steps<30);const p=Canon.chapterState(state,m.id),t=Canon.storyTarget(m,p);assert(HERO_SITES.some(s=>s.id===t.site));
   if(t.kind==='game'){
    assert(!Canon.storyGameWin(state,m.id,'invalid',t.game));
    if(G.CHALLENGES[t.game])assert(play(t.game).won);
    else{const a=L.ACTIVITIES[t.game];assert(a);const session=L.startActivity(t.game);(a.sequence||a.questions).forEach((v,i)=>a.timed?L.rhythmHit(session,v,1+i*.85):L.answer(session,a.sequence?v:v[2]));assert(L.claim({money:0},session));}
    assert(Canon.storyGameWin(state,m.id,t.site,t.game));
   }else{assert(!Canon.storyEvent(state,m.id,'invalid',t.kind));const arg=t.kind==='choose'?choice:t.kind==='clue'?t.index:undefined;assert(Canon.storyEvent(state,m.id,t.site,t.kind,arg));}
   state=JSON.parse(JSON.stringify(state));
  }
  assert.equal(Canon.chapterState(state,m.id).choice,choice);
  assert.equal(Canon.storySummary(state).unlocks.includes(m.repeatable.id),true);
  const t=Canon.storyTarget(m,Canon.chapterState(state,m.id));
  for(let i=0;i<3;i++)assert(Canon.storyGameWin(state,m.id,t.site,t.game));
  const money=state.money;assert(!Canon.storyGameWin(state,m.id,t.site,t.game));assert.equal(state.money,money);
 }
 assert.equal(Canon.storySummary(state).completed,80);
}
console.log('[casino-strip] all 80 chapter paths, both choices, event gates, reload, repeatable caps and 24 interior registrations passed');
