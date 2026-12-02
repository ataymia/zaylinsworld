// Gantry crane: independent trolley, gantry and hoist controls, real cargo
// swing, low-height obstruction and controlled placement. Three cargo lifts.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const axis=v=>Number.isFinite(v)?clamp(v,-1,1):0;
const dayOf=s=>Math.max(1,Math.floor(Number(s.day)||1));
export const CRANE_LOADS=Object.freeze([
 Object.freeze({id:'salmon',label:'Salmon pallet',color:'#ee957e',source:{x:20,y:22},target:{x:78,y:76},mass:1}),
 Object.freeze({id:'ice',label:'Ice container',color:'#8ad7ec',source:{x:20,y:50},target:{x:78,y:48},mass:1.4}),
 Object.freeze({id:'nets',label:'Net bundle',color:'#e1c28a',source:{x:20,y:78},target:{x:78,y:20},mass:.75}),
]);
export const CRANE_OBSTACLE=Object.freeze({minX:44,maxX:56,minY:18,maxY:82,clearance:45});
export function craneRecord(state){
 const f=state.fishing||(state.fishing={}),o=f.dockCrane||{};
 const n=v=>Number.isFinite(v)?Math.max(0,Math.floor(v)):0;
 const record={attempts:n(o.attempts),completed:n(o.completed),totalEarnings:n(o.totalEarnings),bestQuality:clamp(n(o.bestQuality),0,100),lastDay:Number.isInteger(o.lastDay)&&o.lastDay>0?o.lastDay:null};
 f.dockCrane=record;return record;
}
export function startDockCrane(state){
 const record=craneRecord(state),day=dayOf(state);
 if(record.lastDay!==null&&record.lastDay>=day)return {error:'already-worked'};
 return {day,phase:'countdown',countdown:3,remaining:125,index:0,loaded:0,quality:100,collisions:0,errors:0,
  x:20,y:22,height:0,vx:0,vy:0,hoistSpeed:0,swingX:0,swingY:0,swingVX:0,swingVY:0,carrying:false,contact:false,finished:false};
}
export function craneLoadPosition(s){return {x:s.x+s.swingX,y:s.y+s.swingY};}
function finish(state,s,reason){
 if(s.finished)return {type:'inactive'};
 s.finished=true;s.phase='finished';s.reason=reason;
 const record=craneRecord(state),duplicate=record.lastDay!==null&&record.lastDay>=s.day;
 const quality=clamp(Math.round(s.quality),0,100),success=reason==='complete'&&s.loaded===CRANE_LOADS.length&&quality>=40;
 const payout=success&&!duplicate?50+Math.floor(quality*.65):0;
 if(!duplicate){record.lastDay=s.day;record.attempts++;if(success){record.completed++;record.totalEarnings+=payout;record.bestQuality=Math.max(record.bestQuality,quality);state.money=(Number(state.money)||0)+payout;if(state.stats){state.stats.energy=Math.max(0,(Number(state.stats.energy)||0)-8);state.stats.smarts=Math.min(100,(Number(state.stats.smarts)||0)+2);}}}
 return {type:'finished',success,reason,payout,quality,loaded:s.loaded,collisions:s.collisions,errors:s.errors};
}
export function cancelDockCrane(s){if(!s||s.finished)return {type:'inactive'};s.finished=true;s.phase='cancelled';return {type:'cancelled'};}
export function stepDockCrane(state,s,dt,input={}){
 if(!s||s.finished)return {type:'inactive'};
 const t=Number.isFinite(dt)?clamp(dt,0,.05):0;if(t===0)return {type:'running'};
 if(s.phase==='countdown'){s.countdown=Math.max(0,s.countdown-t);if(s.countdown<=1e-6)s.phase='active';return {type:'running'};}
 s.remaining=Math.max(0,s.remaining-t);
 if(s.remaining<=1e-6)return finish(state,s,'timeout');
 const load=CRANE_LOADS[s.index],mass=s.carrying?load.mass:1;
 const oldVX=s.vx,oldVY=s.vy;
 const response=Math.min(1,t*4/mass);
 // Neutral input actively brakes the gantry, including heavy loads.
 const brake=Math.min(1,t*8);
 s.vx+=(axis(input.x)*26/mass-s.vx)*(axis(input.x)===0?brake:response);
 s.vy+=(axis(input.y)*26/mass-s.vy)*(axis(input.y)===0?brake:response);
 s.hoistSpeed+=(axis(input.hoist)*40-s.hoistSpeed)*Math.min(1,t*8);
 s.height=clamp(s.height+s.hoistSpeed*t,0,100);
 const nx=clamp(s.x+s.vx*t,5,95),ny=clamp(s.y+s.vy*t,6,94);
 if(s.carrying){
  // The load is a damped pendulum. Rapid acceleration moves it off the hook.
  s.swingVX+=(-s.swingX*7-s.swingVX*2.8-(s.vx-oldVX)*2.2/t)*t;
  s.swingVY+=(-s.swingY*7-s.swingVY*2.8-(s.vy-oldVY)*2.2/t)*t;
  s.swingX=clamp(s.swingX+s.swingVX*t,-15,15);
  s.swingY=clamp(s.swingY+s.swingVY*t,-15,15);
 }
 const px=nx+s.swingX,py=ny+s.swingY;
 const o=CRANE_OBSTACLE;
 const blocked=s.carrying&&s.height<o.clearance&&px>=o.minX-2&&px<=o.maxX+2&&py>=o.minY-2&&py<=o.maxY+2;
 if(blocked){if(!s.contact){s.collisions++;s.quality=clamp(s.quality-15,0,100);}s.vx=0;s.vy=0;}
 else{s.x=nx;s.y=ny;}
 // Once released, the empty hook must not inherit the previous load's swing.
 s.contact=blocked;
 if(!s.carrying){s.swingX=s.swingY=s.swingVX=s.swingVY=0;}
 if(s.carrying){const sway=Math.hypot(s.swingX,s.swingY);if(sway>8)s.quality=clamp(s.quality-(sway-8)*.5*t,0,100);}
 if(s.quality<40)return finish(state,s,'cargo-damaged');
 return {type:'running'};
}
export function actDockCrane(state,s){
 if(!s||s.finished||s.phase!=='active')return {type:'inactive'};
 if(s.remaining<=0)return finish(state,s,'timeout');
 const load=CRANE_LOADS[s.index],point=craneLoadPosition(s),target=s.carrying?load.target:load.source;
 const stable=Math.hypot(s.vx,s.vy)<3&&Math.hypot(s.swingVX,s.swingVY)<5;
 if(s.height>8||Math.hypot(point.x-target.x,point.y-target.y)>6||!stable){
  s.errors++;s.quality=clamp(s.quality-4,0,100);
  if(s.quality<40)return finish(state,s,'cargo-damaged');
  return {type:'align',message:'Lower the hook and stop within the highlighted circle.'};
 }
 if(!s.carrying){s.carrying=true;return {type:'attached'};}
 s.carrying=false;s.loaded++;s.index++;s.swingX=s.swingY=s.swingVX=s.swingVY=0;
 if(s.loaded===CRANE_LOADS.length)return finish(state,s,'complete');
 return {type:'delivered'};
}
