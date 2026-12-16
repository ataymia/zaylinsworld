import {debitPayment} from './WorldBank.js';
// Fishing is deterministic under an injected random source so timing, catches,
// prices and save migration can be tested without the browser or Three.js.
export const FISH_SPECIES=Object.freeze([
  {id:'bluegill',name:'Bluegill',value:12,xp:8,weight:40,difficulty:3},
  {id:'harbor-bass',name:'Harbor Bass',value:24,xp:15,weight:27,difficulty:4},
  {id:'speckled-trout',name:'Speckled Trout',value:38,xp:23,weight:17,difficulty:4},
  {id:'silver-snapper',name:'Silver Snapper',value:65,xp:39,weight:11,difficulty:5},
  {"id":"golden-flounder","name":"Golden Flounder","value":100,"xp":58,"weight":0,"difficulty":5,"shape":"flat","color":"#e6c35b","fin":"#b58b31","swim":0.85,"burst":0.16,"rarity":"rare"},
  {"id":"silver-marlin","name":"Silver Marlin","value":180,"xp":100,"weight":0,"difficulty":7,"shape":"marlin","color":"#b7dbe5","fin":"#527f9c","swim":1.35,"burst":0.3,"rarity":"rare"},
  {"id":"luminous-eel","name":"Luminous Eel","value":210,"xp":115,"weight":0,"difficulty":7,"shape":"eel","color":"#72edaa","fin":"#2eae84","swim":1.1,"burst":0.34,"rarity":"rare"},
  {"id":"cobalt-grouper","name":"Cobalt Grouper","value":155,"xp":90,"weight":0,"difficulty":6,"shape":"grouper","color":"#668de0","fin":"#344c94","swim":0.9,"burst":0.22,"rarity":"rare"},
  {"id":"tide-phantom","name":"Tide Phantom","value":300,"xp":160,"weight":0,"difficulty":8,"shape":"phantom","color":"#a493ed","fin":"#50367f","swim":1.4,"burst":0.34,"rarity":"legendary"},
  {id:'golden-gillyfish',name:'Golden Gillyfish',value:135,xp:85,weight:5,difficulty:6},
]);
// Shore-specific catch tables make the water distinct without disrupting old saves.
// Beginner docks are public; East Pier holds the permit-gated rare catches.
export const FISHING_SPOT_CATCH_WEIGHTS=Object.freeze({
 'western-pier':Object.freeze({'bluegill':68,'harbor-bass':25,'speckled-trout':7}),
 'central-pier':Object.freeze({'bluegill':30,'harbor-bass':38,'speckled-trout':24,'silver-snapper':8}),
 'eastern-pier':Object.freeze({'bluegill':10,'harbor-bass':17,'speckled-trout':30,'silver-snapper':25,'golden-flounder':4,'silver-marlin':3,'luminous-eel':2,'cobalt-grouper':3,'tide-phantom':1,'golden-gillyfish':5}),
});
const bounded=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export const REFERENCE_RARE_FISH=Object.freeze(FISH_SPECIES.filter(s=>s.rarity).map(s=>s.id));
function knownSpecies(old){
 const ids=new Set(Array.isArray(old.discoveredSpecies)?old.discoveredSpecies:[]);
 if(Array.isArray(old.catches))for(const c of old.catches)if(c?.id)ids.add(c.id);
 return FISH_SPECIES.filter(s=>ids.has(s.id)).map(s=>s.id);
}
export function ensureFishingState(state) {
 const old=state.fishing && typeof state.fishing==='object'?state.fishing:{};
 // Keep extension fields from old saves, then validate all canonical fields.
 state.fishing={
   ...old,
   rod:old.rod==='composite-rod'?'composite-rod':'starter-rod',
   bait:bounded(Math.floor(Number(old.bait??8)||0),0,999),
   xp:Math.max(0,Math.floor(Number(old.xp)||0)),
   totalCaught:Math.max(0,Math.floor(Number(old.totalCaught)||0)),
   catches:(Array.isArray(old.catches)?old.catches:[]).slice(0,120)
     .filter(f=>f && FISH_SPECIES.some(s=>s.id===f.id)),
   discoveredSpecies:knownSpecies(old),
   permit:old.permit===true,
   masterRewards:Math.max(0,Math.floor(Number(old.masterRewards)||0)),
 };
 return state.fishing;
}
export function fishingLevel(f){return Math.max(1,Math.floor(Math.sqrt((Number(f.xp)||0)/50))+1);}
export function startFishing(state,{random=Math.random,spotId='western-pier'}={}) {
 const fishing=ensureFishingState(state);
 const weights=FISHING_SPOT_CATCH_WEIGHTS[spotId];
 if(!weights)return {error:'unknown-spot'};
 if(spotId==='eastern-pier' && !fishing.permit)return {error:'permit-required'};
 if(fishing.bait<=0)return {error:'no-bait'};
 if(fishing.catches.length>=120)return {error:'full-bag'};
 fishing.bait-=1;
 const pool=FISH_SPECIES.reduce((sum,f)=>sum+(weights[f.id]||0),0);
 let roll=bounded(Number(random())||0,0,0.999999)*pool;
 const species=FISH_SPECIES.find(f=>((roll-=(weights[f.id]||0))<0))||FISH_SPECIES[0];
 const relaxed=spotId!=='eastern-pier';
 return {phase:'waiting',spotId,species,relaxed,aimTolerance:relaxed?.70:.48,elapsed:0,wait:relaxed?.8+bounded(Number(random())||0,0,1)*1.5:1.4+bounded(Number(random())||0,0,1)*2.5,
   hooked:0,hookWindow:relaxed?(fishing.rod==='composite-rod'?6:5):(fishing.rod==='composite-rod'?3:2.1),
   reelRemaining:relaxed?40:24+species.difficulty*1.65,progress:0,tension:18,
   rodX:0,fishX:0,swimTime:0,swimSeed:bounded(Number(random())||0,0,1)*Math.PI*2,
   peakTension:18,precision:0,reelSeconds:0,releaseSeconds:0,escapedReason:null};
}
// Fish move independently across the water. The player must aim the rod at the
// moving fish AND decide when to hold/release the reel to manage line tension.
// No number of spacebar taps alone can land a fish.
export function tickFishing(session,dt,input={}){
 if(!session||['claimed','landed','escaped'].includes(session.phase))return null;
 const step=bounded(Number(dt)||0,0,.12);
 session.elapsed+=step;
 if(session.phase==='waiting'&&session.elapsed>=session.wait){
   session.phase='bite';session.hooked=0;return {type:'bite'};
 }
 if(session.phase==='bite'){
   session.hooked+=step;
   if(session.hooked>=session.hookWindow){
     session.phase='escaped';session.escapedReason='missed hook';return {type:'escaped',reason:session.escapedReason};
   }
 }
 if(session.phase!=='reeling')return null;
 session.reelRemaining=Math.max(0,session.reelRemaining-step);
 session.swimTime+=step;
 const difficulty=session.species.difficulty;
 const relaxed=session.relaxed===true;
 const wave=session.swimTime*(.68+difficulty*.105)*(session.species.swim||1)*(relaxed?.67:1);
 // Two overlapping swimming patterns avoid static one-direction target movement.
 session.fishX=bounded(Math.sin(wave+session.swimSeed)*.6+
   Math.sin(wave*2.13+session.swimSeed*.7)*(session.species.burst||.28),-.91,.91)*(relaxed?.72:1);
 session.rodX=bounded(Number.isFinite(Number(input.rodX))?Number(input.rodX):session.rodX,-1,1);
 const offset=Math.abs(session.rodX-session.fishX);
 const aligned=offset<(session.aimTolerance??.48);
 const pulling=input.reel===true;
 if(pulling){
   session.reelSeconds+=step;
   // Wrong angle pulls on the line and increases snap risk dramatically.
   session.tension=bounded(session.tension+(relaxed?17+difficulty*.4+offset*35:15+difficulty*1.35+offset*65)*step,0,110);
   if(aligned&&session.tension<94){
     session.progress=bounded(session.progress+
       (relaxed?27-difficulty*.4:24-difficulty*1.35)*(1-offset*(relaxed?.35:.62))*step,0,100);
     session.precision+=step;
   }else if(!aligned){
     session.progress=Math.max(0,session.progress-(relaxed?.4:2.3)*step);
   }
 }else{
   session.releaseSeconds+=step;
   session.tension=Math.max(4,session.tension-((relaxed?42:26)+(aligned?8:0))*step);
   session.progress=Math.max(0,session.progress-(relaxed?0:1.2)*step);
 }
 session.peakTension=Math.max(session.peakTension,session.tension);
 if(session.tension>=100){
   session.phase='escaped';session.escapedReason='line snapped';
   return {type:'escaped',reason:session.escapedReason};
 }
 if(session.progress>=100){
   session.phase='landed';return {type:'landed'};
 }
 if(session.reelRemaining<=0){
   session.phase='escaped';session.escapedReason='fish escaped';
   return {type:'escaped',reason:session.escapedReason};
 }
 return {type:'fighting',aligned,tension:session.tension,progress:session.progress};
}
export function pressFishing(session){
 if(!session)return {type:'inactive'};
 if(session.phase==='waiting')return {type:'early'};
 if(session.phase==='bite'){
   session.phase='reeling';session.tension=18;session.progress=0;
   return {type:'hooked'};
 }
 return {type:'in-progress'};
}
// Awards are triggered ONLY after the skill loop reaches the landing goal.
// Claim-once guard prevents repeated input from duplicating rare fish/rewards.
export function landFishingCatch(session,state,{random=Math.random}={}){
 if(!session||session.phase!=='landed')return {type:'inactive'};
 const species=session.species;
 const sizeKg=Math.round((.4+bounded(Number(random())||0,0,1)*3.1)*10)/10;
 const quality=session.peakTension<72&&session.precision>4?'clean':
   session.peakTension<93?'steady':'rough';
 const multiplier=quality==='clean'?1.15:quality==='rough'?.9:1;
 const fishing=ensureFishingState(state);
 if(fishing.catches.length>=120)return {type:'full-bag'};
 const value=Math.max(1,Math.round(species.value*.75*(.7+sizeKg/3.5)*
   (fishing.rod==='composite-rod'?1.2:1)*multiplier));
 const fish={id:species.id,name:species.name,value,sizeKg,spotId:session.spotId,quality};
 fishing.catches.push(fish);fishing.totalCaught+=1;fishing.xp+=species.xp;
 if(!fishing.discoveredSpecies.includes(species.id))fishing.discoveredSpecies.push(species.id);
 session.phase='claimed';
 return {type:'caught',fish,level:fishingLevel(fishing)};
}
export function sellFishingCatch(state){
 const fishing=ensureFishingState(state);
 const count=fishing.catches.length;
 const earnings=fishing.catches.reduce((sum,fish)=>sum+Math.max(0,Number(fish.value)||0),0);
 state.money=(Number(state.money)||0)+earnings;
 fishing.catches=[];
 return {count,earnings};
}
export function buyFishingBait(state,{quantity=8,cost=16,method='cash'}={}){
 const f=ensureFishingState(state);
 if(!debitPayment(state,cost,method))return false;f.bait=bounded(f.bait+quantity,0,999);return true;
}
