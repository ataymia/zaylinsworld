// Original vector artwork for the actual, already-settled game outcome.
// No cosmetic near-misses, outcome substitutions, autoplay or payout animation.
const palette=['#69e4df','#f4ca73','#ef8cba','#ab9aee'];
const rect=(x,y,w,h,c,rx=0,stroke='none')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${c}" stroke="${stroke}" stroke-width="2"/>`;
const circle=(x,y,r,c,stroke='none')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${stroke}" stroke-width="2"/>`;
const text=(x,y,t,size=12,c='#f9e7bf')=>`<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="700" font-family="system-ui,sans-serif" fill="${c}">${t}</text>`;
const path=(d,fill,stroke='none')=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>`;
const star=(x,y,r,c)=>path('M'+Array.from({length:10},(_,i)=>{const a=i*Math.PI/5-Math.PI/2,k=i%2?r*.46:r;return (x+Math.cos(a)*k).toFixed(2)+','+(y+Math.sin(a)*k).toFixed(2);}).join('L')+'Z',c);
function symbol(i,x,y){const c=palette[i];if(i===0)return star(x,y,23,c);if(i===1)return path(`M${x} ${y-24}L${x+20} ${y}L${x} ${y+24}L${x-20} ${y}Z`,c);if(i===2)return path(`M${x+13} ${y-22}A24 24 0 1 0 ${x+13} ${y+22}A23 23 0 0 1 ${x+13} ${y-22}Z`,c);return circle(x,y,20,c);}
const names={ 'constellation-reels':'CONSTELLATION REELS','star-reels':'STAR REELS','rocket-dice':'ROCKET DICE','rainbow-wheel':'RAINBOW WHEEL','fish-match':'FISH MATCH' };
const face=(n,x,y)=>{let out=rect(x-32,y-32,64,64,'#e9e4d6',11,'#a8b0ca');const positions={1:[[0,0]],2:[[-13,-13],[13,13]],3:[[-13,-13],[0,0],[13,13]],4:[[-13,-13],[13,-13],[-13,13],[13,13]],5:[[-13,-13],[13,-13],[0,0],[-13,13],[13,13]],6:[[-13,-15],[13,-15],[-13,0],[13,0],[-13,15],[13,15]]};for(const [a,b] of positions[n]||[])out+=circle(x+a,y+b,4.5,'#314463');return out;};
function fish(i,x,y){const c=palette[i];return path(`M${x-18} ${y}L${x-35} ${y-15}L${x-35} ${y+15}Z`,c)+`<ellipse cx="${x}" cy="${y}" rx="24" ry="15" fill="${c}"/>`+path(`M${x-2} ${y-14}L${x+9} ${y-25}L${x+15} ${y-10}Z`,c)+circle(x+12,y-4,3.4,'#172a41')+circle(x+13,y-5,1,'#fff');}
export function chanceArt(id,result=null){
 let a=rect(4,4,352,214,'#24233e',15,'#9b82b6')+rect(17,17,326,31,'#423555',7)+text(180,38,names[id]||'GAME',15);
 if(id==='star-reels'){
  a+=rect(34,62,292,99,'#131d31',11,'#d5ab6a');
  for(let i=0;i<3;i++){const x=88+i*92;a+=rect(x-40,70,80,83,'#354660',8,'#9aadc3');a+=result?symbol(result.symbols[i],x,111):text(x,116,'?',24,'#b0bdd4');}
  a+=text(180,187,'THREE INDEPENDENT SYMBOLS',11,'#d2c8ea');
 }else if(id==='constellation-reels'){
  a+=rect(74,53,212,150,'#131d31',8,'#d5ab6a');
  for(let i=0;i<9;i++){const x=111+(i%3)*69,y=77+Math.floor(i/3)*49;a+=rect(x-31,y-22,62,44,'#354660',5,'#899db4');a+=result?symbol(result.symbols[i],x,y):text(x,y+6,'?',20);}
  if(result)for(const l of result.lines.filter(v=>v.multiplier>0)){const pts=l.indices.map(i=>(111+i%3*69)+','+(77+Math.floor(i/3)*49)).join(' ');a+=`<polyline points="${pts}" fill="none" stroke="#fff" stroke-width="2" opacity=".6"/>`;}
 }else if(id==='rocket-dice'){
  a+=rect(30,60,300,108,'#214e56',14,'#8bc3bc');a+=face(result?.dice?.[0]||1,128,115)+face(result?.dice?.[1]||1,232,115);
  a+=text(180,188,result?'REFERENCE '+result.reference+' · TOTAL '+result.sum:'TWO DICE · READY',13,'#e8d9ac');
 }else if(id==='rainbow-wheel'){
  const cx=180,cy=122,r=62;
  for(let i=0;i<4;i++){const a0=-Math.PI/2+i*Math.PI/2,a1=a0+Math.PI/2;a+=path(`M${cx},${cy}L${cx+Math.cos(a0)*r},${cy+Math.sin(a0)*r}A${r},${r} 0 0 1 ${cx+Math.cos(a1)*r},${cy+Math.sin(a1)*r}Z`,palette[i],'#29364b');}
  a+=circle(cx,cy,12,'#e9dfcf','#31415b');if(result){const angle=-Math.PI/2+(result.symbols[0]+.5)*Math.PI/2;a+=path(`M${cx+Math.cos(angle)*42} ${cy+Math.sin(angle)*42}L${cx+Math.cos(angle-.15)*76} ${cy+Math.sin(angle-.15)*76}L${cx+Math.cos(angle+.15)*76} ${cy+Math.sin(angle+.15)*76}Z`,'#fff','#26364a');}
  a+=text(180,202,result?['CYAN','GOLD','PINK','VIOLET'][result.symbols[0]]:'SELECT A COLOR',12,'#e9dbb8');
 }else if(id==='fish-match'){
  a+=rect(38,58,284,113,'#153e55',11,'#679ca5');
  for(let i=0;i<2;i++){const x=111+138*i;a+=rect(x-54,68,108,93,'#1d556a',10,'#72b4c1');a+=result?fish(result.symbols[i],x,113):text(x,120,'?',24,'#b8e8df');}
  a+=text(180,190,result?'TWO FISH REVEALED':'SELECT YOUR FISH FAMILY',12,'#e9dbb8');
 }
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 222" role="img" aria-label="${names[id]||'Game'} result board">${a}</svg>`;
}
