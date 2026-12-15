import assert from 'node:assert/strict';
import {RETRO_GAMES,startRetro,retroAction,stepRetro,retroSnapshot} from '../src/runtime/RetroArcade.js';
import {beginArcadeRun,settleArcadeRun,abandonArcadeRun,arcadeQuote,arcadeThreshold,paidBasis,sellAsset,recordReceipt,ECONOMY} from '../src/runtime/WorldEconomy.js';
import {chanceOutcome,settleChance,secureInt,diceOdds,dealerReference} from '../src/runtime/StripChanceGames.js';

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
const cap={money:100,day:1,casinoStrip:{arcadeEarnings:{1:{total:450,games:{}}}}};assert(beginArcadeRun(cap,'zay-man').ok);assert.equal(cap.money,99);

for(let a=0;a<4;a++)for(let b=0;b<4;b++)for(let c=0;c<4;c++){let n=0;const r=chanceOutcome('star-reels',null,()=>[a,b,c][n++]);assert.equal(r.multiplier,a===b&&b===c?6:new Set([a,b,c]).size===2?1:0);}
for(let ref=4;ref<=10;ref++)for(const direction of ['low','high']){
 const o=diceOdds(ref,direction);let wins=0,ties=0,losses=0;
 for(let a=0;a<6;a++)for(let b=0;b<6;b++){let i=0;const r=chanceOutcome('rocket-dice',{reference:ref,direction},()=>[a,b][i++]);if(r.result==='tie'){ties++;assert.equal(r.multiplier,1);}else if(r.result===direction){wins++;assert.equal(r.multiplier,o.multiplier);}else{losses++;assert.equal(r.multiplier,0);}}
 assert.deepEqual([wins,ties,losses],[o.win,o.tie,o.lose]);assert.equal(wins+ties+losses,36);
}
assert.equal(dealerReference(()=>0),4);assert.equal(dealerReference(()=>6),10);
const grid=chanceOutcome('constellation-reels',null,()=>0);assert.equal(grid.lines.length,5);assert.equal(grid.multiplier,6);
const gridPlayer={money:100};assert(!settleChance(gridPlayer,'constellation-reels',null,7,{practice:false,draw:()=>0}).ok);assert.equal(gridPlayer.money,100);assert.equal(settleChance(gridPlayer,'constellation-reels',null,10,{practice:false,draw:()=>0}).payout,60);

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

import {ensureBank,bankTransfer,loseCarriedCash,serviceVehicle,recoveryQuote,recoverVehicle,debitPayment,paymentBalance} from '../src/runtime/WorldBank.js';
const bankPlayer={money:500,day:1};assert(bankTransfer(bankPlayer,'deposit',400).ok);assert.equal(bankPlayer.money,100);assert.equal(bankPlayer.bank.balance,400);
assert(!bankTransfer(bankPlayer,'withdraw',401).ok);assert(!bankTransfer(bankPlayer,'deposit',-1).ok);assert(!bankTransfer(bankPlayer,'withdraw',50,()=>false).ok);assert.equal(bankPlayer.bank.balance,400);
assert.equal(loseCarriedCash(bankPlayer,'defeat'),100);assert.equal(bankPlayer.money,0);assert.equal(bankPlayer.bank.balance,400);
const reload=JSON.parse(JSON.stringify(bankPlayer));assert(bankTransfer(reload,'withdraw',50).ok);assert.equal(loseCarriedCash(reload,'arrest'),50);assert.equal(reload.bank.balance,350);
assert(!settleChance(reload,'star-reels',null,1,{practice:false,draw:()=>0}).ok);
const many={money:1000,day:1};for(let i=0;i<20;i++){let n=0;assert(settleChance(many,'star-reels',null,20,{practice:false,draw:()=>n++%4}).ok);}assert.equal(many.money,600);let k=0;assert(settleChance(many,'star-reels',null,600,{practice:false,draw:()=>k++%4}).ok);assert.equal(many.money,0);
const v={fuel:50,damage:20},driver={money:500};assert(!serviceVehicle(driver,v,'both',()=>false).ok);assert.equal(v.fuel,50);assert.equal(v.damage,20);assert.equal(driver.money,500);assert(serviceVehicle(driver,v,'both').ok);assert.equal(v.fuel,100);assert.equal(v.damage,0);assert.equal(driver.money,260);
console.log('Bank preservation, zero-wallet rules, unrestricted daily play, fuel and repair transactions passed');

const payPlayer={money:0,bank:{balance:1000,history:[]}},broken={damage:100,fuel:0};
assert.equal(recoveryQuote(broken).cost,780);assert(!recoverVehicle(payPlayer,broken,'cash').ok);assert.equal(broken.damage,100);
assert(!recoverVehicle(payPlayer,broken,'card',()=>false).ok);assert.equal(payPlayer.bank.balance,1000);assert.equal(broken.fuel,0);
assert(recoverVehicle(payPlayer,broken,'card').ok);assert.equal(payPlayer.bank.balance,220);assert.equal(payPlayer.money,0);assert.equal(broken.damage,0);assert.equal(broken.fuel,100);
assert(recoverVehicle(payPlayer,broken,'card').ok);assert.equal(payPlayer.bank.balance,220);
const undo=debitPayment(payPlayer,100,'card');assert(undo);assert.equal(paymentBalance(payPlayer,'card'),120);undo();assert.equal(payPlayer.bank.balance,220);
assert(!debitPayment(payPlayer,221,'card'));assert(!debitPayment(payPlayer,-1,'card'));assert.equal(payPlayer.money,0);
console.log('Dealer reference odds, five paylines, cash/card checkout and emergency recovery passed');
