import {CRANE_LOADS,CRANE_OBSTACLE,craneLoadPosition} from '../runtime/HarborDockCrane.js';
let root,canvas,ctx,status,actionButton,closeButton,pad,actionFn,closeFn;
const pointers=new Map();
const clamp=v=>Math.max(-1,Math.min(1,v));
function setup(){
 root=document.createElement('section');root.id='zw-harbor-dock-crane';
 root.setAttribute('role','dialog');root.setAttribute('aria-label','Harbor gantry crane shift');
 root.style.cssText='position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:min(700px,96vw);max-height:94vh;overflow:auto;box-sizing:border-box;padding:14px;z-index:186;border:2px solid #68c9ca;border-radius:16px;background:#0e303f;color:#effcff;font:600 13px system-ui;box-shadow:0 12px 40px #000b';
 const heading=document.createElement('h2');heading.textContent='CANNERY · GANTRY CRANE';heading.style.margin='0 0 5px';root.append(heading);
 status=document.createElement('div');status.setAttribute('aria-live','polite');status.style.cssText='margin:8px 0;line-height:1.5;white-space:pre-line';root.append(status);
 canvas=document.createElement('canvas');canvas.width=640;canvas.height=350;canvas.style.cssText='width:100%;height:auto;background:#143a46;border-radius:10px;display:block';canvas.setAttribute('aria-label','Gantry crane yard, source pallets, obstruction, hook, swing and delivery platforms');root.append(canvas);ctx=canvas.getContext('2d');
 pad=document.createElement('div');pad.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin-top:10px';
 const makeButton=(label)=>{const button=document.createElement('button');button.type='button';button.textContent=label;button.style.cssText='min-height:44px;min-width:48px;padding:6px 12px;border:1px solid #6ac9ca;border-radius:9px;background:#225766;color:white;font:700 13px system-ui;touch-action:none';return button;};
 for(const [label,x,y,h] of [['←',-1,0,0],['→',1,0,0],['↑',0,-1,0],['↓',0,1,0],['HOIST +',0,0,1],['HOIST −',0,0,-1]]){
  const button=makeButton(label);
  button.addEventListener('pointerdown',e=>{e.preventDefault();pointers.set(e.pointerId,{x,y,h});button.setPointerCapture?.(e.pointerId);});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(event,e=>pointers.delete(e.pointerId));
  pad.append(button);
 }
 actionButton=makeButton('ATTACH / RELEASE');actionButton.addEventListener('click',()=>actionFn?.());pad.append(actionButton);root.append(pad);
 closeButton=makeButton('Cancel shift');closeButton.style.marginTop='8px';closeButton.addEventListener('click',()=>closeFn?.());root.append(closeButton);
 const help=document.createElement('p');help.textContent='WASD / arrows: gantry and trolley · Q/E: lower/raise · Space: attach or release. Raise above 45 before crossing the central barrier. Lower below 8 and stop precisely over the highlighted circle.';root.append(help);document.body.append(root);
}
export function getDockCraneInput(){let x=0,y=0,hoist=0;for(const p of pointers.values()){x+=p.x;y+=p.y;hoist+=p.h;}return {x:clamp(x),y:clamp(y),hoist:clamp(hoist)};}
const px=x=>28+x*5.8,py=y=>28+y*2.9;
function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
function circle(x,y,r,color){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.strokeStyle=color;ctx.lineWidth=3;ctx.stroke();}
function text(s,x,y,color='#f0faff'){ctx.fillStyle=color;ctx.font='bold 13px system-ui';ctx.fillText(s,x,y);}
export function updateDockCranePanel(s){
 if(!ctx||!s||s.finished)return;
 const load=CRANE_LOADS[s.index],point=craneLoadPosition(s);
 status.textContent=s.phase==='countdown'?'Shift begins in '+Math.ceil(s.countdown):'Time '+Math.ceil(s.remaining)+'s · Cargo '+s.loaded+'/3 · Quality '+Math.round(s.quality)+' · Hoist '+Math.round(s.height)+'%';
 actionButton.textContent=s.carrying?'RELEASE (SPACE)':'ATTACH (SPACE)';actionButton.disabled=s.phase!=='active';
 rect(0,0,640,350,'#153d48');
 rect(px(5),py(6),522,255,'#31505a');
 const o=CRANE_OBSTACLE;rect(px(o.minX),py(o.minY),(o.maxX-o.minX)*5.8,(o.maxY-o.minY)*2.9,'#b46545');text('CLEARANCE 45',px(44)-35,py(12),'#ffdfb9');
 for(const [i,item] of CRANE_LOADS.entries()){
  const src=item.source,dst=item.target;circle(px(dst.x),py(dst.y),22,item.color);text(item.id.toUpperCase(),px(dst.x)-22,py(dst.y)+4);
  if(i>=s.index&&!(i===s.index&&s.carrying)){rect(px(src.x)-16,py(src.y)-11,32,22,item.color);text(item.id.toUpperCase(),px(src.x)-20,py(src.y)+30);}
  if(i<s.index)rect(px(dst.x)-16,py(dst.y)-11,32,22,item.color);
 }
 const target=s.carrying?load.target:load.source;circle(px(target.x),py(target.y),29,'#ffff9a');
 rect(px(s.x)-4,15,8,302,'#9faeb0');rect(20,py(s.y)-4,600,8,'#849fa4');
 const hookX=px(s.x),hookY=py(s.y),cargoX=px(point.x),cargoY=py(point.y);
 ctx.beginPath();ctx.moveTo(hookX,hookY);ctx.lineTo(cargoX,cargoY);ctx.strokeStyle='#f4d985';ctx.lineWidth=3;ctx.stroke();
 circle(hookX,hookY,9,'#ffffff');if(s.carrying)rect(cargoX-17,cargoY-12,34,24,load.color);
 rect(18,326,600,12,'#071c26');rect(18,326,6*s.height,12,s.height>=45?'#79e6b2':'#f0ba78');
 text('HOIST '+Math.round(s.height)+'%  ·  SWAY '+Math.round(Math.hypot(s.swingX,s.swingY))+'m',18,319);
 if(s.phase==='countdown'){rect(250,125,140,75,'#0b202c');text('START IN '+Math.ceil(s.countdown),278,169);}
}
export function showDockCranePanel(s,handlers){
 if(!root)setup();pointers.clear();actionFn=handlers.action;closeFn=handlers.cancel;root.style.display='block';canvas.style.display='block';pad.style.display='flex';closeButton.textContent='Cancel shift';updateDockCranePanel(s);
}
export function showDockCraneResult(result,close){
 if(!root)setup();pointers.clear();actionFn=null;closeFn=close;canvas.style.display='none';pad.style.display='none';root.style.display='block';closeButton.textContent='Close results';
 status.textContent=(result.success?'SHIFT COMPLETE':'SHIFT FAILED')+'\nLoaded: '+result.loaded+'/3 · Quality: '+result.quality+'/100\nContacts: '+result.collisions+' · Alignment errors: '+result.errors+'\nWages: '+result.payout+' DreamBucks\nReturn next in-game day for another shift.';
}
export function hideDockCranePanel(){if(root)root.style.display='none';pointers.clear();actionFn=closeFn=null;}
