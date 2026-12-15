import assert from 'node:assert/strict';
import {RETRO_GAMES,startRetro,retroAction,stepRetro,retroSnapshot} from '../src/runtime/RetroArcade.js';
import {beginArcadeRun,settleArcadeRun,abandonArcadeRun,arcadeQuote,arcadeThreshold,paidBasis,sellAsset,recordReceipt,ECONOMY} from '../src/runtime/WorldEconomy.js';
import {chanceOutcome,settleChance,secureInt} from '../src/runtime/StripChanceGames.js';

assert.equal(RETRO_GAMES.length,24);assert.equal(new Set(RETRO_GAMES.map(v=>v.type)).size,12);
const result=(s,score,won=false)=>({...retroSnapshot(s),score,won,done:true});
for(const g of RETRO_GAMES){
 const s=startRetro(g.id,42);assert(s.goal>=1);const min=arcadeThreshold(s.type,s.goal);
 const player={money:100,day:1};const practice=beginArcadeRun(player,g.id,{practice:true});
 assert.equal(settleArcadeRun(player,practice,result(s,s.goal,true)).payout,0);assert.equal(player.money,100);assert(!player.casinoStrip);
 const ticket=beginArcadeRun(player,g.id);assert(ticket.ok);assert.equal(player.money,99);
 const paid=settleArcadeRun(player,ticket,result(s,min));assert(paid.ok&&paid.payout>=2);assert.equal(player.money,99+paid.payout);
 assert(!settleArcadeRun(player,ticket,result(s,s.goal,true)).ok);assert.equal(player.casinoStrip.arcadeLeaderboard[g.id].length,1);
 assert(arcadeQuote(s.type,s.goal,s.goal,true)>=arcadeQuote(s.type,min,s.goal));
 const bad=beginArcadeRun(player,g.id);const before=player.money;assert.equal(settleArcadeRun(player,bad,result(s,0)).payout,0);assert.equal(player.money,before);
 const quit=beginArcadeRun(player,g.id);assert(abandonArcadeRun(player,quit));assert(!settleArcadeRun(player,quit,result(s,s.goal,true)).ok);
 const broke={money:0};assert(!beginArcadeRun(broke,g.id).ok);assert(beginArcadeRun(broke,g.id,{practice:true}).ok);
 // Run actual controls and ticks, not just registry metadata.
 for(let i=0;i<600&&!s.done;i++){if(i%20===0)retroAction(s,['left','up','right','down','action'][(i/20)%5|0],true);stepRetro(s,.05);}
 assert(Number.isFinite(s.score)&&Number.isFinite(s.t)&&s.score>=0);
}
const st={money:4,day:1};assert(!beginArcadeRun(st,'zay-man',{persist:()=>false}).ok);assert.equal(st.money,4);
const t=beginArcadeRun(st,'zay-man'),s=startRetro('zay-man');assert(!settleArcadeRun(st,t,result(s,s.goal,true),()=>false).ok);assert.equal(st.money,3);
const saved=JSON.parse(JSON.stringify(st));assert(settleArcadeRun(saved,t,result(s,s.goal,true)).ok);assert(!settleArcadeRun(saved,t,result(s,s.goal,true)).ok);
const cap={money:100,day:1,casinoStrip:{arcadeEarnings:{1:{total:ECONOMY.arcadeDailyCap,games:{}}}}};assert(!beginArcadeRun(cap,'zay-man').ok);assert.equal(cap.money,100);

for(let a=0;a<4;a++)for(let b=0;b<4;b++)for(let c=0;c<4;c++){let n=0;const r=chanceOutcome('star-reels',null,()=>[a,b,c][n++]);assert.equal(r.multiplier,a===b&&b===c?6:new Set([a,b,c]).size===2?1:0);}
let seven=0,low=0,high=0;for(let a=0;a<6;a++)for(let b=0;b<6;b++){let n=0;const r=chanceOutcome('rocket-dice','seven',()=>[a,b][n++]);if(r.result==='seven')seven++;else if(r.result==='low')low++;else high++;}assert.deepEqual([low,seven,high],[15,6,15]);
const gambler={money:100,day:1};assert.equal(settleChance(gambler,'star-reels',null,10,{practice:true,draw:()=>0}).net,0);assert.equal(gambler.money,100);
assert.equal(settleChance(gambler,'star-reels',null,10,{practice:false,draw:()=>0}).net,50);assert.equal(gambler.money,150);
let n=0;assert.equal(settleChance(gambler,'star-reels',null,10,{practice:false,draw:()=>n++%4}).net,-10);assert.equal(gambler.money,140);
assert(!settleChance({money:0},'star-reels',null,5,{practice:false,draw:()=>0}).ok);
assert(!settleChance(gambler,'star-reels',null,10,{practice:false,draw:()=>0,persist:()=>false}).ok);assert.equal(gambler.money,140);
if(globalThis.crypto)for(let i=0;i<1000;i++){const n=secureInt(6);assert(n>=0&&n<6);}
const owner={money:0,ownedCars:['neon-apex'],casinoStrip:{cars:['neon-apex'],activeCar:'neon-apex'},vehicleState:{activeVehicleId:'neon-apex',stored:{'neon-apex':{damage:0}}}};
assert.equal(paidBasis(owner,'vehicle','neon-apex',82000),3600);assert.equal(sellAsset(owner,{kind:'vehicle',id:'neon-apex',price:82000}).value,1980);assert(!sellAsset(owner,{kind:'vehicle',id:'neon-apex',price:82000}).ok);
const buyer={money:0,ownedWeapons:['fists','pistol_shortline'],equippedWeapon:'pistol_shortline'};recordReceipt(buyer,'weapon','pistol_shortline',450);assert(!sellAsset(buyer,{kind:'weapon',id:'pistol_shortline',price:450},()=>false).ok);assert.equal(buyer.money,0);assert(buyer.ownedWeapons.includes('pistol_shortline'));assert.equal(sellAsset(buyer,{kind:'weapon',id:'pistol_shortline',price:450}).value,202);assert.equal(buyer.equippedWeapon,'fists');
console.log('24 arcade game state/control smoke checks, actual-wallet settlement, score thresholds, persistence, chance outcomes and resale passed');
