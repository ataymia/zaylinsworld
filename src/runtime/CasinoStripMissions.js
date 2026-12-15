import {debitPayment} from './WorldBank.js';
import {recordReceipt} from './WorldEconomy.js';
import {STRIP_CARS} from '../config/stripVehicleCatalog.js';
import {CASINO_STRIP_STORY_PACK} from '../config/story/packs/casinoStripStoryPack.js';
// Local mission adaptation of the canonical arcs. The full eight-chapter
// global quests remain planned until their physical event contracts exist.
const routes=[
 ['grand-chance','table','royal-spin','pattern','academy','odds'],
 ['ticket-town','claw','operations','circuits','ticket-town','lanes'],
 ['grand-aurora','dispatch','laundry','sort','starlight-hotel','bellhop'],
 ['showhouse','cue','fire','rescue','rehearsal','cue'],
 ['police','pattern','royal-spin','pattern','operations','circuits'],
 ['academy','odds','grand-chance','table','academy','odds'],
 ['stage','cue','transit','sort','showhouse','cue'],
 ['operations','circuits','laundry','sort','fire','rescue'],
 ['boutique','table','ticket-town','lanes','royal-spin','pattern'],
 ['clinic','odds','academy','odds','cafe','cafe']
];
export const MISSIONS=CASINO_STRIP_STORY_PACK.arcs.map((arc,i)=>{const [home,training,aSite,aGame,bSite,bGame]=routes[i];return {...arc,home,training,aSite,aGame,bSite,bGame};});
export function missionState(state,id){const p=state.casinoStrip??={};p.missions??={};return p.missions[id]??null;}
export function beginMission(state,id,site){const m=MISSIONS.find(m=>m.id===id);if(!m||site!==m.home||missionState(state,id))return false;state.casinoStrip.missions[id]={stage:'training',choice:null};return true;}
export function chooseMission(state,id,site,choice){const m=MISSIONS.find(m=>m.id===id),p=missionState(state,id);if(!m||p?.stage!=='choice'||site!==m.home||!['a','b'].includes(choice))return false;p.choice=choice;p.stage='assignment';return true;}
export function missionTarget(m,p){if(!p)return null;if(p.stage==='training')return {site:m.home,game:m.training};if(p.stage==='assignment')return p.choice==='a'?{site:m.aSite,game:m.aGame}:{site:m.bSite,game:m.bGame};return null;}
export function recordMissionWin(state,site,game){const changed=[];for(const m of MISSIONS){const p=missionState(state,m.id),t=missionTarget(m,p);if(t?.site!==site||t.game!==game)continue;p.stage=p.stage==='training'?'choice':'return';changed.push(m.id);}return changed;}
export function finishMission(state,id,site){const m=MISSIONS.find(m=>m.id===id),p=missionState(state,id);if(!m||p?.stage!=='return'||site!==m.home)return null;p.stage='complete';p.outcome=p.choice==='a'?'community-trust':'commercial-route';p.reward=p.choice==='a'?120:150;p.title=m.name+' · '+(p.choice==='a'?'Community Trust':'Commercial Route');state.money=(state.money||0)+p.reward;state.casinoStrip.titles??=[];state.casinoStrip.titles.push(p.title);return p.reward;}
export const PRIZES=Object.freeze([{id:'neon-star',name:'Neon Star Trophy',cost:12},{id:'aurora-pin',name:'Aurora Hotel Pin',cost:18},{id:'arcade-crown',name:'Ticket Town Crown',cost:30},{id:'strip-poster',name:'Strip Showhouse Poster',cost:24}]);
export function redeemPrize(state,id){const p=state.casinoStrip??={},item=PRIZES.find(v=>v.id===id);p.prizes??=[];if(!item||p.prizes.includes(id)||!(p.tickets>=item.cost))return false;p.tickets-=item.cost;p.prizes.push(id);return true;}

export {STRIP_CARS};
export function buyStripCar(state,id,method='cash'){const p=state.casinoStrip??={},car=STRIP_CARS.find(x=>x.id===id);p.cars??=[];if(!car)return false;if(!p.cars.includes(id)){if(!debitPayment(state,car.cost,method))return false;p.cars.push(id);recordReceipt(state,'vehicle',id,car.cost);}p.activeCar=id;return true;}
