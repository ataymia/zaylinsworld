import * as THREE from 'three';

// ART REVIEW 001: LINEUP / EDGE-UP.
// Start from the shipped Close Crop surface, not a guessed skull radius.
// The candidate uses the original skin-deformed scalp, clipped only along
// a carefully shaped front/temple edge. All placement is in the actual
// Head bone's full coordinate frame, including inherited rig scale.
const REFERENCE='ZW_Hair_CloseCrop';
const clamp=THREE.MathUtils.clamp;
const smooth=(a,b,t)=>THREE.MathUtils.smoothstep(t,a,b);
const vec=(a,i)=>new THREE.Vector3(a[i*3],a[i*3+1],a[i*3+2]);
function nativeSurface(instance){
 const root=instance.model.getObjectByName(REFERENCE);
 const head=instance.bones?.head||instance.model.getObjectByName('Head');
 if(!root||!head)throw Error('Lineup requires the shipped close-crop and its deform head');
 instance.group.updateMatrixWorld(true);head.updateMatrixWorld(true);
 const worldToGroup=instance.group.matrixWorld.clone().invert();
 const groupToHead=head.matrixWorld.clone().invert().multiply(instance.group.matrixWorld);
 const parts=[],bounds=new THREE.Box3().makeEmpty();
 root.traverse(mesh=>{
  if(!mesh.isMesh||!mesh.geometry?.attributes?.position)return;
  const g=mesh.geometry,position=g.attributes.position,n=position.count;
  const points=new Float32Array(n*3),v=new THREE.Vector3();
  mesh.updateMatrixWorld(true);
  for(let i=0;i<n;i++){
   if(mesh.getVertexPosition)mesh.getVertexPosition(i,v);
   else{v.fromBufferAttribute(position,i);if(mesh.isSkinnedMesh)mesh.applyBoneTransform(i,v);}
   v.applyMatrix4(mesh.matrixWorld).applyMatrix4(worldToGroup);
   bounds.expandByPoint(v);v.toArray(points,i*3);
  }
  const smoothGeometry=new THREE.BufferGeometry();
  smoothGeometry.setAttribute('position',new THREE.BufferAttribute(points,3));
  if(g.index)smoothGeometry.setIndex(g.index.clone());
  smoothGeometry.computeVertexNormals();
  parts.push({points,normals:smoothGeometry.attributes.normal.array.slice(),index:g.index?Array.from(g.index.array):Array.from({length:n},(_,i)=>i)});
  smoothGeometry.dispose();
 });
 const size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
 if(!parts.length||size.x<.035||size.y<.01||size.z<.035||size.x>.5||size.z>.5)throw Error('Reject implausible native scalp bounds: '+size.toArray());
 return {root,head,bounds,size,center,parts,groupToHead};
}
function grainTexture(){
 // Fine, restrained directional hair grain, not visible chunks or spheres.
 const n=128,bytes=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const seed=(x*73+y*151+x*y*17)%97/97;
  const grooves=.5+.5*Math.sin(x*2.55+y*.27+Math.sin(y*.18)*.55);
  const g=Math.round(215+21*grooves+15*seed),i=(y*n+x)*4;
  bytes[i]=bytes[i+1]=bytes[i+2]=g;bytes[i+3]=255;
 }
 const map=new THREE.DataTexture(bytes,n,n,THREE.RGBAFormat);
 map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;
 map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;
 map.generateMipmaps=true;map.needsUpdate=true;return map;
}
export function buildLineupHair(instance,color='#20140d'){
 const {root,head,bounds,size,center,parts,groupToHead}=nativeSurface(instance);
 // Determine a real, visible edge from the front scalp distribution.
 // V1 trimmed only the lowest 5% of front vertices, which left the native
 // crop nearly unchanged. V2 deliberately removes the fringe across the
 // forehead and makes a squared temple corner, with a tapered side edge.
 const frontZ=center.z+size.z*.12;
 const frontY=[];
 for(const part of parts)for(let i=0;i<part.points.length;i+=3){
  const x=Math.abs(part.points[i]-center.x)/(size.x*.5);
  if(x<.78&&part.points[i+2]>frontZ)frontY.push(part.points[i+1]);
 }
 if(frontY.length<6)throw Error('Native crop does not expose a usable front hairline');
 frontY.sort((a,b)=>a-b);
 const quantile=t=>frontY[Math.floor((frontY.length-1)*t)];
 const nativeEdge=quantile(.05);
 const foreheadEdge=Math.min(quantile(.70),Math.max(nativeEdge+size.y*.12,quantile(.32)));
 function signed(p){
  const x=clamp(Math.abs(p.x-center.x)/(size.x*.5),0,1.5);
  const z=(p.z-center.z)/size.z;
  // Flat central edge, two crisp corners where the temple line turns back.
  const temple=smooth(.62,.82,x);
  const front=smooth(-.06,.20,z);
  const side=smooth(.54,.96,x);
  const squaredEdge=foreheadEdge+size.y*.105*temple;
  const rearEdge=bounds.min.y+size.y*(.05+.15*side);
  const edge=THREE.MathUtils.lerp(rearEdge,squaredEdge,front);
  return p.y-edge;
 }
 const out=new THREE.Group();out.name='ZW_Lineup_ArtReview_001';
 const positions=[],normals=[],colors=[],uvs=[];
 const candidateBounds=new THREE.Box3().makeEmpty();
 const normalMatrix=new THREE.Matrix3().getNormalMatrix(groupToHead);
 let sourceTriangles=0,trimmedTriangles=0;
 function interpolate(a,b){
  const t=a.d/(a.d-b.d);
  return {p:a.p.clone().lerp(b.p,t),n:a.n.clone().lerp(b.n,t).normalize(),d:0};
 }
 function emit(v){
  const p=v.p;candidateBounds.expandByPoint(p);
  const y=clamp((p.y-bounds.min.y)/size.y,0,1);
  const side=smooth(.42,1,Math.abs(p.x-center.x)/(size.x*.5));
  const lowerFade=smooth(.12,.62,y);
  const grain=.94+.035*Math.sin(p.x/size.x*54+p.y/size.y*11);
  const shade=clamp(grain-(1-lowerFade)*(.19+.27*side),.48,1);
  colors.push(shade,shade,shade);
  const az=Math.atan2(p.x-center.x,p.z-center.z);
  uvs.push(.5+az/(2*Math.PI),y);
  p.clone().applyMatrix4(groupToHead).toArray(positions,positions.length);
  v.n.clone().applyMatrix3(normalMatrix).normalize().toArray(normals,normals.length);
 }
 for(const part of parts){
  for(let k=0;k+2<part.index.length;k+=3){
   sourceTriangles++;
   const tri=part.index.slice(k,k+3).map(i=>{const p=vec(part.points,i),n=vec(part.normals,i);return {p,n,d:signed(p)};});
   const poly=[];
   for(let j=0;j<3;j++){
    const a=tri[j],b=tri[(j+1)%3];
    if(a.d>=0)poly.push(a);
    if((a.d>=0)!==(b.d>=0))poly.push(interpolate(a,b));
   }
   if(tri.some(v=>v.d<0))trimmedTriangles++;
   for(let j=1;j+1<poly.length;j++){emit(poly[0]);emit(poly[j]);emit(poly[j+1]);}
  }
 }
 if(trimmedTriangles<sourceTriangles*.05||positions.length<90||trimmedTriangles>sourceTriangles*.55)throw Error('Lineup trim rejected: no credible hairline geometry');
 const resultSize=candidateBounds.getSize(new THREE.Vector3());
 if(resultSize.x>size.x+1e-5||resultSize.y>size.y+1e-5||resultSize.z>size.z+1e-5)throw Error('Candidate extends past the fitted reference scalp');
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
 geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
 geometry.computeBoundingBox();geometry.computeBoundingSphere();
 const map=grainTexture();
 const material=new THREE.MeshStandardMaterial({color,vertexColors:true,map,roughness:.86,metalness:0});
 const mesh=new THREE.Mesh(geometry,material);mesh.name='ZW_Lineup_TrimmedNativeSurface';mesh.castShadow=true;mesh.receiveShadow=true;
 out.add(mesh);
 out.userData.fitEvidence={reference:REFERENCE,referenceBounds:size.toArray(),candidateBounds:resultSize.toArray(),referenceCenter:center.toArray(),sourceTriangles,trimmedTriangles,foreheadEdge,nativeEdge,edgeLift:foreheadEdge-nativeEdge,renderedTriangles:positions.length/9,attachment:'direct-head-bone-full-matrix'};
 // The full bone transform, including scale, is applied exactly once.
 // Do not send these local vertices through the old group-space mount.
 head.add(out);root.visible=false;
 instance.group.updateMatrixWorld(true);
 return out;
}
export function disposeLineupHair(candidate){
 if(!candidate)return;
 candidate.traverse(n=>{if(!n.isMesh)return;n.geometry?.dispose();n.material?.map?.dispose();n.material?.dispose();});
 candidate.removeFromParent();
}
