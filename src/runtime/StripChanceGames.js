// Fictional currency only. No payment, cash-out, convertible prizes, external
// gambling, streak bonuses, near-miss manipulation or personalized odds.
export const CHANCE_GAMES=Object.freeze([
 {id:'star-reels',name:'Star Reels',description:'Three independent colorful symbols. Three matching symbols pay 6×; exactly two pay 1×.',odds:'4 symbols, equally likely. Triple 1/16; exactly two 9/16; all distinct 6/16.'},
 {id:'rocket-dice',name:'Rocket Dice',description:'Pick low (2–6), seven, or high (8–12). Low/high pay 2×; seven pays 5×.',odds:'Low or high: 15/36 each. Seven: 6/36.'},
 {id:'rainbow-wheel',name:'Rainbow Wheel',description:'Pick one of four colors. A matching color pays 3×.',odds:'Each color has a 1/4 chance.'},
 {id:'fish-match',name:'Fish Match',description:'Choose a fish family. Two fish are drawn independently from four families; both matching pays 6×, one matching returns your stake.',odds:'Both match 1/16; one match 6/16; neither 9/16.'}
]);
export const CHANCE_RULES=Object.freeze({stakes:[5,10,20,50],dailyLossLimit:150,dailyRoundLimit:15});
export function secureInt(n){
 if(!Number.isInteger(n)||n<1||n>4294967296)throw new RangeError('range');const max=4294967296,limit=max-max%n,a=new Uint32Array(1);do{globalThis.crypto.getRandomValues(a);}while(a[0]>=limit);return a[0]%n;
}
export function chanceOutcome(id,choice,draw=secureInt){
 if(id==='star-reels'){const symbols=Array.from({length:3},()=>draw(4)),count=new Set(symbols).size;return {symbols,multiplier:count===1?6:count===2?1:0};}
 if(id==='rocket-dice'){if(!['low','seven','high'].includes(choice))return null;const dice=[1+draw(6),1+draw(6)],sum=dice[0]+dice[1],result=sum===7?'seven':sum<7?'low':'high';return {dice,sum,result,multiplier:choice===result?(result==='seven'?5:2):0};}
 if(id==='rainbow-wheel'||id==='fish-match'){if(!Number.isInteger(choice)||choice<0||choice>3)return null;const symbols=Array.from({length:id==='fish-match'?2:1},()=>draw(4)),matches=symbols.filter(v=>v===choice).length;return {symbols,multiplier:id==='rainbow-wheel'?(matches?3:0):matches===2?6:matches===1?1:0};}
 return null;
}
export function settleChance(state,id,choice,stake,{practice=true,persist=()=>true,draw=secureInt}={}){
 if(!CHANCE_GAMES.some(g=>g.id===id))return {ok:false,reason:'unknown'};
 if(!practice&&(!state.settings?.fictionalChanceWagers||!CHANCE_RULES.stakes.includes(stake)||!Number.isFinite(state.money)||state.money<stake))return {ok:false,reason:'unavailable-or-insufficient'};
 const day=Math.max(1,Math.floor(state.day||1)),p=state.casinoStrip??={};p.chanceDays??={};
 const ledger=p.chanceDays[day]??={rounds:0,net:0};
 if(!practice&&(ledger.rounds>=CHANCE_RULES.dailyRoundLimit||ledger.net-stake< -CHANCE_RULES.dailyLossLimit))return {ok:false,reason:'daily-limit'};
 const outcome=chanceOutcome(id,choice,draw);if(!outcome)return {ok:false,reason:'invalid-choice'};
 if(practice)return {ok:true,practice:true,...outcome,net:0,payout:0};
 const old=state.money,oldRounds=ledger.rounds,oldNet=ledger.net,payout=stake*outcome.multiplier,net=payout-stake;
 state.money+=net;ledger.rounds++;ledger.net+=net;
 let saved=false;try{saved=persist()!==false;}catch{}
 if(!saved){state.money=old;ledger.rounds=oldRounds;ledger.net=oldNet;return {ok:false,reason:'save-failed'};}
 return {ok:true,practice:false,...outcome,stake,payout,net};
}
