import {ensureMarineAcademyState} from './MarineAcademyLife.js';

export const MARINE_NAVIGATION_GATES=Object.freeze([
 Object.freeze({id:'inlet',label:'Inlet',x:0,z:26,halfWidth:12,heading:0}),
 Object.freeze({id:'east-channel',label:'East Channel',x:11,z:54,halfWidth:12,heading:.35}),
 Object.freeze({id:'west-channel',label:'West Channel',x:-10,z:82,halfWidth:12,heading:-.45}),
 Object.freeze({id:'harbor-approach',label:'Harbor Approach',x:0,z:112,halfWidth:13,heading:.25}),
]);
export const MARINE_NAVIGATION_HAZARDS=Object.freeze([
 Object.freeze({x:22,z:44,radius:4}),
 Object.freeze({x:-22,z:94,radius:4}),
]);
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const finite=(value,fallback=0)=>typeof value==='number'&&Number.isFinite(value)?value:fallback;
const wrapAngle=value=>((value+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;
const angleError=(a,b)=>Math.abs(wrapAngle(a-b));
const integer=value=>Math.max(0,Math.floor(Number.isFinite(Number(value))?Number(value):0));

export function createMarineNavigationSession(){
 return {
  phase:'instructions',elapsed:0,duration:80,countdownRemaining:3,cooldownRemaining:0,
  x:0,z:0,heading:0,speed:0,
  lastSafeX:0,lastSafeZ:0,
  nextGate:0,passed:0,missed:0,collisions:0,
  score:0,lastEvent:'Clear the four channel gates in order.',
  trail:[{x:0,z:0,time:0}],recorded:false,
 };
}

export function beginMarineNavigationRun(session){
 if(!session||session.phase!=='instructions')return {type:'inactive'};
 session.phase='countdown';session.countdownRemaining=3;
 session.lastEvent='Helm check complete. Prepare to pilot the channel.';
 return {type:'countdown',countdownRemaining:3};
}

function finish(session,phase,reason){
 session.phase=phase;session.reason=reason;session.cooldownRemaining=8;
 return {type:phase,phase,reason,score:session.score,passed:session.passed,
  missed:session.missed,collisions:session.collisions,cooldownRemaining:session.cooldownRemaining};
}

export function stepMarineNavigationSimulator(session,input={},dt=0){
 if(!session)return {type:'inactive',phase:'inactive'};
 if(session.phase==='success'||session.phase==='fail')return {type:'inactive',phase:session.phase};
 const t=typeof dt==='number'&&Number.isFinite(dt)?clamp(dt,0,.05):0;
 if(t===0)return {type:'paused',phase:session.phase};
 if(session.phase==='instructions')return {type:'instructions',phase:session.phase};
 if(session.phase==='countdown'){
  session.countdownRemaining=Math.max(0,session.countdownRemaining-t);
  if(session.countdownRemaining<=0){
   session.phase='active';session.lastEvent='Go! Hold throttle and steer through the first gate.';
  }
  return {type:'countdown',phase:session.phase,countdownRemaining:session.countdownRemaining};
 }
 if(session.phase!=='active')return {type:'inactive',phase:session.phase};
 const controls=input&&typeof input==='object'?input:{};
 const throttle=clamp(finite(controls.throttle),-1,1);
 const rudder=clamp(finite(controls.rudder),-1,1);
 const from={x:session.x,z:session.z};
 session.elapsed+=t;

 const steerGain=.35+Math.min(1,Math.abs(session.speed)/6)*.65;
 session.heading=wrapAngle(session.heading+rudder*.9*steerGain*t*(session.speed<0?-1:1));
 session.speed=clamp(session.speed+throttle*5.8*t-session.speed*.18*t,-2.5,10);
 const currentX=Math.sin(session.elapsed*.9)*.34;
 const currentZ=Math.cos(session.elapsed*.45)*.05;
 const proposed={
  x:session.x+Math.sin(session.heading)*session.speed*t+currentX*t,
  z:session.z+Math.cos(session.heading)*session.speed*t+currentZ*t,
 };
 const outside=Math.abs(proposed.x)>28||proposed.z< -5||proposed.z>130;
 const reef=MARINE_NAVIGATION_HAZARDS.some(h=>Math.hypot(proposed.x-h.x,proposed.z-h.z)<h.radius);
 if(outside||reef){
  session.collisions++;
  session.score=Math.max(0,session.score-180);
  session.x=session.lastSafeX;session.z=session.lastSafeZ;session.speed=0;
  session.lastEvent=outside?'Channel boundary contact. Recover and steer back inside.':'Shallow-water contact. Recover and steer around the reef.';
  if(session.collisions>=2)return finish(session,'fail','Too many channel or reef contacts.');
 }else{
  session.x=proposed.x;session.z=proposed.z;
  session.lastSafeX=session.x;session.lastSafeZ=session.z;
  if(session.trail.length===0||session.elapsed-session.trail[session.trail.length-1].time>=.2){
   session.trail.push({x:session.x,z:session.z,time:session.elapsed});
   if(session.trail.length>100)session.trail.shift();
  }
  const gate=MARINE_NAVIGATION_GATES[session.nextGate];
  if(gate&&from.z<gate.z&&session.z>=gate.z){
   const centered=Math.abs(session.x-gate.x)<=gate.halfWidth;
   const heading=angleError(session.heading,gate.heading);
   const controlledSpeed=session.speed>=1.5&&session.speed<=9;
   if(centered&&heading<=.95&&controlledSpeed){
    session.passed++;
    const precision=Math.round((1-heading/.95)*30);
    session.score=clamp(session.score+220+precision+(session.speed<=7?20:0),0,1000);
    session.lastEvent='Gate '+(session.nextGate+1)+' cleared. Hold a steady line to the next marker.';
   }else{
    session.missed++;
    session.score=Math.max(0,session.score-140);
    session.lastEvent='Gate '+(session.nextGate+1)+' missed. Check alignment and safe speed before the next marker.';
   }
   session.nextGate++;
   if(session.missed>=2)return finish(session,'fail','Two navigation gates were missed.');
   if(session.nextGate>=MARINE_NAVIGATION_GATES.length){
    if(session.passed===MARINE_NAVIGATION_GATES.length&&session.missed===0){
     session.score=clamp(session.score+Math.floor((session.duration-session.elapsed)*2),0,1000);
     return finish(session,'success','All four channel gates cleared.');
    }
    return finish(session,'fail','Course ended with a missed gate.');
   }
   return {type:'gate',phase:session.phase,passed:session.passed,missed:session.missed,
    nextGate:session.nextGate,score:session.score};
  }
 }
 if(session.elapsed>=session.duration)return finish(session,'fail','Training time expired.');
 return {type:'tick',phase:session.phase,score:session.score,passed:session.passed,
  nextGate:session.nextGate,collisions:session.collisions};
}

export function tickMarineNavigationCooldown(session,dt=0){
 if(!session||!['success','fail'].includes(session.phase)||session.cooldownRemaining<=0)
  return {type:'inactive',remaining:Math.max(0,session?.cooldownRemaining||0)};
 const t=typeof dt==='number'&&Number.isFinite(dt)?clamp(dt,0,.05):0;
 const remaining=session.cooldownRemaining-t;
 session.cooldownRemaining=remaining<=1e-6?0:remaining;
 return {type:'cooldown',remaining:session.cooldownRemaining};
}

export function recordMarineNavigationResult(state,session){
 if(!session||!['success','fail'].includes(session.phase))return {type:'inactive',awarded:0};
 if(session.recorded)return {type:'duplicate',awarded:0};
 session.recorded=true;
 const progress=ensureMarineAcademyState(state);
 const score=clamp(integer(session.score),0,1000);
 progress.simulatorAttempts++;
 progress.simulatorBestScore=Math.max(progress.simulatorBestScore,score);
 const day=Math.max(1,integer(state.day));
 let awarded=0;
 if(session.phase==='success'&&
    (progress.simulatorRewardDay===null||progress.simulatorRewardDay<day)){
  awarded=30+Math.floor(score*.045);
  progress.simulatorRewardDay=day;
  const balance=Number(state.money);
  state.money=(Number.isFinite(balance)?balance:0)+awarded;
  if(state.stats&&typeof state.stats==='object')
   state.stats.smarts=Math.min(100,integer(state.stats.smarts)+3);
 }
 return {type:session.phase,awarded,bestScore:progress.simulatorBestScore,
  attempts:progress.simulatorAttempts,rewarded:awarded>0};
}
