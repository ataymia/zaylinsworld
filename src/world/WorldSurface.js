import * as THREE from 'three';
import {WORLD_SURFACE_BOUNDS,FOUNDATION_ROADS,WORLD_PARCELS,ACTIVITY_RESERVES,FAST_TRAVEL_NODES,roadClear} from '../config/WorldSurfacePlan.js';
import {DISTRICTS} from '../config/worldMapPlan.js';
const color={ 'rich-hills':'#789875','tech-city':'#768f83','casino-strip':'#9c8d78','dungeon-outskirts':'#ad9272','obby-canyon':'#bf916e','starline-city':'#a7a285'};
export function buildWorldSurface(scene){
 const group=new THREE.Group();group.name='ZW_RegionalSurfaceFoundation';scene.add(group);
 const material=(c)=>new THREE.MeshStandardMaterial({color:c,roughness:.98});
 const plane=new THREE.PlaneGeometry(1,1),box=new THREE.BoxGeometry(1,1,1);
 const matrix=new THREE.Matrix4(),quaternion=new THREE.Quaternion(),position=new THREE.Vector3(),scale=new THREE.Vector3();
 const addBatch=(name,geometry,c,items)=>{
  if(!items.length)return;
  const mesh=new THREE.InstancedMesh(geometry,material(c),items.length);mesh.name=name;
  for(const [i,v] of items.entries()){position.set(v.x,v.y,v.z);quaternion.setFromEuler(new THREE.Euler(v.rx||0,v.yaw||0,0,'YXZ'));scale.set(v.w,v.h??1,v.d??1);matrix.compose(position,quaternion,scale);mesh.setMatrixAt(i,matrix);}
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();group.add(mesh);return mesh;
 };
 // Keep original Starter and Harbor visible. The land below the old ocean is
 // omitted within its actual shoreline reserve, not covered by a green plane.
 const b=WORLD_SURFACE_BOUNDS,tiles=new Map();
 const land=(x1,x2,z1,z2,c)=>{if(x2<=x1||z2<=z1)return;const a=tiles.get(c)||[];a.push({x:(x1+x2)/2,z:(z1+z2)/2,y:-.035,w:x2-x1,h:z2-z1,rx:-Math.PI/2});tiles.set(c,a);};
 const xs=[b.minX,-1200,1200,b.maxX],zs=[b.minZ,-3700,-2780,-1500,-1200,1200,b.maxZ];
 // Split into small regional tiles to vary the surface without thousands of draw calls.
 for(let ix=1;ix<xs.length;ix++)for(let iz=1;iz<zs.length;iz++){
  const x1=xs[ix-1],x2=xs[ix],z1=zs[iz-1],z2=zs[iz];
  if(x1===-1200&&x2===1200&&((z1>=-3700&&z2<=-1500)||(z1>=-1200&&z2<=1200)))continue;
  for(let x=x1;x<x2;x+=400)for(let z=z1;z<z2;z+=400){const xx=Math.min(x+400,x2),zz=Math.min(z+400,z2),cx=(x+xx)/2,cz=(z+zz)/2;
   const t=DISTRICTS.find(t=>t.id!=='aqualume'&&Math.abs(cx-t.origin.x)<t.bounds.w/2&&Math.abs(cz-t.origin.z)<t.bounds.h/2);
   const c=color[t?.id]||['#788a62','#7e9068','#83916c'][(Math.abs(Math.round(x/400)+Math.round(z/400)))%3];land(x,xx,z,zz,c);
  }
 }
 for(const [c,items] of tiles)addBatch('regional-ground-'+c,plane,c,items);
 const asphalt=[],foot=[],shoulder=[],paint=[],junctions=[],rails=[],sidewalks=[];const segmentSeen=new Set();
 const renderRoads=[...FOUNDATION_ROADS].sort((a,b)=>b.width-a.width);
 for(const r of renderRoads){
  for(let i=1;i<r.points.length;i++){
   const a=r.points[i-1],b=r.points[i],dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz);if(L<.1)continue;
   const key=[a.x+','+a.z,b.x+','+b.z].sort().join('|');if(segmentSeen.has(key))continue;segmentSeen.add(key);
   const yaw=Math.atan2(dx,dz),x=(a.x+b.x)/2,z=(a.z+b.z)/2;
   const item={x,z,y:.015,w:r.width,h:.07,d:L+.4,yaw};
   (r.footOnly?foot:asphalt).push(item);
   if(!r.footOnly){
    shoulder.push({...item,y:-.012,w:r.width+4,h:.03});
    for(let t=16;t<L-16;t+=32){const xx=a.x+dx*t/L,zz=a.z+dz*t/L;paint.push({x:xx,z:zz,y:.062,w:.24,h:.018,d:8,yaw});if(r.regional&&r.width>=22)for(const side of [-1,1])paint.push({x:xx+side*dz/L*r.width*.24,z:zz-side*dx/L*r.width*.24,y:.061,w:.12,h:.016,d:8,yaw});}
    if(!r.regional&&['local','main','parkway'].includes(r.tier))for(const side of [-1,1])for(let t=10;t<L-10;t+=10){const off=r.width/2+2.1,xx=a.x+dx*t/L+side*dz/L*off,zz=a.z+dz*t/L-side*dx/L*off;if(roadClear({x:xx,z:zz},1.35))sidewalks.push({x:xx,z:zz,y:.025,w:2.8,h:.07,d:9.8,yaw});}
    if(r.tier==='bridge')for(const side of [-1,1])rails.push({x:x+side*dz/L*(r.width/2+1),z:z-side*dx/L*(r.width/2+1),y:.06,w:.28,h:.03,d:L,yaw});
   }
   for(const p of [a,b])junctions.push({x:p.x,z:p.z,y:.017,w:r.width,h:.065,d:r.width});
  }
 }
 addBatch('road-shoulders',box,'#a6a594',shoulder);addBatch('asphalt-network',box,'#343c43',asphalt);addBatch('footpaths',box,'#b8a38b',foot);
 addBatch('walkable-sidewalks',box,'#aca99c',sidewalks);
 addBatch('junctions',new THREE.CylinderGeometry(.5,.5,1,20),'#343c43',junctions);
 addBatch('lane-markings',box,'#e3cf8b',paint);addBatch('bridge-edge-markings',box,'#a3b2b8',rails);
 // Blueprint outlines remain unobtrusive ground paint, never placeholder blocks.
 const lines=[];for(const p of [...WORLD_PARCELS.filter(p=>!p.existing),...ACTIVITY_RESERVES]){
  const c=p.kind?.includes('course')?'#cfe19d':'#c6bda3';
  for(const s of [-1,1]){lines.push({c,x:p.x+s*p.w/2,z:p.z,y:.019,w:.25,h:.025,d:p.d});lines.push({c,x:p.x,z:p.z+s*p.d/2,y:.019,w:p.w,h:.025,d:.25});}
 }
 for(const c of new Set(lines.map(l=>l.c)))addBatch('reserved-lot-outlines',box,c,lines.filter(l=>l.c===c));
 // Signs and beacons stand off roads. No unknown boxes or assets.
 const label=(name,x,z,y,scale=20)=>{
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=128;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#173d40';ctx.fillRect(0,0,768,128);ctx.strokeStyle='#c5e9cf';ctx.lineWidth=5;ctx.strokeRect(4,4,760,120);ctx.fillStyle='#f3f6df';ctx.font='bold 42px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(name,384,64,730);
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,depthWrite:false}));s.position.set(x,y,z);s.scale.set(scale,scale/6,1);group.add(s);
 };
 const beaconMaterial=new THREE.MeshStandardMaterial({color:'#5dccc0',emissive:'#328b85',emissiveIntensity:.55,roughness:.5});
 const pads=[];
 for(const n of FAST_TRAVEL_NODES){
  const pad=new THREE.Mesh(new THREE.CylinderGeometry(3.2,3.5,.16,32),beaconMaterial);pad.position.set(n.x,.08,n.z);pad.name='fast-travel:'+n.id;group.add(pad);pads.push({node:n,pad});label(n.name+' · travel point',n.x,n.z,3.1,17);
 }
 for(const r of FOUNDATION_ROADS.filter(r=>r.regional)){
  const a=r.points[0],b=r.points[1],dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz);
  for(const side of [1,-1]){const p={x:a.x+dx/L*65+side*dz/L*(r.width/2+15),z:a.z+dz/L*65-side*dx/L*(r.width/2+15)};if(roadClear(p,3)){label(r.name,p.x,p.z,5,24);break;}}
 }
 return {group,pads,report:{roads:FOUNDATION_ROADS.length,roadSegments:asphalt.length,groundTiles:[...tiles.values()].reduce((n,a)=>n+a.length,0),beacons:pads.length,sidewalkSegments:sidewalks.length}};
}
