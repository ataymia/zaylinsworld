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
export function newProfile(){return {v:1,level:1,xp:0,hp:100,money:100,potions:3,scrolls:2,deepest:1,serial:2,materials:{ore:2,wood:3,herb:3,fish:0,crystal:2,fiber:2},items:[gear('starter-sword','weapon',1),gear('starter-armor','armor',1)],equipped:{weapon:'starter-sword',armor:'starter-armor'},fixtures:[],stash:[],run:null,fishBest:0,fishCount:0};}
export function gearStats(g){const l=int(g?.level,1,1000),r=int(g?.rank,0,5),q=g?.rarity==='rare'?1.35:g?.rarity==='uncommon'?1.15:1;return {attack:g?.kind==='weapon'?Math.round((9+l*4+r*5)*q):0,defense:g?.kind==='armor'?Math.round((2+l*2+r*3)*q):0,requiredLevel:l};}
export function stats(p){const w=p.items.find(g=>g.id===p.equipped.weapon),a=p.items.find(g=>g.id===p.equipped.armor);return {maxHp:100+(p.level-1)*14,attack:5+p.level*2+gearStats(w).attack,defense:p.level+gearStats(a).defense,level:p.level};}
export function xp(p,amount){p.xp+=int(amount);while(p.xp>=p.level*70&&p.level<100){p.xp-=p.level*70;p.level++;p.hp=stats(p).maxHp;}}
function gain(p,key,n=1){p.materials[key]=int(p.materials[key])+n;}
function addGear(p,kind,level,rarity='common'){if(p.items.length+p.stash.length>=120)return null;const g=gear('loot-'+(++p.serial),kind,level,rarity);p.items.push(g);return g;}
export function equip(p,id){const g=p.items.find(x=>x.id===id);if(!g||g.level>p.level)return false;p.equipped[g.kind]=id;return true;}
export function heal(p){if(p.potions<=0||p.hp>=stats(p).maxHp)return false;p.potions--;p.hp=Math.min(stats(p).maxHp,p.hp+35+p.level*5);return true;}
export function rest(p){if(p.run&&!p.run.onSurface)return false;p.hp=stats(p).maxHp;return true;}
export function craft(p,id){const r=RECIPES[id];if(p.run&&!p.run.onSurface)return {ok:false,reason:'Use the surface workshop'};if(!r||Object.entries(r.cost).some(([k,n])=>p.materials[k]<n))return {ok:false,reason:'Materials needed'};if(r.type==='fixture'&&p.fixtures.includes(id))return {ok:false,reason:'Already built'};if(['weapon','armor'].includes(r.type)&&p.items.length+p.stash.length>=120)return {ok:false,reason:'Inventory full'};for(const [k,n] of Object.entries(r.cost))p.materials[k]-=n;if(r.type==='potion')p.potions++;else if(r.type==='scroll')p.scrolls++;else if(r.type==='fixture')p.fixtures.push(id);else addGear(p,r.type,p.level,'uncommon');return {ok:true};}
export function upgrade(p,id){if(p.run&&!p.run.onSurface)return false;const g=p.items.find(x=>x.id===id);if(!g||g.rank>=5||g.level>p.level)return false;const cost=2+g.rank*2;if(p.materials.ore<cost||p.materials.crystal<1)return false;p.materials.ore-=cost;p.materials.crystal--;g.rank++;return true;}
export function salvage(p,id){if(p.run&&!p.run.onSurface)return false;const i=p.items.findIndex(g=>g.id===id);if(i<0||Object.values(p.equipped).includes(id))return false;const [g]=p.items.splice(i,1);gain(p,'ore',g.level+g.rank);gain(p,'fiber',1);return true;}
export function stashGear(p,id,withdraw=false){if(p.run&&!p.run.onSurface)return false;const from=withdraw?p.stash:p.items,to=withdraw?p.items:p.stash,i=from.findIndex(g=>g.id===id);if(i<0||(!withdraw&&Object.values(p.equipped).includes(id)))return false;to.push(from.splice(i,1)[0]);return true;}
// Seven connected authored rooms plus side pool and mine; floor-specific enemy roles.
export const ROOMS=[
 {id:'entry',x:0,z:0,w:38,d:30,kind:'portal'},
 {id:'hall',x:0,z:-55,w:38,d:42,kind:'fight'},
 {id:'pool',x:-56,z:-55,w:42,d:42,kind:'fish'},
 {id:'mine',x:56,z:-55,w:42,d:42,kind:'gather'},
 {id:'rune',x:0,z:-110,w:42,d:32,kind:'rune'},
 {id:'arena',x:0,z:-165,w:56,d:42,kind:'fight'},
 {id:'treasure',x:-65,z:-165,w:44,d:34,kind:'loot'},
 {id:'stairs',x:0,z:-220,w:40,d:30,kind:'stairs'},
];
export const LINKS=[['entry','hall'],['hall','pool'],['hall','mine'],['hall','rune'],['rune','arena'],['arena','treasure'],['arena','stairs']];
export function corridor(a,b){return {x:(a.x+b.x)/2,z:(a.z+b.z)/2,w:Math.abs(a.x-b.x)+10,d:Math.abs(a.z-b.z)+10};}
export function floorWalkable(x,z){return [...ROOMS,...LINKS.map(([a,b])=>corridor(ROOMS.find(r=>r.id===a),ROOMS.find(r=>r.id===b)))].some(r=>Math.abs(x-r.x)<r.w/2-1&&Math.abs(z-r.z)<r.d/2-1);}
export function enemyFor(floor,index){const family=Math.floor((floor-1)/4)%CREATURES.length,base=CREATURES[(family+index)%CREATURES.length],boss=floor%5===0&&index===3,level=floor+(boss?2:index%2);return {id:'f'+floor+'-e'+index,name:boss?'Gatekeeper '+base.name:base.name,role:base.role,level,hp:Math.round(base.hp+level*12+(boss?70:0)),attack:base.attack+level*2+(boss?5:0),armor:base.armor+Math.floor(level/2),speed:base.speed,boss,x:(index%2?9:-9),z:index<2?-55:-165,cd:0};}
export function makeFloor(floor){return {floor,family:FAMILIES[Math.floor((floor-1)/4)%FAMILIES.length],enemies:Array.from({length:4},(_,i)=>enemyFor(floor,i)),gathered:false,treasure:false,rune:false,fishAttempts:0};}
export function begin(p){if(p.run){p.run.onSurface=false;return p.run;}p.run={floor:1,onSurface:false,pos:{x:0,z:0},layout:makeFloor(1)};return p.run;}
export function portal(p,atEntry=false){if(!p.run||p.run.onSurface)return false;if(!atEntry){if(p.scrolls<1)return false;p.scrolls--;}p.run.onSurface=true;return true;}
export function descend(p){const r=p.run;if(!r||r.onSurface||r.layout.enemies.some(e=>e.hp>0)||!r.layout.rune)return false;r.floor++;p.deepest=Math.max(p.deepest,r.floor);r.pos={x:0,z:0};r.layout=makeFloor(r.floor);xp(p,30);return true;}
export function defeat(p){p.run=null;p.hp=stats(p).maxHp;p.money=Math.max(0,p.money-10);}
export function attack(p,id){const r=p.run,e=r?.layout.enemies.find(e=>e.id===id);if(!r||r.onSurface||!e||e.hp<=0||Math.hypot(e.x-r.pos.x,e.z-r.pos.z)>5.5)return {ok:false};const damage=Math.max(1,stats(p).attack-e.armor);e.hp=Math.max(0,e.hp-damage);if(e.hp===0){xp(p,20+e.level*8);p.money+=5+e.level*3;gain(p,'ore',1);gain(p,e.role==='hex'?'crystal':'fiber',1);if(e.boss)addGear(p,'weapon',e.level,'rare');}return {ok:true,damage,killed:e.hp===0};}
export function enemyTick(p,dt,blocking=false){const r=p.run;if(!r||r.onSurface||!Number.isFinite(dt)||dt<=0)return;dt=Math.min(dt,.1);for(const e of r.layout.enemies){if(e.hp<=0)continue;const dx=r.pos.x-e.x,dz=r.pos.z-e.z,dist=Math.hypot(dx,dz);e.cd=Math.max(0,e.cd-dt);if(dist<26&&dist>3){const x=e.x+dx/dist*e.speed*dt,z=e.z+dz/dist*e.speed*dt;if(floorWalkable(x,z)){e.x=x;e.z=z;}}if(dist<=3.2&&e.cd===0){e.cd=1.5;p.hp=Math.max(0,p.hp-Math.max(1,Math.round((e.attack-stats(p).defense)*(blocking?.35:1))));if(p.hp===0){defeat(p);return 'defeat';}}}}
export function gather(p){const r=p.run;if(!r||r.onSurface||r.layout.gathered)return false;r.layout.gathered=true;gain(p,'ore',3+r.floor);gain(p,'crystal',2);gain(p,'herb',3);gain(p,'wood',3);gain(p,'fiber',2);return true;}
export function runeSequence(floor){return [floor%4,(floor+2)%4,(floor+1)%4,(floor+3)%4];}
export function solveRune(p,seq){const r=p.run;if(!r||r.onSurface||r.layout.rune||seq.join(',')!==runeSequence(r.floor).join(','))return false;r.layout.rune=true;xp(p,20);return true;}
export function treasure(p){const r=p.run;if(!r||r.onSurface||r.layout.treasure||r.layout.enemies.slice(2).some(e=>e.hp>0))return false;r.layout.treasure=true;addGear(p,r.floor%2?'armor':'weapon',r.floor,r.floor%3===0?'rare':'uncommon');gain(p,'crystal',2);p.money+=20+r.floor*5;return true;}
// Independent aim, tension and progress. Loot is deterministic per landed cast and floor.
export function startCast(p){const r=p.run;if(!r||r.onSurface||r.layout.fishAttempts>=4)return null;r.layout.fishAttempts++;return {time:0,target:0,tension:15,progress:0,done:false,floor:r.floor,cast:r.layout.fishAttempts};}
export function fishTick(p,s,dt,aim,reel){if(!s||s.done||!p.run||p.run.onSurface||p.run.floor!==s.floor)return null;if(!Number.isFinite(dt)||dt<=0)return null;dt=Math.min(dt,.1);s.time+=dt;s.target=Math.sin(s.time*(1.1+s.floor*.08)+s.cast)*.72+Math.sin(s.time*2.6)*.19;const off=Math.abs(aim-s.target);s.tension=Math.max(0,s.tension+(reel?(19+off*60):-33)*dt);if(reel&&off<.38&&s.tension<94)s.progress+=dt*25*(1-off);else if(reel)s.progress=Math.max(0,s.progress-dt*3);if(s.tension>=100||s.time>28){s.done=true;return {type:'escaped'};}if(s.progress>=100){s.done=true;p.fishCount++;p.fishBest=Math.max(p.fishBest,s.floor);const roll=(s.floor+s.cast)%4;if(roll===0){const g=addGear(p,'weapon',s.floor,'rare');if(g)return {type:'caught',loot:g.name};}if(roll===1){gain(p,'crystal',3);return {type:'caught',loot:'Rune crystal cache'};}if(roll===2){gain(p,'ore',4);return {type:'caught',loot:'Sunken ore chest'};}gain(p,'fish',2);gain(p,'herb',2);return {type:'caught',loot:'Cavern fish and herbs'};}return null;}

export const MARKET={ore:8,wood:5,herb:7,fish:9,crystal:20,fiber:5,potion:18,scroll:28};
const atSurface=p=>!p.run||p.run.onSurface;
export function trade(p,id,buy=true){if(!atSurface(p)||!Object.hasOwn(MARKET,id))return false;const price=MARKET[id],cost=buy?price:Math.max(1,Math.floor(price*.6)),field=id==='potion'?'potions':id==='scroll'?'scrolls':null,count=field?p[field]:p.materials[id];if((buy&&p.money<cost)||(!buy&&count<1))return false;p.money+=buy?-cost:cost;if(field)p[field]+=buy?1:-1;else p.materials[id]+=buy?1:-1;return true;}
export function sellGear(p,id){if(!atSurface(p)||Object.values(p.equipped).includes(id))return false;const i=p.items.findIndex(g=>g.id===id);if(i<0)return false;const g=p.items.splice(i,1)[0];p.money+=12+g.level*8+g.rank*10+(g.rarity==='rare'?30:0);return true;}
export function buyHome(p,id){const prices={'cabin-a':100,'cabin-b':180};if(!atSurface(p)||!Object.hasOwn(prices,id)||p.money<prices[id]||(p.homes||[]).includes(id))return false;p.money-=prices[id];(p.homes??=[]).push(id);return true;}
