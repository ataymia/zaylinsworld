import {PLAYER_AVATAR_CATALOG,ensurePlayerCustom} from '../config/playerAvatarCatalog.js';
export const RETAIL_GROUPS=Object.freeze({tops:['tshirt','hoodie'],bottoms:['jeans','cargo-shorts'],shoes:['basketball','flipflops','dress-shoes'],formal:['suit-jacket','tailored-slacks','dress-shoes']});
export const RETAIL_SLOTS=Object.freeze({tshirt:['modularTop','topTexture'],hoodie:['modularTop','topTexture'],jeans:['modularBottom','bottomTexture'],'cargo-shorts':['modularBottom','bottomTexture'],basketball:['modularShoes','shoesTexture'],flipflops:['modularShoes','shoesTexture'],'suit-jacket':['modularTop','topTexture'],'tailored-slacks':['modularBottom','bottomTexture'],'dress-shoes':['modularShoes','shoesTexture']});
export function retailStock(category){
 return (RETAIL_GROUPS[category]||[]).flatMap(group=>PLAYER_AVATAR_CATALOG.variants[group].filter(v=>v.retail).map(v=>({...v,id:group+':'+v.id,variant:v.id,group})));
}
export function buyAndEquipRetail(state,id){
 const item=Object.keys(RETAIL_GROUPS).flatMap(retailStock).find(v=>v.id===id);
 if(!item||!state?.custom)return {ok:false,reason:'invalid-item'};
 const custom=ensurePlayerCustom(state.custom),already=custom.retailUnlocks.includes(id),cost=already?0:item.price;
 if(!Number.isFinite(state.money)||state.money<cost)return {ok:false,reason:'funds'};
 state.money-=cost;
 if(!already)custom.retailUnlocks.push(id);
 const [slot,texture]=RETAIL_SLOTS[item.group];
 custom[slot]=item.group;custom[texture]=item.variant;
 return {ok:true,cost,item};
}
