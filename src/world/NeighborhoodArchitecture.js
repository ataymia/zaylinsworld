// Authored architecture for non-enterable parcels. Each style has actual
// facade/roof/entry geometry, independent of the cloned legacy GLB catalog.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const PALETTES=[
 ['#e1d2b7','#515b66','#f1ede0'],['#a9bfba','#344c53','#e5e5d8'],
 ['#b88773','#553f36','#eadfc8'],['#c6b9a8','#414b56','#eee9d9'],
 ['#a0aebd','#3a4754','#d9d7cd'],['#c7a774','#5b493b','#f2e5c7'],
];
export function buildNeighborhoodArchitecture(name,variant=0,style={}){
 const group=new THREE.Group(),parts=new Map();
 const [baseWall,roof,trim]=PALETTES[variant%PALETTES.length];
 const wall=style.district==='dreamdrop-district'?'#9e6550':style.district==='civic-heights'?'#c3c2b7':baseWall;
 const glass='#587d8e',dark='#37434d',metal='#84949a';
 const place=(g,x,y,z,c)=>{
   g.translate(x,y,z);if(!parts.has(c))parts.set(c,[]);parts.get(c).push(g);
 };
 const box=(x,y,z,w,h,d,c)=>place(new THREE.BoxGeometry(w,h,d),x,y,z,c);
 const ridge=(w,d,y,h,c)=>{
   const shape=new THREE.Shape();shape.moveTo(-w/2,0);shape.lineTo(0,h);shape.lineTo(w/2,0);shape.closePath();
   const g=new THREE.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false});place(g,0,y,-d/2,c);
 };
 const pane=(x,y,z,w,h)=>{
   box(x,y,z,w+.2,h+.2,.12,trim);box(x,y,z+.08,w,h,.09,glass);
   box(x,y,z+.14,.08,h,.025,trim);box(x,y,z+.14,w,.08,.025,trim);
 };
 const door=(x,z,w=1.1,h=2.3)=>{
   box(x,h/2,z,w+.2,h+.2,.15,trim);box(x,h/2,z+.09,w,h,.10,dark);
   box(x+w*.33,h*.47,z+.16,.09,.09,.05,metal);
 };
 const home=/house_[abc]|townhouse|duplex/.test(name), apartment=/apartment/.test(name),
 warehouse=/warehouse|utility_shed|fire_rescue/.test(name), civic=/cityhall|library/.test(name),
 office=/office/.test(name), motel=/motel/.test(name), mixed=style.type==='mixed-use';
 if(style.compact){
   const industrial=style.type==='industrial',residential=style.type==='residential-row',w=industrial?17:residential?9.5:12,d=industrial?13:residential?8:10;
   const floors=industrial?1:residential?1+variant%2:2+variant%2,h=industrial?5.8:floors*3.1;
   box(0,h/2,0,w,h,d,wall);
   if(residential){ridge(w+.7,d+.5,h,1.65,roof);door(0,d/2);pane(-2.7,1.75,d/2,1.65,1.3);pane(2.7,1.75,d/2,1.65,1.3);if(floors>1)for(const x of [-2.7,0,2.7])pane(x,4.8,d/2,1.45,1.25);box(0,.13,d/2+.55,3.2,.26,1.2,trim);}
   else if(industrial){ridge(w+.4,d+.3,h,1.1,roof);door(-5,d/2);box(1.5,2.05,d/2+.08,6.4,4.1,.16,dark);for(let i=0;i<8;i++)box(1.5,.35+i*.45,d/2+.18,6.1,.055,.03,metal);pane(-5,4.6,d/2,2.2,.75);}
   else{if(style.coastal)ridge(w+.7,d+.5,h,1.8,roof);else box(0,h+.15,0,w+.3,.3,d+.3,roof);door(0,d/2,1.5,2.5);for(const x of [-3.6,3.6])pane(x,1.65,d/2,3.6,2.05);const accent=['#397c73','#a75d43','#536c93','#9d7537','#76518c','#52694d'][variant%6];box(0,2.93,d/2+.14,w-.4,.42,.22,accent);box(0,2.65,d/2+.52,w-.5,.12,.9,roof);for(let f=1;f<floors;f++)for(const x of [-3.6,0,3.6])pane(x,f*3.1+1.7,d/2,1.7,1.35);for(const x of [-w/2+.15,w/2-.15])box(x,h/2,d/2+.09,.24,h,.15,trim);}
   for(const side of [-1,1])for(let f=0;f<floors;f++){box(side*(w/2+.04),f*3.1+1.8,-1,.08,1.2,1.5,glass);box(side*(w/2+.09),f*3.1+1.8,2,.08,1.2,1.5,glass);}
 }else if(home){
   const tall=/townhouse/.test(name),duplex=/duplex/.test(name),w=duplex?15:12,d=9,h=tall?6:3.8;
   box(0,h/2,0,w,h,d,wall);box(0,.18,0,w+.25,.36,d+.25,trim);
   ridge(w+1,d+1,h,2.25,roof);
   if(variant%3===2){box(-w/2+1.9,1.55,-d/2-1.2,3.8,3.1,3.5,wall);box(-w/2+1.9,3.21,-d/2-1.2,4.1,.22,3.8,roof);}
   if(variant%3===1)box(-3,h+.9,-1,.8,2.4,.8,'#9b6b57');
   if(duplex){door(-3,d/2);door(3,d/2);pane(-6,2,d/2,1.5,1.3);pane(6,2,d/2,1.5,1.3);}
   else{door(0,d/2);pane(-3.5,2,d/2,2,1.4);pane(3.5,2,d/2,2,1.4);}
   if(tall)for(const x of [-3.5,0,3.5])pane(x,4.6,d/2,1.5,1.3);
   box(0,.16,d/2+1.0,5,.32,2.1,'#c2b9a8');
   if(variant%2===0){box(0,2.8,d/2+.9,5.2,.18,2.2,roof);for(const x of [-2.3,2.3])box(x,1.45,d/2+1.8,.15,2.7,.15,trim);}
   else{box(3.7,1.2,d/2+.11,2.6,2.2,.12,trim);for(let i=0;i<4;i++)box(3.7,.4+i*.55,d/2+.19,2.4,.07,.07,roof);}
 }else if(apartment||office||motel||mixed){
   const w=16,d=11,floors=mixed?3+variant%2:office?Math.max(3,Math.min(6,style.floors||3)):apartment?(/mid/.test(name)?4:3):2,h=floors*3.1;
   box(0,h/2,0,w,h,d,wall);if(style.coastal)ridge(w+.7,d+.5,h,2.1,roof);else box(0,h+.2,0,w+.4,.4,d+.4,roof);
   for(let f=0;f<floors;f++)for(let i=0;i<5;i++){
     if(f===0&&i===2)continue;const x=(i-2)*2.8,y=f*3.1+1.8;pane(x,y,d/2,1.65,1.5);
     if(apartment&&f>0&&i%2===0){box(x,y-.85,d/2+.6,2.1,.18,1.2,trim);box(x,y-.35,d/2+1.16,2.1,.07,.08,metal);}
   }
   door(0,d/2,1.8,2.6);box(0,2.95,d/2+.75,4,.18,1.65,roof);
   if(mixed){
     for(const x of [-4.8,4.8]){pane(x,1.6,d/2,4.3,2.3);box(x,3.02,d/2+.7,5.1,.17,1.4,variant%2?'#38647e':'#487254');}
     for(let f=1;f<floors;f++)box(0,f*3.1,d/2+.09,w,.13,.18,trim);
     box(0,h-.16,d/2+.13,w+.3,.3,.35,trim);
     for(const x of [-7.5,7.5])box(x,h/2,d/2+.07,.36,h,.14,trim);
   }
   if(office){for(const x of [-7.4,7.4])box(x,h/2,d/2+.12,.40,h,.27,trim);}
   for(const x of [-w/2,w/2])box(x*.95,h/2,d/2+.06,.35,h,.1,trim);
 }else if(warehouse){
   const w=20,d=13,h=6;box(0,h/2,0,w,h,d,wall);ridge(w+.5,d+.5,h,1.1,roof);
   for(const x of [-5,5]){
     box(x,2.1,d/2,6,4.2,.15,dark);for(let j=0;j<9;j++)box(x,.3+j*.45,d/2+.1,5.7,.06,.045,metal);
     box(x,.13,d/2+1,6,.26,2,'#b0afa2');
   }
   door(0,d/2,1.2,2.3);
   for(const x of [-7,0,7])pane(x,5.1,d/2,2.2,.65);
 }else if(civic){
   const w=18,d=13,h=7;box(0,h/2,0,w,h,d,wall);box(0,h+.25,0,w+.6,.5,d+.6,roof);
   for(const x of [-6,-3,3,6]){pane(x,3.8,d/2,2,3.6);box(x,2.8,d/2+.7,.45,5.6,.45,trim);}
   door(0,d/2,2.2,3);box(0,5.8,d/2+.85,10,.45,2.3,trim);box(0,.2,d/2+1,11,.4,2.3,trim);
 }else{
   const w=14,d=10,h=5;box(0,h/2,0,w,h,d,wall);
   box(0,h+.16,0,w+.3,.32,d+.3,roof);box(0,h-.55,d/2+.11,w,.8,.22,trim);
   const accent=['#357d78','#b96050','#5977a0','#9a733d','#725a86'][variant%5];
   box(0,3.5,d/2+.12,w-.6,.65,.18,accent);
   door(0,d/2,1.55,2.6);for(const x of [-4,4])pane(x,1.8,d/2,4.1,2.45);
   for(let i=0;i<7;i++)box(-6+i*2,3.02,d/2+.65,2,.15,1.2,i%2?trim:accent);
   box(0,.12,d/2+.65,w,.24,1.6,'#aaa99e');
   // Storefront sign band with distinct raised letter-like plaques, not blank cubes.
   for(let i=0;i<5;i++)box(-2.4+i*1.2,3.5,d/2+.25,.65,.27,.08,trim);
 }
 // Side and rear elevations are visible while driving around blocks. Use the
 // actual main-wall dimensions (not eaves/porches) to place recessed-style windows,
 // horizontal sills, corner piers and rooftop plant without enlarging the lot.
 const main=parts.get(wall)?.[0];if(main){
  main.computeBoundingBox();const b=main.boundingBox, w=b.max.x-b.min.x,d=b.max.z-b.min.z,h=b.max.y-b.min.y;
  const compact=!!style.compact,residential=home||style.type==='residential-row',industrial=warehouse||style.type==='industrial';
  const levels=industrial?1:Math.max(1,Math.floor(h/3.05));
  const windowHeight=industrial?.68:1.22,windowW=industrial?1.45:1.24;
  for(let f=0;f<levels;f++){
   const y=industrial?h-.95:Math.min(h-.85,1.85+f*3.05);
   const count=Math.max(2,Math.floor(d/3.5));
   if(!compact)for(const side of [-1,1])for(let i=0;i<count;i++){
    const z=-d*.5+(i+.5)*d/count;
    box(side*(w/2+.035),y,z,.07,windowHeight+.22,windowW+.22,trim);
    box(side*(w/2+.08),y,z,.055,windowHeight,windowW,glass);
    box(side*(w/2+.12),y-.65,z,.22,.10,windowW+.28,trim);
   }
   const rearCount=Math.max(2,Math.floor(w/3.3));
   for(let i=0;i<rearCount;i++){const x=-w/2+(i+.5)*w/rearCount;
    box(x,y,-d/2-.045,windowW+.2,windowHeight+.2,.09,trim);
    box(x,y,-d/2-.105,windowW,windowHeight,.06,glass);
   }
  }
  for(const side of [-1,1]){
   box(side*(w/2-.08),.21,0,.20,.42,d+.12,trim);
   if(!residential&&!industrial){box(side*(w/2+.04),h-.25,0,.12,.26,d,trim);
    for(let f=1;f<levels;f++)box(side*(w/2+.055),f*3.05,0,.12,.10,d,trim);}
  }
  if(!residential&&!industrial&&!civic){box(w*.24,h+.44,-d*.18,1.6,.55,1.2,metal);box(w*.24,h+.75,-d*.18,1.75,.08,1.35,roof);}
 }
 // One merged mesh per material keeps the repeated buildings economical.
 for(const [color,geometries] of parts){
   const normalized=geometries.map(g=>g.index?g.toNonIndexed():g);
   const geometry=mergeGeometries(normalized,false);
   if(geometry)group.add(new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color,roughness:.88})));
   for(const g of normalized)g.dispose();
   for(const g of geometries)if(!normalized.includes(g))g.dispose();
 }
 const bounds=new THREE.Box3().setFromObject(group);
 for(const child of group.children)child.position.y-=bounds.min.y;
 group.userData.assetId='authored-neighborhood:'+name;
 group.userData.architectureStyle=name;
 return group;
}
