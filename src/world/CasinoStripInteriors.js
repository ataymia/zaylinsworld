import * as THREE from 'three';
import {RETRO_GAMES} from '../runtime/RetroArcade.js';
// Each named venue has its own room arrangement and functional service desk.
// One active interior at a time; isolated coordinates avoid exterior clipping.
const ROOM_X=5000,ROOM_Z=0;
const themes={
 luckyline:['#38475a','#b4a18b','market'],transit:['#374d63','#9da9b2','terminal'],police:['#334c68','#8997a6','office'],parking:['#35383e','#777982','showroom'],
 academy:['#385268','#d0b89b','classroom'],clinic:['#527881','#c6d6d5','clinic'],'grand-chance':['#4a2849','#74516b','games'],'royal-spin':['#292d5b','#4e537e','games'],
 'ticket-town':['#272c52','#4e4777','arcade'],'prize-pavilion':['#542d58','#ad7c8c','prizes'],exchange:['#3e355c','#a28f73','bank'],'grand-aurora':['#64465c','#c6ae90','hotel'],
 'starlight-hotel':['#384c68','#b2b8cc','hotel'],showhouse:['#3c2548','#76516c','theater'],rehearsal:['#424450','#a38d7c','studio'],operations:['#3b5662','#8c9b9a','workshop'],
 laundry:['#58767e','#c4ceca','laundry'],fire:['#653d40','#9b9793','rescue'],grocery:['#466451','#c7b89c','market'],lofts:['#645067','#c3a997','home'],dorms:['#4b6272','#bcad9a','dorm'],
 cafe:['#79574a','#c49d79','cafe'],boutique:['#52415e','#c3a9b8','fashion'],stage:['#462c56','#805d91','studio']
};
const mat=(color,metalness=0,roughness=.7)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
function roomSign(text){const c=document.createElement('canvas');c.width=1024;c.height=160;const p=c.getContext('2d');p.fillStyle='#211b32';p.fillRect(0,0,1024,160);p.strokeStyle='#d9b779';p.lineWidth=9;p.strokeRect(8,8,1008,144);p.font='bold 52px system-ui';p.textAlign='center';p.textBaseline='middle';p.fillStyle='#f7dfb5';p.fillText(text.toUpperCase(),512,80,960);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshBasicMaterial({map:tex});}
export function buildStripInterior(scene,site){
 const [wallColor,floorColor,kind]=themes[site.id]||themes.transit,group=new THREE.Group();group.name='strip-interior:'+site.id;group.position.set(ROOM_X,0,ROOM_Z);scene.add(group);
 const cabinets=[],obstacles=[],materials=new Map(),M=(c)=>{if(!materials.has(c))materials.set(c,mat(c));return materials.get(c);};
 const box=(x,y,z,w,h,d,color,block=false)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),typeof color==='string'?M(color):color);o.position.set(x,y,z);group.add(o);if(block)obstacles.push({x,z,w,d});return o;};
 const cyl=(x,y,z,r,h,color)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,20),M(color));o.position.set(x,y,z);group.add(o);return o;};
 const sign=(label,x,y,z,w=4)=>{const o=new THREE.Mesh(new THREE.PlaneGeometry(w,w*.156),roomSign(label));o.position.set(x,y,z);group.add(o);return o;};
 const gold='#bd975e',dark='#252735',wood='#76533e',cream='#e9d8bd',accent=kind==='arcade'?'#cf4e9d':gold;
 box(0,-.15,0,24,.3,20,floorColor);
 for(let x=-11;x<=11;x+=2)for(let z=-9;z<=9;z+=2)if((x+z)%4===0)box(x,.008,z,1.97,.012,1.97,cream);
 box(0,2.5,-10,24,5,.4,wallColor);box(-12,2.5,0,.4,5,20,wallColor);box(12,2.5,0,.4,5,20,wallColor);
 for(const x of [-8,8])box(x,1.6,10,8,3.2,.35,wallColor);
 for(const x of [-11.7,11.7])box(x,.18,0,.15,.3,19,gold);
 sign(site.name,0,4.2,-9.75,11);
 const counter=(x,z,w=5)=>{box(x,.58,z,w,1.16,1.05,dark,true);box(x,1.18,z,w+.15,.13,1.15,gold);box(x+.8,1.43,z-.12,.55,.42,.12,'#222631');};
 counter(0,-6,6);sign('SERVICE DESK',0,2.6,-8.9,4);
 box(0,.024,7.7,5,.035,2.3,'#3c3548');sign('EXIT',0,3.3,9.55,3).rotation.y=Math.PI;
 const sofa=(x,z,color='#6d526e')=>{box(x,.38,z,3.2,.65,1.0,color,true);box(x,.85,z-.42,3.2,.7,.25,color);for(const k of [-1,1])box(x+k*1.48,.63,z,.24,.42,1,color);};
 const shelf=(x,z,color=wood)=>{box(x,1.0,z,3.2,2,.65,color,true);for(let j=0;j<3;j++){box(x,.42+j*.62,z+.16,3.12,.09,.58,cream);for(let k=0;k<5;k++)box(x+(k-2)*.55,.65+j*.62,z+.34,.31,.35,.26,['#b88b5a','#647b83','#a35377','#c5b9a0','#66715c'][k]);}};
 const table=(x,z)=>{cyl(x,.72,z,1.0,.12,wood);cyl(x,.35,z,.16,.65,dark);obstacles.push({x,z,w:2,d:2});};
 const chair=(x,z)=>{box(x,.35,z,.7,.55,.7,dark,true);box(x,.9,z-.29,.7,.55,.12,accent);};
 const arcade=(x,z,i,def)=>{box(x,.85,z,1.25,1.7,.9,['#624c8a','#3b7890','#914f79','#5b7f58'][i%4],true);box(x,1.45,z+.48,.93,.61,.06,new THREE.MeshStandardMaterial({color:'#163349',emissive:'#467a9d',emissiveIntensity:.55}));box(x,.85,z+.58,1.2,.14,.6,accent);for(let k=0;k<3;k++)cyl(x-.3+k*.3,.95,z+.68,.07,.07,['#ec709f','#5ee4d8','#eac966'][k]);sign(def.name,x,1.97,z+.47,1.23);cabinets.push({id:def.id,x:x+ROOM_X,z:z+.95+ROOM_Z});};
 if(kind==='arcade'){
  for(let i=0;i<RETRO_GAMES.length;i++){const side=i<12?-1:1,j=i%12,x=side*(5+(j%3)*2.25),z=-6+Math.floor(j/3)*3;arcade(x,z,i,RETRO_GAMES[i]);}
  sign('TICKET TOWN • 24 RETRO CABINETS',0,3.4,-9.65,8);
 }
 else if(kind==='games'){for(const x of [-7,7])for(const z of [-2,3]){table(x,z);for(const k of [-1,1])chair(x+k*1.5,z);cyl(x,.8,z,.45,.07,'#417460');}}
 else if(kind==='theater'||kind==='studio'){box(-6.5,.3,-3,5,.6,3,wood,true);for(const x of [-9.5,-3.5])box(x,2.1,-4,.55,4,3,'#702e57');for(const x of [-7,7])for(const z of [0,2.5,5])chair(x,z);}
 else if(kind==='hotel'||kind==='terminal'||kind==='bank'){for(const x of [-7,7]){sofa(x,-1);table(x,2);sofa(x,5);}}
 else if(kind==='fashion'){for(const x of [-8,8])for(const z of [-2,3]){box(x,.05,z,3,.1,1.4,wood,true);box(x,1.4,z,.08,2.8,.08,gold);box(x,2.15,z,2.6,.08,.08,gold);for(let i=0;i<5;i++)box(x+(i-2)*.48,1.65,z,.4,.83,.12,['#c49b5d','#674373','#2d344c','#d9b3bc','#bc5197'][i]);}}
 else if(kind==='market'||kind==='prizes'){for(const x of [-7,7])for(const z of [-3,1,5])shelf(x,z);}
 else if(kind==='classroom'||kind==='office'||kind==='cafe'){for(const x of [-7,7])for(const z of [-2,3]){table(x,z);chair(x,z+1.5);chair(x,z-1.5);}}
 else if(kind==='clinic'||kind==='home'||kind==='dorm'){for(const x of [-7,7]){box(x,.42,-2,2.6,.7,3.8,wood,true);box(x,.83,-2,2.5,.25,3.6,cream);box(x,.99,-3.15,1.9,.12,.8,'#eae4dd');shelf(x,3);}}
 else if(kind==='showroom'){for(const x of [-7,7]){box(x,.08,0,4,.16,5,'#6b6473');box(x,1.2,-3.6,3,.1,.35,gold);}}
 else if(kind==='laundry'){for(const x of [-7,7])for(const z of [-2,2,6]){box(x,.68,z,1.25,1.36,1.2,'#dad9d4',true);const door=cyl(x,.75,z+.61,.43,.07,'#4a6572');door.rotation.x=Math.PI/2;}}
 else if(kind==='workshop'||kind==='rescue'){for(const x of [-7,7])for(const z of [-2,3]){shelf(x,z,'#59636e');box(x,.9,z+1.5,2.6,.2,.75,wood,true);}}
 const light=new THREE.PointLight('#ffe7cf',110,24,2);light.position.set(0,5,0);group.add(light);
 for(const x of [-8,8])for(const z of [-5,5]){const lamp=box(x,4.4,z,2.5,.15,.25,new THREE.MeshStandardMaterial({color:'#e7c6a1',emissive:'#f0b97f',emissiveIntensity:.4}));}
 const at=(x,z)=>({x:x+ROOM_X,z:z+ROOM_Z});
 return {site,kind,group,cabinets,spawn:at(0,7.2),service:at(0,-3.7),exit:at(0,8.5),walkable(x,z,r=.45){x-=ROOM_X;z-=ROOM_Z;return Math.abs(x)<11.6-r&&Math.abs(z)<9.5-r&&!obstacles.some(o=>Math.abs(x-o.x)<o.w/2+r&&Math.abs(z-o.z)<o.d/2+r);},dispose(){scene.remove(group);const gs=new Set(),ms=new Set();group.traverse(o=>{if(o.isMesh){gs.add(o.geometry);ms.add(o.material);}});gs.forEach(g=>g.dispose());ms.forEach(m=>{m.map?.dispose();m.dispose();});}};
}
export const STRIP_INTERIOR_IDS=Object.freeze(Object.keys(themes));
