// Fictional currency only. No payment, cash-out, convertible prizes, external
// gambling, streak bonuses, near-miss manipulation or personalized odds.
export const CHANCE_GAMES=Object.freeze([
 {id:'star-reels',name:'Star Reels',description:'Three independent colorful symbols. Three matching symbols pay 6×; exactly two pay 1×.',odds:'4 symbols, equally likely. Triple 1/16; exactly two 9/16; all distinct 6/16.'},
 {id:'rocket-dice',name:'Rocket Dice',description:'The dealer reveals a reference from 4 to 10. Predict whether two dice will total higher or lower. Equal totals return the stake.',odds:'Odds and payout vary with the revealed reference.'},
 {id:'constellation-reels',name:'Constellation Reels',description:'Three rows and two diagonals form five fixed paylines. The total stake is split equally between all five lines.',odds:'Each line uses the Star Reels payout rules; lines can overlap.'},
 {id:'rainbow-wheel',name:'Rainbow Wheel',description:'Pick one of four colors. A matching color pays 3×.',odds:'Each color has a 1/4 chance.'},
 {id:'fish-match',name:'Fish Match',description:'Choose a fish family. Two fish are drawn independently from four families; both matching pays 6×, one matching returns your stake.',odds:'Both match 1/16; one match 6/16; neither 9/16.'}
]);
export const CHANCE_RULES=Object.freeze({stakes:[1,5,10,20,50]});
export function secureInt(n){
 if(!Number.isInteger(n)||n<1||n>4294967296)throw new RangeError('range');const max=4294967296,limit=max-max%n,a=new Uint32Array(1);do{globalThis.crypto.getRandomValues(a);}while(a[0]>=limit);return a[0]%n;
}
export const REEL_LINES=Object.freeze([[0,1,2],[3,4,5],[6,7,8],[0,4,8],[2,4,6]]);
export const reelMultiplier=symbols=>new Set(symbols).size===1?6:new Set(symbols).size===2?1:0;
export const dealerReference=(draw=secureInt)=>4+draw(7);
export function diceOdds(reference,direction){
 if(!Number.isInteger(reference)||reference<4||reference>10||!['low','high'].includes(direction))return null;
 let win=0,tie=0;for(let a=1;a<=6;a++)for(let b=1;b<=6;b++){const n=a+b;if(n===reference)tie++;else if(direction==='high'?n>reference:n<reference)win++;}
 return {win,tie,lose:36-win-tie,multiplier:(36-tie)/win,numerator:36-tie,denominator:win};
}
export function chanceOutcome(id,choice,draw=secureInt){
 if(id==='star-reels'){const symbols=Array.from({length:3},()=>draw(4)),count=new Set(symbols).size;return {symbols,multiplier:count===1?6:count===2?1:0};}
 if(id==='constellation-reels'){const symbols=Array.from({length:9},()=>draw(4)),lines=REEL_LINES.map(indices=>({indices,multiplier:reelMultiplier(indices.map(i=>symbols[i]))}));return {symbols,lines,multiplier:lines.reduce((n,l)=>n+l.multiplier,0)/5};}
 if(id==='rocket-dice'){const {reference,direction}=choice||{},odds=diceOdds(reference,direction);if(!odds)return null;const dice=[1+draw(6),1+draw(6)],sum=dice[0]+dice[1],result=sum===reference?'tie':sum<reference?'low':'high';return {dice,sum,result,reference,direction,multiplier:result==='tie'?1:result===direction?odds.multiplier:0,...(result===direction?{numerator:odds.numerator,denominator:odds.denominator}:{})};}
 if(id==='rainbow-wheel'||id==='fish-match'){if(!Number.isInteger(choice)||choice<0||choice>3)return null;const symbols=Array.from({length:id==='fish-match'?2:1},()=>draw(4)),matches=symbols.filter(v=>v===choice).length;return {symbols,multiplier:id==='rainbow-wheel'?(matches?3:0):matches===2?6:matches===1?1:0};}
 return null;
}
export function settleChance(state,id,choice,stake,{practice=true,persist=()=>true,draw=secureInt}={}){
 if(!CHANCE_GAMES.some(g=>g.id===id))return {ok:false,reason:'unknown'};
 if(!practice&&((!Number.isSafeInteger(stake)||stake<1)||!Number.isFinite(state.money)||state.money<stake))return {ok:false,reason:'unavailable-or-insufficient'};
 const day=Math.max(1,Math.floor(state.day||1)),p=state.casinoStrip??={};p.chanceDays??={};
 const ledger=p.chanceDays[day]??={rounds:0,net:0};
 if(!practice&&id==='constellation-reels'&&stake%5!==0)return {ok:false,reason:'stake-must-be-multiple-of-5'};
 const outcome=chanceOutcome(id,choice,draw);if(!outcome)return {ok:false,reason:'invalid-choice'};
 if(practice)return {ok:true,practice:true,...outcome,net:0,payout:0};
 const old=state.money,oldRounds=ledger.rounds,oldNet=ledger.net,payout=id==='constellation-reels'?outcome.lines.reduce((n,l)=>n+stake/5*l.multiplier,0):outcome.denominator?Math.floor(stake*outcome.numerator/outcome.denominator):Math.floor(stake*outcome.multiplier),net=payout-stake;
 if(!Number.isSafeInteger(payout)||old+net>Number.MAX_SAFE_INTEGER)return {ok:false,reason:'balance-limit'};
 state.money+=net;ledger.rounds++;ledger.net+=net;
 let saved=false;try{saved=persist()!==false;}catch{}
 if(!saved){state.money=old;ledger.rounds=oldRounds;ledger.net=oldNet;return {ok:false,reason:'save-failed'};}
 return {ok:true,practice:false,...outcome,stake,payout,net};
}
