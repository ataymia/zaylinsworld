import {debitPayment} from './WorldBank.js';
// Free skill activities. Chance games live separately and never accept real money.
import {recordReceipt} from './WorldEconomy.js';
export const ACTIVITIES={
 odds:{name:'Odds Match',reward:35,tickets:4,questions:[['Which is most likely?',['1 in 8','1 in 2','1 in 4'],1],['A bag has 3 blue and 1 red. Chance of red?',['1 in 4','3 in 4','1 in 2'],0],['Two fair coin outcomes: chance of heads?',['25%','75%','50%'],2],['Which outcome is certain?',['Roll a 7 on a six-sided die','Roll 1–6','Roll a 6'],1]]},
 table:{name:'Table Setup',reward:40,tickets:5,questions:[['Guest A needs a blue card and two gold tokens. Choose tray.',['Blue card + two gold','Gold card + two blue','Blue card + one gold'],0],['Which table is ready?',['Missing rule card','Complete rule card and four seats','Broken chair'],1],['A child needs instructions. What comes first?',['Ask for payment','Explain the rules clearly','Rush the round'],1]]},
 pattern:{name:'Security Spotter',reward:40,tickets:5,questions:[['A guest reports a lost bag. Route them to…',['Lost and found','Restricted loading bay','Parking exit'],0],['A fire exit is blocked. First response?',['Ignore it','Report and clear safely','Lock it'],1],['A staff pass does not match the assigned zone.',['Let everyone in','Take the pass home','Ask the supervisor to verify'],2]]},
 bellhop:{name:'Bellhop Dispatch',reward:45,tickets:5,questions:[['Bag 304, gold tower. Deliver to…',['Room 403, gold','Room 304, gold','Room 304, blue'],1],['Wheelchair guest asks for the ballroom.',['Accessible lift','Stairs','Service ladder'],0],['Two bags: 210 blue and 102 gold. Which first stop?',['210 gold','102 gold','201 blue'],1]]},
 cue:{name:'Stage Cue Control',reward:45,tickets:5,sequence:[0,2,1,3,1,0]},
 repair:{name:'Sign Repair',reward:45,tickets:5,sequence:[2,0,3,1,2,3]},
 sort:{name:'Supply Sorting',reward:30,tickets:3,questions:[['Clean towels belong in…',['Food delivery','Linen cart','Electronics'],1],['Replacement light panels belong in…',['Hotel laundry','Produce','Maintenance'],2],['Sealed fruit belongs in…',['Market delivery','Electronics','Lost property'],0]]},
 cafe:{name:'Cafe Orders',reward:30,tickets:3,questions:[['Order: tea and toast.',['Tea and toast','Coffee and fruit','Tea and soup'],0],['No dairy requested.',['Add cream','Use the dairy-free option','Ignore request'],1],['Order ready.',['Leave it outside','Serve wrong table','Check ticket and serve correct table'],2]]},
 arcade:{name:'Rhythm Arcade',reward:30,tickets:12,sequence:[0,1,3,2,0,3,1,2],timed:true},
 rescue:{name:'Safety Dispatch',reward:35,tickets:3,questions:[['A guest trips and needs help.',['Call trained staff','Send them to the stage','Ignore it'],0],['Emergency route blocked.',['Park another car','Clear and notify staff','Close all exits'],1],['Alarm in hotel kitchen.',['Notify emergency team','Hide the alarm','Keep cooking'],0]]},
};
export function ensureCasino(state){const p=state.casinoStrip??={};p.tickets=Number.isSafeInteger(p.tickets)?Math.max(0,p.tickets):0;p.completed=p.completed&&typeof p.completed==='object'?p.completed:{};p.records=p.records&&typeof p.records==='object'?p.records:{};p.homes=Array.isArray(p.homes)?p.homes:[];return p;}
export function startActivity(id){const a=ACTIVITIES[id];if(!a)return null;return {id,index:0,correct:0,done:false,claimed:false};}
export function answer(s,choice){const a=ACTIVITIES[s?.id];if(!a||s.done||!Number.isInteger(choice))return false;const list=a.sequence||a.questions;if(s.index>=list.length)return false;const expected=a.sequence?list[s.index]:list[s.index][2];if(choice===expected)s.correct++;s.index++;s.done=s.index===list.length;return true;}
// A rhythm hit only counts in a bounded time window, including missed beats.
export function rhythmHit(s,choice,elapsed){
 const a=ACTIVITIES[s?.id];if(!a?.timed||!Number.isFinite(elapsed)||s.done)return false;
 const center=1+s.index*.85;
 if(elapsed<center-.26)return false;
 return answer(s,Math.abs(elapsed-center)<=.26?choice:-1);
}
export function rhythmTick(s,elapsed){
 const a=ACTIVITIES[s?.id];if(!a?.timed||!Number.isFinite(elapsed)||s.done)return false;
 let advanced=false;while(!s.done&&elapsed>1+s.index*.85+.26){answer(s,-1);advanced=true;}return advanced;
}
export function claim(state,s){const a=ACTIVITIES[s?.id];if(!a||!s.done||s.claimed)return null;const list=a.sequence||a.questions;if(s.index!==list.length||s.correct<Math.ceil(list.length*.75))return null;const p=ensureCasino(state),day=Number.isFinite(state.day)?Math.floor(state.day):1,key=s.id+':'+day,n=p.completed[key]||0;s.claimed=true;const reward=n<3?a.reward:0,tickets=n<3?a.tickets:0;p.completed[key]=n+1;p.records[s.id]=Math.max(p.records[s.id]||0,s.correct);state.money=(Number.isFinite(state.money)?state.money:0)+reward;p.tickets+=tickets;return {reward,tickets,practice:n>=3};}
export const HOMES={'lofts':24000,'dorms':6500};
export function buyHome(state,id,method='cash'){const p=ensureCasino(state),cost=HOMES[id];if(!cost||p.homes.includes(id))return false;if(!debitPayment(state,cost,method))return false;p.homes.push(id);recordReceipt(state,'property','casino-strip:'+id,cost);return true;}
export function rest(state){state.stats??={};state.stats.energy=100;return true;}
