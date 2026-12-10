import * as THREE from 'three';
import {buildCasinoStrip} from './world/CasinoStripArt.js';
import {ROADS,HERO_SITES,SITES,ARRIVAL,door,walkable,BOUNDS} from './config/casinoStripPlan.js';
import {loadState,saveState} from './state.js';
import {buildAvatar,defaultCustom} from './avatar.js';
import {applyNpcSkins,applyPlayerSkin} from './avatarSkin.js';
import * as L from './runtime/CasinoStripLife.js';
const $=id=>document.getElementById(id),state=loadState();
const shared=!!state,game=state||{money:500,day:1,stats:{energy:100},custom:defaultCustom()};
const progress=L.ensureCasino(game),say=s=>$('notice').textContent=s;
const persist=()=>shared?saveState(game):true;
let panel=false,tracked=null,yaw=0,session=null,epoch=0;
const position={...ARRIVAL},keys=new Set();
const scene=new THREE.Scene();scene.background=new THREE.Color('#2b2540');scene.fog=new THREE.FogExp2('#2b2540',.0015);
scene.add(new THREE.HemisphereLight('#d8d9fc','#736254',2.0));const sun=new THREE.DirectionalLight('#ffd9a2',2.0);sun.position.set(-180,220,100);scene.add(sun);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;document.body.prepend(renderer.domElement);
const camera=new THREE.PerspectiveCamera(58,innerWidth/innerHeight,.1,2200);
const player=buildAvatar(game.custom||defaultCustom());scene.add(player.group);window.__ZW_ACTIVE_CUSTOM__=game.custom;
applyPlayerSkin(player,renderer).catch(()=>{});
const npcs=[],skinNames=['honey','umber','peach','tan','ebony','olive'],hairNames=['low-fade','lineup','taper-fade','bald-fade'];
for(let i=0;i<HERO_SITES.length;i++){const s=HERO_SITES[i],p=door(s),custom={...defaultCustom(),skin:skinNames[i%skinNames.length],hair:hairNames[i%hairNames.length],top:s.kind==='hotel'||s.kind==='gamehall'?'suit-navy':'hoodie-red',bottom:'jeans-blue',jewelry:'none',accessory:'none'};const av=buildAvatar(custom,{civilian:true});const offset=s.face==='east'||s.face==='west'?{x:0,z:2.8}:{x:2.8,z:0};av.group.position.set(p.x+offset.x,0,p.z+offset.z);av.group.rotation.y=s.face==='east'?Math.PI/2:s.face==='west'?-Math.PI/2:s.face==='north'?Math.PI:0;scene.add(av.group);npcs.push({id:'casino-'+s.id,name:s.npc,role:s.kind,av,site:s});}
let assets=null;buildCasinoStrip(scene).then(v=>{assets=v;say(shared?'Welcome to the Strip. Your main save is connected.':'Preview mode: changes are not saved to the main game.');}).catch(e=>say('Town load failed: '+e.message));
applyNpcSkins(npcs,renderer).catch(()=>{});
function close(){epoch++;panel=false;session=null;$('panel').style.display='none';$('panel').replaceChildren();}
function open(title,desc){close();panel=true;const el=$('panel');el.style.display='block';const h=document.createElement('h2');h.textContent=title;el.append(h);const p=document.createElement('p');p.textContent=desc;el.append(p);button('Close',close);}
function button(text,fn,parent=$('panel')){const b=document.createElement('button');b.textContent=text;b.onclick=fn;parent.append(b);return b;}
function finish(s){const result=L.claim(game,s);if(result){if(!persist())say('Save failed. Return to Harbor without claiming further rewards.');else say(result.practice?'Practice completed. Daily reward limit reached.':'Earned '+result.reward+' DB and '+result.tickets+' tickets.');}else say('Practice again to score at least 75%.');open('Results',s.correct+' correct out of '+s.index+'. '+(result?'Reward recorded.':'Keep practicing.'));}
function activity(id){const a=L.ACTIVITIES[id];if(!a)return;open(a.name,'Free skill challenge. Earn fixed rewards for a score of at least 75%; three paid completions per game day.');const s=L.startActivity(id);session=s;
 if(a.questions){const render=()=>{if(s.done){finish(s);return;}const q=a.questions[s.index];$('panel').replaceChildren();const h=document.createElement('h2');h.textContent=a.name+' · '+(s.index+1)+'/'+a.questions.length;$('panel').append(h);const p=document.createElement('p');p.textContent=q[0];$('panel').append(p);q[1].forEach((t,i)=>button(t,()=>{L.answer(s,i);render();}));button('Quit',close);};render();return;}
 const title=document.createElement('p');title.textContent='Watch the cue sequence, then repeat it.';$('panel').append(title);const grid=document.createElement('div');grid.className='pads';$('panel').append(grid);const colors=['#e746a5','#36c6d8','#efc45c','#7650bd'];let ready=false;const pads=colors.map((c,i)=>{const b=button(['Pink','Cyan','Gold','Violet'][i],()=>{if(!ready||session!==s)return;L.answer(s,i);title.textContent='Cue '+s.index+'/'+a.sequence.length;if(s.done)finish(s);},grid);b.style.background=c;b.disabled=true;return b;});const token=epoch;
 (async()=>{for(const i of a.sequence){if(epoch!==token||session!==s)return;pads[i].classList.add('active');await new Promise(r=>setTimeout(r,480));pads[i].classList.remove('active');await new Promise(r=>setTimeout(r,170));}if(epoch!==token||session!==s)return;ready=true;pads.forEach(b=>b.disabled=false);title.textContent='Your turn. Repeat the cues.';})();
}
function near(){return HERO_SITES.map(s=>({s,d:Math.hypot(position.x-door(s).x,position.z-door(s).z)})).filter(x=>x.d<13).sort((a,b)=>a.d-b.d)[0]?.s;}
function harbor(){if(shared&&!persist()){say('Could not save. Try again.');return;}location.href=new URL('./index.html',document.baseURI).href;}
function interact(){if(panel){close();return;}const s=near();if(!s){say('Approach a named entrance.');return;}open(s.name,s.npc+': '+({bellhop:'Welcome to Grand Aurora. Help our guests find their rooms.',arcade:'Ready for a skill challenge?',odds:'Learn probability without risking your money.',cue:'The show is almost ready. We need your timing.',repair:'We keep the Strip’s lights running.',transit:'The Harbor shuttle is ready.',housing:'A quieter place to call home.'}[s.activity]||'Welcome to the Strip. How can we help?'));
 if(L.ACTIVITIES[s.activity])button('Start '+L.ACTIVITIES[s.activity].name,()=>activity(s.activity));
 if(s.activity==='transit')button('Return to Fishing Harbor',harbor);
 if(s.activity==='housing'){const cost=L.HOMES[s.id];button(progress.homes.includes(s.id)?'Rest at home':'Buy home · '+cost+' DB',()=>{const ok=progress.homes.includes(s.id)?L.rest(game):L.buyHome(game,s.id);if(ok)persist();say(ok?'Saved.':'Not enough DreamBucks.');close();});}
 if(['hotel','clinic'].includes(s.activity))button('Rest / recover energy',()=>{L.rest(game);persist();close();say('Energy restored.');});
 if(s.activity==='fuel')button('Market snack · 10 DB',()=>{if(game.money<10)return say('Not enough DreamBucks.');game.money-=10;game.stats.hunger=Math.min(100,(game.stats.hunger||0)+25);persist();close();say('Snack purchased.');});
 if(['prizes','exchange'].includes(s.activity))button('View tickets',()=>say(progress.tickets+' earned arcade tickets. Prize inventory coming next.'));
}
function destinations(){open('Strip destinations','Choose a landmark to mark on the map.');for(const s of HERO_SITES)button(s.name,()=>{tracked={...door(s),name:s.name};close();});}
const k=s=>({ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d'}[s]||s.toLowerCase());
addEventListener('keydown',e=>{if(e.target instanceof HTMLInputElement||e.ctrlKey||e.metaKey||e.altKey)return;const v=k(e.key);keys.add(v);if(e.repeat)return;if(v==='e')interact();if(v==='m')destinations();if(v==='v')yaw+=Math.PI/2;if(v==='escape')close();});
addEventListener('keyup',e=>keys.delete(k(e.key)));addEventListener('blur',()=>keys.clear());
for(const b of document.querySelectorAll('[data-key]')){b.onpointerdown=e=>{keys.add(b.dataset.key);b.setPointerCapture(e.pointerId);};for(const type of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(type,()=>keys.delete(b.dataset.key));}
$('interact').onclick=interact;$('destinations').onclick=destinations;$('view').onclick=()=>yaw+=Math.PI/2;$('return').onclick=()=>{open('Harbor shuttle','Return to your saved Harbor position.');button('Travel',harbor);};
function radar(){const c=$('radar'),ctx=c.getContext('2d'),scale=0.067,X=x=>80+(x-position.x)*scale,Z=z=>80+(z-position.z)*scale;ctx.fillStyle='#211b32';ctx.fillRect(0,0,160,160);ctx.strokeStyle='#a5a0aa';ctx.lineWidth=1.5;for(const r of ROADS){ctx.beginPath();r.points.forEach(([x,z],i)=>i?ctx.lineTo(X(x),Z(z)):ctx.moveTo(X(x),Z(z)));ctx.stroke();}for(const s of HERO_SITES){ctx.fillStyle='#d6b675';ctx.fillRect(X(s.x)-1.5,Z(s.z)-1.5,3,3);}if(tracked){ctx.fillStyle='#36c6d8';ctx.fillRect(X(tracked.x)-3,Z(tracked.z)-3,6,6);$('target').textContent=tracked.name+' · '+Math.round(Math.hypot(tracked.x-position.x,tracked.z-position.z))+'m';}ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(80,80,3,0,Math.PI*2);ctx.fill();}
let last=performance.now(),time=0,frames=0;function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000);last=now;time+=dt;let x=0,z=0;if(!panel){x=(keys.has('d')?1:0)-(keys.has('a')?1:0);z=(keys.has('s')?1:0)-(keys.has('w')?1:0);const l=Math.hypot(x,z);if(l){const speed=keys.has('shift')?28:12,dx=x/l*speed*dt,dz=z/l*speed*dt;if(walkable(position.x+dx,position.z))position.x+=dx;if(walkable(position.x,position.z+dz))position.z+=dz;player.group.rotation.y=Math.atan2(x,z);}}
 player.group.position.set(position.x,0,position.z);const gait=x||z?Math.sin(time*9)*.55:0;if(player.parts?.leftLeg){player.parts.leftLeg.rotation.x=gait;player.parts.rightLeg.rotation.x=-gait;player.parts.leftArm.rotation.x=-gait;player.parts.rightArm.rotation.x=gait;}
 const target=new THREE.Vector3(position.x,3,position.z);camera.position.set(position.x+Math.sin(yaw)*26,17,position.z+Math.cos(yaw)*26);camera.lookAt(target);
 if(frames++%8===0){radar();$('stats').textContent=Math.floor(game.money)+' DB · '+progress.tickets+' tickets · '+(shared?'Shared save':'Preview');$('hint').textContent=near()?'E · '+near().name:'Follow the streets or choose a destination on the map.';}renderer.render(scene,camera);}
requestAnimationFrame(frame);addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();});
window.__casinoStrip={get report(){return assets?{...assets.assetReport,sites:assets.sites,roads:assets.roads,npcs:npcs.length}:null;},get position(){return {...position}},get shared(){return shared},get progress(){return {...progress}}};
