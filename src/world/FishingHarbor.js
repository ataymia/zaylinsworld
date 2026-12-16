// Procedural, playable first pass for Fishing Harbor. No remote assets,
// per-frame geometry creation or effect-heavy water shaders.
import * as THREE from 'three';
import {buildReferenceFrontage} from './HarborReferenceFrontage.js';
import { populateHarborAssets,HARBOR_PRODUCTION_SPECS } from './FishingHarborAssets.js';
import { buildHarborSignals } from './FishingHarborSignals.js';
import {HARBOR_BOUNDS,HARBOR_SHORE_Z,HARBOR_ROUTES,FISHING_HIGHWAY,HARBOR_ACTIONS,FISHING_SPOTS,HARBOR_SHIFT_Z,HARBOR_FINGER_DOCKS,HARBOR_MOORED_FLEET,HARBOR_LIGHTHOUSE_HEADLAND} from '../config/fishingHarborPlan.js';

const mat=(color,roughness=0.85,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
const earth=mat('#648467'),asphalt=mat('#303c4c'),lane=mat('#e4d5a0');
const deck=mat('#947251'),wood=mat('#705139'),concrete=mat('#a9b4b0');
const waterMat=new THREE.MeshStandardMaterial({color:'#236f9c',roughness:0.32,metalness:0.2,
 transparent:true,opacity:0.94,side:THREE.DoubleSide});
const grass=mat('#598b63'),sand=mat('#bbac79'),glass=mat('#8cc9df',0.27,0.16);
function block(parent,id,x,y,z,w,h,d,material){
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
 mesh.name=id;mesh.position.set(x,y,z);mesh.receiveShadow=true;
 mesh.castShadow=h>=2;parent.add(mesh);return mesh;
}
function makeTextSprite(text){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;
 const ctx=canvas.getContext('2d');ctx.fillStyle='rgba(8,27,41,.92)';ctx.fillRect(0,0,512,96);
 ctx.strokeStyle='#c4dfdf';ctx.lineWidth=4;ctx.strokeRect(3,3,506,90);
 ctx.fillStyle='#fff8db';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.font='bold 34px system-ui';ctx.fillText(text,256,49,478);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,depthWrite:false}));
 sprite.scale.set(25,4.8,1);sprite.userData.harborText=true;return sprite;
}
function roadSurface(group,route){
 let count=0;
 const points=route.points;
 for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],dx=b.x-a.x,dz=b.z-a.z;
   const length=Math.hypot(dx,dz);if(length<1)continue;
   const yaw=Math.atan2(dx,dz);
   const road=block(group,'FH_road_'+route.id+'_'+i,(a.x+b.x)/2,0.045,(a.z+b.z)/2,route.width,0.07,length+0.5,asphalt);
   road.rotation.y=yaw;road.castShadow=false;
   const marks=Math.floor(length/38);
   for(let j=0;j<marks;j++){
     const t=(j+0.5)/Math.max(1,marks);
     const stripe=block(group,'FH_lane_'+route.id+'_'+i+'_'+j,
       a.x+dx*t,0.087,a.z+dz*t,0.2,0.015,5.2,lane);
     stripe.rotation.y=yaw;stripe.castShadow=false;
   }
   count++;
 }
 // Cover the outside of every bend without placing asphalt across sidewalks.
 for(let i=1;i<points.length-1;i++){
   const a=points[i-1],b=points[i],c=points[i+1];
   const cross=(b.x-a.x)*(c.z-b.z)-(b.z-a.z)*(c.x-b.x);
   if(Math.abs(cross)<.01)continue;
   const join=new THREE.Mesh(new THREE.CylinderGeometry(route.width*.5,route.width*.5,.07,24),asphalt);
   join.position.set(b.x,.044,b.z);join.name='FH_bend_'+route.id+'_'+i;join.receiveShadow=true;group.add(join);
 }
 if(route.culDeSac){
   const end=points.at(-1);
   const cap=new THREE.Mesh(new THREE.CylinderGeometry(route.width*.76,route.width*.76,.07,32),asphalt);
   cap.position.set(end.x,.048,end.z);cap.name='FH_turnaround_'+route.id;cap.receiveShadow=true;group.add(cap);
 }
 return count;
}
// Sidewalks are derived from the same road contracts as traffic. Break them
// before intersecting pavement instead of placing gray slabs across junctions.
function harborSidewalks(group){
 const sites=[],dummy=new THREE.Object3D(),roads=HARBOR_ROUTES;
 const distance=(x,z,a,b)=>{
  const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));
  return Math.hypot(x-a.x-dx*t,z-a.z-dz*t);
 };
 for(const r of roads.filter(r=>['local','main'].includes(r.tier)))for(let i=1;i<r.points.length;i++){
  const a=r.points[i-1],b=r.points[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
  if(len<8)continue;
  for(let t=4;t<len-4;t+=8)for(const side of [-1,1]){
   const off=r.width/2+1.8,x=a.x+dx*t/len-dz/len*side*off,z=a.z+dz*t/len+dx/len*side*off;
   if(roads.some(o=>o.id!==r.id&&o.points.slice(1).some((q,k)=>distance(x,z,o.points[k],q)<o.width/2+5)))continue;
   if(HARBOR_PRODUCTION_SPECS.some(p=>p.name.startsWith('building_')&&Math.hypot(x-p.x,z-HARBOR_SHIFT_Z-p.z)<Math.hypot(p.w,p.d)/2+3))continue;
   sites.push({x,z:z-HARBOR_SHIFT_Z,yaw:Math.atan2(dx,dz)});
  }
 }
 const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(2.8,.12,8.05),concrete,sites.length);
 mesh.name='FH_ConnectedSidewalks';mesh.receiveShadow=true;
 sites.forEach((p,i)=>{dummy.position.set(p.x,.07,p.z);dummy.rotation.y=p.yaw;dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});
 mesh.instanceMatrix.needsUpdate=true;group.add(mesh);
 return sites.length;
}
function pier(group,x,id,length=320){
 // Shore at -5380. Pier spans from land at -5330 into the ocean.
 const end=-5330-length;
 const z=(-5330+end)/2;
 block(group,'FH_pier_deck_'+id,x,0.12,z,19,0.23,length,deck);
 for(let dz=-5360;dz>end;dz-=42)for(const side of [-1,1]){
   block(group,'FH_pier_pile_'+id+'_'+side+'_'+dz,x+side*8, -1.0,dz,1.6,2.2,1.6,wood);
 }
 for(let dz=-5390;dz>end;dz-=72){
   const bollard=block(group,'FH_bollard_'+id+'_'+dz,x+7,0.7,dz,1.1,1.1,1.1,concrete);
   bollard.castShadow=false;
 }
 const mark=makeTextSprite('FISHING PIER');mark.position.set(x,6.2,-5340);group.add(mark);
 const spot=FISHING_SPOTS[Number(id)];
 const castZ=spot.z-HARBOR_SHIFT_Z;
 const castSign=makeTextSprite(spot.name+' · E TO FISH');castSign.position.set(x,4.0,castZ);group.add(castSign);
 block(group,'FH_cast_zone_'+id,x,.245,castZ,8,.035,10,mat('#d2a865'));
 for(const side of [-1,1])for(let p=-5338;p>end+6;p-=12){
   if(Math.abs(p-castZ)<12||HARBOR_FINGER_DOCKS.some(d=>d.pierX===x&&Math.sign(d.x-x)===side&&Math.abs(p+HARBOR_SHIFT_Z-d.z)<13))continue;
   block(group,'FH_rail_post_'+id+'_'+side+'_'+p,x+side*9,0.9,p,.18,1.4,.18,wood);
   block(group,'FH_rail_'+id+'_'+side+'_'+p,x+side*9,1.5,p,.16,.18,11.8,wood);
 }
 for(let p=0;p<3;p++)block(group,'FH_pier_bench_'+id+'_'+p,x-6,.75,castZ+22+p*28,2.6,.3,.65,wood);
}
function fishBoat(group,x,z,yaw=0,id='moored',hullColor='#f5f2d9'){
 const boat=new THREE.Group();boat.name='FH_decorative_'+id;boat.position.set(x,-0.01,z);
 boat.rotation.y=yaw;
 block(boat,'hull',0,0,0,8,2,18,mat(hullColor,0.7));
 block(boat,'deck',0,1.0,0,7,0.4,14,wood);
 block(boat,'cabin',0,2.5,1,5,2.7,6,mat('#e4e2cb'));
 block(boat,'glass',0,3.0,-2.12,3.4,0.9,0.18,glass);
 block(boat,'mast',0,5,3,0.3,6,0.3,concrete);
 group.add(boat);
}
function shop(group,action,colliders){
 const station=new THREE.Group();station.name='FH_'+action.id;
 const color=mat(action.color||'#b7bbb5');
 const large=['harbor-academy','harbor-patrol','seafood-market'].includes(action.id);
 const w=large?44:34,d=large?34:27,h=large?12:8.5;
 block(station,'FH_building_'+action.id,action.x,h/2,action.z,w,h,d,color);
 block(station,'FH_roof_'+action.id,action.x,h+0.48,action.z,w+1.3,0.9,d+1.3,mat('#283945'));
 // Doors and windows face the wharf; simple high-contrast front elevation.
 block(station,'FH_door_'+action.id,action.x,2.2,action.z+d/2+0.11,3.1,4.4,0.22,mat('#294553'));
 for(const side of [-1,1])block(station,'FH_window_'+action.id+'_'+side,
   action.x+side*w*0.29,4.15,action.z+d/2+0.13,4.2,2.4,0.2,glass);
 const name=makeTextSprite(action.name);name.position.set(action.x,h+3.5,action.z+d/2+1);station.add(name);
 group.add(station);
 colliders.push(new THREE.Box3(
  new THREE.Vector3(action.x-w/2,0,action.z-d/2),
  new THREE.Vector3(action.x+w/2,h+1,action.z+d/2)));
 return station;
}
// Geometric road clearance includes complete segments. Checking only waypoint
// vertices misses long uninterrupted lanes and puts scenery in traffic.
function roadClearAt(x,z,halfWidth=2,halfDepth=2,margin=4) {
 // The authored placement samples are local to the Harbor. Road contracts are
 // world coordinates after the travel-distance shortening.
 z+=HARBOR_SHIFT_Z;
 const footprintRadius=Math.hypot(halfWidth,halfDepth);
 for(const route of [FISHING_HIGHWAY,...HARBOR_ROUTES]) {
   for(let i=1;i<route.points.length;i++) {
     const a=route.points[i-1],b=route.points[i],dx=b.x-a.x,dz=b.z-a.z;
     const lengthSq=dx*dx+dz*dz;
     const t=lengthSq?Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/lengthSq)):0;
     const distance=Math.hypot(x-a.x-dx*t,z-a.z-dz*t);
     if(distance<route.width/2+footprintRadius+margin)return false;
   }
 }
 return true;
}
// All decoration footprints use authoring-space coordinates until the town
// group is translated. Keep landmarks, vegetation and cargo off each other.
function occupiedAt(colliders,x,z,halfWidth,halfDepth,margin=1){
 return colliders.some(box=>x+halfWidth+margin>box.min.x &&
   x-halfWidth-margin<box.max.x && z+halfDepth+margin>box.min.z &&
   z-halfDepth-margin<box.max.z);
}
function actionClearAt(x,z,radius){
 return HARBOR_ACTIONS.every(a=>Math.hypot(a.x-x,a.z-HARBOR_SHIFT_Z-z)>=radius);
}
function landmarkClearAt(x,z,halfWidth,halfDepth,margin=4){
 return HARBOR_PRODUCTION_SPECS.every(a=>{
   // Watercraft and walkable deck modules do not reserve dry-land plots.
   if(!a.name.startsWith('building_'))return true;
   const radius=Math.hypot(a.w/2,a.d/2);
   return Math.hypot(a.x-x,a.z-z)>=radius+Math.hypot(halfWidth,halfDepth)+margin;
 });
}
// Coastal landmark, outdoor work yard and visitor map from the reference image.
// These are separate purpose-specific spaces, not random road furniture.
function buildLighthouseHeadland(group){
 const shape=new THREE.Shape(),points=HARBOR_LIGHTHOUSE_HEADLAND;
 for(let i=0;i<points.length;i++){const [x,z]=points[i],y=-(z-HARBOR_SHIFT_Z);if(i===0)shape.moveTo(x,y);else shape.lineTo(x,y);}
 shape.closePath();
 const mesh=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:2.2,bevelEnabled:false}),[mat('#7b9564'),mat('#777c78')]);
 mesh.name='FH_Lighthouse_Headland';mesh.rotation.x=-Math.PI/2;mesh.position.y=-2.15;mesh.receiveShadow=true;group.add(mesh);
 // The trail follows the western edge of the industrial block, avoiding the
 // existing boat lift and the working road before reaching the lighthouse.
 const trail=[[-1020,-5220],[-1100,-5240],[-1120,-5310],[-1128,-5385],[-1100,-5420],[-1087,-5421]];
 const stone=mat('#b4aa8f');
 for(let i=1;i<trail.length;i++){
   const a=trail[i-1],b=trail[i],dx=b[0]-a[0],dz=b[1]-a[1];
   const p=block(group,'FH_lighthouse_trail_'+i,(a[0]+b[0])/2,.085,(a[1]+b[1])/2,5,.06,Math.hypot(dx,dz)+.4,stone);
   p.rotation.y=Math.atan2(dx,dz);p.castShadow=false;
 }
 const sign=makeTextSprite('BREAKWATER LIGHTHOUSE');sign.position.set(-1100,5,-5240);group.add(sign);
 // Rock clusters hug the water-facing polygon boundary and cannot obstruct
 // the footpath. The boat collision buffer is wider than every cluster.
 const rim=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1,0),mat('#6c7472'),48);
 rim.name='FH_lighthouse_rock_rim';const dummy=new THREE.Object3D();let count=0;
 for(let i=1;i<points.length-1;i++){
   const a=points[i],b=points[i+1],n=Math.max(1,Math.floor(Math.hypot(b[0]-a[0],b[1]-a[1])/8));
   for(let j=0;j<n&&count<48;j++){const t=(j+.5)/n;dummy.position.set(a[0]+(b[0]-a[0])*t,-.5,a[1]+(b[1]-a[1])*t-HARBOR_SHIFT_Z);dummy.rotation.set(.2,j*.68,0);dummy.scale.set(3.4+j%3*.35,1.6+j%2*.5,3);dummy.updateMatrix();rim.setMatrixAt(count++,dummy.matrix);}
 }
 rim.count=count;rim.instanceMatrix.needsUpdate=true;rim.computeBoundingSphere();rim.receiveShadow=true;group.add(rim);
}
function buildHarborReferenceSites(group,colliders){
 const free=(x,z,w,d)=>roadClearAt(x,z,w/2,d/2,3)&&landmarkClearAt(x,z,w/2,d/2,3)&&actionClearAt(x,z,30)&&!occupiedAt(colliders,x,z,w/2,d/2,2);
 const collide=(x,z,w,h,d)=>colliders.push(new THREE.Box3(new THREE.Vector3(x-w/2,0,z-d/2),new THREE.Vector3(x+w/2,h,z+d/2)));
 let frames=0,tables=0;
 // Net drying racks sit with the working dock crew. Each has a real frame,
 // ropes and woven mesh, rather than an unexplained rectangle in a street.
 const rope=mat('#b5a077');
 for(const [x,z] of [[-952,-5320],[-975,-5320],[-952,-5331],[-975,-5331]]){
  if(!free(x,z,11,3))continue;
  const id='FH_net_drying_'+frames;
  for(const side of [-1,1])block(group,id+'_post_'+side,x+side*5,2.4,z,.3,4.8,.3,wood);
  block(group,id+'_beam',x,4.55,z,10.5,.25,.25,wood);
  for(let j=0;j<13;j++){
   block(group,id+'_vertical_'+j,x-4.8+j*.8,2.52,z,.06,3.8,.06,rope);
  }
  for(let j=0;j<7;j++)block(group,id+'_horizontal_'+j,x,.65+j*.55,z,9.6,.055,.055,rope);
  collide(x,z,10.5,4.8,1.1);frames++;
 }
 if(frames){const s=makeTextSprite('NET DRYING & TRAPS');s.position.set(-963,6,-5325);group.add(s);}
 // The existing diner keeps its actual food service. Its side terrace is
 // separated from the door and road, with outdoor furniture only in the lot.
 const umbrellaColors=[mat('#bf4f48'),mat('#f2dfb7')];
 for(const [x,z] of [[490,-5079],[505,-5079],[490,-5064],[505,-5064]]){
  if(!free(x,z,8,8))continue;
  const id='FH_diner_terrace_'+tables;
  const table=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.5,.2,12),wood);table.position.set(x,1.2,z);table.name=id+'_table';group.add(table);
  block(group,id+'_stem',x,.6,z,.25,1.2,.25,concrete);
  for(const side of [-1,1]){block(group,id+'_seat_'+side,x+side*2,.6,z,1.1,.18,1,wood);block(group,id+'_seatleg_'+side,x+side*2,.28,z,.22,.55,.22,concrete);}
  block(group,id+'_umbrella_pole',x,2.2,z,.14,3.2,.14,concrete);
  const canopy=new THREE.Mesh(new THREE.ConeGeometry(2.7,.75,12),umbrellaColors[tables%2]);canopy.position.set(x,3.95,z);canopy.name=id+'_umbrella';group.add(canopy);
  collide(x,z,5,1.5,5);tables++;
 }
 // Physical waterfront information board: map is drawn from the actual road
 // and action coordinates, not a fictional map texture.
 const canvas=document.createElement('canvas');canvas.width=640;canvas.height=440;const ctx=canvas.getContext('2d');
 ctx.fillStyle='#e4dfc7';ctx.fillRect(0,0,640,440);
 ctx.fillStyle='#153f57';ctx.fillRect(0,0,640,56);ctx.fillStyle='#fff7de';ctx.font='bold 28px system-ui';ctx.fillText('FISHING HARBOR  •  YOU ARE HERE',18,36);
 const mx=x=>30+(x+1200)/2400*580,mz=z=>72+(-1500-z)/1650*278;
 ctx.fillStyle='#8cb7b7';ctx.fillRect(20,mz(-2780),600,350-mz(-2780));
 ctx.strokeStyle='#7b7e77';ctx.lineWidth=3;
 for(const r of HARBOR_ROUTES){ctx.beginPath();r.points.forEach((p,i)=>i?ctx.lineTo(mx(p.x),mz(p.z)):ctx.moveTo(mx(p.x),mz(p.z)));ctx.stroke();}
 ctx.strokeStyle='#76543b';ctx.lineWidth=4;for(const x of [-330,120,490]){ctx.beginPath();ctx.moveTo(mx(x),mz(-2730));ctx.lineTo(mx(x),mz(-3110));ctx.stroke();}
 for(const d of HARBOR_FINGER_DOCKS){ctx.beginPath();ctx.moveTo(mx(d.x-d.w/2),mz(d.z));ctx.lineTo(mx(d.x+d.w/2),mz(d.z));ctx.stroke();}
 ctx.font='bold 12px system-ui';for(const a of HARBOR_ACTIONS){ctx.fillStyle=a.kind==='fish'?'#166477':'#8f4c37';ctx.beginPath();ctx.arc(mx(a.x),mz(a.z),4,0,Math.PI*2);ctx.fill();}
 ctx.fillStyle='#bd493b';ctx.beginPath();ctx.arc(mx(75),mz(-2756),6,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#153f57';ctx.font='bold 15px system-ui';ctx.fillText('● Services  •  Fishing piers  •  Marina docks',24,378);ctx.font='13px system-ui';ctx.fillText('West Pier: beginner fishing  |  East Pier: permit required',24,406);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 const board=new THREE.Mesh(new THREE.PlaneGeometry(12,8.25),new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide}));board.name='FH_HarborMap_ActualNetwork';board.position.set(75,5.1,-5355.6);group.add(board);
 block(group,'FH_harbor_map_back',75,5.1,-5355.85,12.4,8.6,.3,wood);
 for(const side of [-1,1])block(group,'FH_harbor_map_post_'+side,75+side*5.5,2.4,-5355.85,.45,4.8,.45,wood);
 collide(75,-5355.85,12.4,9.5,1.2);
 return {netDryingRacks:frames,dinerTerraceTables:tables,harborMapBoards:1};
}
function decorate(group,colliders){
 // Three waterfront promenades; piers are continuous walkable geometry.
 for(const [i,x,length] of [[0,-330,380],[1,120,380],[2,490,380]])pier(group,x,String(i),length);
 // Side berths are actual walkable deck, not painted water or decorative cubes.
 for(const d of HARBOR_FINGER_DOCKS){
   const z=d.z-HARBOR_SHIFT_Z;
   block(group,'FH_finger_deck_'+d.id,d.x,.12,z,d.w,.23,d.d,deck);
   for(let dx=-d.w/2+4;dx<d.w/2;dx+=12)for(const side of [-1,1]){
     block(group,'FH_finger_pile_'+d.id+'_'+dx+'_'+side,d.x+dx,-1,z+side*(d.d/2-1.1),1.4,2.2,1.4,wood);
   }
   for(const side of [-1,1])for(let dx=-d.w/2+8;dx<d.w/2-3;dx+=13){
     block(group,'FH_finger_bollard_'+d.id+'_'+side+'_'+dx,d.x+dx,.64,z+side*(d.d/2-1),.8,1,.8,wood);
   }
 }
 block(group,'FH_marina_boarding_deck',690,.12,-2787-HARBOR_SHIFT_Z,18,.23,74,deck);
 for(let z=-2754;z>=-2820;z-=13)for(const side of [-1,1])block(group,'FH_marina_pile_'+z+'_'+side,690+side*7,-1,z-HARBOR_SHIFT_Z,1.4,2.2,1.4,wood);
 const marinaSign=makeTextSprite('MARINA · F TO BOARD');marinaSign.position.set(690,4,-2818-HARBOR_SHIFT_Z);group.add(marinaSign);
 for(const d of HARBOR_FINGER_DOCKS){const sign=makeTextSprite('F TO BOARD · E TO RENT');sign.position.set(d.x,3.5,d.z-HARBOR_SHIFT_Z);group.add(sign);}
 for(const [x,z] of [[-330,-2980],[120,-2930],[490,-2955]]){const sign=makeTextSprite('F TO BOARD');sign.position.set(x,3.8,z-HARBOR_SHIFT_Z);group.add(sign);}
 block(group,'FH_wooden_boardwalk',10,0.11,-5345,1500,0.23,27,deck);
 block(group,'FH_beach',0,-0.025,-5402,2400,0.12,45,sand);
 fishBoat(group,-356,-5580,0,'rental-skiff');fishBoat(group,146,-5530,0,'rental-boat');fishBoat(group,516,-5555,0,'patrol-boat');
 for(const craft of HARBOR_MOORED_FLEET)fishBoat(group,craft.x,craft.z-HARBOR_SHIFT_Z,craft.yaw,craft.id,craft.color);
 // Purpose-built working waterfront: gear grouped by the dock room and market,
 // never scattered across service roads, doors, or the public fishing piers.
 for(let i=0;i<28;i++){
   const x=-1020+i*74;block(group,'FH_seawall_post_'+i,x,0.8,-5354,1.3,1.6,1.3,concrete);
 }
 const frontage=buildReferenceFrontage(group,colliders);
 buildLighthouseHeadland(group);
 const gearSites=[[-843,-5300],[-853,-5300],[-863,-5300],[-843,-5311],[-853,-5311],[-863,-5311],
  [-893,-5300],[-903,-5300],[-913,-5300],[-893,-5311],[-903,-5311],[-913,-5311],
  [-585,-5182],[-575,-5182],[-565,-5182],[-585,-5193],[-575,-5193],[-565,-5193]];
 let gear=0;
 for(const [x,z] of gearSites){
  if(!roadClearAt(x,z,2.5,2.5,3.5)||!actionClearAt(x,z,32)||!landmarkClearAt(x,z,2.5,2.5)||occupiedAt(colliders,x,z,2.5,2.5))continue;
  const h=gear%3===0?3:1.8;
  block(group,'FH_working_wharf_crate_'+gear,x,h/2,z,4.2,h,4.2,gear%3===0?wood:mat('#54766c'));
  for(const side of [-1,1])block(group,'FH_crate_brace_'+gear+'_'+side,x+side*1.65,h/2,z,0.18,h+.03,4.3,wood);
  colliders.push(new THREE.Box3(new THREE.Vector3(x-2.2,0,z-2.2),new THREE.Vector3(x+2.2,h,z+2.2)));gear++;
 }
 // Shore rock band sits in the non-navigable buffer between safe pedestrian
 // land and the boat channel. Keep all three pier entrances unobstructed.
 const rockMat=mat('#7c817a');
 const rocks=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1,0),rockMat,220);
 rocks.name='FH_reference_rocky_coast';const rockDummy=new THREE.Object3D();let rockCount=0;
 for(let x=-1170;x<=1170;x+=12){
  if(x<-985||[-330,120,490].some(p=>Math.abs(x-p)<35))continue;
  const i=rockCount,s=4.5+(i%4)*.9;
  rockDummy.position.set(x,-.9,-5395+Math.sin(x*.018)*3);rockDummy.rotation.set(.2*(i%3),i*.71,.1);rockDummy.scale.set(s,1.6+(i%3)*.55,3.4);rockDummy.updateMatrix();rocks.setMatrixAt(rockCount++,rockDummy.matrix);
 }
 rocks.count=rockCount;rocks.instanceMatrix.needsUpdate=true;rocks.computeBoundingSphere();rocks.receiveShadow=true;group.add(rocks);
 const referenceSites=buildHarborReferenceSites(group,colliders);
 // Pocket greens use only vacant, clearance-tested parcels. They remain level
 // with the walkable world, and their benches have physical collision.
 let pocketParks=0;
 const parkSites=[];
 for(const [x,z] of [[-480,-4790],[-150,-4830],[150,-4500],[500,-4830],[-770,-4610],[715,-5010],[-525,-5120],[-1010,-4910],[380,-4700],[930,-4550]]){
   if(!roadClearAt(x,z,17,12,5)||!landmarkClearAt(x,z,17,12,5)||!actionClearAt(x,z,35)||occupiedAt(colliders,x,z,17,12,3))continue;
   const id='FH_pocket_park_'+pocketParks;
   block(group,id+'_green',x,.015,z,34,.03,24,mat('#73926b'));
   block(group,id+'_walk',x,.035,z,32,.035,2.2,mat('#b8b3a4'));
   for(const side of [-1,1]){
     const bx=x+side*9,bz=z+6;
     block(group,id+'_bench_'+side,bx,.65,bz,3,.22,.8,wood);
     block(group,id+'_back_'+side,bx,1.1,bz+.32,3,.65,.12,wood);
     for(const dx of [-1.1,1.1])block(group,id+'_leg_'+side+'_'+dx,bx+dx,.3,bz,.16,.6,.55,mat('#464d4d'));
     colliders.push(new THREE.Box3(new THREE.Vector3(bx-1.5,0,bz-.45),new THREE.Vector3(bx+1.5,1.45,bz+.45)));
   }
   parkSites.push({x,z});pocketParks++;
 }
 // Trees and light poles are bounded and instanced, not individual draw calls.
 const count=160, trunk=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.34,0.52,5,6),wood,count);
 const crown=new THREE.InstancedMesh(new THREE.ConeGeometry(3.3,8,7),grass,count);
 const dummy=new THREE.Object3D();let placed=0;const treeSites=[];
 for(let row=0;row<10 && placed<count;row++)for(let col=0;col<22 && placed<count;col++){
   const x=-1120+col*105+Math.sin(row*13.7+col*2.3)*23,z=-4245-row*110+Math.cos(row*4.9+col*11.1)*27;
   if(parkSites.some(p=>Math.abs(x-p.x)<19&&Math.abs(z-p.z)<14))continue;
   if(z<-5300||Math.abs(x)<40||Math.abs(x+310)<50||Math.abs(x-320)<50||Math.abs(x-820)<50)continue;
   if(!roadClearAt(x,z,3.5,3.5,5)||!actionClearAt(x,z,40)||
      !landmarkClearAt(x,z,3.5,3.5)||occupiedAt(colliders,x,z,3.5,3.5,3))continue;
   treeSites.push({x,z});
   dummy.position.set(x,2.5,z);dummy.updateMatrix();trunk.setMatrixAt(placed,dummy.matrix);
   dummy.position.y=8.2;dummy.updateMatrix();crown.setMatrixAt(placed,dummy.matrix);
   placed++;
 }
 trunk.count=placed;crown.count=placed;trunk.instanceMatrix.needsUpdate=true;crown.instanceMatrix.needsUpdate=true;
 group.add(trunk,crown);
 // Include trunks as collision objects; crowns remain nonblocking.
 for(const t of treeSites)colliders.push(new THREE.Box3(
   new THREE.Vector3(t.x-.52,0,t.z-.52),new THREE.Vector3(t.x+.52,5,t.z+.52)));
 return {houses:frontage.homes,frontageLots:frontage.lots,frontageDistricts:frontage.districts,trees:placed,pocketParks,workingWharfCrates:gear,coastalRocks:rockCount,marinaFingerDocks:HARBOR_FINGER_DOCKS.length,...referenceSites};
}
function harborPeople(group){
 // Pedestrians stay on the 27-meter-wide waterfront boardwalk. No collisions,
 // weapons, or looping city AI dependencies are added to the new town.
 const people=[],palette=['#bb7c68','#407e94','#c0a35e','#8d8ab4','#62a2a4'];
 const skin=['#7a4d39','#c78c61','#f0c6a4','#51322b','#a26849'];
 for(let i=0;i<18;i++){
   const x=-850+i*97;
   if(Math.abs(x+330)<32||Math.abs(x-120)<32||Math.abs(x-490)<32)continue;
   const person=new THREE.Group();person.name='FH_boardwalk_pedestrian_'+i;
   const torso=new THREE.Mesh(new THREE.CylinderGeometry(0.46,0.38,1.2,7),
     mat(palette[i%palette.length]));
   torso.position.y=1.2;
   const head=new THREE.Mesh(new THREE.SphereGeometry(0.33,9,7),
     mat(skin[i%skin.length]));
   head.position.y=2.12;
   const legs=new THREE.Mesh(new THREE.CylinderGeometry(0.28,0.25,0.9,6),
     mat('#344556'));
   legs.position.y=0.46;
   person.add(torso,head,legs);
   person.position.set(x,0.17,-5345);
   group.add(person);
   people.push({group:person,originZ:-5345,phase:i*1.6});
 }
 return people;
}
export function buildFishingHarbor(scene){
 const group=new THREE.Group();group.name='ZW_FishingHarbor_Playable_v1';
 // Real separate landscape 4km north; the original Starter Town is untouched.
 // Wide, continuous solid countryside: same bounds as the travel contract.
 block(group,'FH_approach_verge',0,-.13,-3840,900,.16,520,earth);
 // Low roadside scrub and solid rock cover, with a clear highway shoulder.
 const cover=[];
 for(let side of [-1,1])for(let i=0;i<15;i++){
  const x=side*(48+(i*67)%370),z=-3650-(i*47)%420;
  if(z< -4070||z> -3650)continue;
  const r=2+i%4,h=1.6+(i%3)*.65;
  const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(r,0),mat(i%2?'#8c9081':'#777c70'));rock.scale.set(1,h/r,.72);rock.position.set(x,h*.65,z);rock.rotation.y=i*.7;group.add(rock);
  cover.push(new THREE.Box3(new THREE.Vector3(x-r,0,z-r*.72),new THREE.Vector3(x+r,h*1.6,z+r*.72)));
  for(let j=0;j<3;j++){const bush=new THREE.Mesh(new THREE.IcosahedronGeometry(.65+j*.22,0),grass);bush.position.set(x+5+j*1.4,.7,z+3-j*2);group.add(bush);}
 }
 block(group,'FH_land',0,-0.15,-4740,2400,0.25,1320,earth);
 block(group,'FH_shore_grass',0,-0.015,-5300,2400,0.08,155,mat('#879a6e'));
 block(group,'FH_ocean',0,-0.27,-6000,2850,0.12,1450,waterMat);
 block(group,'FH_harbor_water_edge',0,-0.24,-5410,2850,0.06,150,waterMat);
 const roadCount=[FISHING_HIGHWAY,...HARBOR_ROUTES].reduce((n,road)=>n+roadSurface(group,{...road,
   points:road.points.map(pt=>({...pt,z:pt.z-HARBOR_SHIFT_Z}))}),0);
 const colliders=[...cover];const businessColliders=new Map();
 for(const action of HARBOR_ACTIONS.filter(a=>a.kind!=='fish')){
   shop(group,{...action,z:action.z-HARBOR_SHIFT_Z},colliders);
   businessColliders.set(action.id,colliders[colliders.length-1]);
 }
 const decoration=decorate(group,colliders);
 // Destination signs are mounted on verified roadside ground, never the travel lane.
 const directions=[
  {x:0,z:-1460,label:'FISHING HARBOR / CASINO STRIP SHUTTLE NORTH'},
  {x:0,z:-1740,label:'CASINO STRIP SHUTTLE - VIA HARBOR MASTER'},
  {x:0,z:-2100,label:'CASINO STRIP SHUTTLE - CONTINUE TO HARBOR MASTER'},
  {x:0,z:-2350,label:'CASINO STRIP SHUTTLE - HARBOR MASTER WEST'},
  {x:-35,z:-2450,label:'CASINO STRIP SHUTTLE - PRESS E TO TRAVEL'},
 ];
 for(const [i,d] of directions.entries()){
  const z=d.z-HARBOR_SHIFT_Z;
  let site=null;
  for(const dx of [16,-16,24,-24,35,-35,45,-45]){const x=d.x+dx;if(roadClearAt(x,z,1.5,.6,3)&&!occupiedAt(colliders,x,z,1.5,.6,2)){site={x,z};break;}}
  if(!site)continue;
  const {x}=site;block(group,'FH_shuttle_sign_post_'+i,x,2.1,z,.24,4.2,.24,mat('#454f50'));
  const s=makeTextSprite(d.label);s.position.set(x,4.65,z);s.scale.set(23,4.3,1);group.add(s);
  colliders.push(new THREE.Box3(new THREE.Vector3(x-.2,0,z-.2),new THREE.Vector3(x+.2,4.2,z+.2)));
 }

 const sidewalks=harborSidewalks(group);
 const people=[]; // real scheduled avatars now own Harbor population; no mannequin duplicates
 const signals=buildHarborSignals(group);
 let elapsed=0;
 const update=(dt)=>{
   signals.update(dt);
   elapsed+=Math.min(0.05,Math.max(0,dt));
   for(const p of people){
     p.group.position.z=p.originZ+Math.sin(elapsed*0.52+p.phase)*5;
     p.group.rotation.y=Math.sin(elapsed*0.52+p.phase)>0?Math.PI:0;
   }
 };
 group.userData.report={playable:true,id:'fishing-harbor',roadSegments:roadCount,
   productionAssetsPlanned:HARBOR_PRODUCTION_SPECS.length,productionAssetsLoaded:0,
   businesses:8,fishingSpots:FISHING_SPOTS.length,pedestrians:people.length,
   trafficSignals:signals.nodes.length,sidewalkSegments:sidewalks,...decoration};
 // Clear regional visual identity: the ocean is broad and distinctly lower
 // than the land. Players approach into visible sea with a lighthouse landmark.
 // The shoreline remains north of the waterfront, not through a drivable lane.
 const deepWater=new THREE.Mesh(new THREE.PlaneGeometry(3500,3400),
   new THREE.MeshStandardMaterial({color:'#1b6383',roughness:.25,metalness:.12,
     transparent:true,opacity:.98,side:THREE.DoubleSide}));
 deepWater.name='FH_Crownwater_OpenSea';
 deepWater.rotation.x=-Math.PI/2;
 deepWater.position.set(0,-.12,-6725);
 group.add(deepWater);
 const shallows=new THREE.Mesh(new THREE.PlaneGeometry(2390,390),
   new THREE.MeshStandardMaterial({color:'#48a9b3',roughness:.26,metalness:.06,
     transparent:true,opacity:.84,side:THREE.DoubleSide}));
 shallows.rotation.x=-Math.PI/2;shallows.position.set(0,-.09,-5585);
 shallows.name='FH_VisibleShallowWater';group.add(shallows);
 // Coastwork and promenade distinguish the working waterfront from an empty
 // roadside grid. Real authored pier/railing and seawall assets load later.
 for(let i=0;i<14;i++){
   const x=-990+i*148;
   block(group,'FH_promenade_rail_post_'+i,x,.9,-5358,1.5,1.8,1.5,concrete);
 }
 group.position.z=HARBOR_SHIFT_Z;
 // World-space collision bounds are separate from child-local render meshes.
 for(const collider of colliders)collider.translate(new THREE.Vector3(0,0,HARBOR_SHIFT_Z));
 scene.add(group);
 let hydration=null;
 const hydrate=({renderer}={})=>{
   if(hydration)return hydration;
   hydration=populateHarborAssets({group,renderer,onModel:(spec,object)=>{
     // Keep interaction signage, but hide crude building boxes whenever a
     // verified production exterior replaces that exact action's placeholder.
     const fallback=group.getObjectByName('FH_'+spec.id);
     const moored=group.getObjectByName('FH_decorative_'+spec.id);
     if(moored)moored.visible=false;
     // Fit() uses uniform scaling; the final render footprint can differ from
     // the old shop box. Update the existing collider in place (runtime holds
     // the same array) and register other solid landmark buildings as well.
     if(spec.name.startsWith('building_')&&!spec.name.includes('houseboat')){
       object.updateWorldMatrix(true,true);
       const bounds=new THREE.Box3().setFromObject(object);
       if(!bounds.isEmpty()){
         const existing=businessColliders.get(spec.id);
         if(existing)existing.copy(bounds);
         else colliders.push(bounds);
       }
     }
     if(fallback)fallback.children.forEach(child=>{
       if(child.name?.startsWith('FH_building_')||child.name?.startsWith('FH_roof_')||
          child.name?.startsWith('FH_door_')||child.name?.startsWith('FH_window_'))child.visible=false;
     });
   }}).then(report=>{
     group.userData.report.productionAssetsLoaded=report.loaded;
     group.userData.report.productionAssetsFailed=report.failed;
     group.userData.report.assetHydrationComplete=true;
     return report;
   });
   return hydration;
 };
 const actionByProximity=(position,radius=7)=> {
   let selected=null,distance=Infinity;
   for(const action of HARBOR_ACTIONS){
     const d=Math.hypot(action.x-position.x,action.z-position.z);
     const reach=action.kind==='fish'?Math.max(radius,15):Math.max(radius,27);
     if(d<reach && (!selected || d<distance)){distance=d;selected=action;}
   }
   return selected;
 };
 return {group,colliders,nearestAction:actionByProximity,update,hydrate,signals,report:group.userData.report};
}
