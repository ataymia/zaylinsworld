import {startRetro,stepRetro,retroAction,retroSnapshot} from '../runtime/RetroArcade.js';
import {beginArcadeRun,settleArcadeRun,abandonArcadeRun,arcadeThreshold} from '../runtime/WorldEconomy.js';
const colors=['#f6c762','#75e4e3','#ea79b6','#a4a5ff','#8fe39b','#f0a47d','#b4edff'];
export function paintRetro(ctx,s){
 const {width:W,height:H}=ctx.canvas;const alt=s.level===2;ctx.fillStyle=alt?'#201a35':'#10162d';ctx.fillRect(0,0,W,H);
 const r=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
 const dot=(x,y,r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();};
 const label=(x,y,t,c='#fff',size=10)=>{ctx.fillStyle=c;ctx.font='bold '+size+'px monospace';ctx.fillText(t,x,y);};
 const star=(x,y)=>{ctx.fillStyle='#ffd26c';ctx.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,d=i%2?3:7;ctx.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d);}ctx.closePath();ctx.fill();};
 const avatar=(x,y,c='#79e5df')=>{r(x-7,y-7,14,14,c);r(x-4,y-3,3,3,'#162039');r(x+2,y-3,3,3,'#162039');r(x-3,y+3,6,2,'#fff');};
 if(s.type==='maze'){
  for(let y=0;y<s.map.length;y++)for(let x=0;x<s.map[y].length;x++)if(s.map[y][x]==='#'){r(10+x*20,10+y*20,20,20,alt?'#674d9a':'#284d87');r(12+x*20,12+y*20,16,16,alt?'#392b62':'#172f59');}
  for(const p of s.dots)dot(20+p.x*20,20+p.y*20,2.4,'#f4cf86');
  for(const [i,e] of s.enemies.entries()){const x=20+e.x*20,y=20+e.y*20;r(x-7,y-7,14,14,colors[i+2]);r(x-5,y-4,3,4,'#fff');r(x+2,y-4,3,4,'#fff');}
  avatar(20+s.x*20,20+s.y*20,alt?'#b9ecff':'#f6c762');
 }else if(s.type==='shooter'){
  for(let i=0;i<65;i++)dot((i*71)%320,(i*43+Math.floor(s.t*9))%240,i%5===0?1.5:.6,'#6376a6');
  for(const o of s.objects){r(o.x-9,o.y-6,18,12,alt?'#64d2a8':'#a2a4ff');r(o.x-13,o.y-2,26,5,alt?'#269893':'#c875e4');r(o.x-3,o.y-2,6,4,'#ffdd84');r(o.x-6,o.y+6,4,3,'#24334e');r(o.x+2,o.y+6,4,3,'#24334e');}
  for(const b of s.bullets)r(b.x-1,b.y,2,8,'#a6ffdc');
  ctx.fillStyle='#74e4e3';ctx.beginPath();ctx.moveTo(s.x,192);ctx.lineTo(s.x-15,217);ctx.lineTo(s.x+15,217);ctx.closePath();ctx.fill();r(s.x-4,204,8,9,'#d8f4ff');
 }else if(s.type==='crossing'){
  r(0,0,320,18,alt?'#295e79':'#386d65');r(0,210,320,30,alt?'#295e79':'#386d65');for(let y=20;y<210;y+=23){r(0,y,320,21,'#34394c');for(let x=0;x<320;x+=35)r(x,y+20,17,1,'#b2a489');}
  for(const o of s.objects){r(o.x-o.w/2,o.y-8,o.w,16,alt?'#e7b869':'#d47a85');r(o.x-8,o.y-6,16,12,'#6389b4');r(o.x-o.w/2+2,o.y-6,3,4,'#fff0a5');}
  dot(s.x,s.y,8,alt?'#6de4df':'#8fe39b');dot(s.x-4,s.y-5,3,'#e3f5c5');dot(s.x+4,s.y-5,3,'#e3f5c5');dot(s.x-4,s.y-5,1.2,'#19293b');dot(s.x+4,s.y-5,1.2,'#19293b');
 }else if(s.type==='paddle'){for(const [i,o] of s.objects.entries()){r(o.x,o.y,o.w,o.h,colors[(Math.floor(o.y/16)+(alt?3:0))%colors.length]);r(o.x,o.y,o.w,2,'#fff');}r(s.x-32,205,64,8,'#75e4e3');dot(s.ball.x,s.ball.y,5,'#f7f4e3');
 }else if(s.type==='snake'){for(let y=0;y<12;y++)for(let x=0;x<16;x++)r(x*20,y*20,19,19,(x+y)%2?(alt?'#32284a':'#1c2940'):(alt?'#3d3156':'#202f45'));for(const [i,p] of s.body.entries())r(p.x*20+2,p.y*20+2,16,16,i===0?(alt?'#f9dc8c':'#c3ff9a'):(alt?'#d187b9':'#69bba5'));star(s.food.x*20+10,s.food.y*20+10);
 }else if(s.type==='stack'){for(const [i,p] of s.stack.entries()){r(p.x,p.y,p.w,14,colors[i%colors.length]);r(p.x,p.y,p.w,2,'#fff');}r(s.x,s.stack.at(-1).y-15,s.width,13,alt?'#8ee3df':'#ed9bc4');for(let y=23;y<205;y+=30){r(0,y,8,1,'#596381');r(312,y,8,1,'#596381');}r(0,233,320,7,'#405571');
 }else if(s.type==='dodge'||s.type==='catch'){for(let i=0;i<16;i++)dot(i*21,(i*43+s.t*20)%240,1,'#435878');for(const o of s.objects){if(o.bad){dot(o.x,o.y,9,'#c45b78');r(o.x-2,o.y-3,4,6,'#5a2548');}else if(alt&&s.type==='catch'){dot(o.x,o.y,7,'#b9d774');r(o.x-1,o.y-9,3,4,'#6fbc80');}else star(o.x,o.y);}if(s.type==='catch'){r(s.x-16,s.y-8,32,15,'#b48d62');r(s.x-16,s.y-10,32,3,'#f2cf95');}else avatar(s.x,s.y);
 }else if(s.type==='memory'||s.type==='lights'){const cols=s.type==='lights'?s.size:4,rows=Math.ceil((s.type==='lights'?s.grid.length:s.cards.length)/cols),size=Math.min(48,Math.floor(198/rows),Math.floor(280/cols)),left=(320-cols*size)/2,top=(240-rows*size)/2;
  for(let i=0;i<(s.type==='lights'?s.grid.length:s.cards.length);i++){const x=left+i%cols*size,y=top+Math.floor(i/cols)*size;const visible=s.type==='memory'&&(s.open.includes(i)||s.matched.includes(i));const c=s.type==='lights'?(s.grid[i]?'#f2c46a':'#34415e'):visible?colors[s.cards[i]%colors.length]:(alt?'#55466f':'#39486a');r(x+2,y+2,size-4,size-4,c);if(visible)label(x+size/2-4,y+size/2+5,String(s.cards[i]+1),'#182239',16);else if(s.type==='memory')dot(x+size/2,y+size/2,3,alt?'#9881b6':'#61799b');if(i===s.cursor){ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.strokeRect(x+1,y+1,size-2,size-2);}}
 }else if(s.type==='jump'){for(let i=0;i<11;i++){const x=((i*37-s.t*22)%370+370)%370-24,y=100+(i%3)*18;r(x,y,24,215-y,alt?'#463d60':'#24324f');for(let z=y+8;z<210;z+=13)r(x+6,z,4,4,alt?'#987a9c':'#51647a');}r(0,215,320,25,alt?'#4a405d':'#314b62');r(0,215,320,2,'#7b94b0');for(const o of s.objects)r(o.x-8,o.y-o.h,16,o.h,'#ec85a0');avatar(s.x,s.y);
 }else if(s.type==='rhythm'){for(let i=0;i<4;i++){r(54+i*54,10,50,216,alt?'#403254':'#24324f');r(54+i*54,195,50,4,colors[i]);label(69+i*54,222,['LEFT','UP','DOWN','RIGHT'][i],colors[i],8);}for(const n of s.notes){const y=197-(n.at-s.t)*135;if(!n.hit&&!n.miss&&y>=0&&y<230)r(61+n.lane*54,y-5,36,10,colors[n.lane]);}}
}
export function mountRetro(host,def,state,{persist,practice=false,onResult=()=>{},onClose=()=>{}}){
 const session=startRetro(def.id,crypto.getRandomValues(new Uint32Array(1))[0]);const ticket=beginArcadeRun(state,def.id,{practice,persist});if(!ticket.ok){const p=document.createElement('p');p.textContent='Cannot start: '+ticket.reason.replaceAll('-',' ');host.append(p);return ()=>{};}let paused=false,dead=false,last=performance.now(),raf=0,settled=false;
 const card=document.createElement('section');card.className='retro-cabinet';const hud=document.createElement('div');hud.className='retro-hud';const canvas=document.createElement('canvas');canvas.width=320;canvas.height=240;canvas.setAttribute('aria-label',def.name+' live game');const ctx=canvas.getContext('2d');const controls=document.createElement('div');controls.className='retro-buttons';const status=document.createElement('p');status.setAttribute('aria-live','polite');card.append(hud,canvas,controls,status);host.append(card);
 const keys={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',' ':'action',a:'left',d:'right',w:'up',s:'down'};
 const discrete=['maze','snake','crossing','memory','lights','rhythm','stack','jump'].includes(def.type);
 const down=e=>{if(dead||paused||!keys[e.key])return;e.preventDefault();e.stopImmediatePropagation();if(!e.repeat||!discrete)retroAction(session,keys[e.key],true);};
 const up=e=>{if(keys[e.key]){e.preventDefault();e.stopImmediatePropagation();retroAction(session,keys[e.key],false);}};
 const reset=()=>{for(const key of Object.values(keys))retroAction(session,key,false);};
 window.addEventListener('keydown',down,true);window.addEventListener('keyup',up,true);window.addEventListener('blur',reset);
 function make(label,key){const b=document.createElement('button');b.textContent=label;b.onpointerdown=e=>{if(paused||dead)return;b.setPointerCapture(e.pointerId);retroAction(session,key,true);};for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>retroAction(session,key,false));controls.append(b);}
 for(const [l,k] of [['◀','left'],['▲','up'],['▼','down'],['▶','right'],['Action','action']])make(l,k);
 const pause=document.createElement('button');pause.textContent='Pause';pause.onclick=()=>{paused=!paused;reset();pause.textContent=paused?'Resume':'Pause';};controls.append(pause);
 canvas.addEventListener('pointerdown',e=>{if(paused||dead||!['memory','lights'].includes(def.type))return;const b=canvas.getBoundingClientRect(),x=(e.clientX-b.left)*320/b.width,y=(e.clientY-b.top)*240/b.height,cols=def.type==='lights'?session.size:4,rows=Math.ceil((def.type==='lights'?session.grid.length:session.cards.length)/cols),size=Math.min(48,Math.floor(198/rows),Math.floor(280/cols)),left=(320-cols*size)/2,top=(240-rows*size)/2;const a=Math.floor((x-left)/size),z=Math.floor((y-top)/size);if(a>=0&&a<cols&&z>=0&&z<rows)retroAction(session,'tile:'+(z*cols+a));});
 function tick(now){if(dead)return;const dt=Math.min(.05,(now-last)/1000);last=now;if(!paused)stepRetro(session,dt);paintRetro(ctx,session);hud.textContent=(practice?'PRACTICE · NO PAY':'PAID · 1 DB')+' · SCORE '+session.score+' / '+session.goal+' · MIN '+arcadeThreshold(session.type,session.goal)+' · LIVES '+session.lives+' · '+Math.floor(session.t)+'s';
  if(session.done&&!settled){settled=true;const result=retroSnapshot(session),r=settleArcadeRun(state,ticket,result,persist);status.textContent=!r.ok?'Reward could not be saved.':practice?'Practice complete. No DreamBucks earned.':r.payout?'Score payout '+r.payout+' DB · net '+r.net+' DB':'Below minimum score. Entry coin lost.';onResult(result,r.payout||0);pause.disabled=true;reset();}
  if(!session.done)raf=requestAnimationFrame(tick);
 }
 raf=requestAnimationFrame(tick);
 return ()=>{dead=true;if(!settled)abandonArcadeRun(state,ticket,persist);cancelAnimationFrame(raf);window.removeEventListener('keydown',down,true);window.removeEventListener('keyup',up,true);window.removeEventListener('blur',reset);onClose();};
}
