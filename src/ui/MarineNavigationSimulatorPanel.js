import {MARINE_NAVIGATION_GATES,MARINE_NAVIGATION_HAZARDS} from '../runtime/MarineNavigationSimulator.js';

let panel=null,canvas=null,context=null,statusNode=null,statsNode=null;
let throttleInput=null,rudderInput=null,throttleValue=null,rudderValue=null;
let resultBox=null,resultTitle=null,resultText=null,cancelButton=null,startButton=null,replayButton=null;
let cancelAction=null,replayAction=null,startAction=null,previousFocus=null,currentSession=null;
let lastPlayedEvent='',lastPlayedPhase='';
const heldKeys=new Set();
const KEY_MAP=new Set(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright']);
let audioContext=null;
function clearHeld(){heldKeys.clear();}
function keyDown(event){
 const key=String(event.key||'').toLowerCase();
 if(!panel||panel.style.display!=='block'||!KEY_MAP.has(key))return;
 event.preventDefault();heldKeys.add(key);
}
function keyUp(event){
 const key=String(event.key||'').toLowerCase();
 if(panel&&panel.style.display==='block'&&KEY_MAP.has(key)){event.preventDefault();heldKeys.delete(key);}
}
function tone(frequency){
 try{
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return;
  audioContext??=new Audio();
  if(audioContext.state==='suspended')audioContext.resume();
  const oscillator=audioContext.createOscillator(),gain=audioContext.createGain();
  oscillator.frequency.value=frequency;gain.gain.setValueAtTime(.035,audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(.001,audioContext.currentTime+.12);
  oscillator.connect(gain);gain.connect(audioContext.destination);
  oscillator.start();oscillator.stop(audioContext.currentTime+.12);
 }catch{}
}
function element(tag,text){
 const node=document.createElement(tag);
 if(text!==undefined)node.textContent=text;
 return node;
}
function button(label,action){
 const node=element('button',label);node.type='button';
 Object.assign(node.style,{padding:'10px 14px',border:'1px solid #79d8cc',
  borderRadius:'10px',background:'#17495b',color:'#f4fffd',fontWeight:'700',
  cursor:'pointer',minHeight:'42px'});
 node.addEventListener('click',action);return node;
}
function buildPanel(){
 panel=element('section');panel.id='zw-marine-navigation-simulator';
 panel.tabIndex=-1;panel.setAttribute('role','dialog');
 panel.setAttribute('aria-label','Maritime Academy helm simulator');
 panel.setAttribute('aria-modal','true');
 Object.assign(panel.style,{position:'fixed',top:'50%',left:'50%',transform:'translate(-50%,-50%)',
  width:'min(650px,96vw)',maxHeight:'94vh',overflowY:'auto',overscrollBehavior:'contain',
  boxSizing:'border-box',padding:'18px',zIndex:'188',border:'2px solid #79d8cc',
  borderRadius:'18px',background:'rgba(7,26,39,.98)',color:'#f3f8f5',
  fontFamily:'system-ui',boxShadow:'0 18px 48px #000b',textAlign:'center',
  pointerEvents:'auto',display:'none'});
 const heading=element('h2','🧭 Maritime Academy · Helm Simulator');
 heading.style.cssText='font-size:21px;margin:0 0 5px';
 const intro=element('p','Pilot the training launch through four channel gates. Keep your speed controlled and avoid reefs.');
 intro.style.cssText='font-size:13px;color:#c1d9dc;margin:4px 0 12px;line-height:1.4';
 canvas=element('canvas');canvas.width=520;canvas.height=300;
 canvas.style.cssText='display:block;width:100%;height:auto;border:1px solid #3b7180;border-radius:12px;background:#071c2a;touch-action:pan-y';
 context=canvas.getContext('2d');
 statusNode=element('p','Instructions: clear four channel gates in order.');
 statusNode.setAttribute('aria-live','polite');
 statusNode.style.cssText='font-size:13px;color:#a9f1e6;min-height:20px;margin:8px 0 4px';
 statsNode=element('p','Time 80s · Speed 0.0 · Heading 000° · Gates 0/4 · Score 0');
 statsNode.setAttribute('aria-live','polite');
 statsNode.style.cssText='font-size:12px;color:#d7e8e9;margin:4px 0 10px;font-variant-numeric:tabular-nums';
 const controls=element('div');
 controls.style.cssText='display:flex;gap:12px;flex-wrap:wrap;justify-content:center;align-items:center';
 const makeRange=(label,min,max,step,value)=>{
  const wrap=element('label');wrap.style.cssText='display:flex;flex:1 1 220px;min-width:190px;gap:8px;align-items:center;justify-content:center;font-size:13px';
  const name=element('span',label);name.style.fontWeight='700';
  const input=element('input');input.type='range';input.min=String(min);input.max=String(max);input.step=String(step);input.value=String(value);
  input.style.cssText='width:100%;min-width:100px;accent-color:#65d9c7';
  const valueNode=element('output',String(value));valueNode.style.cssText='width:42px;font-variant-numeric:tabular-nums';
  input.addEventListener('input',()=>{valueNode.textContent=Number(input.value).toFixed(2);});
  wrap.append(name,input,valueNode);controls.append(wrap);
  return {input,valueNode};
 };
 const throttle=makeRange('THROTTLE',-1,1,.05,0);
 const rudder=makeRange('RUDDER',-1,1,.05,0);
 throttleInput=throttle.input;throttleValue=throttle.valueNode;
 rudderInput=rudder.input;rudderValue=rudder.valueNode;
 const buttons=element('div');buttons.style.cssText='display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin:10px 0';
 buttons.append(button('Neutral throttle',()=>{throttleInput.value='0';throttleValue.textContent='0.00';}));
 buttons.append(button('Center rudder',()=>{rudderInput.value='0';rudderValue.textContent='0.00';}));
 const help=element('p','Keyboard: W/S throttle · A/D rudder · Arrow keys also work. Touch: move the two sliders. Cross each gate with a steady heading and safe speed.');
 help.style.cssText='font-size:12px;color:#b8d1d5;line-height:1.45;margin:6px 0 10px';
 startButton=button('Start Navigation Run',()=>{tone(520);startAction?.();});
 resultBox=element('div');resultBox.hidden=true;
 resultBox.style.cssText='padding:12px;border:1px solid #4b8c8c;border-radius:12px;background:#103b49;margin:10px 0';
 resultTitle=element('h3','Course result');resultTitle.style.cssText='margin:0 0 5px;font-size:18px';
 resultText=element('p','');resultText.style.cssText='margin:0 0 10px;font-size:13px;line-height:1.4';
 const resultButtons=element('div');resultButtons.style.cssText='display:flex;gap:8px;justify-content:center;flex-wrap:wrap';
 replayButton=button('Replay in 8s',()=>{if(!replayButton.disabled)replayAction?.();});
 resultButtons.append(replayButton,button('Leave simulator',()=>cancelAction?.()));
 resultBox.append(resultTitle,resultText,resultButtons);
 cancelButton=button('Exit simulator',()=>cancelAction?.());
 panel.append(heading,intro,canvas,statusNode,statsNode,controls,buttons,help,startButton,resultBox,cancelButton);
 panel.onkeydown=(event)=>{
  if(event.key==='Escape'){event.preventDefault();event.stopPropagation();cancelAction?.();return;}
  if(event.key!=='Tab')return;
  const focusable=Array.from(panel.querySelectorAll('button:not([disabled]),input:not([disabled])'));
  if(!focusable.length)return;
  const first=focusable[0],last=focusable[focusable.length-1];
  if(event.shiftKey&&(document.activeElement===first||!panel.contains(document.activeElement))){
   event.preventDefault();first===last?first.focus():last.focus();
  }else if(!event.shiftKey&&(document.activeElement===last||!panel.contains(document.activeElement))){
   event.preventDefault();first.focus();
  }
 };
 window.addEventListener('keydown',keyDown,true);
 window.addEventListener('keyup',keyUp,true);
 window.addEventListener('blur',clearHeld);
 document.body.appendChild(panel);
}
function drawChart(session){
 if(!context||!canvas)return;
 const ctx=context,w=canvas.width,h=canvas.height;
 const left=24,top=14,plotW=w-48,plotH=h-28;
 const px=x=>left+(x+30)/60*plotW;
 const py=z=>top+(135-z)/140*plotH;
 ctx.clearRect(0,0,w,h);ctx.fillStyle='#071c2a';ctx.fillRect(0,0,w,h);
 ctx.strokeStyle='rgba(143,196,202,.16)';ctx.lineWidth=1;
 for(let x=-30;x<=30;x+=10){ctx.beginPath();ctx.moveTo(px(x),top);ctx.lineTo(px(x),top+plotH);ctx.stroke();}
 for(let z=0;z<=130;z+=10){ctx.beginPath();ctx.moveTo(left,py(z));ctx.lineTo(left+plotW,py(z));ctx.stroke();}
 ctx.strokeStyle='#6aa9a7';ctx.lineWidth=2;ctx.setLineDash([5,5]);
 for(const x of [-28,28]){ctx.beginPath();ctx.moveTo(px(x),py(-5));ctx.lineTo(px(x),py(130));ctx.stroke();}
 ctx.setLineDash([]);
 for(const hazard of MARINE_NAVIGATION_HAZARDS){
  ctx.beginPath();ctx.arc(px(hazard.x),py(hazard.z),hazard.radius/60*plotW,0,Math.PI*2);
  ctx.fillStyle='rgba(211,103,83,.35)';ctx.fill();ctx.strokeStyle='#d77a65';ctx.stroke();
 }
 MARINE_NAVIGATION_GATES.forEach((gate,index)=>{
  const y=py(gate.z);ctx.beginPath();ctx.moveTo(px(gate.x-gate.halfWidth),y);ctx.lineTo(px(gate.x+gate.halfWidth),y);
  ctx.lineWidth=index<session.nextGate?5:index===session.nextGate?6:3;
  ctx.strokeStyle=index<session.nextGate?'#55d69b':index===session.nextGate?'#ffd36a':'#4e9cae';ctx.stroke();
  ctx.fillStyle='#d8f3ee';ctx.font='11px system-ui';ctx.fillText(String(index+1),px(gate.x+gate.halfWidth)+4,y+4);
 });
 if(session.trail?.length>1){
  ctx.beginPath();session.trail.forEach((point,index)=>index?ctx.lineTo(px(point.x),py(point.z)):ctx.moveTo(px(point.x),py(point.z)));
  ctx.strokeStyle='#78d8c9';ctx.lineWidth=2;ctx.stroke();
 }
 ctx.save();ctx.translate(px(session.x),py(session.z));ctx.rotate(session.heading);
 ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(7,8);ctx.lineTo(0,5);ctx.lineTo(-7,8);ctx.closePath();
 ctx.fillStyle='#fff3b0';ctx.fill();ctx.strokeStyle='#1b2930';ctx.lineWidth=1.5;ctx.stroke();ctx.restore();
 ctx.fillStyle='#d6eeeb';ctx.font='bold 12px system-ui';ctx.fillText('N',w-27,18);
}
export function showMarineNavigationSimulatorPanel(session,{start,cancel,replay}={}){
 if(!panel)buildPanel();
 if(panel.style.display!=='block')previousFocus=document.activeElement;
 currentSession=session;startAction=start;cancelAction=cancel;replayAction=replay;
 panel.style.display='block';heldKeys.clear();
 throttleInput.disabled=true;rudderInput.disabled=true;
 throttleInput.value='0';rudderInput.value='0';
 throttleValue.textContent='0.00';rudderValue.textContent='0.00';
 resultBox.hidden=true;startButton.hidden=false;cancelButton.hidden=false;
 lastPlayedEvent=session.lastEvent;lastPlayedPhase=session.phase;
 updateMarineNavigationSimulatorPanel(session);
 startButton.focus();
}
export function clearMarineNavigationSimulatorInput(){clearHeld();}
export function getMarineNavigationSimulatorInput(){
 const throttleKey=(heldKeys.has('w')||heldKeys.has('arrowup')?1:0)-(heldKeys.has('s')||heldKeys.has('arrowdown')?1:0);
 const rudderKey=(heldKeys.has('d')||heldKeys.has('arrowright')?1:0)-(heldKeys.has('a')||heldKeys.has('arrowleft')?1:0);
 return {throttle:throttleKey||Number(throttleInput?.value||0),
  rudder:rudderKey||Number(rudderInput?.value||0)};
}
export function updateMarineNavigationSimulatorPanel(session){
 if(!panel||panel.style.display!=='block'||!session)return;
 currentSession=session;drawChart(session);
 const heading=((session.heading*180/Math.PI)%360+360)%360;
 statsNode.textContent='Time '+Math.max(0,Math.ceil(session.duration-session.elapsed))+'s · Speed '+session.speed.toFixed(1)+
  ' · Heading '+String(Math.round(heading)).padStart(3,'0')+'° · Gates '+session.passed+'/4 · Score '+session.score;
 const finished=session.phase==='success'||session.phase==='fail';
 const active=session.phase==='active';
 startButton.hidden=session.phase!=='instructions';
 cancelButton.hidden=finished;
 throttleInput.disabled=!active;rudderInput.disabled=!active;
 if(session.phase==='instructions')statusNode.textContent='Instructions: use throttle and rudder to cross all four numbered gates. Avoid the red reef zones and keep speed between 1.5 and 9 at each gate.';
 else if(session.phase==='countdown')statusNode.textContent='Launching in '+Math.ceil(session.countdownRemaining)+'…';
 else statusNode.textContent=session.lastEvent;
 if(session.lastEvent!==lastPlayedEvent){
  if(session.lastEvent.includes('cleared'))tone(740);
  else if(session.lastEvent.includes('missed')||session.lastEvent.includes('contact'))tone(180);
  lastPlayedEvent=session.lastEvent;
 }
 if(session.phase!==lastPlayedPhase){
  if(session.phase==='active'&&lastPlayedPhase==='countdown')clearHeld();
  if(session.phase==='active')tone(520);
  else if(session.phase==='success')tone(880);
  else if(session.phase==='fail')tone(140);
  lastPlayedPhase=session.phase;
 }
 resultBox.hidden=!finished;
 if(finished){
  resultTitle.textContent=session.phase==='success'?'🏆 Course cleared':'⚠️ Training ended';
  const remaining=Math.ceil(session.cooldownRemaining||0);
  resultText.textContent=session.reason+' Final score '+session.score+'/1000 · Gates '+session.passed+'/4 · Contacts '+session.collisions+'. '+
   (remaining>0?'Replay available in '+remaining+' seconds.':'Replay is ready.');
  replayButton.disabled=remaining>0;
  replayButton.textContent=remaining>0?'Replay in '+remaining+'s':'Replay course';
  replayButton.style.opacity=remaining>0?'.55':'1';
  replayButton.style.cursor=remaining>0?'not-allowed':'pointer';
 }
}
export function hideMarineNavigationSimulatorPanel(){
 if(!panel)return;
 panel.style.display='none';clearHeld();currentSession=null;
 const restore=previousFocus;previousFocus=null;
 if(restore?.isConnected&&typeof restore.focus==='function')restore.focus();
}
