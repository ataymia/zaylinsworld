import {loseCarriedCash,debitPayment} from './WorldBank.js';
import * as C from './DungeonContent.js';
// Pure deterministic expedition simulation; no UI, clocks or browser globals.
// Persistent inventory is separate from the current run. Claim guards are explicit.
export const FAMILIES=['Old Stone Halls','Root Caverns','Forgotten Library','Crystal Depths','Forge Chasm','Royal Vault'];
export const CREATURES=[
 {name:'Moss Rat',hp:32,attack:5,armor:0,speed:4,role:'skitterer'},
 {name:'Bone Sentry',hp:48,attack:8,armor:2,speed:2.7,role:'skeleton'},
 {name:'Root Beast',hp:66,attack:10,armor:3,speed:2.5,role:'beast'},
 {name:'Rune Doll',hp:42,attack:11,armor:1,speed:3.3,role:'hex'},
 {name:'Crystal Guardian',hp:85,attack:13,armor:5,speed:2,role:'tank'},
 {name:'Ember Wisp',hp:45,attack:14,armor:1,speed:4,role:'spirit'},
];
export const RECIPES={
 potion:{cost:{herb:2,fish:1},label:'Healing potion',type:'potion'},
 portal:{cost:{crystal:2,wood:1},label:'Return scroll',type:'scroll'},
 sword:{cost:{ore:4,wood:2},label:'Ironroot sword',type:'weapon'},
 armor:{cost:{ore:3,fiber:3},label:'Trail armor',type:'armor'},
 bench:{cost:{wood:5,ore:2},label:'Workshop bench',type:'fixture'},
 rack:{cost:{wood:4,fiber:2},label:'Relic display',type:'fixture'},
 storage:{cost:{wood:4,ore:1},label:'Storage chest',type:'fixture'},
};
export const MATERIALS=['ore','wood','herb','fish','crystal','fiber'];
const int=(x,lo=0,hi=1000000)=>Number.isFinite(x)?Math.min(hi,Math.max(lo,Math.floor(x))):lo;
const gear=(id,kind,level,rarity='common',rank=0)=>({id,kind,level,rarity,rank,name:kind==='weapon'?(rarity==='rare'?'Tideforged Blade':'Ironroot Sword'):(rarity==='rare'?'Runeguard Armor':'Trail Armor')});
export function newProfile(){return C.ensure({v:1,level:1,xp:0,hp:100,money:100,potions:3,scrolls:2,deepest:1,serial:2,materials:{ore:2,wood:3,herb:3,fish:0,crystal:2,fiber:2},items:[gear('starter-sword','weapon',1),gear('starter-armor','armor',1)],equipped:{weapon:'starter-sword',armor:'starter-armor'},fixtures:[],stash:[],run:null,fishBest:0,fishCount:0});}
export function gearStats(g){const l=int(g?.level,1,1000),r=int(g?.rank,0,5),q=g?.rarity==='rare'?1.35:g?.rarity==='uncommon'?1.15:1;return {attack:g?.kind==='weapon'?Math.round((9+l*4+r*5)*q):0,defense:g?.kind==='armor'?Math.round((2+l*2+r*3)*q):0,requiredLevel:l};}
export function stats(p){const w=p.items.find(g=>g.id===p.equipped.weapon),a=p.items.find(g=>g.id===p.equipped.armor);return {maxHp:100+(p.level-1)*14,attack:5+p.level*2+gearStats(w).attack,defense:p.level+gearStats(a).defense,level:p.level};}
export function xp(p,amount){p.xp+=int(amount);while(p.xp>=p.level*70&&p.level<100){p.xp-=p.level*70;p.level++;p.hp=stats(p).maxHp;}}
function gain(p,key,n=1){p.materials[key]=int(p.materials[key])+n;}
export function addGear(p,kind,level,rarity='common'){if(p.items.length+p.stash.length>=120)return null;const g=gear('loot-'+(++p.serial),kind,level,rarity);p.items.push(g);return g;}
export function equip(p,id){const g=p.items.find(x=>x.id===id);if(!g||g.level>p.level)return false;p.equipped[g.kind]=id;return true;}
export function heal(p){if(p.potions<=0||p.hp>=stats(p).maxHp)return false;p.potions--;p.hp=Math.min(stats(p).maxHp,p.hp+35+p.level*5);return true;}
export function rest(p){if(p.run&&!p.run.onSurface)return false;p.hp=stats(p).maxHp;return true;}
export function craft(p,id){C.ensure(p);if(C.RECIPES[id])return craftExtra(p,id);const r=RECIPES[id];if(p.run&&!p.run.onSurface)return {ok:false,reason:'Use the surface workshop'};if(!r||Object.entries(r.cost).some(([k,n])=>p.materials[k]<n))return {ok:false,reason:'Materials needed'};if(r.type==='fixture'&&p.fixtures.includes(id))return {ok:false,reason:'Already built'};if(['weapon','armor'].includes(r.type)&&p.items.length+p.stash.length>=120)return {ok:false,reason:'Inventory full'};for(const [k,n] of Object.entries(r.cost))p.materials[k]-=n;if(r.type==='potion')p.potions++;else if(r.type==='scroll')p.scrolls++;else if(r.type==='fixture'){p.fixtures.push(id);C.event(p,'fixtures');}else addGear(p,r.type,p.level,'uncommon');C.event(p,'crafts');return {ok:true};}
export function upgrade(p,id){if(p.run&&!p.run.onSurface)return false;const g=p.items.find(x=>x.id===id);if(!g||g.rank>=5||g.level>p.level)return false;const cost=2+g.rank*2;if(p.materials.ore<cost||p.materials.crystal<1)return false;p.materials.ore-=cost;p.materials.crystal--;g.rank++;C.event(p,'upgrades');return true;}
export function salvage(p,id){if(p.run&&!p.run.onSurface)return false;const i=p.items.findIndex(g=>g.id===id);if(i<0||Object.values(p.equipped).includes(id))return false;const [g]=p.items.splice(i,1);gain(p,'ore',g.level+g.rank);gain(p,'fiber',1);return true;}
export function stashGear(p,id,withdraw=false){if(p.run&&!p.run.onSurface)return false;const from=withdraw?p.stash:p.items,to=withdraw?p.items:p.stash,i=from.findIndex(g=>g.id===id);if(i<0||(!withdraw&&Object.values(p.equipped).includes(id)))return false;to.push(from.splice(i,1)[0]);if(!withdraw)C.event(p,'stashes');return true;}
// Seven connected authored rooms plus side pool and mine; floor-specific enemy roles.
export const ROOMS=[
 {id:'entry',x:0,z:0,w:38,d:30,kind:'portal'},
 {id:'hall',x:0,z:-55,w:38,d:42,kind:'fight'},
 {id:'pool',x:-56,z:-55,w:42,d:42,kind:'fish'},
 {id:'mine',x:56,z:-55,w:42,d:42,kind:'gather'},
 {id:'rune',x:0,z:-110,w:42,d:32,kind:'rune'},
 {id:'arena',x:0,z:-165,w:56,d:42,kind:'fight'},
 {id:'treasure',x:-65,z:-165,w:44,d:34,kind:'loot'},
 {id:'rescue',x:56,z:-165,w:32,d:32,kind:'rescue'},
 {id:'lore',x:56,z:-110,w:32,d:32,kind:'lore'},
 {id:'stairs',x:0,z:-220,w:40,d:30,kind:'stairs'},
];
export const LINKS=[['entry','hall'],['hall','pool'],['hall','mine'],['hall','rune'],['rune','arena'],['arena','treasure'],['arena','rescue'],['rune','lore'],['arena','stairs']];
export function corridor(a,b){return {x:(a.x+b.x)/2,z:(a.z+b.z)/2,w:Math.abs(a.x-b.x)+10,d:Math.abs(a.z-b.z)+10};}
// Six authored connected floor plans. Integer grid nodes, orthogonal links, no random corridors.
const variant=(positions,links)=>({positions,links});
export const FLOOR_VARIANTS=[
 null,
 variant({entry:[0,0],hall:[0,-64],pool:[-64,-64],mine:[64,-64],rune:[0,-128],arena:[64,-128],treasure:[128,-128],rescue:[0,-192],lore:[-64,-128],stairs:[64,-192]},[['entry','hall'],['hall','pool'],['hall','mine'],['hall','rune'],['rune','arena'],['arena','treasure'],['rune','rescue'],['rune','lore'],['arena','stairs']]),
 variant({entry:[0,0],hall:[0,-64],pool:[0,-128],mine:[-64,-64],rune:[64,-64],arena:[128,-64],treasure:[128,-128],rescue:[64,0],lore:[64,-128],stairs:[192,-64]},[['entry','hall'],['hall','pool'],['hall','mine'],['hall','rune'],['rune','arena'],['arena','treasure'],['rune','rescue'],['rune','lore'],['arena','stairs']]),
 variant({entry:[0,0],hall:[0,-64],pool:[64,-64],mine:[-64,-64],rune:[0,-128],arena:[-64,-128],treasure:[-128,-128],rescue:[0,-192],lore:[64,-128],stairs:[-64,-192]},[['entry','hall'],['hall','pool'],['hall','mine'],['hall','rune'],['rune','arena'],['arena','treasure'],['rune','rescue'],['rune','lore'],['arena','stairs']]),
 variant({entry:[0,0],hall:[0,-64],pool:[64,-64],mine:[-64,-64],rune:[-64,-128],arena:[-64,-192],treasure:[-128,-192],rescue:[0,-128],lore:[-128,-128],stairs:[-64,-256]},[['entry','hall'],['hall','pool'],['hall','mine'],['mine','rune'],['rune','arena'],['arena','treasure'],['rune','rescue'],['rune','lore'],['arena','stairs']]),
 variant({entry:[0,0],hall:[0,-64],pool:[-64,-64],mine:[64,-64],rune:[0,-128],arena:[0,-192],treasure:[-64,-192],rescue:[64,-192],lore:[-64,-128],stairs:[0,-256]},[['entry','hall'],['hall','pool'],['hall','mine'],['hall','rune'],['rune','arena'],['arena','treasure'],['arena','rescue'],['rune','lore'],['arena','stairs']])
];
const planCache=new Map();
export function floorPlan(floor=1,legacy=false){const family=legacy?0:Math.floor((floor-1)/4)%6,key=family;if(planCache.has(key))return planCache.get(key);const v=FLOOR_VARIANTS[family],rooms=v?ROOMS.map(r=>({...r,x:v.positions[r.id][0],z:v.positions[r.id][1]})):ROOMS,links=v?v.links:LINKS,parts=[...rooms,...links.map(([a,b])=>corridor(rooms.find(r=>r.id===a),rooms.find(r=>r.id===b)))];const a=rooms.find(r=>r.id==='arena'),s=rooms.find(r=>r.id==='stairs'),trap={x:(a.x+s.x)/2,z:(a.z+s.z)/2,horizontal:a.z===s.z};const out={rooms,links,parts,trap};planCache.set(key,out);return out;}
export const runPlan=r=>floorPlan(r.floor,r.layout?.planVersion!==2);
export function floorWalkable(x,z,floor=1,legacy=false){return floorPlan(floor,legacy).parts.some(r=>Math.abs(x-r.x)<r.w/2-1&&Math.abs(z-r.z)<r.d/2-1);}
export const runWalkable=(r,x,z)=>floorWalkable(x,z,r.floor,r.layout?.planVersion!==2);
export function trapState(r){const t=runPlan(r).trap;return {...t,enabled:r.floor>=3,active:(r.layout.trapClock||0)%4>=2.5};}
export function trapTick(p,dt){const r=p.run;if(!r||r.onSurface||r.floor<3)return false;r.layout.trapClock=(r.layout.trapClock||0)+dt;r.layout.trapCd=Math.max(0,(r.layout.trapCd||0)-dt);const t=trapState(r);if(t.active&&r.layout.trapCd===0&&Math.abs(r.pos.x-t.x)<(t.horizontal?3:4)&&Math.abs(r.pos.z-t.z)<(t.horizontal?4:3)){r.layout.trapCd=1;p.hp=Math.max(0,p.hp-(6+r.floor*2));if(!p.hp){defeat(p);return 'defeat';}return 'hit';}return false;}
export function checkpointFloors(p){return [1,5,9,13,17,21,25,29].filter(x=>x<=p.deepest);}
export function endExpedition(p){if(!p.run?.onSurface)return false;p.run=null;return true;}
export function enemyFor(floor,index){const room=floorPlan(floor).rooms.find(r=>r.id===(index<2?'hall':'arena')),family=Math.floor((floor-1)/4)%CREATURES.length,base=CREATURES[(family+index)%CREATURES.length],boss=floor%5===0&&index===3,level=floor+(boss?2:index%2);return {id:'f'+floor+'-e'+index,name:boss?'Gatekeeper '+base.name:base.name,role:base.role,level,hp:Math.round(base.hp+level*12+(boss?70:0)),attack:base.attack+level*2+(boss?5:0),armor:base.armor+Math.floor(level/2),speed:base.speed,boss,x:room.x+(index%2?9:-9),z:room.z,cd:0};}
export function makeFloor(floor){return {floor,planVersion:2,family:FAMILIES[Math.floor((floor-1)/4)%FAMILIES.length],enemies:Array.from({length:4},(_,i)=>enemyFor(floor,i)),gathered:false,treasure:false,rune:false,fishAttempts:0};}
export function begin(p,start=1){if(p.run){p.run.onSurface=false;return p.run;}const f=checkpointFloors(p).includes(start)?start:1;p.run={floor:f,onSurface:false,pos:{x:0,z:0},layout:makeFloor(f)};return p.run;}
export function portal(p,atEntry=false){if(!p.run||p.run.onSurface)return false;if(!atEntry){if(p.scrolls<1)return false;p.scrolls--;}p.run.onSurface=true;return true;}
export function descend(p){const r=p.run;if(!r||r.onSurface||r.layout.enemies.some(e=>e.hp>0)||!r.layout.rune)return false;r.floor++;p.deepest=Math.max(p.deepest,r.floor);r.pos={x:0,z:0};r.layout=makeFloor(r.floor);xp(p,30);return true;}
export function defeat(p){p.run=null;p.hp=stats(p).maxHp;loseCarriedCash(p,'defeat');}
export function attack(p,id){const r=p.run,e=r?.layout.enemies.find(e=>e.id===id);if(!r||r.onSurface||weaponStyle(p)==='ranged'||!e||e.hp<=0||Math.hypot(e.x-r.pos.x,e.z-r.pos.z)>5.5)return {ok:false};const damage=Math.max(1,stats(p).attack-e.armor)+C.petAttack(p);e.hp=Math.max(0,e.hp-damage);if(e.hp===0){C.event(p,'kills');xp(p,20+e.level*8);p.money+=5+e.level*3;gain(p,'ore',1);gain(p,e.role==='hex'?'crystal':'fiber',1);if(e.boss)addGear(p,'weapon',e.level,'rare');}return {ok:true,damage,killed:e.hp===0};}
export function enemyTick(p,dt,blocking=false){const r=p.run;if(!r||r.onSurface||!Number.isFinite(dt)||dt<=0)return;dt=Math.min(dt,.1);for(const e of r.layout.enemies){if(e.hp<=0)continue;const dx=r.pos.x-e.x,dz=r.pos.z-e.z,dist=Math.hypot(dx,dz);e.cd=Math.max(0,e.cd-dt);if(dist<26&&dist>3){const x=e.x+dx/dist*e.speed*dt,z=e.z+dz/dist*e.speed*dt;if(runWalkable(r,x,z)){e.x=x;e.z=z;}else if(runWalkable(r,x,e.z))e.x=x;else if(runWalkable(r,e.x,z))e.z=z;}if(dist<=3.2&&e.cd===0){e.cd=1.5;p.hp=Math.max(0,p.hp-Math.max(1,Math.round((e.attack-stats(p).defense)*(blocking?.35:1))));if(p.hp===0){defeat(p);return 'defeat';}}}}
export function gather(p){const r=p.run;if(!r||r.onSurface||r.layout.gathered)return false;r.layout.gathered=true;gain(p,'ore',3+r.floor);gain(p,'crystal',2);gain(p,'herb',3);gain(p,'wood',3);gain(p,'fiber',2);for(const [id,v] of Object.entries(C.INGREDIENTS))if(r.floor>=v.floor)gain(p,id,2);C.event(p,'gathers');return true;}
export function runeSequence(floor){return [floor%4,(floor+2)%4,(floor+1)%4,(floor+3)%4];}
export function solveRune(p,seq){const r=p.run;if(!r||r.onSurface||r.layout.rune||seq.join(',')!==runeSequence(r.floor).join(','))return false;r.layout.rune=true;C.event(p,'runes');xp(p,20);return true;}
export function treasure(p){const r=p.run;if(!r||r.onSurface||r.layout.treasure||r.layout.enemies.slice(2).some(e=>e.hp>0))return false;r.layout.treasure=true;C.event(p,'treasures');if(r.floor>=9)C.event(p,'evidence');addGear(p,r.floor%2?'armor':'weapon',r.floor,r.floor%3===0?'rare':'uncommon');gain(p,'crystal',2);p.money+=20+r.floor*5;return true;}
// Independent aim, tension and progress. Loot is deterministic per landed cast and floor.
export function startCast(p){const r=p.run;if(!r||r.onSurface||r.layout.fishAttempts>=4)return null;r.layout.fishAttempts++;return {time:0,target:0,tension:15,progress:0,done:false,floor:r.floor,cast:r.layout.fishAttempts};}
export function fishTick(p,s,dt,aim,reel){if(!s||s.done||!p.run||p.run.onSurface||p.run.floor!==s.floor)return null;if(!Number.isFinite(dt)||dt<=0)return null;dt=Math.min(dt,.1);s.time+=dt;s.target=Math.sin(s.time*(1.1+s.floor*.08)+s.cast)*.72+Math.sin(s.time*2.6)*.19;const off=Math.abs(aim-s.target);s.tension=Math.max(0,s.tension+(reel?(19+off*60):-33)*dt);if(reel&&off<.38&&s.tension<94)s.progress+=dt*25*(1-off);else if(reel)s.progress=Math.max(0,s.progress-dt*3);if(s.tension>=100||s.time>28){s.done=true;return {type:'escaped'};}if(s.progress>=100){s.done=true;p.fishCount++;p.fishBest=Math.max(p.fishBest,s.floor);const fish=C.catchFish(p,s.floor,s.cast);gain(p,'fish',1);const roll=(s.floor+s.cast)%4;if(roll===0){const g=addGear(p,'weapon',s.floor,'rare');if(g)return {type:'caught',loot:fish.name+' + '+g.name};}if(roll===1){gain(p,'crystal',3);return {type:'caught',loot:fish.name+' + rune crystal cache'};}if(roll===2){gain(p,'ore',4);return {type:'caught',loot:fish.name+' + sunken ore chest'};}gain(p,'fish',2);gain(p,'herb',2);return {type:'caught',loot:fish.name+' + herbs'};}return null;}

export const MARKET={ore:8,wood:5,herb:7,fish:9,crystal:20,fiber:5,potion:18,scroll:28};
const atSurface=p=>!p.run||p.run.onSurface;
export function trade(p,id,buy=true,method='cash'){if(!atSurface(p)||!Object.hasOwn(MARKET,id))return false;const price=MARKET[id],cost=buy?price:Math.max(1,Math.floor(price*.6)),field=id==='potion'?'potions':id==='scroll'?'scrolls':null,count=field?p[field]:p.materials[id];if(buy){if(!debitPayment(p,cost,method))return false;}else{if(count<1)return false;p.money+=cost;}if(field)p[field]+=buy?1:-1;else p.materials[id]+=buy?1:-1;C.event(p,'trades');return true;}
export function sellGear(p,id){if(!atSurface(p)||Object.values(p.equipped).includes(id))return false;const i=p.items.findIndex(g=>g.id===id);if(i<0)return false;const g=p.items.splice(i,1)[0];p.money+=12+g.level*8+g.rank*10+(g.rarity==='rare'?30:0);return true;}
export function buyHome(p,id,method='cash'){const prices={'cabin-a':100,'cabin-b':180};if(!atSurface(p)||!Object.hasOwn(prices,id)||(p.homes||[]).includes(id))return false;if(!debitPayment(p,prices[id],method))return false;(p.homes??=[]).push(id);C.event(p,'homes');return true;}

export function craftExtra(p,id){C.ensure(p);const r=C.RECIPES[id];if(!r||!C.recipeUnlocked(p,r))return {ok:false,reason:'Recipe locked'};if(!C.onSurface(p)&&!r.field)return {ok:false,reason:'Surface workshop required'};if(Object.entries(r.cost).some(([k,n])=>(p.materials[k]||0)<n))return {ok:false,reason:'Missing ingredients'};if(['ranged','axe','blade'].includes(r.type)&&p.items.length+p.stash.length>=120)return {ok:false,reason:'Inventory full'};for(const [k,n] of Object.entries(r.cost))p.materials[k]-=n;switch(r.type){case 'potion':p.potions++;break;case 'greater':p.greater++;break;case 'ammo':p.ammo+=12;break;case 'transform':p.elixirs[r.form]=(p.elixirs[r.form]||0)+1;break;default:{const g=addGear(p,'weapon',p.level,'uncommon');g.style=r.type;g.name=r.label;if(r.type==='ranged')p.ammo+=6;}}C.event(p,'crafts');return {ok:true};}
export function greaterHeal(p){C.ensure(p);if(!p.greater||p.hp>=stats(p).maxHp)return false;p.greater--;p.hp=Math.min(stats(p).maxHp,p.hp+85+p.level*8);return true;}
export function weaponStyle(p){return p.items.find(x=>x.id===p.equipped.weapon)?.style||'blade';}
export function rangedAttack(p,id){C.ensure(p);const r=p.run,e=r?.layout.enemies.find(x=>x.id===id);if(!r||r.onSurface||weaponStyle(p)!=='ranged'||!e||e.hp<=0||!p.ammo)return {ok:false};const dx=e.x-r.pos.x,dz=e.z-r.pos.z,dist=Math.hypot(dx,dz);if(dist>32)return {ok:false};for(let t=2;t<dist;t+=2)if(!runWalkable(r,r.pos.x+dx*t/dist,r.pos.z+dz*t/dist))return {ok:false};p.ammo--;const damage=Math.max(1,Math.round(stats(p).attack*1.15)-e.armor)+C.petAttack(p);e.hp=Math.max(0,e.hp-damage);if(!e.hp){C.event(p,'kills');xp(p,20+e.level*8);p.money+=5+e.level*3;gain(p,'ore',1);gain(p,'fiber',1);if(e.boss)addGear(p,'weapon',e.level,'rare');}return {ok:true,damage,killed:!e.hp};}
export function rescueStart(p){const r=p.run;if(!r||r.onSurface||r.layout.rescueDone||r.layout.rescue)return false;const room=runPlan(r).rooms.find(x=>x.id==='rescue');r.layout.rescue={x:room.x,z:room.z,trail:[]};return true;}
export function rescueTick(p,dt){const r=p.run,a=r?.layout.rescue;if(!a||r.onSurface)return false;const dx=r.pos.x-a.x,dz=r.pos.z-a.z,l=Math.hypot(dx,dz);if(l>2&&l<28){const x=a.x+dx/l*8*dt,z=a.z+dz/l*8*dt;if(runWalkable(r,x,z)){a.x=x;a.z=z;}else if(runWalkable(r,x,a.z))a.x=x;else if(runWalkable(r,a.x,z))a.z=z;}if(Math.hypot(a.x,a.z)<8&&Math.hypot(r.pos.x,r.pos.z)<10){r.layout.rescue=null;r.layout.rescueDone=true;C.event(p,'rescues');return true;}return false;}
