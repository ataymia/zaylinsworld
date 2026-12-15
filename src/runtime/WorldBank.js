// One wallet (state.money), one protected bank account, shared across towns.
const amountOf=v=>Number.isFinite(v)?Math.max(0,Math.min(Number.MAX_SAFE_INTEGER,Math.floor(v))):0;
export function ensureBank(state){
 const old=state.bank&&typeof state.bank==='object'?state.bank:{};
 state.bank={...old,balance:amountOf(old.balance),history:Array.isArray(old.history)?old.history.slice(-30):[]};
 return state.bank;
}
export function bankTransfer(state,kind,amount,persist=()=>true){
 if(!['deposit','withdraw'].includes(kind)||!Number.isSafeInteger(amount)||amount<=0)return {ok:false,reason:'invalid-amount'};
 const b=ensureBank(state),cash=state.money;
 if(!Number.isFinite(cash)||cash<0||amount>(kind==='deposit'?cash:b.balance))return {ok:false,reason:'insufficient-funds'};
 if((kind==='deposit'?b.balance:cash)+amount>Number.MAX_SAFE_INTEGER)return {ok:false,reason:'balance-limit'};
 const old=b.balance,history=b.history;
 state.money+=kind==='deposit'?-amount:amount;b.balance+=kind==='deposit'?amount:-amount;
 b.history=[...history,{kind,amount,day:Math.floor(state.day||1)}].slice(-30);
 let ok=false;try{ok=persist()!==false;}catch{}
 if(!ok){state.money=cash;b.balance=old;b.history=history;return {ok:false,reason:'save-failed'};}
 return {ok:true,cash:state.money,balance:b.balance};
}
export function loseCarriedCash(state,reason){
 const b=ensureBank(state),lost=Number.isFinite(state.money)?Math.max(0,state.money):0;
 state.money=0;b.history=[...b.history,{kind:reason==='arrest'?'arrest-loss':'defeat-loss',amount:lost,day:Math.floor(state.day||1)}].slice(-30);return lost;
}
export function serviceQuote(vehicle,kind){
 const fuel=Math.max(0,Math.min(100,Number(vehicle?.fuel??100)||0)),damage=Math.max(0,Math.min(100,Number(vehicle?.damage??0)||0));
 return (kind==='fuel'||kind==='both'?Math.ceil((100-fuel)*1.2):0)+(kind==='repair'||kind==='both'?(damage>0?60+Math.ceil(damage*6):0):0);
}
export function serviceVehicle(state,vehicle,kind,persist=()=>true){
 if(!vehicle||!['fuel','repair','both'].includes(kind))return {ok:false,reason:'invalid'};
 const cost=serviceQuote(vehicle,kind);if(!cost)return {ok:true,cost:0};
 if(!Number.isFinite(state.money)||state.money<cost)return {ok:false,reason:'insufficient-funds'};
 const old={money:state.money,fuel:vehicle.fuel,damage:vehicle.damage};
 state.money-=cost;if(kind!=='repair')vehicle.fuel=100;if(kind!=='fuel')vehicle.damage=0;
 let ok=false;try{ok=persist()!==false;}catch{}
 if(!ok){state.money=old.money;vehicle.fuel=old.fuel;vehicle.damage=old.damage;return {ok:false,reason:'save-failed'};}
 return {ok:true,cost};
}
