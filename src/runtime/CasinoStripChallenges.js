// Skill-only playable challenges: no entry fee, no random monetary outcomes.
export const CHALLENGES=Object.freeze({
 claw:{name:'Claw Crane',reward:40,tickets:10,instructions:'Move the crane on its rails and collect three toys. You have six grabs and 30 movement steps.'},
 lanes:{name:'Neon Lane Racer',reward:45,tickets:12,instructions:'Steer between three lanes. Avoid marked obstacles and collect stars over 20 road rows.'},
 dispatch:{name:'Bellhop Delivery',reward:45,tickets:7,instructions:'Move through the hotel floor to collect each bag and deliver it to the matching suite. Avoid walls.'},
 circuits:{name:'Neon Circuit Repair',reward:45,tickets:7,instructions:'Connect power IN to OUT by rotating all six tiles into a continuous circuit. Eighteen rotations maximum.'}
});
const mod=(a,b)=>((a%b)+b)%b;
export function startChallenge(id,seed=0){
 if(!CHALLENGES[id])return null;seed=Math.abs(Math.floor(seed))%97;
 const s={id,seed,done:false,won:false,claimed:false,score:0,moves:0};
 if(id==='claw')Object.assign(s,{x:2,y:2,targets:[[0,1],[4,3],[2,0]].map(([x,y])=>[mod(x+seed,5),y]),attempts:0});
 if(id==='lanes')Object.assign(s,{lane:1,row:0,damage:0});
 if(id==='dispatch')Object.assign(s,{x:0,y:0,carrying:false,order:0,bags:[[0,3],[4,0],[1,4]],rooms:[[4,4],[0,0],[4,2]],walls:[[2,1],[2,2],[2,3]]});
 if(id==='circuits'){
  // Snake the circuit across all six cells. Alternate top/bottom entrance by seed.
  const reverse=seed%2===1,goal=reverse?[1,1,3,1,1,2]:[1,1,2,1,1,3],shapes=['straight','straight','elbow','straight','straight','elbow'];
  Object.assign(s,{goal,shapes,entry:reverse?3:0,exit:reverse?0:3,tiles:goal.map((v,i)=>mod(v+1+(seed+i)%3,4))});
 }
 return s;
}
export function laneRow(s,row=s.row){const mix=mod((row+1)*37+(row*row+11)*s.seed+Math.floor(row/3)*17,997),obstacle=mod(mix,3),star=mod(obstacle+1+mod(mix+row,2),3);return {obstacle,star};}
export function circuitPorts(s,i){const base=s.shapes[i]==='straight'?[0,2]:[0,1];return base.map(v=>mod(v+s.tiles[i],4));}
export function circuitPower(s){
 const powered=new Set();if(!circuitPorts(s,s.entry).includes(3))return {powered,connected:false};
 const queue=[s.entry],delta=[[0,-1],[1,0],[0,1],[-1,0]];
 while(queue.length){const i=queue.shift();if(powered.has(i))continue;powered.add(i);const x=i%3,y=Math.floor(i/3);
  for(const p of circuitPorts(s,i)){const [dx,dy]=delta[p],a=x+dx,b=y+dy;if(a<0||a>=3||b<0||b>=2)continue;const n=b*3+a;if(circuitPorts(s,n).includes(mod(p+2,4))&&!powered.has(n))queue.push(n);}
 }
 return {powered,connected:powered.size===6&&circuitPorts(s,s.exit).includes(3)};
}
export function moveChallenge(s,action){
 if(!s||s.done)return false;const d={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[action];
 if(s.id==='claw'){
  if(d){const x=Math.max(0,Math.min(4,s.x+d[0])),y=Math.max(0,Math.min(4,s.y+d[1]));if(x===s.x&&y===s.y)return false;s.x=x;s.y=y;s.moves++;if(s.moves>=30){s.done=true;s.won=false;}return true;}
  if(action!=='grab')return false;s.attempts++;const i=s.targets.findIndex(([x,y])=>x===s.x&&y===s.y);if(i>=0){s.targets.splice(i,1);s.score++;}s.done=s.score===3||s.attempts>=6;s.won=s.score===3;return true;
 }
 if(s.id==='lanes'){
  if(action==='left'||action==='right'){s.lane=Math.max(0,Math.min(2,s.lane+(action==='left'?-1:1)));return true;}
  if(action!=='tick')return false;const {obstacle,star}=laneRow(s);if(s.lane===obstacle)s.damage++;if(s.lane===star)s.score++;s.row++;s.done=s.row>=20||s.damage>=3;s.won=s.row>=20&&s.damage<3&&s.score>=10;return true;
 }
 if(s.id==='dispatch'){
  if(!d)return false;const x=s.x+d[0],y=s.y+d[1];if(x<0||x>4||y<0||y>4||s.walls.some(w=>w[0]===x&&w[1]===y))return false;s.x=x;s.y=y;s.moves++;
  const target=(s.carrying?s.rooms:s.bags)[s.order];if(x===target[0]&&y===target[1]){if(s.carrying){s.order++;s.score++;s.carrying=false;}else s.carrying=true;}
  s.done=s.order===3||s.moves>=55;s.won=s.order===3;return true;
 }
 if(s.id==='circuits'){
  if(typeof action!=='string'||! /^[0-5]$/.test(action))return false;const i=Number(action);s.tiles[i]=mod(s.tiles[i]+1,4);s.moves++;const power=circuitPower(s);s.score=power.powered.size;s.won=power.connected;s.done=s.won||s.moves>=18;return true;
 }return false;
}
export function claimChallenge(state,s){
 if(!s?.done||!s.won||s.claimed||!CHALLENGES[s.id])return null;
 const p=state.casinoStrip??={},a=CHALLENGES[s.id],key='challenge:'+s.id+':'+(state.day||1);p.completed??={};p.records??={};const n=p.completed[key]||0;s.claimed=true;p.completed[key]=n+1;p.records[s.id]=Math.max(p.records[s.id]||0,s.score);
 const reward=n<3?a.reward:0,tickets=n<3?a.tickets:0;state.money=(state.money||0)+reward;p.tickets=(p.tickets||0)+tickets;return {reward,tickets,practice:n>=3};
}
