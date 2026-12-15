// Pure pursuit policy shared by the live scene and regression tests.
export const RESPONSE=[null,
 {foot:1,cars:1,delay:5,search:18,run:7.4,drive:32,contact:3.5},
 {foot:2,cars:1,delay:4,search:24,run:8.4,drive:40,contact:2.8},
 {foot:3,cars:2,delay:3,search:32,run:9.5,drive:47,contact:2.4},
 {foot:4,cars:3,delay:2.5,search:42,run:10.4,drive:52,contact:2},
 {foot:5,cars:3,delay:2,search:52,run:11.3,drive:56,contact:1.8}];
export const policyFor=stars=>RESPONSE[Math.max(1,Math.min(5,Math.floor(stars)||1))];
export function newPursuit(){return {phase:'idle',age:0,unseen:0,contact:0,dispatch:0,lastKnown:null,hasSeen:false,searchNotice:false};}
export function stepPursuit(p,{stars,dt,position,seen=false,contact=false,stopped=false,reported=false}){
 if(stars<=0){Object.assign(p,newPursuit());return {arrest:false,clearStar:false};}
 const cfg=policyFor(stars);dt=Math.max(0,Math.min(.5,dt));
 if(p.phase==='idle'||reported){p.phase='dispatch';p.age=0;p.unseen=0;p.contact=0;p.dispatch=0;p.lastKnown={x:position.x,z:position.z};p.hasSeen=false;p.searchNotice=false;}
 p.age+=dt;p.dispatch+=dt;
 if(seen){p.lastKnown={x:position.x,z:position.z};p.hasSeen=true;p.unseen=0;p.phase='pursuit';p.searchNotice=false;}
 else if(p.age>=cfg.delay){p.unseen+=dt;p.phase=p.unseen>=3?'search':'responding';}
 // Contact is evaluated ONCE, irrespective of number of officers.
 p.contact=contact&&stopped&&p.age>=cfg.delay?Math.min(cfg.contact,p.contact+dt):Math.max(0,p.contact-dt*2);
 const arrest=p.contact>=cfg.contact,clearStar=!seen&&p.unseen>=cfg.search;
 if(clearStar){p.unseen=0;p.contact=0;}
 return {arrest,clearStar};
}
export function chooseDispatchPoint(candidates,origin,{min=85,max=360,visible=()=>false,valid=()=>true,occupied=()=>false}={}){
 const scored=candidates.map(p=>({p,d:Math.hypot(p.x-origin.x,p.z-origin.z)})).filter(({p,d})=>d>=min&&d<=max&&valid(p)&&!visible(p)&&!occupied(p));
 scored.sort((a,b)=>Math.abs(a.d-145)-Math.abs(b.d-145));return scored[0]?.p||null;
}
export function recordCrime(state,kind,{stars=1,heat=8,position=null}={}){
 state.wanted=Math.min(5,Math.max(0,state.wanted||0)+Math.max(0,stars));
 state.heat=Math.min(100,Math.max(0,state.heat||0)+heat);
 state.crimeRecord??={};state.crimeRecord.official??=[];
 const entry={id:'incident-'+(state.crimeSequence=(state.crimeSequence||0)+1),type:kind,townId:state.world?.townId||'starter-town',day:state.day,timeMin:state.timeMin,status:'reported',...(position?{position:{x:position.x,z:position.z}}:{})};
 state.crimeRecord.official.push(entry);state.crimeRecord.official=state.crimeRecord.official.slice(-120);return entry;
}
