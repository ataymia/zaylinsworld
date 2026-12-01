import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
// Original, purpose-built maritime geometry. Run from repository root.
function buildHarborModels(){
  const root="public/assets/models/generated/fishing-harbor/";
  const results=[];
  function scene(){
    const parts=[],materials=[];
    const material=(name,color,metallic=0,roughness=.6,extra={})=>{let i=materials.length;materials.push({name,pbrMetallicRoughness:{baseColorFactor:color.length===3?[...color,1]:color,metallicFactor:metallic,roughnessFactor:roughness},doubleSided:true,...extra});return i};
    const sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,s)=>a.map(v=>v*s);
    const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const norm=a=>mul(a,1/(Math.hypot(...a)||1));
    function part(name,mat){const p={name,mat,positions:[],normals:[]};parts.push(p);return p;}
    function tri(p,a,b,c){const n=cross(sub(b,a),sub(c,a));if(Math.hypot(...n)<1e-9)return;const u=norm(n);p.positions.push(...a,...b,...c);p.normals.push(...u,...u,...u);}
    function quad(p,a,b,c,d){tri(p,a,b,c);tri(p,a,c,d);}
    function box(name,mat,x,y,z,w,h,d){const p=part(name,mat),a=x-w/2,b=x+w/2,c=y-h/2,e=y+h/2,f=z-d/2,g=z+d/2;const v=[[a,c,f],[b,c,f],[b,e,f],[a,e,f],[a,c,g],[b,c,g],[b,e,g],[a,e,g]];for(const q of [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]])quad(p,...q.map(i=>v[i]));return p;}
    function rod(p,a,b,r1,r2=r1,n=12){const dir=norm(sub(b,a)),u=norm(cross(dir,Math.abs(dir[1])>.9?[1,0,0]:[0,1,0])),v=cross(dir,u);const ring=(q,r,i)=>add(q,add(mul(u,r*Math.cos(i*2*Math.PI/n)),mul(v,r*Math.sin(i*2*Math.PI/n))));for(let i=0;i<n;i++){const j=(i+1)%n,A=ring(a,r1,i),B=ring(a,r1,j),C=ring(b,r2,j),D=ring(b,r2,i);quad(p,A,B,C,D);tri(p,a,B,A);tri(p,b,D,C);}}
    function cylinder(name,mat,a,b,r1,r2=r1,n=16){let p=part(name,mat);rod(p,a,b,r1,r2,n);return p;}
    function line(name,mat,points,r,n=8){const p=part(name,mat);for(let i=1;i<points.length;i++)rod(p,points[i-1],points[i],r,r,n);return p;}
    function torus(name,mat,center,R,r,from=0,to=2*Math.PI,segments=36,sides=10,vertical=true){const p=part(name,mat);const pt=(i,j)=>{const a=from+(to-from)*i/segments,b=2*Math.PI*j/sides;let x=(R+r*Math.cos(b))*Math.cos(a),y=(R+r*Math.cos(b))*Math.sin(a),z=r*Math.sin(b);return add(center,vertical?[x,y,z]:[x,z,y]);};for(let i=0;i<segments;i++)for(let j=0;j<sides;j++)quad(p,pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1));return p;}
    function finish(path){
      const doc={asset:{version:"2.0",generator:"Zaylins purpose-built maritime repair v1",extras:{provenance:"Original procedural geometry; no external assets"}},scene:0,scenes:[{nodes:[0]}],nodes:[{name:"ASSET_ROOT",children:[]}],meshes:[],materials,accessors:[],bufferViews:[],buffers:[{byteLength:0}]};
      const chunks=[];let offset=0,triangles=0;let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
      function accessor(data,position){const bytes=new Uint8Array(data.length*4),dv=new DataView(bytes.buffer);data.forEach((n,i)=>{if(!Number.isFinite(n))throw Error("Nonfinite geometry");dv.setFloat32(i*4,n,true)});const view=doc.bufferViews.length;doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length,target:34962});chunks.push(bytes);offset+=bytes.length;const a={bufferView:view,componentType:5126,count:data.length/3,type:"VEC3"};if(position){a.min=[Infinity,Infinity,Infinity];a.max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<data.length;i++){const j=i%3;a.min[j]=Math.min(a.min[j],data[i]);a.max[j]=Math.max(a.max[j],data[i]);min[j]=Math.min(min[j],data[i]);max[j]=Math.max(max[j],data[i]);}}const id=doc.accessors.length;doc.accessors.push(a);return id;}
      for(const p of parts){if(!p.positions.length)continue;const a=accessor(p.positions,true),n=accessor(p.normals,false),idx=doc.meshes.length;doc.meshes.push({name:p.name,primitives:[{attributes:{POSITION:a,NORMAL:n},material:p.mat,mode:4}]});doc.nodes[0].children.push(doc.nodes.length);doc.nodes.push({name:p.name,mesh:idx});triangles+=p.positions.length/9;}
      doc.buffers[0].byteLength=offset;const json=JSON.stringify(doc);const jlen=(json.length+3)&~3;const total=12+8+jlen+8+offset;const out=new Uint8Array(total),v=new DataView(out.buffer);v.setUint32(0,0x46546c67,true);v.setUint32(4,2,true);v.setUint32(8,total,true);v.setUint32(12,jlen,true);v.setUint32(16,0x4e4f534a,true);out.fill(32,20,20+jlen);for(let i=0;i<json.length;i++)out[20+i]=json.charCodeAt(i);v.setUint32(20+jlen,offset,true);v.setUint32(24+jlen,0x004e4942,true);let at=28+jlen;for(const ch of chunks){out.set(ch,at);at+=ch.length;}if(at!==total||triangles<100||doc.meshes.length<5||min.some((n,i)=>!Number.isFinite(n)||max[i]<=n))throw Error("Geometry validation failed "+path);results.push({path,bytes:out,stats:{meshes:doc.meshes.length,materials:materials.length,triangles,bounds:{min,max},byteLength:total}});}
    return {material,part,tri,quad,box,cylinder,line,torus,finish};
  }
  function boat(kind,L,W,H,filename){
    const s=scene(),{material,part,quad,tri,box,cylinder,line,finish}=s;
    const hull=material("painted fiberglass",kind==="patrol"?[.12,.24,.36]:kind==="rental"?[.91,.93,.92]:[.17,.42,.48],.12,.38);
    const lower=material("antifouling hull",[.10,.15,.19],.05,.72),deck=material("non-slip deck",[.53,.58,.57],0,.83),rubber=material("rubber gunwale",[.055,.065,.07],0,.82),metal=material("brushed stainless",[.65,.71,.73],.78,.27),glass=material("blue smoke glazing",[.20,.41,.51,.82],.12,.13,{alphaMode:"BLEND"}),seat=material("marine vinyl",kind==="rental"?[.90,.72,.42]:[.18,.23,.25],0,.48),accent=material("safety trim",kind==="patrol"?[.91,.53,.08]:[.89,.36,.12],.08,.46),white=material("navigation white",[.92,.92,.84],.07,.4),red=material("port navigation",[.85,.045,.035],.1,.35,{emissiveFactor:[.30,.01,.01]}),green=material("starboard navigation",[.025,.74,.27],.1,.35,{emissiveFactor:[.01,.24,.06]});
    const station=[[-.5,.82,.74],[-.42,.96,.56],[-.22,1,.24],[.05,1,.12],[.27,.88,.20],[.40,.55,.36],[.48,.18,.58],[.5,.035,.81]];
    const rings=station.map(([z,w,k])=>{const b=W*w/2,d=H*(.83+(z>.27?(z-.27)*.62:0));return [[-b,d,z*L],[-b*.83,H*.38,z*L],[0,H*k*.30,z*L],[b*.83,H*.38,z*L],[b,d,z*L]];});
    const sides=part("shaped port and starboard hull",hull),bottom=part("V bottom and chine",lower),top=part("continuous non-slip cockpit floor",deck),stripe=part("colored waterline accent",accent);
    for(let i=1;i<rings.length;i++){const a=rings[i-1],b=rings[i];for(let j=0;j<4;j++)quad(j===0||j===3?sides:bottom,a[j],a[j+1],b[j+1],b[j]);quad(top,a[0],b[0],b[4],a[4]);for(const side of [0,4]){const ca=a[side],cb=b[side],A=[ca[0]*.995,ca[1]-H*.16,ca[2]],B=[cb[0]*.995,cb[1]-H*.16,cb[2]];quad(stripe,A,B,cb,ca);}}
    const stern=part("reinforced transom",hull);for(let j=0;j<4;j++)tri(stern,[0,H*.72,-L/2],rings[0][j],rings[0][j+1]);const bow=part("closed bow stem",hull);for(let j=0;j<4;j++)tri(bow,[0,H*.82,L/2],rings.at(-1)[j+1],rings.at(-1)[j]);
    for(const side of [0,4])line("rubber rub rail "+side,rubber,rings.map(r=>[r[side][0],r[side][1]+.025,r[side][2]]),W*.027,10);
    const y=H*.86;
    if(kind==="skiff"){for(const z of [-L*.26,0,L*.25]){box("open fishing bench",metal,0,y+.28,z,W*.75,.09,L*.095);for(const x of [-W*.29,W*.29])box("bench support",metal,x,y+.13,z,.08,.25,.12);}box("forward tackle storage",deck,0,y+.13,L*.36,W*.39,.26,L*.11);}
    else {
      const cz=kind==="patrol"?L*.04:-L*.01,cw=W*(kind==="patrol"?.66:.44),cd=L*(kind==="patrol"?.32:.12),ch=kind==="patrol"?1.22:.65;
      box("helm console body",white,0,y+ch*.32,cz,cw,ch*.64,cd);box("instrument panel",rubber,0,y+ch*.67,cz-.04,cw*.90,.06,cd*.85);
      if(kind==="patrol"){for(const x of [-cw*.46,cw*.46]){box("cabin side window",glass,x,y+ch*.85,cz,.055,ch*.65,cd*.85);box("cabin pillar",metal,x,y+ch*.77,cz+cd*.44,.065,ch*.85,.07);}box("forward cabin windshield",glass,0,y+ch*.88,cz+cd*.46,cw*.91,ch*.58,.045);box("aft cabin bulkhead",white,0,y+ch*.67,cz-cd*.46,cw,ch*.75,.06);box("wheelhouse canopy",white,0,y+ch*1.25,cz,cw*1.12,.14,cd*1.12);cylinder("radar mast",metal,[0,y+ch*1.30,cz],[0,y+ch*1.65,cz],.035);box("radar array",white,0,y+ch*1.66,cz,cw*.56,.10,.12);}
      else{const wind=part("sloped windscreen",glass);quad(wind,[-cw*.53,y+ch*.70,cz+cd*.49],[cw*.53,y+ch*.70,cz+cd*.49],[cw*.53,y+ch*1.40,cz+cd*.12],[-cw*.53,y+ch*1.40,cz+cd*.12]);line("windscreen top frame",metal,[[-cw*.53,y+ch*1.40,cz+cd*.12],[cw*.53,y+ch*1.40,cz+cd*.12]],.022);box("forward lounge cushion",seat,0,y+.14,L*.25,W*.65,.22,L*.19);}
      box("helm seat base",metal,0,y+.16,cz-cd*.72,.32,.32,.37);box("helm seat cushion",seat,0,y+.35,cz-cd*.72,.48,.12,.48);box("helm seat backrest",seat,0,y+.59,cz-cd*.88,.49,.42,.12);
      box("aft passenger bench",seat,0,y+.18,-L*.30,W*.73,.29,L*.12);box("aft bench backrest",seat,0,y+.40,-L*.36,W*.73,.34,.12);
    }
    for(const x of [-W*.38,W*.38]){for(const z of [-L*.33,L*.19]){cylinder("deck cleat pedestal",metal,[x,y,z],[x,y+.12,z],.045,.045,8);box("mooring cleat",metal,x,y+.13,z,.24,.045,.075);}}
    const motorZ=-L*.52;box("outboard cowling",lower,0,y+.05,motorZ,W*.29,.55,.46);box("outboard shaft",metal,0,y-.30,motorZ,.18,.56,.25);cylinder("propeller hub",metal,[0,y-.56,motorZ-.08],[0,y-.56,motorZ-.24],.085);for(const side of [-1,1])box("propeller blade",metal,side*.12,y-.56,motorZ-.22,.25,.07,.055);box("outboard mount",metal,0,y-.10,-L*.48,W*.28,.20,.11);
    for(const [side,m] of [[-1,red],[1,green]]){box("navigation lamp "+side,m,side*W*.38,y+.075,L*.25,.10,.12,.13);if(kind!=="skiff"){const rail=rings.slice(2,7).map(r=>{const a=r[side<0?0:4];return [a[0]*.95,a[1]+.38,a[2]];});line("bow safety rail "+side,metal,rail,.025);for(const v of rail)cylinder("rail stanchion",metal,[v[0],v[1]-.37,v[2]],v,.019,.019,8);}}
    finish(root+"modular_prop/"+filename+".glb");
  }
  boat("skiff",5.1,1.85,.66,"vehicle_harbor_skiff_a_v01");boat("rental",6.4,2.25,.77,"vehicle_harbor_rental_boat_a_v01");boat("patrol",7.5,2.65,.91,"vehicle_harbor_patrol_boat_a_v01");
  {
    const s=scene(),{material,box,cylinder,torus,line,finish}=s;
    const orange=material("high visibility flotation foam",[.93,.18,.035],0,.52),white=material("reflective rescue bands",[.96,.96,.88],.1,.45),metal=material("marine galvanized mount",[.39,.46,.48],.65,.52),rope=material("woven rescue line",[.83,.73,.49],0,.94),red=material("rescue sign enamel",[.73,.055,.04],.08,.5);
    cylinder("anchored post",metal,[0,0,.15],[0,1.75,.15],.055);box("mounting plate",metal,0,.045,.15,.32,.09,.32);box("ring support bracket",metal,0,1.22,.075,.32,.07,.12);box("rescue sign backing",red,0,1.77,.15,.50,.28,.045);
    for(let i=0;i<8;i++){const a=i*Math.PI/4,b=(i+1)*Math.PI/4;torus("flotation section "+i,i%2?orange:white,[0,1.14,-.055],.40,.105,a,b,8,10);}
    torus("perimeter grab rope",rope,[0,1.14,-.10],.50,.018,0,Math.PI*2,40,7);for(let i=0;i<4;i++){let a=i*Math.PI/2;line("rope attachment "+i,rope,[[.40*Math.cos(a),1.14+.40*Math.sin(a),-.17],[.50*Math.cos(a),1.14+.50*Math.sin(a),-.10]],.014,7);}
    finish(root+"modular_prop/prop_harbor_life_ring_a_v01.glb");
  }
  {
    const s=scene(),{material,box,cylinder,line,torus,finish}=s;
    const stone=material("salt-washed pale masonry",[.88,.85,.77],0,.91),red=material("coastal signal red",[.63,.13,.09],.03,.72),base=material("weathered foundation stone",[.38,.38,.33],0,.89),iron=material("dark iron rail and roof",[.10,.15,.17],.42,.52),glass=material("lantern blue glass",[.28,.56,.63,.80],.15,.12,{alphaMode:"BLEND"}),light=material("warm Fresnel lens",[.99,.77,.28],.12,.25,{emissiveFactor:[.95,.60,.12]}),door=material("painted marine door",[.16,.31,.34],.12,.57);
    cylinder("octagonal foundation",base,[0,0,0],[0,.55,0],3.0,2.8,16);
    const bands=[[.55,3.4,2.32,2.18,stone],[3.4,6.3,2.18,2.00,red],[6.3,9.1,2.00,1.84,stone],[9.1,12,1.84,1.67,red],[12,14,1.67,1.51,stone]];
    for(let i=0;i<bands.length;i++){const [a,b,r1,r2,m]=bands[i];cylinder("tapered masonry band "+i,m,[0,a,0],[0,b,0],r1,r2,32);}
    box("entry door",door,0,1.54,2.28,1.06,1.98,.10);box("entry lintel",base,0,2.58,2.23,1.34,.19,.17);box("entry threshold",base,0,.59,2.43,1.4,.19,.74);
    for(const [y,z] of [[4.7,2.10],[8.1,1.88],[11.2,1.70]]){box("tower window frame",iron,0,y,z,.68,1.04,.12);box("tower window glass",glass,0,y,z+.075,.48,.79,.05);}
    cylinder("gallery corbel",base,[0,13.8,0],[0,14.28,0],1.66,2.22,32);cylinder("gallery floor",iron,[0,14.28,0],[0,14.44,0],2.28,2.28,32);
    for(let i=0;i<16;i++){const a=i*Math.PI/8,x=2.16*Math.cos(a),z=2.16*Math.sin(a);cylinder("gallery rail post",iron,[x,14.44,z],[x,15.35,z],.038,.038,8);}
    torus("gallery upper handrail",iron,[0,15.35,0],2.16,.048,0,Math.PI*2,48,8,false);torus("gallery lower rail",iron,[0,14.85,0],2.16,.035,0,Math.PI*2,48,8,false);
    cylinder("lantern sill",iron,[0,14.44,0],[0,14.69,0],1.58,1.58,24);cylinder("glazed lantern chamber",glass,[0,14.69,0],[0,16.50,0],1.42,1.42,24);
    for(let i=0;i<12;i++){const a=i*Math.PI/6,x=1.43*Math.cos(a),z=1.43*Math.sin(a);cylinder("lantern glazing mullion",iron,[x,14.68,z],[x,16.54,z],.045,.045,8);}
    cylinder("lens pedestal",iron,[0,14.69,0],[0,15.15,0],.35,.35,16);cylinder("Fresnel lens",light,[0,15.15,0],[0,16.08,0],.58,.58,24);
    cylinder("lantern cap",iron,[0,16.48,0],[0,16.68,0],1.67,1.67,32);cylinder("tapered lantern roof",iron,[0,16.68,0],[0,17.76,0],1.70,.16,32);cylinder("lightning finial",metalSafe(),[0,17.76,0],[0,18.32,0],.055,.012,10);
    function metalSafe(){return iron;}
    finish(root+"building_shell/building_breakwater_lighthouse_exterior_v01.glb");
  }
  return results;
}
for (const model of buildHarborModels()) { mkdirSync(dirname(model.path),{recursive:true}); writeFileSync(model.path, model.bytes); console.log(model.path, model.stats); }
