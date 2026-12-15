import * as THREE from 'three';
// Shared readable ATM asset, grounded at a vetted pedestrian location.
export function buildATM(scene,p){
 const g=new THREE.Group();g.name='world-atm:'+p.id;g.position.set(p.x,0,p.z);g.rotation.y=p.yaw||0;
 const mat=(color,emissive=0)=>new THREE.MeshStandardMaterial({color,metalness:.2,roughness:.45,emissive:color,emissiveIntensity:emissive});
 const body=mat('#243b55'),trim=mat('#b6c5d0'),screen=mat('#7be6d4',.5),dark=mat('#182231');
 function box(w,h,d,x,y,z,m){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);g.add(o);}
 box(.95,.12,.75,0,.06,0,trim);box(.82,1.65,.55,0,.94,0,body);box(.65,.43,.055,0,1.34,.3,screen);box(.6,.09,.07,0,.98,.31,dark);box(.53,.08,.18,0,.78,.35,trim);
 for(let y=0;y<3;y++)for(let x=0;x<3;x++)box(.07,.035,.025,(x-1)*.12,.88+y*.04,.4,dark);
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=96;const ctx=canvas.getContext('2d');ctx.fillStyle='#1c2942';ctx.fillRect(0,0,256,96);ctx.fillStyle='#b8f7e7';ctx.font='bold 56px sans-serif';ctx.textAlign='center';ctx.fillText('ATM',128,67);const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;const sign=new THREE.Mesh(new THREE.PlaneGeometry(.82,.31),new THREE.MeshBasicMaterial({map:texture}));sign.position.set(0,1.93,.31);g.add(sign);scene.add(g);return g;
}
// Select facade-side positions from actual reachable entrances rather than road centers.
export function planATMs(anchors,valid,{spacing=90,max=30}={}){
 const result=[];for(const a of anchors){if(!Number.isFinite(a.x)||!Number.isFinite(a.z))continue;
 const options=[4,6,9,12,16,20].flatMap(r=>Array.from({length:8},(_,i)=>[Math.cos(i*Math.PI/4)*r,Math.sin(i*Math.PI/4)*r]));
 for(const [dx,dz] of options){const p={id:a.id,x:a.x+dx,z:a.z+dz,yaw:Math.atan2(-dx,-dz)};
 if(result.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<spacing)||!valid(p.x,p.z,1)||!valid(p.x-dx/Math.hypot(dx,dz)*1.6,p.z-dz/Math.hypot(dx,dz)*1.6,.75))continue;result.push(p);break;}
 if(result.length>=max)break;
 }return result;
}
