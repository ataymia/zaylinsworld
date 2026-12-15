import {debitPayment} from './WorldBank.js';
import {PLAYER_AVATAR_CATALOG,ensurePlayerCustom} from '../config/playerAvatarCatalog.js';
export const RETAIL_GROUPS=Object.freeze({
 tops:['tshirt','graphic-tee','hoodie','polo','oxford-shirt','fleece-jacket','puffer-jacket','track-jacket','denim-jacket','bomber-jacket','crew-sweater'],
 bottoms:['jeans','cargo-shorts','chinos','track-pants','cargo-pants','wide-leg'],
 shoes:['basketball','flipflops','dress-shoes','work-boots','trail-boots','runner-shoes','court-low','court-high','air-retro','air-bubble','air-knit','skate-slipon','penny-loafer','oxford-shoes','chelsea-boots','ballet-flats','platform-sneakers'],
 formal:['suit-jacket','tailored-slacks','dress-shoes','oxford-shirt','chinos','penny-loafer','oxford-shoes','ballet-flats','wide-leg'],
 outdoor:['fleece-jacket','puffer-jacket','chinos','work-boots','trail-boots','cargo-pants','chelsea-boots'],
 athletic:['track-jacket','track-pants','runner-shoes','basketball','court-low','court-high','air-retro','air-bubble','air-knit','platform-sneakers'],
 graphics:['graphic-tee'],
 sneakers:['basketball','runner-shoes','court-low','court-high','air-retro','air-bubble','air-knit','skate-slipon','platform-sneakers'],
});
export const RETAIL_SLOTS=Object.freeze(Object.fromEntries(
 [['top','modularTop','topTexture'],['bottom','modularBottom','bottomTexture'],['shoes','modularShoes','shoesTexture']]
 .flatMap(([category,slot,texture])=>PLAYER_AVATAR_CATALOG.slots[category].map(entry=>[entry.id,[slot,texture]]))
));
export function retailStock(category,town=null){
 return (RETAIL_GROUPS[category]||[]).flatMap(group=>(PLAYER_AVATAR_CATALOG.variants[group]||[]).filter(v=>v.retail&&(!v.town||v.town===town)).map(v=>({...v,id:group+':'+v.id,variant:v.id,group})));
}
export function buyAndEquipRetail(state,id,town=null,method='cash'){
 const item=Object.keys(RETAIL_GROUPS).flatMap(category=>retailStock(category,town)).find(v=>v.id===id&&Number.isSafeInteger(v.price)&&v.price>0);
 if(!item||!state?.custom)return {ok:false,reason:'invalid-item'};
 const custom=ensurePlayerCustom(state.custom),already=custom.retailUnlocks.includes(id),cost=already?0:item.price;
 if(cost>0&&!debitPayment(state,cost,method))return {ok:false,reason:'funds'};
 if(!already)custom.retailUnlocks.push(id);
 const [slot,texture]=RETAIL_SLOTS[item.group];
 custom[slot]=item.group;custom[texture]=item.variant;
 return {ok:true,cost,item};
}
