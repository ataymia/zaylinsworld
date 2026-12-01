// +Z is south. Heading zero points +Z; compact radar turns the world so
// the player's direction is always up. Expanded planning remains north-up.
export const headingUpRotation=heading=>Math.PI+heading;
export function headingUpPoint(dx,dz,heading){
 const a=headingUpRotation(heading),c=Math.cos(a),s=Math.sin(a);
 return {x:dx*c-dz*s,y:dx*s+dz*c};
}
export function nextNavigationInstruction(points,position,heading=null){
 if(!Array.isArray(points)||points.length<2)return null;
 let best=null;
 for(let i=0;i<points.length-1;i++){
  const a=points[i],b=points[i+1],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
  if(len<.1)continue;
  const t=Math.max(0,Math.min(1,((position.x-a.x)*dx+(position.z-a.z)*dz)/(len*len)));
  const d=Math.hypot(position.x-a.x-dx*t,position.z-a.z-dz*t);
  if(!best||d<best.d)best={i,t,d,len};
 }
 if(!best)return null;
 const a0=points[best.i],b0=points[best.i+1];
 if(Number.isFinite(heading)&&((b0.x-a0.x)*Math.sin(heading)+(b0.z-a0.z)*Math.cos(heading))/best.len<-.72)return {kind:'U-turn',distance:0};
 let remaining=(1-best.t)*best.len;
 for(let i=best.i+1;i<points.length-1;i++){
  const a=points[i-1],b=points[i],c=points[i+1];
  const ax=b.x-a.x,az=b.z-a.z,bx=c.x-b.x,bz=c.z-b.z;
  const angle=Math.atan2(ax*bz-az*bx,ax*bx+az*bz);
  if(Math.abs(angle)>.48&&remaining>5)return {kind:Math.abs(angle)>2.5?'U-turn':angle>0?'Right':'Left',distance:Math.round(remaining)};
  remaining+=Math.hypot(bx,bz);
 }
 return {kind:'Destination',distance:Math.round(remaining)};
}
