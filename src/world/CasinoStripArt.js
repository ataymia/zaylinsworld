import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {ROADS,SITES,HERO_SITES,PARKS,PALETTE,door,onRoad,inside,walkable,BOUNDS,entryPath} from '../config/casinoStripPlan.js';
import {STRIP_SIGNALS,signalPhase} from '../config/casinoStripPopulation.js';
const mats=new Map();
const M=(color,emissive=false)=>{const key=color+emissive;if(!mats.has(key))mats.set(key,new THREE.MeshStandardMaterial({color,roughness:.78,metalness:0.08,...(emissive?{emissive:color,emissiveIntensity:1.2}:{})}));return mats.get(key);};
const glow=(color,intensity=1.6)=>new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:intensity,roughness:.5});
const marquee=[glow('#f568cf'),glow('#49dafa'),glow('#ffc965'),glow('#9874ff')];
const litWindows=[glow('#b28a54',.22),glow('#5888ac',.18),glow('#c5a47d',.20)];
const glassTower=new THREE.MeshStandardMaterial({color:'#23314a',roughness:.32,metalness:.42});
const signCache=new Map();
const C={road:M(PALETTE.road),walk:M('#a5a0a1'),ground:M('#393444'),glass:M('#26394c'),light:M('#f6db9a',true),dark:M('#282638'),cream:M(PALETTE.cream),cyan:M(PALETTE.cyan,true),pink:M(PALETTE.magenta,true),gold:M(PALETTE.gold,true),navy:M(PALETTE.navy),green:M('#5a755d'),metal:M('#555967'),white:M('#e5e0cf')};
function box(g,x,y,z,w,h,d,m){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);g.add(o);return o;}
function cylinder(g,x,y,z,r,h,m,r2=r,n=24){const o=new THREE.Mesh(new THREE.CylinderGeometry(r2,r,h,n),m);o.position.set(x,y,z);g.add(o);return o;}
function label(g,text,x,y,z,w=30,h=5,accent='#f0d88e',yaw=0){const key=text+'|'+accent;let material=signCache.get(key);if(!material){const c=document.createElement('canvas');c.width=1024;c.height=192;const p=c.getContext('2d');const bg=p.createLinearGradient(0,0,1024,192);bg.addColorStop(0,'#160c2b');bg.addColorStop(.5,'#39234b');bg.addColorStop(1,'#130c25');p.fillStyle=bg;p.fillRect(0,0,c.width,c.height);p.strokeStyle=accent;p.lineWidth=5;p.strokeRect(9,9,1006,174);p.fillStyle=accent;for(let x=27;x<1000;x+=34){p.fillRect(x,22,12,4);p.fillRect(x,165,12,4);}p.shadowColor=accent;p.shadowBlur=12;p.font='bold 64px system-ui';p.textAlign='center';p.textBaseline='middle';p.fillText(text.toUpperCase(),512,97,940);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;material=new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide,toneMapped:false});signCache.set(key,material);}const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),material);m.position.set(x,y,z);m.rotation.y=yaw;g.add(m);return m;}
// Batch static architecture by material. Signs remain individual so each
// landmark retains unique text. No hundreds of separate window draw calls.
function bake(g){g.updateMatrixWorld(true);const groups=new Map(),remove=[];g.traverse(o=>{if(!o.isMesh||o.material?.map||Array.isArray(o.material))return;const geom=o.geometry.clone().applyMatrix4(g.matrixWorld.clone().invert().multiply(o.matrixWorld));const arr=groups.get(o.material)||[];arr.push(geom.index?geom.toNonIndexed():geom);groups.set(o.material,arr);remove.push(o);});for(const o of remove){o.removeFromParent();o.geometry.dispose();}for(const [material,list] of groups){const geom=mergeGeometries(list,false);if(geom)g.add(new THREE.Mesh(geom,material));for(const a of list)a.dispose();}}
const yawFor={south:0,north:Math.PI,east:Math.PI/2,west:-Math.PI/2};
function building(s){const g=new THREE.Group();g.name=s.id;g.position.set(s.x,0,s.z);const turned=s.face==='east'||s.face==='west',w=turned?s.d:s.w,d=turned?s.w:s.d,h=s.h;g.rotation.y=yawFor[s.face];const front=d/2,trim=s.id==='royal-spin'?C.pink:s.id==='ticket-town'?C.cyan:C.gold;
 const mass=(x,y,z,a,b,c,m=C.dark)=>box(g,x,y,z,a,b,c,m);
 const glass=(x,y,z,a,b,c=.25)=>mass(x,y,z,a,b,c,C.glass);
 const seed=[...s.id].reduce((a,v)=>a+v.charCodeAt(0),0);
 const windowMat=(x,y,side=0)=>{const n=Math.abs(Math.floor(x*7+y*11+seed*13+side*17))%11;return n<5?litWindows[n%3]:C.glass;};
 const stripIdentity=s.skyline||['core','hotel','arcade','show'].includes(s.district);
 const accent=marquee[seed%marquee.length];
 const windowRows=(width,depth,height,step=5,start=5,offsetZ=0)=>{for(let y=start;y<height-2;y+=step){for(let x=-width/2+3;x<width/2-2;x+=5.5){mass(x,y,offsetZ+depth/2+.13,3.5,Math.min(3.2,step-1),.25,windowMat(x,y));mass(x,y,offsetZ-depth/2-.13,3.5,Math.min(3.2,step-1),.25,windowMat(x,y,1));}for(let z=-depth/2+3;z<depth/2-2;z+=5.5){mass(-width/2-.13,y,z+offsetZ,.25,Math.min(3.2,step-1),3.5,windowMat(z,y,2));mass(width/2+.13,y,z+offsetZ,.25,Math.min(3.2,step-1),3.5,windowMat(z,y,3));}}};
 mass(0,.22,0,w,.44,d,C.walk);
 if(s.kind==='hotel'){// curved-looking stepped tower, arrival podium, penthouse crown
  mass(0,6,0,w,12,d,C.cream);mass(0,(h+12)/2-4,-d*.08,w*.68,h-20,d*.65,glassTower);
  windowRows(w*.68,d*.65,h-10,6,15,-d*.08);for(const x of [-w*.32,w*.32])mass(x,h*.5,-d*.08,1.2,h-10,d*.65,C.gold);
  mass(0,h-6,-d*.08,w*.57,7,d*.58,C.glass);mass(0,h-1.5,-d*.08,w*.48,3,d*.52,trim);
  mass(0,5,front-4,w*.56,1.1,8,C.gold);
  for(let x=-w*.24;x<=w*.24;x+=8)mass(x,2.5,front-1,.65,5,.65,C.cream);
 }else if(s.kind==='gamehall'){// stepped art-deco frontage, illuminated portal, individual marquees
  mass(0,h*.43,0,w,h*.86,d,C.dark);mass(0,h*.91,-d*.08,w*.72,h*.18,d*.74,C.cream);
  for(let x=-w*.42;x<=w*.43;x+=w*.14){mass(x,h*.44,front-.7,1.8,h*.86,1.2,trim);glass(x+w*.055,h*.53,front+.10,w*.085,h*.35);}
  mass(0,7,front-1,w*.8,3,2,C.gold);mass(0,13,front+.18,w*.7,6,.35,trim);
  for(let i=0;i<5;i++)mass(0,h+1+i*.6,0,w*(.62-i*.09),.6,d*.35,trim);
 }else if(s.kind==='arcade'){mass(0,h/2,0,w,h,d,M('#39314d'));mass(0,h*.70,front-.3,w*.84,h*.36,1.4,C.dark);
  for(let i=0;i<7;i++){const x=(i-3)*w*.11;mass(x,h*.72,front+.55,w*.025,h*.27,.5,[C.pink,C.cyan,C.gold][i%3]);}
  mass(0,h+1,0,w*.83,2,d*.78,C.cyan);glass(0,4,front+.12,w*.77,5);
 }else if(s.kind==='show'){mass(0,h*.42,0,w,h*.84,d,M('#59434e'));mass(0,h*.82,-d*.16,w*.61,h*.36,d*.62,C.dark);
  for(const x of [-w*.38,-w*.25,w*.25,w*.38])mass(x,h*.42,front-.45,2.2,h*.82,1.4,C.gold);
  mass(0,8,front-2,w*.9,2.2,4,C.pink);mass(0,h*.75,front+.2,w*.6,9,.5,C.dark);
 }else if(s.kind==='fuel'){mass(0,h*.37,-d*.28,w,h*.74,d*.43,C.cream);
  const canopyZ=d*.15;mass(0,5.6,canopyZ,w*.83,1.2,d*.55,C.dark);mass(0,6.25,canopyZ,w*.86,.3,d*.58,C.cyan);
  for(const x of [-w*.35,0,w*.35]){mass(x,2.6,canopyZ,.8,5.2,.8,C.metal);mass(x+2,1,canopyZ,1.8,2,1,C.gold);}
 }else if(s.kind==='transit'||s.kind==='pavilion'){mass(0,h*.36,-d*.15,w,h*.72,d*.7,C.glass);mass(0,h*.75,0,w,h*.1,d,C.cream);for(const x of [-w*.4,-w*.2,w*.2,w*.4])mass(x,h*.35,front-2,1.4,h*.7,1.4,trim);
 }else if(s.kind==='garage'){for(let y=2;y<h;y+=4.5){mass(0,y,0,w,.7,d,C.cream);mass(0,y+1,front-.3,w,.65,.6,C.metal);}for(const x of [-w*.46,0,w*.46])mass(x,h/2,0,2,h,d,C.cream);
 }else if(s.kind==='warehouse'){mass(0,h/2,0,w,h,d,M('#77747b'));mass(0,h+.5,0,w,1,d,C.dark);for(let x=-w*.33;x<w*.4;x+=w*.25)mass(x,2.5,front+.12,w*.15,5,.28,C.metal);mass(0,5.8,front-.4,w*.8,1,1,C.gold);
 }else if(s.kind==='townhome'){mass(0,h*.43,0,w,h*.86,d,M(['#d4c6b0','#a9999c','#a7b5af'][Math.abs(Math.round(s.x))%3]));const roof=new THREE.Mesh(new THREE.CylinderGeometry(0,1,1,4),C.dark);roof.rotation.y=Math.PI/4;roof.scale.set(w*.72,h*.25,d*.72);roof.position.y=h*.96;g.add(roof);for(const x of [-w*.24,w*.24])glass(x,h*.56,front+.08,w*.18,2.2);
 }else if(s.skyline&&s.kind==='apartment'){
  const podium=7,tw=w*.84,td=d*.8;
  mass(0,podium/2,0,w,podium,d,C.dark);
  mass(0,(h+podium)/2,0,tw,h-podium,td,glassTower);
  windowRows(tw,td,h-2,5,10);
  for(const x of [-tw*.49,tw*.49])mass(x,(h+podium)/2,td/2+.16,.3,h-podium,.35,accent);
  mass(0,h+.35,0,tw,.7,td,accent);
  if(seed%3===0){mass(0,h+2,0,tw*.72,3.3,td*.72,C.dark);mass(0,h+4,0,tw*.55,.5,td*.55,accent);}
  for(const x of [-w*.3,w*.3])mass(x,3,front+.1,w*.25,4,.28,litWindows[seed%3]);
 }else{const facade=s.kind==='civic'||s.kind==='academy'?C.cream:M('#8a7d8c');mass(0,h/2,0,w,h,d,facade);windowRows(w,d,h,4.6,4.8);mass(0,h+.45,0,w,.9,d,trim);if(s.kind==='apartment'){for(let y=5;y<h-2;y+=4.6)for(const x of [-w*.27,w*.27])mass(x,y-1.5,front-.2,w*.29,.45,1.6,C.metal);}else mass(0,4.8,front-1,w*.8,1,2,C.navy);}
 if(s.kind!=='garage'){glass(0,1.6,front+.18,Math.min(w*.16,5),3.1);mass(0,3.3,front+.2,Math.min(w*.2,6),.24,.35,trim);}
 if(stripIdentity){
  // Keep all architectural additions attached to the existing building envelope.
  if(s.kind==='gamehall'||s.kind==='show'||s.kind==='arcade'||s.kind==='hotel'){
   const bannerY=s.kind==='hotel'?8:Math.max(9,h*.5);
   const panels=s.kind==='hotel'?['STAY','EXPLORE']:s.kind==='show'?['LIVE SHOW','TONIGHT']:s.kind==='arcade'?['PLAY','HIGH SCORE']:['GAME HALL','SKILL & PRIZES'];
   for(let i=0;i<2;i++){const x=(i===0?-1:1)*w*.31;const bw=w*.23,bh=Math.min(10,h*.26);mass(x,bannerY,front+.28,bw+.8,bh+.8,.45,accent);label(g,panels[i],x,bannerY,front+.57,bw,bh,i===0?'#ffdb8a':'#7ceaff');}
   for(let j=0;j<13;j++)mass((j-6)*w*.055,6.3,front+.44,.45,.45,.42,marquee[(j+seed)%4]);
  }
  if(s.skyline){
   const y=s.kind==='apartment'?5:Math.max(5,h*.64);
   const signW=Math.min(w*.8,25);
   mass(0,y,front+.25,signW+.4,3.6,.45,accent);
   label(g,s.name,0,y,front+.52,signW,3.1,['#ff8cd9','#83f0ff','#ffdc83','#c6adff'][seed%4]);
   if(s.kind==='apartment'&&seed%4===0)label(g,'OPEN LATE',0,h*.72,d*.4+.28,Math.min(w*.65,18),5,'#ffdc83');
  }
 }
 if(['hotel','gamehall','arcade','show'].includes(s.kind)){
  // Elevated destination billboards on both sides of the building.
  const sw=Math.min(w*.78,80),sh=Math.min(11,h*.20),sy=s.kind==='hotel'?h-5:h+sh*.48;
  const z=s.kind==='hotel'?d*.245:front-.8;
  mass(0,sy,z,sw+.8,sh+.8,.65,C.dark);
  label(g,s.name,0,sy,z+.36,sw,sh,'#ffdb8a');
  mass(0,sy,z-.36,sw+.4,.45,.2,accent);
  for(let j=0;j<15;j++){const x=(j-7)*sw/15;mass(x,sy+sh*.51,z+.38,.42,.45,.32,marquee[(j+seed)%4]);}
 }
 if(s.activity)label(g,s.name,0,Math.min(h-2,s.kind==='hotel'?10:s.kind==='gamehall'?13:s.kind==='show'?14:Math.max(5,h*.65)),front+.6,Math.min(w*.86,62),Math.min(5,h*.25));
 bake(g);return g;}
function strip(g,a,b,w,y,m){const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<.01)return;const o=box(g,(a[0]+b[0])/2,y,(a[1]+b[1])/2,w,.12,l+.15,m);o.rotation.y=Math.atan2(dx,dz);}
const path=(g,r)=>{for(let i=1;i<r.points.length;i++){const a=r.points[i-1],b=r.points[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),nx=-dz/l,nz=dx/l;strip(g,a,b,r.width,.06,C.road);for(const side of [-1,1]){const off=side*(r.width/2+2.8);strip(g,[a[0]+nx*off,a[1]+nz*off],[b[0]+nx*off,b[1]+nz*off],5.5,.16,C.walk);}
 if(r.tier!=='service')for(let t=7;t<l-4;t+=13){const x=a[0]+dx*t/l,z=a[1]+dz*t/l;if(ROADS.some(q=>q!==r&&q.points.slice(1).some((p,j)=>{const u=q.points[j],v=p,dd=(v[0]-u[0])**2+(v[1]-u[1])**2,k=Math.max(0,Math.min(1,((x-u[0])*(v[0]-u[0])+(z-u[1])*(v[1]-u[1]))/(dd||1)));return Math.hypot(x-u[0]-k*(v[0]-u[0]),z-u[1]-k*(v[1]-u[1]))<q.width/2+2;})))continue;strip(g,[x-dx/l*2,z-dz/l*2],[x+dx/l*2,z+dz/l*2],.18,.14,C.white);}}};
function palm(g,x,z){
 const trunk=M('#82694b'),leaf=M('#315e59');
 cylinder(g,x,4,z,.32,8,trunk,.21,9);
 for(let i=0;i<8;i++){const a=i*Math.PI/4;const frond=new THREE.Mesh(new THREE.SphereGeometry(1,8,5),leaf);frond.scale.set(.48,.24,3);frond.position.set(x+Math.sin(a)*2.0,7.65,z+Math.cos(a)*2.0);frond.rotation.set(-.2,a,0);g.add(frond);}
}
function tree(g,x,z){cylinder(g,x,1.8,z,.32,3.6,M('#78634a'),.23,10);const o=new THREE.Mesh(new THREE.SphereGeometry(2.5,10,8),C.green);o.position.set(x,4,z);o.scale.y=1.2;g.add(o);}
export async function buildCasinoStrip(scene){const group=new THREE.Group();group.name='CasinoStrip';scene.add(group);box(group,0,-.6,0,BOUNDS.x*2,1,BOUNDS.z*2,C.ground);const roads=new THREE.Group();group.add(roads);for(const r of ROADS)path(roads,r);bake(roads);
 // Spatial batches preserve culling while reducing the draw calls from hundreds of lots.
 const blocks=new Map();
 for(const s of SITES){const ix=Math.floor(s.x/240),iz=Math.floor(s.z/240),id=ix+':'+iz;let block=blocks.get(id);if(!block){block=new THREE.Group();block.name='strip-block-'+id;block.position.set(ix*240,0,iz*240);group.add(block);blocks.set(id,block);}const b=building(s);b.position.sub(block.position);block.add(b);}
 for(const b of blocks.values())bake(b);
 const publicSpace=new THREE.Group();group.add(publicSpace);
 for(const p of PARKS){box(publicSpace,p.x,.05,p.z,p.w,.2,p.d,C.green);box(publicSpace,p.x,.18,p.z,p.w*.7,.12,3,C.walk);box(publicSpace,p.x,.18,p.z,3,.12,p.d*.7,C.walk);for(const dx of [-1,1])for(const dz of [-1,1]){const x=p.x+dx*p.w*.33,z=p.z+dz*p.d*.33;(p.id==='plaza-garden'?palm:tree)(publicSpace,x,z);}cylinder(publicSpace,p.x,.35,p.z,8,.7,C.cream);cylinder(publicSpace,p.x,.73,p.z,7,.1,C.cyan);cylinder(publicSpace,p.x,2,p.z,1.3,3,C.gold,.65);if(p.id==='plaza-garden'){for(let i=0;i<16;i++){const a=i*Math.PI/8,x=p.x+Math.cos(a)*5.5,z=p.z+Math.sin(a)*5.5;cylinder(publicSpace,x,1.8,z,.12,2.5,marquee[i%4],.07,6);}for(const r of [8.1,9.2]){const ring=new THREE.Mesh(new THREE.TorusGeometry(r,.15,5,64),C.cyan);ring.rotation.x=Math.PI/2;ring.position.set(p.x,.36,p.z);publicSpace.add(ring);}}}
 // Welcome arch supports are outside the roadway; overhead spans are intentional.
 for(const x of [-20,20]){box(publicSpace,x,9,1140,4,18,4,C.navy);box(publicSpace,x,9,1142.15,1.3,17,.3,C.cyan);box(publicSpace,x,9,1137.85,1.3,17,.3,C.pink);}
 box(publicSpace,0,19,1140,44,3,4,C.dark);box(publicSpace,0,21,1140,44,.6,4,C.gold);box(publicSpace,0,17.3,1140,44,.5,4,C.pink);label(publicSpace,'WELCOME TO CASINO STRIP',0,19,1142.1,40,3.2);label(publicSpace,'CASINO STRIP',0,19,1137.9,40,3.2,'#83f0ff',Math.PI);
 for(let i=0;i<19;i++)box(publicSpace,(i-9)*2.2,21.7,1140,.6,.6,.6,marquee[i%4]);
 for(const s of SITES){const walk=entryPath(s);if(walk)strip(publicSpace,[walk.a.x,walk.a.z],[walk.b.x,walk.b.z],3,.14,C.walk);}
 // Signal posts and crossing stripes at actual Strip intersections. Posts are
 // screened against every roadway, not scattered down the centerline.
 const signalHeads=[];
 for(const [index,[x,z]] of STRIP_SIGNALS.entries()){
  for(const axis of ['ns','ew'])for(const side of [-1,1]){
   const px=axis==='ns'?x+side*15:x+side*22,pz=axis==='ns'?z+side*22:z+side*15;
   if(onRoad(px,pz,1)||!walkable(px,pz,1))continue;
   cylinder(publicSpace,px,2.6,pz,.15,5.2,C.metal,.15,10);
   const head=box(publicSpace,px,5.1,pz,.7,1.55,.6,C.dark);if(axis==='ew')head.rotation.y=Math.PI/2;
   const lamps=['green','amber','red'].map((phase,i)=>{const color=['#45d874','#f2bc47','#ef4958'][i],mat=glow(color,0);mat.color.set('#292936');const o=box(publicSpace,px+(axis==='ew'?side*.32:0),4.6+i*.46,pz+(axis==='ns'?side*.32:0),.31,.31,.12,mat);o.rotation.y=axis==='ew'?Math.PI/2:0;return {phase,color,mat};});
   signalHeads.push({index,axis,lamps});
  }
  for(let i=-5;i<=5;i++)box(publicSpace,x+i*1.8,.15,z+22,1.1,.035,3.4,C.white);
 }
 for(const s of HERO_SITES){const p=door(s);const yaw=yawFor[s.face];const dx=Math.sin(yaw),dz=Math.cos(yaw);box(publicSpace,p.x+dx*2,.12,p.z+dz*2,5,.12,5,C.walk);}
 // Low-profile decorative curb lighting: keep walkable sidewalks and lanes free.
 for(const r of ROADS.filter(r=>['strip','hotel','arcade','studio'].includes(r.id)))for(let i=1;i<r.points.length;i++){
  const a=r.points[i-1],b=r.points[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
  for(let t=28;t<l-25;t+=18)for(const side of [-1,1]){
   const off=side*(r.width/2+5.8),x=a[0]+dx*t/l-dz/l*off,z=a[1]+dz*t/l+dx/l*off;
   if(onRoad(x,z,2)||!walkable(x,z,1.2)||HERO_SITES.some(s=>Math.hypot(door(s).x-x,door(s).z-z)<8))continue;
   box(publicSpace,x,.27,z,.55,.27,.55,marquee[(i+(side===1?1:0))%4]);
  }
 }
 bake(publicSpace);
 const loader=new GLTFLoader(),base=new URL('./assets/models/generated/casino-strip/',document.baseURI).href;
 const specs=[['streetlight','streetlight/prop_casino_streetlight_a_v01.glb',6],['bench','municipal_bench/prop_casino_bench_a_v01.glb',1.1],['shelter','bus_shelter/prop_casino_bus_shelter_a_v01.glb',3]];
 const props=[];for(const r of ROADS){if(r.tier==='service')continue;for(let i=1;i<r.points.length;i++){const a=r.points[i-1],b=r.points[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);for(let t=35;t<l-30;t+=65)for(const side of [-1,1]){const off=side*(r.width/2+4.3),x=a[0]+dx*t/l-dz/l*off,z=a[1]+dz*t/l+dx/l*off;if(onRoad(x,z,1.5)||!walkable(x,z,2)||props.some(p=>Math.hypot(p.x-x,p.z-z)<8))continue;props.push({kind:'streetlight',x,z,yaw:Math.atan2(dx,dz)});}}}
 for(const p of PARKS)for(const dx of [-1,1])props.push({kind:'bench',x:p.x+dx*p.w*.24,z:p.z+6,yaw:0});props.push({kind:'shelter',x:95,z:850,yaw:-Math.PI/2});
 const assetReport={loaded:[],failed:[],placed:0};
 await Promise.all(specs.map(async([kind,file,h])=>{try{const gltf=await loader.loadAsync(base+file),root=gltf.scene;const bounds=new THREE.Box3().setFromObject(root),size=bounds.getSize(new THREE.Vector3());if(!Number.isFinite(size.y)||size.y<=0)throw Error('invalid source dimensions');const scale=h/size.y;root.scale.multiplyScalar(scale);root.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(root),center=b.getCenter(new THREE.Vector3());for(const p of props.filter(p=>p.kind===kind)){if(onRoad(p.x,p.z,1.5)||!walkable(p.x,p.z,Math.max(1,size.x*scale/2,size.z*scale/2)))continue;const wrapper=new THREE.Group();const clone=root.clone(true);clone.position.sub(new THREE.Vector3(center.x,b.min.y,center.z));wrapper.add(clone);wrapper.position.set(p.x,0,p.z);wrapper.rotation.y=p.yaw;group.add(wrapper);if(kind==='streetlight'){const bulb=new THREE.Mesh(new THREE.SphereGeometry(.24,8,6),C.light);bulb.position.set(p.x,h-.25,p.z);group.add(bulb);}assetReport.placed++;}assetReport.loaded.push(file);}catch(e){assetReport.failed.push({file,error:e.message});}}));
 return {group,assetReport,sites:SITES.length,roads:ROADS.length,props,updateSpectacle(time,reducedMotion=false){for(let i=0;i<marquee.length;i++)marquee[i].emissiveIntensity=reducedMotion?1.55:1.55+.32*Math.sin(time*.85+i*Math.PI/2);for(const h of signalHeads){const active=signalPhase(h.index,time,h.axis);for(const l of h.lamps){l.mat.color.set(l.phase===active?l.color:'#292936');l.mat.emissiveIntensity=l.phase===active?1.6:0;}}}};
}
