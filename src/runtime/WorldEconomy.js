// Shared economic rules. All amounts are fictional, non-redeemable DreamBucks.
export const ECONOMY=Object.freeze({
 startingCash:500,baselineWorkPerMinute:50,arcadeDailyCap:450,arcadeWinCap:45,
 resale:Object.freeze({weapon:.45,vehicle:.55,property:.65}),
 tiers:Object.freeze({starter:1,regional:1.25,premium:2.5,elite:5}),
});
export const PRICE_BANDS=Object.freeze({snack:[8,18],meal:[18,35],clothing:[120,400],shoes:[150,500],basicWeapon:[350,800],starterCar:[3500,6500],sportCar:[9000,18000],home:[15000,35000],luxuryHome:[100000,350000]});
export function economyPrice(base,tier='starter'){if(!Number.isFinite(base)||base<0)throw new RangeError('Invalid price');return Math.round(base*(ECONOMY.tiers[tier]||1));}
export function arcadeReward(state,id,score,goal,seconds,won){
 if(!won||!Number.isFinite(score)||score<goal||!Number.isFinite(seconds)||seconds<5)return 0;
 const day=Math.max(1,Math.floor(state.day||1)),p=state.casinoStrip??={};p.arcadeEarnings??={};
 const ledger=p.arcadeEarnings[day]??={total:0,games:{}};
 const n=ledger.games[id]||0;if(n>=3)return 0;
 const base=goal>20?40:goal>10?32:24; // fixed by objective scale, no incentive to idle
 const pay=Math.max(0,Math.min(base,ECONOMY.arcadeDailyCap-ledger.total));
 ledger.games[id]=n+1;ledger.total+=pay;state.money=(state.money||0)+pay;
 return pay;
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
