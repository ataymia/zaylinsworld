import assert from 'node:assert/strict';
import {ensurePlayerCustom,ORIGINAL_HAIR_IDS,ORIGINAL_HEADWEAR,PLAYER_AVATAR_CATALOG,WARDROBE_PALETTES,applyPlayerAppearance} from '../src/config/playerAvatarCatalog.js';
import {retailStock,buyAndEquipRetail,RETAIL_GROUPS,RETAIL_SLOTS} from '../src/runtime/ClothingRetail.js';
import {HARBOR_BOARDABLE_BOATS,boardHarborBoat,dockHarborBoat,ensureBoatState,stepHarborBoat,requestHarborBoatRescue,boatObstructed} from '../src/runtime/HarborBoatLife.js';
const items=[...new Map(Object.keys(RETAIL_GROUPS).flatMap(retailStock).map(v=>[v.id,v])).values()];
assert(items.length>=389);assert(ORIGINAL_HAIR_IDS.length>=32);
// A count of selectable hairstyles is not evidence of visual quality.
// Keep unreleased IDs and saved intent without exposing broken geometry.
assert.equal(PLAYER_AVATAR_CATALOG.slots.hair.length,9);
assert.equal(ensurePlayerCustom({modularHair:'lineup'}).modularHair,'lineup');
assert.equal(PLAYER_AVATAR_CATALOG.slots.hat.length,3);
assert(ORIGINAL_HEADWEAR.length>=8);
for(const id of ORIGINAL_HAIR_IDS.filter(id=>id!=='lineup')){
 const c=ensurePlayerCustom({modularHair:id,retailUnlocks:['tshirt:retail-sage']});
 assert.equal(c.modularHair,'crew-cut');
 assert.equal(c.pendingHairReview,id);
 assert(c.retailUnlocks.includes('tshirt:retail-sage'));
 assert(!PLAYER_AVATAR_CATALOG.slots.hair.some(h=>h.id===id));
}
for(const h of ORIGINAL_HEADWEAR)for(const v of PLAYER_AVATAR_CATALOG.variants[h.id]){
 const c=ensurePlayerCustom({hat:h.id,hatTexture:v.id});
 assert.equal(c.hat,'none');
 assert.deepEqual(c.pendingHeadwearReview,{id:h.id,color:v.id});
 assert.deepEqual(ensurePlayerCustom(JSON.parse(JSON.stringify(c))).pendingHeadwearReview,{id:h.id,color:v.id});
}
for(const item of items){
 const [slot,texture]=RETAIL_SLOTS[item.group];
 const player={money:item.price,custom:ensurePlayerCustom({})};
 assert(buyAndEquipRetail(player,item.id).ok);
 assert.equal(player.money,0);
 const reload=ensurePlayerCustom(JSON.parse(JSON.stringify(player.custom)));
 assert.equal(reload[slot],item.group);assert.equal(reload[texture],item.variant);
 assert(buyAndEquipRetail({money:0,custom:reload},item.id).ok);
}
const garmentColors=slot=>new Set(PLAYER_AVATAR_CATALOG.slots[slot].flatMap(g=>PLAYER_AVATAR_CATALOG.variants[g.id].flatMap(v=>[v.swatch,v.accent].filter(Boolean))));
const topColors=garmentColors('top'),bottomColors=garmentColors('bottom');
for(const shoe of retailStock('shoes'))for(const color of [shoe.swatch,shoe.accent].filter(Boolean)){
 assert(topColors.has(color),'missing matching top for '+shoe.id+' '+color);
 assert(bottomColors.has(color),'missing matching bottom for '+shoe.id+' '+color);
}
assert.equal(retailStock('graphics').length,20);
for(const p of WARDROBE_PALETTES){
 assert(retailStock('shoes').some(v=>v.collection===p.id&&v.swatch===p.primary&&v.accent===p.accent));
 assert(retailStock('graphics').some(v=>v.collection===p.id&&v.print));
}
const starter=ensurePlayerCustom({});
assert.equal(starter.retailUnlocks.length,0,'new players start with no paid items');
for(const item of items){
 const [slot,texture]=RETAIL_SLOTS[item.group];
 const attempt=ensurePlayerCustom({[slot]:item.group,[texture]:item.variant});
 assert(attempt[slot]!==item.group||attempt[texture]!==item.variant,'locked SKU must not equip for free: '+item.id);
 const preset={...starter,[slot]:item.group,[texture]:item.variant,retailUnlocks:[item.id]};
 const target=ensurePlayerCustom({});
 applyPlayerAppearance(target,preset);
 assert.equal(target.retailUnlocks.length,0,'outfit presets cannot grant entitlement');
}
const state={money:100000,custom:ensurePlayerCustom({})};
for(const item of items){
 const before=state.money;
 assert.equal(buyAndEquipRetail(state,item.id).ok,true);
 assert.equal(before-state.money,item.price);
 assert.equal(buyAndEquipRetail(state,item.id).cost,0);
 assert.ok(state.custom.retailUnlocks.includes(item.id));
}
assert.equal(ensurePlayerCustom(JSON.parse(JSON.stringify(state.custom))).retailUnlocks.length,items.length);
assert.equal(buyAndEquipRetail({money:0,custom:ensurePlayerCustom({})},items[0].id).ok,false);
assert.equal(buyAndEquipRetail(state,'nonexistent').ok,false);
const harbor={day:1,money:5000};
assert.equal(HARBOR_BOARDABLE_BOATS.length,6);
for(const v of HARBOR_BOARDABLE_BOATS){
 assert.equal(boatObstructed(v,v.id),false);
 assert.equal(boardHarborBoat(harbor,{boatId:v.id,purchase:true}).ok,true);
 const b=ensureBoatState(harbor);assert.equal(b.boatId,v.id);
 const x=b.x,z=b.z;for(let i=0;i<100;i++)stepHarborBoat(b,{f:1,s:0},.05);
 assert.ok(Math.hypot(b.x-x,b.z-z)>10);
 assert.equal(requestHarborBoatRescue(harbor).ok,true);
 assert.equal(dockHarborBoat(harbor).ok,true);
}
const save=JSON.parse(JSON.stringify(harbor));assert.equal(boardHarborBoat(save,{boatId:HARBOR_BOARDABLE_BOATS[0].id}).ok,true);assert.equal(ensureBoatState(save).owned,true);
console.log('Retail ownership and Harbor fleet regression checks passed.');

await import('./check-wearable-rig.mjs');
