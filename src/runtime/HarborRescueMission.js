import { HARBOR_BOAT_DOCK,HARBOR_WATER_BOUNDS,boatObstructed,canDockBoat } from './HarborBoatLife.js';
export const RESCUE_SITES=Object.freeze([
 Object.freeze({x:880,z:-3260,label:'East Channel distress call'}),
 Object.freeze({x:-760,z:-3290,label:'West Breakwater distress call'}),
]);
export const RESCUE_LIMIT=240;
const day=s=>Math.max(1,Math.floor(Number(s.day)||1));
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const finite=(p)=>Number.isFinite(p?.x)&&Number.isFinite(p?.z);
const validBoat=(s,b)=>b?.riding&&finite(b)&&(b.owned||b.rentalDay===day(s))&&b.fuel>0&&b.hull>0;
export function rescueRecord(state){
 const f=state.fishing||(state.fishing={});
 const old=f.harborRescue||{};
 const count=n=>Number.isFinite(n)?Math.max(0,Math.floor(n)):0;
 f.harborRescue={attempts:count(old.attempts),completed:count(old.completed),
  totalEarnings:count(old.totalEarnings),bestScore:Math.min(100,count(old.bestScore)),
  lastDay:Number.isInteger(old.lastDay)&&old.lastDay>0?old.lastDay:null};
 return f.harborRescue;
}
export function startHarborRescue(state){
 const b=state.boating,rec=rescueRecord(state);
 if(!state.marineAcademy?.certified)return {error:'certificate'};
 if(!validBoat(state,b)||(b.boatId&&b.boatId!=='marina')||!canDockBoat(b)||b.fuel<25||b.hull<35)return {error:'marina'};
 if(rec.lastDay!==null&&rec.lastDay>=day(state))return {error:'already-worked'};
 const target=RESCUE_SITES[(day(state)-1)%RESCUE_SITES.length];
 return {day:day(state),target,tow:{x:target.x,z:target.z},phase:'approach',remaining:RESCUE_LIMIT,quality:100,collisions:0,finished:false};
}
function terminal(state,s,b){
 if(s.finished)return 'inactive';
 if(!validBoat(state,b))return 'boat-unavailable';
 if(s.remaining<=0)return 'timeout';
 if(s.quality<=0)return 'tow-damaged';
 return null;
}
function finish(state,s,reason){
 if(s.finished)return {type:'inactive'};
 s.finished=true;s.phase=reason==='complete'?'success':'failed';
 const rec=rescueRecord(state),score=Math.round(clamp(s.quality,0,100));
 const duplicate=rec.lastDay!==null&&rec.lastDay>=s.day;
 const payout=reason==='complete'&&!duplicate?45+Math.floor(score*.65):0;
 if(!duplicate){
  rec.lastDay=s.day;rec.attempts++;
  if(payout){rec.completed++;rec.totalEarnings+=payout;rec.bestScore=Math.max(rec.bestScore,score);state.money=(Number(state.money)||0)+payout;}
 }
 return {type:'finished',success:reason==='complete',reason,score,payout};
}
export function cancelHarborRescue(s){if(s&&!s.finished){s.finished=true;s.phase='cancelled';}return {type:'cancelled'};}
export function rescueStatus(s,b){
 if(!s||s.finished||!finite(b))return {ready:false,distance:Infinity};
 const target=s.phase==='approach'?s.target:HARBOR_BOAT_DOCK;
 const distance=Math.hypot(b.x-target.x,b.z-target.z),speed=Math.abs(b.speed);
 const ready=Number.isFinite(speed)&&speed<=1.8&&distance<=(s.phase==='approach'?27:38)
  &&(s.phase==='approach'||Math.hypot(s.tow.x-b.x,s.tow.z-b.z)<=32);
 return {ready,distance,target};
}
export function actHarborRescue(state,s,b){
 if(!s||s.finished)return {type:'inactive'};
 const failure=terminal(state,s,b);if(failure)return finish(state,s,failure);
 const status=rescueStatus(s,b);
 if(!status.ready)return {type:'not-ready',distance:status.distance};
 if(s.phase==='approach'){s.phase='tow';return {type:'attached'};}
 return finish(state,s,'complete');
}
export function stepHarborRescue(state,s,b,dt,boatStep={}){
 if(!s||s.finished)return {type:'inactive'};
 const t=typeof dt==='number'&&Number.isFinite(dt)?clamp(dt,0,.05):0;
 if(!t)return {type:'paused'};
 const failure=terminal(state,s,b);if(failure)return finish(state,s,failure);
 s.remaining=Math.max(0,s.remaining-t);
 if(boatStep.collision||boatStep.boundary){s.collisions++;s.quality=Math.max(0,s.quality-12*t);}
 if(s.phase==='tow'){
  // A separate drifting hull follows the boat via a slack, rate-limited line.
  const dx=b.x-s.tow.x,dz=b.z-s.tow.z,distance=Math.hypot(dx,dz);
  if(distance>18){
   const travel=Math.min(distance-18,10*t);
   const next={x:s.tow.x+dx/distance*travel,z:s.tow.z+dz/distance*travel};
   if(boatObstructed(next)||next.x<HARBOR_WATER_BOUNDS.minX||next.x>HARBOR_WATER_BOUNDS.maxX||
      next.z<HARBOR_WATER_BOUNDS.minZ||next.z>HARBOR_WATER_BOUNDS.maxZ)s.quality-=10*t;
   else s.tow=next;
  }
  s.quality=clamp(s.quality-Math.max(0,Math.abs(b.speed)-10)*.7*t-Math.max(0,distance-38)*.35*t,0,100);
  if(distance>90)return finish(state,s,'tow-line-broke');
 }
 const failed=terminal(state,s,b);if(failed)return finish(state,s,failed);
 return {type:'running',...rescueStatus(s,b)};
}

// Local narrative progression is persisted alongside fishing, not a new save schema.
const STORY=Object.freeze([
 {title:'A Harbor Welcome',text:'Captain Brooks asks you to land three fish for the market.',met:s=>(s.fishing?.totalCaught||0)>=3},
 {title:'Protected Waters',text:'Officer Ellis asks you to obtain the East Pier permit.',met:s=>s.fishing?.permit===true},
 {title:'Learn the Channel',text:'Sofia asks you to earn your Maritime Academy Water Safety certificate.',met:s=>s.marineAcademy?.certified===true},
 {title:'Answer the Call',text:'Report to the marina, start a Harbor Patrol rescue and tow a stranded skiff safely home.',met:s=>(s.fishing?.harborRescue?.completed||0)>0},
]);
export function harborStoryStatus(state){
 const f=state.fishing||(state.fishing={});
 const old=f.harborStory||{};
 const stage=Number.isInteger(old.stage)?clamp(old.stage,0,STORY.length):0;
 const story=f.harborStory={started:old.started===true,stage,rewarded:old.rewarded===true};
 const objective=STORY[stage];
 return {story,objective,complete:stage===STORY.length,ready:!!objective&&objective.met(state)};
}
export function advanceHarborStory(state){
 const current=harborStoryStatus(state),s=current.story;
 if(!s.started){s.started=true;return {type:'started'};}
 if(current.complete)return {type:'complete',payout:0};
 if(!current.ready)return {type:'not-ready'};
 s.stage++;
 if(s.stage===STORY.length&&!s.rewarded){s.rewarded=true;state.money=(Number(state.money)||0)+175;return {type:'complete',payout:175};}
 return {type:'advanced'};
}
