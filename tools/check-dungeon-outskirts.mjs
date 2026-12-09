import assert from 'node:assert/strict';
import {ORIGIN,SHAFT,ROADS,SITES,entrance,surfaceSafe,inShaft,roadDistance} from '../src/config/dungeonOutskirtsPlan.js';
import * as d from '../src/runtime/DungeonExpedition.js';
assert.deepEqual(ORIGIN,{x:10400,z:-5200});assert.equal(new Set(SITES.map(s=>s.id)).size,SITES.length);
for(const s of SITES){const q=entrance(s);assert(surfaceSafe(q.x,q.z),'unsafe door '+s.id);assert(!inShaft(s.x,s.z),'plot inside shaft '+s.id);for(const r of ROADS)assert(roadDistance(s.x,s.z,r)>Math.min(s.w,s.d)/2+r.width/2,'road encroaches '+s.id+' '+r.id);}
assert(!surfaceSafe(SHAFT.x,SHAFT.z));assert(!surfaceSafe(0,35,true));
const p=d.newProfile(),run=d.begin(p);assert.equal(run.floor,1);assert(!d.descend(p));assert(!d.attack(p,run.layout.enemies[0].id).ok);
for(const e of run.layout.enemies){run.pos={x:e.x,z:e.z};while(e.hp>0)assert(d.attack(p,e.id).ok);}
assert(d.solveRune(p,d.runeSequence(1)));assert(d.gather(p));assert(!d.gather(p));assert(d.treasure(p));assert(!d.treasure(p));assert(d.descend(p));assert.equal(p.deepest,2);assert(d.enemyFor(10,3).level>d.enemyFor(1,0).level);
assert(d.portal(p));assert.equal(p.scrolls,1);assert(d.craft(p,'bench').ok);assert(!d.craft(p,'bench').ok);assert(d.upgrade(p,p.equipped.weapon));assert(d.stats(p).attack>20);p.hp=20;assert(d.heal(p));assert(p.hp>20);assert(d.rest(p));assert.equal(p.hp,d.stats(p).maxHp);assert.equal(d.begin(p).floor,2);
const s=d.startCast(p);let catchResult;for(let i=0;i<600&&!s.done;i++)catchResult=d.fishTick(p,s,.05,s.target,s.tension<65);assert.equal(catchResult?.type,'caught');assert.equal(d.fishTick(p,s,.05,0,true),null);
const bad=d.startCast(p);for(let i=0;i<600&&!bad.done;i++)d.fishTick(p,bad,.05,1,true);assert(bad.done);assert.equal(p.fishCount,1);
const saved=JSON.parse(JSON.stringify(p));assert.deepEqual(saved,p);d.defeat(saved);assert.equal(saved.run,null);assert.equal(saved.items.length,p.items.length);
assert(d.floorWalkable(0,-30));assert(!d.floorWalkable(90,90));console.log('Dungeon surface + expedition checks passed');

const trader=d.newProfile();const cash=trader.money;assert(d.trade(trader,'potion'));assert.equal(trader.potions,4);assert.equal(trader.money,cash-18);assert(d.trade(trader,'ore',false));assert.equal(trader.materials.ore,1);d.begin(trader);assert(!d.trade(trader,'ore'));assert(d.portal(trader,true));assert(!d.sellGear(trader,'starter-sword'));trader.money=200;assert(d.buyHome(trader,'cabin-a'));assert(!d.buyHome(trader,'cabin-a'));
