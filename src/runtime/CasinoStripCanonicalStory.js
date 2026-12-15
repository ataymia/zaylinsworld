import {CASINO_STRIP_STORY_PACK as PACK} from '../config/story/packs/casinoStripStoryPack.js';
import {MISSIONS} from './CasinoStripMissions.js';
// Canonical chapter IDs, local physical event adapter. No chapter is completed
// by a generic "next" button. The UI emits only events from its current venue.
const evidence=[
 [['grand-chance','Rafael Cruz','The regular was offered an unnecessary second session after asking to leave.'],['royal-spin','Asha King','The host changed the printed rules after the guest arrived.'],['academy','Professor Ellis','The published rules require clear limits and an unpressured exit.']],
 [['ticket-town','Jules Vega','The cabinet log shows a score posted without a finished round.'],['operations','Morgan Hayes','The scoring board has an unpatched duplicate-submit defect.'],['prize-pavilion','Maya Chen','The disputed result would remove a legitimate entrant from the finals.']],
 [['grand-aurora','Camille Laurent','The room report was signed before the worker entered.'],['laundry','Amari Lewis','The linen delivery timestamp confirms the worker was downstairs.'],['starlight-hotel','Eden Brooks','A guest asked for a replacement lamp before the complaint.']],
 [['showhouse','Darius Reed','The proposed effect exceeds the approved cue sheet.'],['fire','Captain Jo','The new effect obstructs a marked evacuation route.'],['rehearsal','Riley Torres','A safer lighting cue produces the same silhouette.']],
 [['police','Officer Imani','Two reports use identical language despite different witnesses.'],['royal-spin','Asha King','The original floor log conflicts with the later report.'],['operations','Morgan Hayes','The maintenance timestamp disproves the planted accusation.']],
 [['academy','Professor Ellis','The prototype passed the independent fairness test.'],['grand-chance','Rafael Cruz','The sponsor requested hidden rule changes.'],['exchange','Sam Patel','The proposed payout schedule favors repeated spending.']],
 [['stage','Nico Ray','The original plaza permit promised open public access.'],['transit','Nora Miles','A fence would block the accessible shuttle approach.'],['showhouse','Darius Reed','The performers can adapt to a smaller public stage budget.']],
 [['operations','Morgan Hayes','A repair ticket was closed before the panel was replaced.'],['laundry','Amari Lewis','The delivery manifest shows the replacement never arrived.'],['fire','Captain Jo','The inspection report lists the same unresolved equipment fault.']],
 [['boutique','Imani West','The VIP invitation originally required equal entry criteria.'],['ticket-town','Jules Vega','A legitimate contender was excluded from the list.'],['royal-spin','Asha King','The host changed the list privately after offering an advantage.']],
 [['clinic','Dr. Mira Bell','The guest asked staff to stop sending promotional messages.'],['academy','Professor Ellis','The school guidance says voluntary limits must be respected.'],['cafe','Zoe Brooks','The guest has asked for ordinary social alternatives.']]
];
export const STORY_ARCS=MISSIONS.map((m,i)=>({...m,evidence:evidence[i],chapters:PACK.quests.filter(q=>q.arcId===m.id),consequence:PACK.consequences.find(q=>q.arcId===m.id),repeatable:PACK.repeatables.find(q=>q.arcId===m.id)}));
function store(state){const p=state.casinoStrip??={};return p.canonicalStory??={arcs:{},flags:{},reputation:0,relationships:{},unlocks:{}};}
export function chapterState(state,id){return store(state).arcs[id]||null;}
function arcFor(id){return STORY_ARCS.find(m=>m.id===id);}
function advance(state,m,p){
 const root=store(state),q=m.chapters[p.chapter-1];if(!q||root.flags[q.id+'-complete'])return false;
 root.flags[q.id+'-complete']=true;for(const f of q.rewards.flags)root.flags[f]=true;
 state.money=(Number.isFinite(state.money)?state.money:0)+q.rewards.money;
 root.reputation+=q.rewards.reputation['casino-strip']||0;root.relationships[m.leadNpcId]=(root.relationships[m.leadNpcId]||0)+(q.rewards.relationship[m.leadNpcId]||0);
 p.chapter++;p.count=0;p.training=false;p.rules=false;p.clues=[];p.compared=false;p.finale=false;p.confirmed=false;p.aftermath=false;
 if(p.chapter===9){root.unlocks[m.repeatable.id]=true;root.flags[m.id+'-complete']=true;}
 return true;
}
export function startStory(state,id,site){
 const m=arcFor(id);if(!m||m.home!==site||chapterState(state,id))return false;
 const p={chapter:1,choice:null,count:0,clues:[],training:false,rules:false};store(state).arcs[id]=p;
 return advance(state,m,p);
}
export function storyTarget(m,p){
 if(!p)return {site:m.home,kind:'meet'};
 if(p.chapter===2)return {site:m.home,kind:p.training?'rules':'game',game:m.training};
 if(p.chapter===3){const list=[[m.home,m.training],[m.aSite,m.aGame],[m.bSite,m.bGame]],v=list[p.count];return v?{site:v[0],game:v[1],kind:'game'}:null;}
 if(p.chapter===4){const clue=m.evidence.find((v,i)=>!p.clues.includes(i));return clue?{site:clue[0],kind:'clue',index:m.evidence.indexOf(clue)}:{site:m.home,kind:'compare'};}
 if(p.chapter===5)return {site:m.home,kind:'choose'};
 if(p.chapter===6)return {site:p.choice==='a'?m.aSite:m.bSite,game:p.choice==='a'?m.aGame:m.bGame,kind:'game'};
 if(p.chapter===7)return {site:m.home,game:m.training,kind:p.finale?'confirm':'game'};
 if(p.chapter===8)return {site:m.home,kind:p.aftermath?'register':'aftermath'};
 return {site:m.home,kind:'repeat',game:p.choice==='a'?m.aGame:m.bGame};
}
function validSite(m,p,site,kind){const target=storyTarget(m,p);return target?.site===site&&target.kind===kind;}
export function storyEvent(state,id,site,kind,arg){
 const m=arcFor(id),p=chapterState(state,id);if(!m||!p||!validSite(m,p,site,kind))return false;
 const root=store(state);
 if(kind==='rules'&&p.chapter===2){p.rules=true;return advance(state,m,p);}
 if(kind==='clue'&&p.chapter===4){const index=storyTarget(m,p).index;if(arg!==index)return false;p.clues.push(index);return true;}
 if(kind==='compare'&&p.chapter===4&&p.clues.length===3){p.compared=true;return advance(state,m,p);}
 if(kind==='choose'&&p.chapter===5&&['a','b'].includes(arg)){
  p.choice=arg;const effect=arg==='a'?m.consequence.routeA:m.consequence.routeB;
  for(const f of effect.sets)root.flags[f]=true;for(const f of effect.opens)root.unlocks[f]=true;for(const f of effect.closes)root.unlocks[f]=false;
  root.reputation+=effect.reputation['casino-strip'];root.relationships[m.leadNpcId]=(root.relationships[m.leadNpcId]||0)+effect.relationship[m.leadNpcId];
  return advance(state,m,p);
 }
 if(kind==='confirm'&&p.chapter===7&&p.finale&&p.choice){p.confirmed=true;return advance(state,m,p);}
 if(kind==='aftermath'&&p.chapter===8){p.aftermath=true;return true;}
 if(kind==='register'&&p.chapter===8&&p.aftermath)return advance(state,m,p);
 return false;
}
export function storyGameWin(state,id,site,game){
 const m=arcFor(id),p=chapterState(state,id);if(!m||!p)return false;const t=storyTarget(m,p);if(t?.site!==site||t.game!==game||!['game','repeat'].includes(t.kind))return false;
 if(p.chapter===2){p.training=true;return true;}
 if(p.chapter===3){p.count++;return p.count===3?advance(state,m,p):true;}
 if(p.chapter===6)return advance(state,m,p);
 if(p.chapter===7){p.finale=true;return true;}
 if(p.chapter===9){const root=store(state),day=Math.floor(state.day||1),key=m.id+':'+day;p.repeatCounts??={};const n=p.repeatCounts[key]||0;if(n>=3)return false;p.repeatCounts[key]=n+1;state.money=(state.money||0)+m.repeatable.rewardFormula.baseDreamBucks;root.reputation++;return true;}
 return false;
}
export function storySummary(state){const r=store(state);return {completed:Object.keys(r.flags).filter(k=>/^full-.*-complete$/.test(k)).length,arcs:STORY_ARCS.length,reputation:r.reputation,unlocks:Object.keys(r.unlocks).filter(k=>r.unlocks[k])};}
