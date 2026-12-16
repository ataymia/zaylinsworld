// Original arcade designs, no borrowed character art, levels, sounds or code.
const defs=[
 ['zay-man','Zay-Man','maze',1,'Collect every spark. Avoid the roaming sentries.'],
 ['moon-maze','Moon Maze','maze',2,'Collect the moon crystals in a different maze.'],
 ['star-squadron','Star Squadron','shooter',1,'Move and fire at descending alien drones.'],
 ['nebula-guard','Nebula Guard','shooter',2,'Defend against faster drone formations.'],
 ['hop-crossing','Hop Crossing','crossing',1,'Cross the streets without touching moving traffic.'],
 ['river-hopper','River Hopper','crossing',2,'Cross the busy causeway using safe gaps.'],
 ['neon-paddle','Neon Paddle','paddle',1,'Return the ball and break the entire tile wall.'],
 ['prism-breaker','Prism Breaker','paddle',2,'Break a tougher, staggered wall.'],
 ['pixel-serpent','Pixel Serpent','snake',1,'Collect fruit without touching walls or your tail.'],
 ['cosmic-coil','Cosmic Coil','snake',2,'Collect energy at a faster pace.'],
 ['tower-stack','Tower Stack','stack',1,'Align moving platforms to build a tower.'],
 ['sky-stack','Sky Stack','stack',2,'Build a taller tower with faster platforms.'],
 ['meteor-dash','Meteor Dash','dodge',1,'Survive falling meteors and collect stars.'],
 ['neon-slalom','Neon Slalom','dodge',2,'Navigate a denser stream of hazards.'],
 ['bubble-link','Bubble Link','memory',1,'Match every pair before your turn limit.'],
 ['cosmic-pairs','Cosmic Pairs','memory',2,'Match more pairs using your memory.'],
 ['orbit-jump','Orbit Jump','jump',1,'Jump over obstacles and reach the finish.'],
 ['rooftop-run','Rooftop Run','jump',2,'Leap over faster barriers.'],
 ['light-switch','Light Switch','lights',1,'Turn off all lights. Each switch toggles its neighbors.'],
 ['prism-switch','Prism Switch','lights',2,'Solve a larger cross-toggle puzzle.'],
 ['comet-catcher','Comet Catcher','catch',1,'Catch falling gems; avoid red hazards.'],
 ['market-catch','Market Catch','catch',2,'Catch the fast-moving produce before it falls.'],
 ['pulse-patrol','Pulse Patrol','rhythm',1,'Hit the matching lane as notes reach the line.'],
 ['beat-boulevard','Beat Boulevard','rhythm',2,'Keep time with a faster original beat pattern.']
];
export const RETRO_GAMES=Object.freeze(defs.map(([id,name,type,level,instructions])=>Object.freeze({id,name,type,level,instructions})));
const W=320,H=240,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),near=(a,b,r)=>Math.hypot(a.x-b.x,a.y-b.y)<r;
const mazeRows=[
 ['###############','#.............#','#.###.###.###.#','#.............#','#.#.##.##.#.#.#','#.#.......#...#','#...#.#.#...#.#','#.#...........#','#.###.###.###.#','#.............#','###############'],
 ['###############','#.............#','#.##.#.#.##...#','#....#.#....#.#','#.##.....##.#.#','#....###......#','#.#.......###.#','#.#.##.##.....#','#.....#...##..#','#.............#','###############']
];
export function startRetro(id,seed=1){
 const g=RETRO_GAMES.find(v=>v.id===id);if(!g)return null;let n=(seed>>>0)||1;const rand=()=>{n^=n<<13;n^=n>>>17;n^=n<<5;return(n>>>0)/4294967296;};
 const s={...g,t:0,acc:0,score:0,lives:3,done:false,won:false,claimed:false,x:160,y:204,dir:[1,0],keys:{},rand,goal:1,objects:[],bullets:[],cool:0};
 const l=g.level;
 switch(g.type){
 case 'maze':s.map=mazeRows[l-1];s.x=1;s.y=1;s.dots=[];for(let y=1;y<s.map.length-1;y++)for(let x=1;x<14;x++)if(s.map[y][x]==='.'&&(x!==1||y!==1))s.dots.push({x,y});s.goal=s.dots.length;s.enemies=[{x:13,y:9},{x:1,y:9},{x:13,y:1}].slice(0,l+1);break;
 case 'shooter':for(let y=0;y<3+l;y++)for(let x=0;x<7;x++)s.objects.push({x:48+x*36,y:25+y*20});s.goal=s.objects.length;s.dx=1;break;
 case 'crossing':s.x=160;s.y=220;s.goal=10;for(let row=0;row<8;row++)for(let i=0;i<3;i++)s.objects.push({x:(i*113+row*41)%380-30,y:30+row*23,w:30+l*5,v:(row%2?1:-1)*(45+row*4+l*10)});break;
 case 'paddle':s.ball={x:160,y:170,vx:85,vy:-100};for(let y=0;y<3+l;y++)for(let x=0;x<8;x++)s.objects.push({x:18+x*36+(l===2&&y%2?4:0),y:20+y*16,w:31,h:12});s.goal=s.objects.length;break;
 case 'snake':s.body=[{x:8,y:6},{x:7,y:6},{x:6,y:6}];s.x=8;s.y=6;s.goal=8+l*3;food(s);break;
 case 'stack':s.goal=7+l*2;s.stack=[{x:110,y:218,w:100}];s.x=0;s.dx=1;s.width=100;break;
 case 'dodge':s.y=210;s.spawn=0;s.duration=25+l*5;s.goal=s.duration;s.gems=0;break;
 case 'memory':{const count=5+l;s.goal=count;s.cards=Array.from({length:count*2},(_,i)=>i%count);for(let i=s.cards.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[s.cards[i],s.cards[j]]=[s.cards[j],s.cards[i]];}s.open=[];s.matched=[];s.turns=0;s.limit=count*4;s.cursor=0;break;}
 case 'jump':s.x=62;s.y=202;s.vy=0;s.spawn=0;s.duration=22+l*4;s.goal=s.duration;break;
 case 'lights':s.size=l+3;s.grid=Array(s.size*s.size).fill(false);s.cursor=0;s.goal=s.size*s.size;s.moves=0;s.limit=30;for(let i=0;i<s.size*2;i++)flip(s,Math.floor(rand()*s.grid.length));if(!s.grid.some(Boolean))flip(s,0);s.initialLit=s.grid.filter(Boolean).length;s.goal=s.initialLit;break;
 case 'catch':s.goal=10+l*3;s.spawn=0;s.y=214;break;
 case 'rhythm':s.goal=12+l*4;s.notes=Array.from({length:s.goal},(_,i)=>({lane:Math.floor(rand()*4),at:1+i*(l===1?.68:.49),hit:false,miss:false}));s.winScore=Math.ceil(s.notes.length*.75);s.goal=s.notes.length;break;
 }
 return s;
}
function food(s){let empty=[];for(let y=0;y<12;y++)for(let x=0;x<16;x++)if(!s.body.some(p=>p.x===x&&p.y===y))empty.push({x,y});s.food=empty[Math.floor(s.rand()*empty.length)];}
function flip(s,i){const x=i%s.size,y=Math.floor(i/s.size);for(const [dx,dy] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]){const a=x+dx,b=y+dy;if(a>=0&&a<s.size&&b>=0&&b<s.size)s.grid[b*s.size+a]=!s.grid[b*s.size+a];}}
function end(s,win){s.done=true;s.won=win;}
function lose(s){s.lives--;if(s.lives<=0)end(s,false);}
function clearCell(s,x,y){return s.map[y]?.[x]==='.';}
export function retroAction(s,key,down=true){
 if(!s||s.done)return false;s.keys[key]=down;if(!down)return true;
 const d={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]}[key];
 if(s.type==='maze'&&d){s.nextDir=d;}
 if(s.type==='snake'&&d&&!(d[0]===-s.dir[0]&&d[1]===-s.dir[1]))s.nextDir=d;
 if(s.type==='crossing'&&d){if(s.cool>0)return false;s.cool=.14;s.x=clamp(s.x+d[0]*20,10,310);s.y=clamp(s.y+d[1]*23,11,220);if(s.objects.some(o=>Math.abs(o.y-s.y)<12&&Math.abs(o.x-s.x)<o.w/2+7)){lose(s);s.x=160;s.y=220;return true;}s.score=Math.max(s.score,Math.min(s.goal,Math.floor((220-s.y)/23)));if(s.y<=12){s.score=s.goal;end(s,true);}}
 if(s.type==='jump'&&key==='action'&&s.y>=202)s.vy=-260;
 if(s.type==='stack'&&key==='action'){const prev=s.stack.at(-1),left=Math.max(s.x,prev.x),right=Math.min(s.x+s.width,prev.x+prev.w);if(right-left<8){end(s,false);return true;}s.stack.push({x:left,w:right-left,y:prev.y-15});s.width=right-left;s.score++;s.x=0;s.dx=1;if(s.score>=s.goal)end(s,true);}
 if(s.type==='memory'||s.type==='lights'){
  const cols=s.type==='lights'?s.size:4,len=s.type==='lights'?s.grid.length:s.cards.length;
  if(d)s.cursor=clamp(s.cursor+d[0]+d[1]*cols,0,len-1);
  const idx=key==='action'?s.cursor:/^tile:\d+$/.test(key)?Number(key.slice(5)):-1;
  if(idx>=0&&idx<len){
   if(s.type==='lights'){flip(s,idx);s.moves++;s.score=Math.max(0,s.initialLit-s.grid.filter(Boolean).length);if(!s.grid.some(Boolean)){s.score=s.goal;end(s,true);}else if(s.moves>=s.limit)end(s,false);}
   else if(s.open.length<2&&!s.open.includes(idx)&&!s.matched.includes(idx)){s.open.push(idx);if(s.open.length===2){s.turns++;const [a,b]=s.open;if(s.cards[a]===s.cards[b]){s.matched.push(a,b);s.open=[];s.score++;if(s.score===s.goal)end(s,true);}else s.revealUntil=s.t+1;if(s.turns>=s.limit&&!s.done)end(s,false);}}
  }
 }
 if(s.type==='rhythm'){const lane={left:0,up:1,down:2,right:3}[key];if(lane!==undefined){const note=s.notes.find(n=>!n.hit&&!n.miss&&n.lane===lane&&Math.abs(s.t-n.at)<=.22);if(note){note.hit=true;s.score++;}}}
 return true;
}
export function stepRetro(s,dt){
 if(!s||s.done||!Number.isFinite(dt)||dt<=0)return;dt=Math.min(dt,.05);s.t+=dt;s.cool=Math.max(0,s.cool-dt);const l=s.level,move=(s.keys.right?1:0)-(s.keys.left?1:0);
 if(s.t>180){end(s,false);return;}
 if(['shooter','paddle','dodge','catch'].includes(s.type))s.x=clamp(s.x+move*170*dt,20,300);
 if(s.type==='maze'||s.type==='snake'){s.acc+=dt;const interval=s.type==='maze'?.14:.17-l*.025;if(s.acc<interval)return;s.acc-=interval;
  if(s.type==='maze'){
   if(s.nextDir&&clearCell(s,s.x+s.nextDir[0],s.y+s.nextDir[1])){s.dir=s.nextDir;s.nextDir=null;}const [dx,dy]=s.dir;if(clearCell(s,s.x+dx,s.y+dy)){s.x+=dx;s.y+=dy;}
   const i=s.dots.findIndex(p=>p.x===s.x&&p.y===s.y);if(i>=0){s.dots.splice(i,1);s.score++;if(!s.dots.length){end(s,true);return;}}
   if(Math.floor(s.t/interval)%2===0)for(const e of s.enemies){const opts=[[1,0],[-1,0],[0,1],[0,-1]].filter(([a,b])=>clearCell(s,e.x+a,e.y+b));opts.sort((a,b)=>Math.hypot(e.x+a[0]-s.x,e.y+a[1]-s.y)-Math.hypot(e.x+b[0]-s.x,e.y+b[1]-s.y));const d=s.rand()<.65?opts[0]:opts[Math.floor(s.rand()*opts.length)];if(d){e.x+=d[0];e.y+=d[1];}}
   if(s.enemies.some(e=>near(e,s,.5))){lose(s);s.x=s.y=1;s.enemies.forEach((e,i)=>{e.x=13;e.y=9-i*2;});}
  }else{if(s.nextDir){s.dir=s.nextDir;s.nextDir=null;}const head={x:s.x+s.dir[0],y:s.y+s.dir[1]},eat=near(head,s.food,.5),body=eat?s.body:s.body.slice(0,-1);if(head.x<0||head.x>=16||head.y<0||head.y>=12||body.some(p=>near(p,head,.5))){end(s,false);return;}s.x=head.x;s.y=head.y;s.body.unshift(head);if(eat){s.score++;if(s.score>=s.goal)end(s,true);else food(s);}else s.body.pop();}
 }
 if(s.type==='shooter'){
  if(s.keys.action&&s.cool<=0){s.bullets.push({x:s.x,y:192});s.cool=.20;}
  const edge=s.objects.some(o=>o.x+s.dx*(24+l*12)*dt<12||o.x+s.dx*(24+l*12)*dt>308);if(edge){s.dx*=-1;s.objects.forEach(o=>o.y+=9);}
  s.objects.forEach(o=>o.x+=s.dx*(24+l*12)*dt);for(const b of s.bullets){b.y-=240*dt;const i=s.objects.findIndex(o=>near(o,b,13));if(i>=0){s.objects.splice(i,1);s.score++;b.y=-10;}}
  s.bullets=s.bullets.filter(b=>b.y>0);if(!s.objects.length)end(s,true);else if(s.objects.some(o=>o.y>186))end(s,false);
 }
 if(s.type==='crossing'){for(const o of s.objects){o.x+=o.v*dt;if(o.x>350)o.x=-30;if(o.x<-35)o.x=350;if(Math.abs(o.y-s.y)<12&&Math.abs(o.x-s.x)<o.w/2+7){lose(s);s.x=160;s.y=220;break;}}}
 if(s.type==='paddle'){
  const b=s.ball;b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.x<6||b.x>314){b.x=clamp(b.x,6,314);b.vx*=-1;}if(b.y<6){b.y=6;b.vy=Math.abs(b.vy);}
  if(b.vy>0&&b.y>=201&&b.y<214&&Math.abs(b.x-s.x)<36){b.y=200;b.vy=-Math.abs(b.vy);b.vx=clamp((b.x-s.x)*4,-165,165);}
  const i=s.objects.findIndex(o=>b.x>o.x-5&&b.x<o.x+o.w+5&&b.y>o.y-5&&b.y<o.y+o.h+5);if(i>=0){s.objects.splice(i,1);s.score++;b.vy*=-1;if(!s.objects.length)end(s,true);}
  if(b.y>245){lose(s);Object.assign(b,{x:s.x,y:170,vx:85,vy:-100});}
 }
 if(s.type==='stack'){s.x+=s.dx*(65+l*22+s.score*9)*dt;if(s.x<0||s.x+s.width>320){s.x=clamp(s.x,0,320-s.width);s.dx*=-1;}}
 if(s.type==='dodge'||s.type==='catch'){
  s.spawn-=dt;if(s.spawn<=0){s.spawn=.45-l*.08;s.objects.push({x:16+s.rand()*288,y:-10,bad:s.rand()<.42,v:55+s.rand()*50+l*20});}
  for(const o of s.objects){o.y+=o.v*dt;if(near(o,s,17)){o.y=300;if(o.bad)lose(s);else if(s.type==='dodge')s.gems++;else s.score++;}}
  s.objects=s.objects.filter(o=>o.y<250);if(s.type==='dodge')s.score=Math.min(s.goal,Math.floor(s.t));if(!s.done&&s.type==='dodge'&&s.t>=s.duration){s.score=s.goal;end(s,true);}else if(!s.done&&s.type==='catch'&&s.score>=s.goal)end(s,true);
 }
 if(s.type==='memory'&&s.open.length===2&&s.t>=s.revealUntil)s.open=[];
 if(s.type==='jump'){
  s.score=Math.min(s.goal,Math.floor(s.t));s.vy+=620*dt;s.y=Math.min(202,s.y+s.vy*dt);if(s.y===202)s.vy=0;s.spawn-=dt;if(s.spawn<=0){s.spawn=1.4+s.rand()*.8;s.objects.push({x:335,y:211,h:15+s.rand()*17});}for(const o of s.objects){o.x-=(85+l*20)*dt;if(Math.abs(o.x-s.x)<12&&s.y+10>o.y-o.h){end(s,false);return;}}s.objects=s.objects.filter(o=>o.x>-20);if(s.t>=s.duration){s.score=s.goal;end(s,true);}
 }
 if(s.type==='rhythm'){for(const n of s.notes)if(!n.hit&&s.t>n.at+.22)n.miss=true;if(s.notes.every(n=>n.hit||n.miss))end(s,s.score>=s.winScore);}
}
export function retroSnapshot(s){return {id:s.id,type:s.type,score:s.score,goal:s.goal,lives:s.lives,t:s.t,done:s.done,won:s.won};}
