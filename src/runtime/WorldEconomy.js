// Shared economic rules. All amounts are fictional, non-redeemable DreamBucks.
export const ECONOMY=Object.freeze({
 startingCash:500,baselineWorkPerMinute:50,arcadeDailyCap:450,arcadeWinCap:45,
 resale:Object.freeze({weapon:.45,vehicle:.55,property:.65}),
 tiers:Object.freeze({starter:1,regional:1.25,premium:2.5,elite:5}),
});
export const PRICE_BANDS=Object.freeze({snack:[8,18],meal:[18,35],clothing:[120,400],shoes:[150,500],basicWeapon:[350,800],starterCar:[3500,6500],sportCar:[9000,18000],home:[15000,35000],luxuryHome:[100000,350000]});
export function economyPrice(base,tier='starter'){if(!Number.isFinite(base)||base<0)throw new RangeError('Invalid price');return Math.round(base*(ECONOMY.tiers[tier]||1));}
// Each paid cabinet session costs exactly 1 DB from the persistent wallet.
// A paid run can settle only its own outstanding ticket. Practice never issues one.
export const ARCADE_ENTRY=1;
export const ARCADE_SCORE_RULES=Object.freeze({
 maze:.35,shooter:.35,crossing:.5,paddle:.4,snake:.4,stack:.45,dodge:.5,memory:.5,jump:.5,lights:.5,catch:.4,rhythm:.5
});
export function arcadeThreshold(type,goal){return Math.max(1,Math.ceil(goal*(ARCADE_SCORE_RULES[type]??.5)));}
export function arcadeQuote(type,score,goal,won=false){
 if(!Number.isFinite(score)||!Number.isFinite(goal)||goal<1||score<arcadeThreshold(type,goal))return 0;
 const ratio=Math.min(1,Math.max(0,score/goal));
 return Math.min(ECONOMY.arcadeWinCap,Math.max(2,Math.floor(2+ratio*23)+(won?12:0)));
}
function arcadeLedger(state,day=Math.max(1,Math.floor(state.day||1))){
 const p=state.casinoStrip??={};p.arcadeEarnings??={};return p.arcadeEarnings[day]??={total:0,games:{}};
}
function saveAttempt(persist){try{return persist()!==false;}catch{return false;}}
export function beginArcadeRun(state,id,{practice=false,persist=()=>true}={}){
 if(typeof id!=='string'||!id)return {ok:false,reason:'invalid-game'};
 if(practice)return {ok:true,practice:true,id};
 if(!Number.isFinite(state.money)||state.money<ARCADE_ENTRY)return {ok:false,reason:'need-1-DB'};
 const ledger=arcadeLedger(state);if(ledger.total>=ECONOMY.arcadeDailyCap)return {ok:false,reason:'daily-reward-cap'};
 const p=state.casinoStrip,old=p.arcadeActive,seq=p.arcadeSequence||0;
 const ticket={id,serial:seq+1,day:Math.max(1,Math.floor(state.day||1)),practice:false};
 p.arcadeSequence=ticket.serial;p.arcadeActive=ticket;state.money-=ARCADE_ENTRY;
 if(!saveAttempt(persist)){state.money+=ARCADE_ENTRY;p.arcadeSequence=seq;p.arcadeActive=old;return {ok:false,reason:'save-failed'};}
 return {ok:true,...ticket};
}
export function settleArcadeRun(state,ticket,result,persist=()=>true){
 if(!ticket||ticket.practice)return {ok:true,payout:0,net:0,practice:true};
 const p=state.casinoStrip,active=p?.arcadeActive;
 if(!active||active.serial!==ticket.serial||active.id!==ticket.id||result.id!==ticket.id||!result.done||!Number.isFinite(result.score)||!Number.isFinite(result.goal)||!Number.isFinite(result.t)||result.score<0||result.score>result.goal||result.goal<1||result.t<0)return {ok:false,reason:'invalid-or-settled-ticket',payout:0};
 const ledger=arcadeLedger(state,active.day),oldLedger=JSON.parse(JSON.stringify(ledger)),oldMoney=state.money,oldBoard=p.arcadeLeaderboard,oldTickets=p.tickets;
 const payout=Math.max(0,Math.min(arcadeQuote(result.type,result.score,result.goal,result.won),ECONOMY.arcadeDailyCap-ledger.total));
 ledger.total+=payout;ledger.games[ticket.id]=(ledger.games[ticket.id]||0)+1;state.money+=payout;if(payout>0)p.tickets=(p.tickets||0)+Math.min(3,Math.floor(payout/10)+1);delete p.arcadeActive;
 const entry={score:result.score,goal:result.goal,won:!!result.won,seconds:Math.round(result.t*10)/10,day:active.day,payout};
 const entries=[...(oldBoard?.[ticket.id]||[]),entry].sort((a,b)=>b.score-a.score||Number(b.won)-Number(a.won)||a.seconds-b.seconds).slice(0,5);
 p.arcadeLeaderboard={...(oldBoard||{}),[ticket.id]:entries};
 if(!saveAttempt(persist)){state.money=oldMoney;Object.assign(ledger,oldLedger);p.arcadeActive=active;p.arcadeLeaderboard=oldBoard;p.tickets=oldTickets;return {ok:false,reason:'save-failed',payout:0};}
 return {ok:true,payout,net:payout-ARCADE_ENTRY,practice:false};
}
export function abandonArcadeRun(state,ticket,persist=()=>true){
 if(ticket?.practice)return true;const p=state.casinoStrip;if(!p?.arcadeActive||p.arcadeActive.serial!==ticket?.serial)return false;
 const old=p.arcadeActive;delete p.arcadeActive;if(!saveAttempt(persist)){p.arcadeActive=old;return false;}return true;
}
const LEGACY_RECEIPTS=Object.freeze({'vehicle:aurora-executive':1800,'vehicle:velvet-gt':2400,'vehicle:neon-apex':3600,'property:casino-strip:lofts':850,'property:casino-strip:dorms':250,'property:fishing-harbor:residence':180});
export function paidBasis(state,kind,id,price){const key=kind+':'+id,receipt=state.economyReceipts?.[key];return Number.isFinite(receipt)?Math.min(receipt,price):Math.min(LEGACY_RECEIPTS[key]??price,price);}
export function resaleQuote(kind,paid,condition=100){
 if(!Object.hasOwn(ECONOMY.resale,kind)||!Number.isFinite(paid)||paid<=0)return 0;
 const factor=kind==='vehicle'?Math.max(.25,Math.min(1,condition/100)):1;
 return Math.floor(paid*ECONOMY.resale[kind]*factor);
}
// Only liquidate assets whose ownership and original catalog/receipt are known.
// Callers supply the canonical catalog entry, never a user-entered price.
export function sellAsset(state,{kind,id,price,condition=100},persist=()=>true){
 if(!id||id==='fists'||id==='starter-kamaro'||!Number.isFinite(state.money))return {ok:false,reason:'invalid'};
 const p=state.casinoStrip||{},cars=state.ownedCars||[],weapons=state.ownedWeapons||[],homes=state.properties?.owned||[];
 const owned=kind==='weapon'?weapons.includes(id):kind==='vehicle'?(cars.includes(id)||p.cars?.includes(id)):kind==='property'?(homes.includes(id)||id==='fishing-harbor:residence'&&state.fishing?.harborHome===true||id.startsWith('casino-strip:')&&p.homes?.includes(id.split(':')[1])):false;
 if(!owned)return {ok:false,reason:'not-owned'};
 if(kind==='property'&&state.properties?.primaryResidenceId===id)return {ok:false,reason:'primary-residence'};
 const value=resaleQuote(kind,paidBasis(state,kind,id,price),condition);
 if(!value)return {ok:false,reason:'no-value'};
 const snapshot=JSON.parse(JSON.stringify(state));
 if(kind==='weapon'){
  state.ownedWeapons=weapons.filter(v=>v!==id);if(!state.ownedWeapons.includes('fists'))state.ownedWeapons.unshift('fists');
  if(state.equippedWeapon===id)state.equippedWeapon='fists';
  for(const key of ['ammo','ownedUpgrades','equippedUpgrades'])if(state[key])delete state[key][id];
 }else if(kind==='vehicle'){
  state.ownedCars=cars.filter(v=>v!==id);if(p.cars)p.cars=p.cars.filter(v=>v!==id);
  if(p.activeCar===id)p.activeCar=null;if(state.activeCar===id)state.activeCar=null;
  if(state.vehicleState){if(state.vehicleState.activeVehicleId===id)state.vehicleState.activeVehicleId=null;delete state.vehicleState.stored?.[id];state.vehicleState.impounded=(state.vehicleState.impounded||[]).filter(v=>v!==id);}
 }else{
  state.properties??={owned:[]};state.properties.owned=homes.filter(v=>v!==id);
  if(id.startsWith('casino-strip:')&&p.homes)p.homes=p.homes.filter(v=>v!==id.split(':')[1]);if(id==='fishing-harbor:residence'&&state.fishing)state.fishing.harborHome=false;
 }
 if(state.economyReceipts)delete state.economyReceipts[kind+':'+id];
 state.money+=value;
 let saved=false;try{saved=persist()!==false;}catch{}
 if(!saved){for(const key of Object.keys(state)){if(!(key in snapshot))delete state[key];else if(state[key]&&snapshot[key]&&typeof state[key]==='object'&&!Array.isArray(state[key])&&typeof snapshot[key]==='object'){for(const k of Object.keys(state[key]))delete state[key][k];Object.assign(state[key],snapshot[key]);}else state[key]=snapshot[key];}for(const key of Object.keys(snapshot))if(!(key in state))state[key]=snapshot[key];return {ok:false,reason:'save-failed'};}
 return {ok:true,value};
}
export function recordReceipt(state,kind,id,price){if(!Number.isSafeInteger(price)||price<0)return;state.economyReceipts??={};state.economyReceipts[kind+':'+id]=price;}
