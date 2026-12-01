// Real runtime geometry for the approved concept's civic and green spaces.
import * as THREE from 'three';
import {resolveConceptZones,conceptRoadClear} from '../config/starterTownConceptPlan.js';
import {STARTER_TOWN_RUNTIME_PLAN} from '../config/starterTownRuntimePlan.js';
import {ROAD_TIERS} from '../config/worldMapPlan.js';
import {registerWorldObject} from '../worldCollision.js';
const colors={grass:'#5a8147',lawn:'#689350',path:'#c5bca6',brick:'#a87b60',stone:'#9b9b91',water:'#398ba7',white:'#e9e8dc',wood:'#80583b',metal:'#424e50',red:'#b45a45',blue:'#326b9a',yellow:'#d9ad4c',rubber:'#c49b69',leaf:'#37653e',leaf2:'#648747',flower:'#e6ac52'};
export function buildStarterTownConceptLandscape({placements=[],heightAt=()=>0}={}){
 const group=new THREE.Group();group.name='ZW_ConceptPublicSpaces';
 const batches=new Map(),solids=[],zones=resolveConceptZones({buildings:placements});
 const geometry={box:new THREE.BoxGeometry(1,1,1),cylinder:new THREE.CylinderGeometry(1,1,1,24),sphere:new THREE.IcosahedronGeometry(1,1),cone:new THREE.ConeGeometry(1,1,14),torus:new THREE.TorusGeometry(1,.055,6,32)};
 const put=(kind,c,x,y,z,w,h,d,yaw=0,rx=0)=>{
  const key=kind+':'+c;if(!batches.has(key))batches.set(key,{kind,c,items:[]});
  batches.get(key).items.push({x,y:y+(heightAt(x,z)||0),z,w,h,d,yaw,rx});
 };
 const box=(c,x,y,z,w,h,d,yaw=0)=>put('box',c,x,y,z,w,h,d,yaw);
 const disc=(c,x,y,z,r,h)=>put('cylinder',c,x,y,z,r,h,r);
 const shrub=(x,z,s=1)=>{
  put('sphere','leaf',x,.52*s,z,.78*s,.58*s,.72*s);
  put('sphere','leaf2',x+.44*s,.45*s,z+.25*s,.49*s,.45*s,.52*s);
 };
 const bench=(x,z,yaw=0)=>{
  box('wood',x,.5,z,2.2,.12,.55,yaw);
  box('wood',x,.95,z-.28,2.2,.55,.10,yaw);
  for(const dx of [-.8,.8])box('metal',x+dx,.25,z,.12,.5,.48,yaw);
 };
 const line=(x,z,xx,zz,width=.13,c='white',y=.115)=>{
  const dx=xx-x,dz=zz-z;
  box(c,(x+xx)/2,y,(z+zz)/2,width,.025,Math.hypot(dx,dz),Math.atan2(dx,dz));
 };
 const border=(x,z,w,d,c='stone')=>{
  for(const s of [-1,1]){box(c,x+s*w/2,.12,z,.28,.24,d);box(c,x,.12,z+s*d/2,w,.24,.28);}
 };
 const fountain=(x,z,r)=>{
  disc('stone',x,.16,z,r+.55,.32);disc('water',x,.35,z,r,.10);
  put('torus','stone',x,.47,z,r, r,r,0,Math.PI/2);
  disc('stone',x,.64,z,.7,1.1);disc('stone',x,1.25,z,1.1,.22);
  for(let i=0;i<8;i++){const a=i*Math.PI/4;put('sphere','white',x+Math.cos(a)*1.25,1.1,z+Math.sin(a)*1.25,.065,.45,.065);}
  solids.push({id:'fountain:'+x+':'+z,x,z,r:r+.55,kind:'planter'});
 };
 for(const zone of zones){
  const {x,z,w,d,kind}=zone;
  if(kind==='square'||kind==='formal'){
   box('path',x,.05,z,w,.1,d);
   for(let i=-Math.floor(w/2)+4;i<w/2-2;i+=4)line(x+i,z-d/2,x+i,z+d/2,.055,'stone');
   for(let i=-Math.floor(d/2)+4;i<d/2-2;i+=4)line(x-w/2,z+i,x+w/2,z+i,.055,'stone');
   fountain(x,z,kind==='square'?5:4);
   for(const sx of [-1,1])for(const sz of [-1,1]){
    const px=x+sx*(w/2-5),pz=z+sz*(d/2-5);
    box('brick',px,.22,pz,5,.44,5);box('grass',px,.46,pz,4.5,.06,4.5);
    for(let j=-1;j<=1;j++)shrub(px+j*1.2,pz,1.25);
    bench(x+sx*9,z+sz*8);
    solids.push({id:zone.id+':planter:'+sx+':'+sz,x:px,z:pz,r:2.4,kind:'planter'});
   }
  }else if(kind==='athletics'){
   box('red',x,.045,z,w,.09,d);box('lawn',x,.095,z,w-12,.05,d-12);
   for(const sx of [-1,1]){
    line(x+sx*(w/2-7),z-d/2+7,x+sx*(w/2-7),z+d/2-7);
    line(x-w/2+7,z+sx*(d/2-7),x+w/2-7,z+sx*(d/2-7));
    for(const k of [-1,1])box('white',x+sx*(w/2-8),1.15,z+k*3.66,.12,2.3,.12);
    box('white',x+sx*(w/2-8),2.3,z,.12,.12,7.4);
    for(let k=0;k<4;k++)box('stone',x+sx*(w/2-4),.22+k*.24,z-10,.7,.44+k*.48,14);
   }
   line(x,z-d/2+7,x,z+d/2-7);put('torus','white',x,.14,z,5,5,5,0,Math.PI/2);
   for(let k=-1;k<=1;k++)line(x-w/2+4+k*.7,z-d/2+2,x+w/2-4+k*.7,z-d/2+2,.065);
  }else if(kind==='courts'){
   box('blue',x,.05,z,w-4,.1,d-4);border(x,z,w-5,d-5,'metal');
   for(const off of [-1,1]){
    const xx=x+off*8;box('grass',xx,.108,z,14,.024,29);
    for(const s of [-1,1]){line(xx+s*6,z-13,xx+s*6,z+13);line(xx-6,z+s*13,xx+6,z+s*13);}
    line(xx-6,z,xx+6,z);box('white',xx,.52,z,12,.85,.055);
    for(const s of [-1,1])box('metal',xx+s*6,.6,z,.09,1.2,.09);
   }
   bench(x,z+d/2-1);
  }else if(kind==='pond'){
   box('lawn',x,.02,z,w,.04,d);
   put('cylinder','stone',x,.055,z,w*.43,.11,d*.44);
   put('cylinder','water',x,.12,z,w*.39,.08,d*.40);
   for(let i=0;i<12;i++){const a=i*Math.PI/6;shrub(x+Math.cos(a)*w*.45,z+Math.sin(a)*d*.45,1.15);}
   for(const sx of [-1,1])bench(x+sx*w*.36,z+d*.41);
   solids.push({id:'pond:'+zone.id,x,z,r:Math.min(w,d)*.37,kind:'planter'});
  }else if(kind==='play'){
   box('rubber',x,.055,z,w,.11,d);
   for(const dx of [-3,3])for(const dz of [-3,3])box('wood',x+dx,1.7,z+dz,.18,3.4,.18);
   box('wood',x,1.4,z,6,.18,6);put('cone','red',x,4.15,z,4.7,2,4.7);
   put('box','blue',x+4,1.2,z,4.2,.15,1.4,0,.55);
   for(const dx of [-1,1]){box('metal',x-9+dx*2.4,1.7,z+5,.12,3.4,.12);box('metal',x-9+dx*2.4,1.7,z+7,.12,3.4,.12);}
   box('metal',x-9,3.4,z+6,5,.14,.14);
   for(const dx of [-1,1]){box('metal',x-9+dx*1.15,2.1,z+6,.035,2.5,.035);box('blue',x-9+dx*1.15,.85,z+6,.8,.12,.4);}
   for(const s of [-1,1])bench(x+s*7,z-d/2+2);
  }else if(kind==='yard'){
   box('path',x,.04,z,w,.08,d);
   for(let i=0;i<5;i++){const px=x-w/2+5+i*9;line(px,z-9,px,z+9,.12);box('wood',px+3,.65,z-8,2.5,1.3,2.5);box('wood',px+3,1.6,z-8,2.1,.6,2.1);}
  }
  if(!['yard','athletics'].includes(kind)){
   for(let i=-w/2+2;i<w/2-1;i+=3.6)for(const s of [-1,1])shrub(x+i,z+s*(d/2+1),.85);
  }
 }
 // Residential/retail landscaping tied to ACTUAL resolved building footprints.
 // No shrubs or paths if they would extend into another building or road.
 const bclear=(x,z,r,ignore)=>placements.every(b=>b===ignore||Math.abs(x-b.position.x)>b.size.x/2+r||Math.abs(z-b.position.z)>b.size.z/2+r) && zones.every(b=>Math.abs(x-b.x)>b.w/2+r||Math.abs(z-b.z)>b.d/2+r);
 let landscaped=0,walkways=0,forecourts=0,fences=0;
 const parkingSites=[],surfaceReservations=[];
 const clearSite=(x,z,r,b)=>bclear(x,z,r,b)&&STARTER_TOWN_RUNTIME_PLAN.locations.every(l=>l.id==='dreamdrop-park'||Math.hypot(l.position.x-x,l.position.z-z)>r+25);
 const routeClear=(x,z,r)=>conceptRoadClear(x,z,r*1.4,r*1.4,STARTER_TOWN_RUNTIME_PLAN.routes,.25);
 const segmentClear=(ax,az,bx,bz,r,b)=>{
  const len=Math.hypot(bx-ax,bz-az),steps=Math.max(1,Math.ceil(len/1.5));
  for(let i=0;i<=steps;i++){const t=i/steps,x=ax+(bx-ax)*t,z=az+(bz-az)*t;if(!clearSite(x,z,r,b)||!routeClear(x,z,r))return false;}return true;
 };
 for(const b of placements){
  if(!['residential-row','residential-block','commercial-row','commercial','mixed-use'].includes(b.type))continue;
  const {x,z}=b.position;
  const roads=STARTER_TOWN_RUNTIME_PLAN.routes;
  let nearest=null;
  for(const r of roads)for(let i=1;i<r.points.length;i++){
   const a=r.points[i-1],q=r.points[i],dx=q.x-a.x,dz=q.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));
   const px=a.x+dx*t,pz=a.z+dz*t,dist=Math.hypot(px-x,pz-z);
   if(!nearest||dist<nearest.dist)nearest={px,pz,dist,width:r.width||ROAD_TIERS[r.tier]?.width||9};
  }
  if(!nearest||nearest.dist<1)continue;
  const dx=nearest.px-x,dz=nearest.pz-z,sideX=Number.isFinite(b.yaw)?Math.round(Math.sin(b.yaw)):Math.abs(dx)>Math.abs(dz)?Math.sign(dx):0,sideZ=Number.isFinite(b.yaw)?Math.round(Math.cos(b.yaw)):sideX?0:Math.sign(dz);
  const extent=sideX?b.size.x/2:b.size.z/2,half=sideX?b.size.z/2:b.size.x/2;
  const frontX=x+sideX*(extent+2),frontZ=z+sideZ*(extent+2);
  if(!conceptRoadClear(frontX,frontZ,2,2,roads,1)||!bclear(frontX,frontZ,1,b))continue;
  const residential=b.type.startsWith('residential');
  for(const s of [-1,1]){
   const sx=frontX+sideZ*s*Math.max(2,half-2),sz=frontZ+sideX*s*Math.max(2,half-2);
   if(!conceptRoadClear(sx,sz,2.5,2.5,roads,1)||!bclear(sx,sz,1.5,b))continue;
   shrub(sx,sz,residential?1.25:1);
   if(!residential){box('brick',sx,.23,sz,2.2,.46,2.2);put('sphere','flower',sx,.78,sz,.28,.3,.28);}
  }
  // Connect the actual front of each model to the sidewalk, not a two-metre
  // decorative stub. Reserve an unobstructed center route through the yard.
  const doorX=x+sideX*(extent+.15),doorZ=z+sideZ*(extent+.15);
  const curbDistance=nearest.width/2+2.1;
  const curbX=nearest.px-dx/nearest.dist*curbDistance,curbZ=nearest.pz-dz/nearest.dist*curbDistance;
  const pathWidth=residential?1.5:2.4;
  if(segmentClear(doorX,doorZ,curbX,curbZ,pathWidth/2,b)){
    line(doorX,doorZ,curbX,curbZ,pathWidth,'path',.095);walkways++;
  }else if(segmentClear(frontX,frontZ,curbX,curbZ,pathWidth/2,b)){
    line(doorX,doorZ,frontX,frontZ,pathWidth,'path',.095);
    line(frontX,frontZ,curbX,curbZ,pathWidth,'path',.095);walkways++;
  }
  const gap=Math.hypot(curbX-doorX,curbZ-doorZ);
  if(!residential && gap>13 && half>=5){
    // Small paved customer parking bays on one side of the pedestrian entry.
    const parkingX=doorX+sideX*6+sideZ*4.4,parkingZ=doorZ+sideZ*6+sideX*4.4;
    if(clearSite(parkingX,parkingZ,4.2,b)&&routeClear(parkingX,parkingZ,4.2)&&surfaceReservations.every(p=>Math.hypot(p.x-parkingX,p.z-parkingZ)>9)){
      const yaw=Math.atan2(sideX,sideZ);
      box('#55595a',parkingX,.045,parkingZ,6.2,.09,7.4,yaw);
      for(const off of [-2.6,0,2.6])box('white',parkingX+sideZ*off,.102,parkingZ+sideX*off,.12,.025,5.5,yaw);
      const drivewayX=parkingX+(curbX-doorX),drivewayZ=parkingZ+(curbZ-doorZ);
      const approachX=curbX+sideZ*4.4,approachZ=curbZ+sideX*4.4;
      if(segmentClear(parkingX,parkingZ,approachX,approachZ,1.5,b)){
       line(parkingX,parkingZ,approachX,approachZ,3,'#55595a',.064);
       parkingSites.push({id:b.id+':customer-parking',x:parkingX-sideZ*1.3,z:parkingZ-sideX*1.3,yaw,town:'starter-town'});
      }
      surfaceReservations.push({x:parkingX,z:parkingZ});forecourts++;
    }
  }
  if(residential && gap>5 && half>=4){
    // Low decorative picket fences flank the walk. Leave an explicit entry gap.
    for(const side of [-1,1]){
      const fx=frontX+sideX*1.2+sideZ*side*(half+1.4),fz=frontZ+sideZ*1.2+sideX*side*(half+1.4);
      if(!clearSite(fx,fz,1.3,b)||!routeClear(fx,fz,1.3))continue;
      for(let i=0;i<5;i++){
       const px=fx-sideX*i*.65,pz=fz-sideZ*i*.65;
       if(!clearSite(px,pz,.4,b)||!routeClear(px,pz,.4))continue;
       box('white',px,.53,pz,.10,1.06,.10);
      }
      const yaw=Math.atan2(sideX,sideZ);
      for(const y of [.35,.72])box('white',fx-sideX*1.3,y,fz-sideZ*1.3,.08,.10,2.6,yaw);
      fences++;
    }
  }
  landscaped++;
 }
 const matrix=new THREE.Matrix4(),dummy=new THREE.Object3D();
 for(const {kind,c,items} of batches.values()){
  const mesh=new THREE.InstancedMesh(geometry[kind],new THREE.MeshStandardMaterial({color:colors[c]||c,roughness:c==='water'?.28:.86,metalness:c==='water'?.08:0}),items.length);
  mesh.name='ZW_Concept_'+kind+'_'+c;mesh.receiveShadow=true;mesh.castShadow=false;
  items.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(p.rx,p.yaw,0);dummy.scale.set(p.w,p.h,p.d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});
  mesh.instanceMatrix.needsUpdate=true;group.add(mesh);
 }
 let active=false;
 const activateCollisions=()=>{if(active)return 0;active=true;for(const p of solids)registerWorldObject(null,p.x,p.z,p);return solids.length;};
 const report={zones:zones.map(z=>({id:z.id,x:z.x,z:z.z,kind:z.kind})),landscapedBuildings:landscaped,walkways,forecourts,fences,parkingSites:parkingSites.length,instances:[...batches.values()].reduce((n,b)=>n+b.items.length,0),drawCalls:batches.size};
 group.userData.snapshot=()=>report;return {group,report,parkingSites,activateCollisions};
}
