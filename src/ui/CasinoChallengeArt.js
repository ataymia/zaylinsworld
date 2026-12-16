// In-game vector art, not reference pictures. Every sprite is driven by the real challenge state.
import {laneRow,circuitPower,circuitPorts} from '../runtime/CasinoStripChallenges.js';
const rect=(x,y,w,h,fill,rx=0,stroke='none',sw=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const line=(x,y,X,Y,c,w=2)=>`<path d="M${x} ${y}L${X} ${Y}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`;
const text=(x,y,t,size=12,color='#fff',anchor='middle')=>`<text x="${x}" y="${y}" fill="${color}" font-family="system-ui,sans-serif" font-size="${size}" font-weight="700" text-anchor="${anchor}">${t}</text>`;
const circle=(x,y,r,c,stroke='none',sw=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${stroke}" stroke-width="${sw}"/>`;
const star=(x,y,r=11)=>`<polygon points="${Array.from({length:10},(_,i)=>{const a=-Math.PI/2+i*Math.PI/5,d=i%2?r*.46:r;return (x+Math.cos(a)*d).toFixed(2)+','+(y+Math.sin(a)*d).toFixed(2);}).join(' ')}" fill="#ffce68" stroke="#fff4b3" stroke-width="1.3"/>`;
function plush(x,y,k){const colors=['#db5e9c','#62d2d7','#f2b35c'],c=colors[k%3];let ears=k%3===1?rect(x-8,y-22,6,16,c,3)+rect(x+2,y-22,6,16,c,3):circle(x-9,y-9,6,c)+circle(x+9,y-9,6,c);return ears+circle(x,y+6,12,c)+circle(x,y-1,10,c)+circle(x,y+8,6,'#f9dfcf')+circle(x-3,y-2,1.4,'#27203a')+circle(x+3,y-2,1.4,'#27203a')+circle(x,y+2,2,'#fce4df');}
function car(x,y,c='#e960ab'){return rect(x-12,y-22,24,44,'#10131d',6)+rect(x-10,y-20,20,40,c,7)+rect(x-7,y-10,14,11,'#263d5d',4)+rect(x-7,y+5,14,7,'#30435d',2)+rect(x-9,y-19,5,3,'#e9fcff',1)+rect(x+4,y-19,5,3,'#e9fcff',1)+rect(x-9,y+16,5,3,'#fa535c',1)+rect(x+4,y+16,5,3,'#fa535c',1);}
function claw(s){
 let a=rect(14,12,332,314,'#442d65',18,'#ed77ca',3)+rect(27,30,306,246,'url(#glass)',12,'#85e4f5',2);
 a+=text(180,24,'TICKET TOWN • PRIZE CRANE',11,'#ffe1a1');
 for(let y=0;y<5;y++)for(let x=0;x<5;x++)a+=rect(40+x*57,43+y*45,53,41,(x+y)%2?'#24364f':'#2b4059',5,'#405772');
 s.targets.forEach(([x,y],i)=>a+=plush(66+x*57,63+y*45,i));
 const X=66+s.x*57,Y=63+s.y*45;
 a+=rect(36,35,288,6,'#b9d0da',3)+line(X,39,X,Y-15,'#d9ecfa',2)+rect(X-13,Y-19,26,8,'#e2b46a',3)+line(X-10,Y-12,X-17,Y+3,'#e9eef7',3)+line(X-17,Y+3,X-9,Y+11,'#e9eef7',3)+line(X+10,Y-12,X+17,Y+3,'#e9eef7',3)+line(X+17,Y+3,X+9,Y+11,'#e9eef7',3)+circle(X,Y,18,'none','#fef1a0',2);
 a+=rect(28,285,304,29,'#201a36',6)+text(43,304,'GRABS '+s.attempts+'/6 · MOVES '+s.moves+'/30',10,'#f4c98a','start')+text(317,304,'PRIZES '+s.score+'/3',12,'#8cf4db','end');
 return a;
}
function lanes(s){
 let a=rect(8,8,344,318,'#171e38',15,'#6c70b7',2);
 a+=rect(54,22,252,286,'#313646',4)+rect(46,22,8,286,'#f56caa')+rect(306,22,8,286,'#59e4e6');
 for(let i=0;i<6;i++){const y=32+i*47;for(const x of [138,222])a+=rect(x-1,y,3,22,'#d7c9a1',1);}
 for(let i=0;i<5;i++){const r=s.row+4-i,y=48+i*47;if(r>=20){a+=text(180,y,'FINISH',15,'#f9d576');continue;}const q=laneRow(s,r);a+=car(96+q.obstacle*84,y,'#8d98a9')+star(96+q.star*84,y);}
 a+=car(96+s.lane*84,285)+text(17,320,'LAP '+s.row+'/20',11,'#e2dfff','start')+text(343,320,'STARS '+s.score+' / HITS '+s.damage,11,'#ffd68d','end');
 return a;
}
function dispatch(s){
 let a=rect(10,10,340,316,'#51425e',12,'#e1ba80',2)+rect(25,28,310,264,'#b6a189',7);
 for(let y=0;y<5;y++)for(let x=0;x<5;x++){const X=33+x*59,Y=36+y*50,wall=s.walls.some(w=>w[0]===x&&w[1]===y);a+=rect(X,Y,56,47,wall?'#514054':(x+y)%2?'#c5b6a5':'#d5c6b2',3);if(wall){a+=rect(X+8,Y+7,40,32,'#6e5871',3,'#a58a99');}}
 s.rooms.forEach(([x,y],i)=>{const X=61+x*59,Y=59+y*50;a+=rect(X-15,Y-16,30,32,'#755840',3,'#f1d6a1',2)+circle(X+9,Y,2,'#ffe4a0')+rect(X-18,Y-22,36,11,'#503b2c',2)+text(X,Y-14,'30'+(i+1),8);});
 if(!s.carrying&&s.bags[s.order]){const [x,y]=s.bags[s.order],X=61+x*59,Y=59+y*50;a+=rect(X-10,Y-8,20,18,'#8f504c',3,'#ffdfaa',2)+rect(X-5,Y-13,10,6,'none',2,'#8f504c',2);}
 const target=(s.carrying?s.rooms:s.bags)[s.order];if(target)a+=rect(33+target[0]*59,36+target[1]*50,56,47,'none',4,'#ffdf59',3);
 const X=61+s.x*59,Y=59+s.y*50;a+=circle(X,Y,13,'#263b62','#eff2ff',2)+circle(X,Y-4,4,'#d7aa86')+rect(X-6,Y+1,12,7,'#dcb978',2);if(s.carrying)a+=rect(X+10,Y+3,9,11,'#8f504c',2);
 a+=text(180,313,s.carrying?'DELIVER TO SUITE 30'+(s.order+1):'COLLECT BAG '+(s.order+1),13,'#f9d99c');return a;
}
function circuits(s){
 const power=circuitPower(s);
 let a=rect(8,8,344,318,'#192d39',15,'#76d9c7',2)+text(180,30,'SIGN CONTROL • WIRING PANEL',13,'#b8f4e7');
 const delta=[[0,-1],[1,0],[0,1],[-1,0]];
 for(let i=0;i<6;i++){
  const X=78+(i%3)*105,Y=102+Math.floor(i/3)*116,live=power.powered.has(i),color=live?'#81f7bc':'#c28b5c';
  a+=rect(X-45,Y-48,90,96,'#243f4b',8,live?'#81f7bc':'#5b8490',2);
  for(let j=0;j<4;j++){const [dx,dy]=delta[j];a+=circle(X+dx*45,Y+dy*48,3,'#122832','#64818c');}
  for(const p of circuitPorts(s,i)){const [dx,dy]=delta[p];a+=line(X,Y,X+dx*45,Y+dy*48,color,6);}
  a+=circle(X,Y,8,'#17313b',color,3)+text(X-37,Y-31,'T'+(i+1),10,'#e2e9e7','start');
  if(i===s.entry||i===s.exit){const label=i===s.entry?'IN':'OUT',on=i===s.entry||power.connected;a+=line(17,Y,X-45,Y,on?'#81f7bc':'#ac8690',4)+text(16,Y-11,label,9,on?'#81f7bc':'#f1cf99','start');}
 }
 for(let i=0;i<6;i++){const X=78+(i%3)*105,Y=102+Math.floor(i/3)*116,color=power.powered.has(i)?'#81f7bc':'#c28b5c';if(i%3<2&&circuitPorts(s,i).includes(1)&&circuitPorts(s,i+1).includes(3))a+=line(X+45,Y,X+60,Y,color,5);if(i<3&&circuitPorts(s,i).includes(2)&&circuitPorts(s,i+3).includes(0))a+=line(X,Y+48,X,Y+68,color,5);}
 a+=rect(24,291,312,18,'#14222c',9)+rect(24,291,312*power.powered.size/6,18,'#77dcb6',9)+text(180,321,'POWER '+power.powered.size+'/6 · ROTATIONS '+s.moves+'/18',11,'#f1cf99');
 return a;
}
export function challengeArt(s){
 const render={claw,lanes,dispatch,circuits}[s.id];if(!render)return '';
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 334" role="img" aria-label="${s.id} game board"><defs><linearGradient id="glass" x2="1" y2="1"><stop stop-color="#324f73"/><stop offset="1" stop-color="#18263d"/></linearGradient></defs>${render(s)}</svg>`;
}
