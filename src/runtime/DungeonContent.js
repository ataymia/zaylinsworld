// Original Dungeon Outskirts progression; data and save-safe state helpers.
export const FISH=[
 ['lantern-minnow','Lantern Minnow',1,'common',20,5,6,'Amber fish from the old watch pools.'],
 ['stonefin','Stonefin Carp',1,'common',35,7,12,'Filling meal with armored scales.'],
 ['moonglass','Moonglass Darter',3,'uncommon',28,9,17,'Silver flashes beneath stone arches.'],
 ['rootwhisker','Rootwhisker',5,'uncommon',45,10,21,'Feeds among ancient aqueduct roots.'],
 ['moss-goby','Moss Goby',6,'common',40,8,18,'Hides beneath root bridges.'],
 ['inkray','Archive Inkray',9,'rare',30,16,42,'The archive’s living ink.'],
 ['sable-loach','Sable Loach',10,'uncommon',38,12,29,'Burrows below the archive shelves.'],
 ['prism-eel','Prism Eel',13,'rare',60,14,60,'Crystal swimmer, restores substantial stamina.'],
 ['opal-perch','Opal Perch',14,'uncommon',50,12,45,'Reflects crystals in its scales.'],
 ['cinder-koi','Cinder Koi',17,'rare',70,18,82,'Swims in the forge cooling channels.'],
 ['ash-barbel','Ash Barbel',18,'uncommon',55,13,52,'Hardy warm-water fish.'],
 ['crown-ghost','Crown Ghostfish',21,'legendary',100,25,145,'Elusive Royal Vault swimmer.']
].map(([id,name,floor,rarity,food,bond,value,description])=>({id,name,floor,rarity,food,bond,value,description}));
export const PETS=[
 {id:'sandfox',name:'Sandfox',price:65,attack:3,description:'Quick desert scout.'},
 {id:'duneling',name:'Duneling',price:90,attack:4,description:'Hardy burrowing beast.'},
 {id:'mothcat',name:'Mothcat',price:110,attack:5,description:'Nocturnal cat with luminous ears.'}
];
export const FORMS={ward:{name:'Stoneguard',bond:20,attack:9},prism:{name:'Prismwing',bond:45,attack:16},ember:{name:'Emberhorn',bond:65,attack:23}};
export const INGREDIENTS={rootspore:{floor:5,name:'Root Spore'},inkthread:{floor:9,name:'Ink Thread'},prismshard:{floor:13,name:'Prism Shard'},embercore:{floor:17,name:'Ember Core'},crownmetal:{floor:21,name:'Crown Metal'}};
export const RECIPES={
 'field-tonic':{label:'Field healing tonic',cost:{herb:2,wood:1},type:'potion',level:1,floor:1,field:true},
 'greater-tonic':{label:'Greater healing tonic',cost:{herb:3,rootspore:1},type:'greater',level:3,floor:5,field:true},
 'rune-blaster':{label:'Rune Blaster',cost:{ore:5,crystal:3,wood:2},type:'ranged',level:2,floor:2},
 'rune-cells':{label:'Rune cells ×12',cost:{ore:1,crystal:1},type:'ammo',level:2,floor:2,field:true},
 'warden-axe':{label:'Warden Axe',cost:{ore:5,wood:3,rootspore:1},type:'axe',level:4,floor:5},
 'ward-elixir':{label:'Stoneguard elixir',cost:{rootspore:2,crystal:2,herb:2},type:'transform',level:3,floor:5,form:'ward'},
 'prism-elixir':{label:'Prismwing elixir',cost:{prismshard:2,inkthread:1,crystal:3},type:'transform',level:6,floor:13,form:'prism'},
 'ember-elixir':{label:'Emberhorn elixir',cost:{embercore:2,prismshard:1,herb:3},type:'transform',level:8,floor:17,form:'ember'},
 'vault-blade':{label:'Crownsteel Blade',cost:{crownmetal:3,embercore:1,ore:5},type:'blade',level:10,floor:21}
};
export const LORE=[
 {floor:1,title:'The abandoned watch',text:'The Wardens once guarded the old aqueduct. Their last watch left a lantern burning beside the sealed stair.'},
 {floor:5,title:'Roots through stone',text:'The roots broke the old seal. The forge began making tools for the first explorers.'},
 {floor:9,title:'The missing archive',text:'The academy’s first cartographers mapped these halls. Someone has been selling their pages above ground.'},
 {floor:13,title:'The heart of the aqueduct',text:'The crystal channels carry the light that once powered the outpost.'},
 {floor:17,title:'The forge below',text:'Ironroot’s family built the great forge to protect the town, not to hoard its treasure.'},
 {floor:21,title:'The Royal Vault',text:'The keepers hid the vault so no one could claim the town’s future alone. Its story belongs to those who return and share what they learned.'}
];
const q=(id,title,giver,pre,objective,target,reward,dialogue,category='Story',repeat=false)=>({id,title,giver,pre,objective,target,reward,dialogue,category,repeat});
export const QUESTS=[
 q('cert','Adventurer Academy Certification','academy',null,'runes',1,45,'Rowan: Solve an ancient rune lock and return.'),
 q('stone','Old Stone Halls','guild','cert','kills',4,70,'Imani: Clear a patrol and investigate the abandoned watch.'),
 q('root','Root Caverns','guild','stone','floor',5,90,'Imani: Follow the aqueduct to the roots beneath the stone.'),
 q('library','Forgotten Library','academy','root','floor',9,120,'Rowan: Locate the missing archive.'),
 q('crystal','Crystal Depths','guild','library','floor',13,150,'Imani: Find the source of light in the old channels.'),
 q('forge','Forge Chasm','blacksmith','crystal','floor',17,200,'Bram: Find my family’s forge.'),
 q('rescue','Warden Rescue Corps','warden','stone','rescues',1,100,'Ellis: Guide a stranded explorer back to the entry portal.','Career'),
 q('smugglers','Relic Smugglers','warden','library','evidence',1,125,'Ellis: Recover a marked stolen relic from the archive.','Town'),
 q('bond','Companion Bond','pet-keeper','cert','bond',30,60,'Nia: Feed your companion and earn its trust.','People'),
 q('vault','Royal Vault Endgame','guild','forge','floor',21,300,'Imani: Bring the keepers’ story back to the people.'),
 q('fishing','Cavern Angler','merchant',null,'fish',3,35,'Ada: Catch three fish in the underground waters.','Activities'),
 q('craft','Field Alchemist','potions',null,'crafts',2,40,'Tess: Brew two items from gathered supplies.','Career'),
 q('lanterns','Keep the Lanterns Burning','guild',null,'gathers',2,35,'Imani: Gather two caches to replenish the outpost.','Town'),
 q('first-home','A Roof in the Dust','cabin-a',null,'homes',1,25,'Ari: Make this outpost a place you can return to.','People'),
 q('ironroot','Ironroot Apprenticeship','blacksmith',null,'upgrades',2,55,'Bram: Prove you can maintain your gear.','Career'),
 q('ada-trade','Ada’s Market Day','merchant',null,'trades',5,25,'Ada: Trade five goods to keep our market moving.','People'),
 q('stash','A Place for Everything','stash',null,'stashes',1,20,'Mira: Put a spare item safely in storage.','People'),
 q('workbench','A Workshop of Your Own','workshop',null,'fixtures',1,35,'Finn: Craft a furnishing for your workshop.','Town'),
 q('first-friend','A Friend in the Dust','pet-keeper',null,'pets',1,20,'Nia: Adopt a companion from the sanctuary.','People'),
 q('stoneguard','The Stoneguard Trial','pet-keeper','bond','transforms',1,75,'Nia: Brew and use a transformation elixir.','People'),
 q('lake-ledger','The Lake Ledger','merchant','fishing','species',4,65,'Ada: Discover four distinct fish species.','Activities'),
 q('deep-angler','Deepwater Collector','merchant','lake-ledger','species',8,125,'Ada: Fill eight pages of the fish atlas.','Activities'),
 q('relics','Relics of the Watch','appraiser',null,'treasures',3,75,'Orin: Open three guarded treasure caches.','Activities'),
 q('mapmaker','Rowan’s Field Notes','academy','cert','lore',3,100,'Rowan: Discover three chapters of the aqueduct’s history.','People'),
 q('forge-stock','Forge Supply Contract','blacksmith',null,'gathers',3,60,'Bram: Gather three resource caches.','Contract',true),
 q('patrol','Warden Patrol Contract','warden',null,'kills',8,85,'Ellis: Clear eight hostile creatures.','Contract',true),
 q('resupply','Moonwort Resupply','potions',null,'crafts',4,55,'Tess: Craft four items.','Contract',true),
 q('fish-order','Ada’s Fishing Order','merchant',null,'fish',4,50,'Ada: Land four more catches.','Contract',true),
 q('rescue-contract','Missing Explorer','warden','rescue','rescues',1,90,'Ellis: Escort another explorer to safety.','Contract',true),
 q('relic-contract','The Appraiser’s Ledger','appraiser','relics','treasures',2,65,'Orin: Recover two more caches.','Contract',true),
 q('vault-master','Keeper of the Depths','guild','vault','floor',30,500,'Imani: Explore beyond the Royal Vault.','Activities'),
 q('partner','Unbreakable Bond','pet-keeper','bond','bond',80,125,'Nia: Build a lasting bond with your companion.','Activities')
];
const counters=['kills','runes','rescues','evidence','fish','crafts','gathers','homes','upgrades','trades','stashes','fixtures','pets','transforms','treasures'];
export function ensure(p){p.fishBag??={};p.fishDiscovered??=[];p.companion??=null;p.elixirs??={};p.greater??=0;p.ammo??=0;p.events??={};p.quests??={};p.lore??=[];for(const k of Object.keys(INGREDIENTS))p.materials[k]??=0;for(const k of counters)p.events[k]??=0;return p;}
export const onSurface=p=>!p.run||p.run.onSurface;
export function event(p,k,n=1){ensure(p);p.events[k]=(p.events[k]||0)+n;}
function value(p,q){ensure(p);return q.objective==='floor'?p.deepest:q.objective==='bond'?p.companion?.bond||0:q.objective==='species'?p.fishDiscovered.length:q.objective==='lore'?p.lore.length:p.events[q.objective]||0;}
export function progress(p,q){return Math.max(0,value(p,q)-(p.quests[q.id]?.baseline||0));}
export function status(p,q){ensure(p);const a=p.quests[q.id];if(a?.claimed)return q.repeat?'available':'completed';if(a)return progress(p,q)>=q.target?'ready':'active';return q.pre&&!p.quests[q.pre]?.claimed?'locked':'available';}
export function accept(p,id){ensure(p);const q=QUESTS.find(x=>x.id===id);if(!q||!onSurface(p)||status(p,q)!=='available')return false;p.quests[id]={baseline:['floor','bond','species','lore'].includes(q.objective)?0:value(p,q),claimed:false,turns:p.quests[id]?.turns||0};return true;}
export function claim(p,id){ensure(p);const q=QUESTS.find(x=>x.id===id);if(!q||!onSurface(p)||status(p,q)!=='ready')return false;const a=p.quests[id];a.claimed=true;a.turns++;p.money+=q.reward;return true;}
export function catchFish(p,floor,cast){ensure(p);const pool=FISH.filter(f=>f.floor<=floor);const f=cast%3===0?pool.at(-1):pool[(floor+cast)%pool.length];p.fishBag[f.id]=(p.fishBag[f.id]||0)+1;if(!p.fishDiscovered.includes(f.id))p.fishDiscovered.push(f.id);event(p,'fish');return f;}
export function sellFish(p,id){ensure(p);const f=FISH.find(x=>x.id===id);if(!onSurface(p)||!f||!p.fishBag[id])return false;p.fishBag[id]--;p.money+=f.value;event(p,'trades');return true;}
export function adopt(p,id){ensure(p);const a=PETS.find(x=>x.id===id);if(!onSurface(p)||!a||p.companion||p.money<a.price)return false;p.money-=a.price;p.companion={id,form:null,bond:0,stamina:100,level:1,xp:0};event(p,'pets');return true;}
export function feed(p,id){ensure(p);const f=FISH.find(x=>x.id===id),pet=p.companion;if(!pet||!f||!p.fishBag[id])return false;p.fishBag[id]--;pet.stamina=Math.min(100,pet.stamina+f.food);pet.bond=Math.min(100,pet.bond+f.bond);return true;}
export function transform(p,id){ensure(p);const pet=p.companion,f=FORMS[id];if(!pet||!f||pet.form===id||pet.bond<f.bond||!p.elixirs[id])return false;p.elixirs[id]--;pet.form=id;event(p,'transforms');return true;}
export function petAttack(p){const a=p.companion;if(!a||a.stamina<3)return 0;a.stamina-=3;a.xp+=1;if(a.xp>=a.level*8){a.xp=0;a.level++;}return (FORMS[a.form]?.attack||PETS.find(x=>x.id===a.id)?.attack||0)+a.level;}
export function discoverLore(p,floor){ensure(p);const l=LORE.filter(x=>x.floor<=floor).at(-1);if(!l||p.lore.includes(l.floor))return null;p.lore.push(l.floor);return l;}
export function recipeUnlocked(p,r){return p.level>=r.level&&p.deepest>=r.floor;}
