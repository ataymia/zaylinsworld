import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
function buildCuratedAssets(){
 const out={};
 const palette={cream:[.87,.82,.66,1],navy:[.055,.19,.27,1],teal:[.08,.43,.46,1],wood:[.42,.24,.12,1],roof:[.28,.13,.11,1],glass:[.18,.49,.63,1],white:[.94,.94,.88,1],red:[.86,.16,.10,1],rubber:[.055,.065,.075,1],metal:[.48,.54,.57,1],gold:[.94,.67,.20,1],blue:[.09,.30,.58,1]};
 function model(id,design){
  const nodes=[],meshes=[],views=[],accessors=[],bin=[],materials=[],mats={};
  function material(k){if(mats[k]!==undefined)return mats[k];const i=materials.length;mats[k]=i;materials.push({name:k,pbrMetallicRoughness:{baseColorFactor:palette[k],metallicFactor:k==="metal"?.55:0,roughnessFactor:k==="glass"?.22:.78}});return i;}
  function triMesh(name,triangles,color){
   const p=[],n=[];for(const t of triangles){const [a,b,c]=t;const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]);const q=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...q);if(l<1e-8)continue;for(const x of t){p.push(...x);n.push(...q.map(v=>v/l));}}
   if(!p.length)throw Error(name+" empty");
   function accessor(arr,bounds){const bytes=new Uint8Array(arr.length*4),d=new DataView(bytes.buffer);arr.forEach((v,i)=>d.setFloat32(i*4,v,true));const view=views.length;views.push({buffer:0,byteOffset:bin.length,byteLength:bytes.length,target:34962});for(const v of bytes)bin.push(v);const obj={bufferView:view,componentType:5126,count:arr.length/3,type:"VEC3"};if(bounds){obj.min=[0,1,2].map(k=>arr.reduce((m,v,i)=>i%3===k?Math.min(m,v):m,Infinity));obj.max=[0,1,2].map(k=>arr.reduce((m,v,i)=>i%3===k?Math.max(m,v):m,-Infinity));}accessors.push(obj);return accessors.length-1;}
   const pos=accessor(p,true),norm=accessor(n,false);meshes.push({name,primitives:[{attributes:{POSITION:pos,NORMAL:norm},material:material(color),mode:4}]});nodes.push({name,mesh:meshes.length-1});
  }
  function quad(tr,a,b,c,d){tr.push([a,b,c],[a,c,d]);}
  function box(name,x,y,z,w,h,d,c){const a=x-w/2,b=x+w/2,l=y-h/2,u=y+h/2,f=z-d/2,g=z+d/2;const v=[[a,l,f],[b,l,f],[b,u,f],[a,u,f],[a,l,g],[b,l,g],[b,u,g],[a,u,g]];const t=[];for(const [i,j,k,m] of [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]])quad(t,v[i],v[j],v[k],v[m]);triMesh(name,t,c);}
  function cylinder(name,x,y,z,r0,r1,h,c,segments=16){const t=[],b=y-h/2,u=y+h/2;for(let i=0;i<segments;i++){const a=i*2*Math.PI/segments,k=(i+1)*2*Math.PI/segments;const p=[x+r0*Math.cos(a),b,z+r0*Math.sin(a)],q=[x+r0*Math.cos(k),b,z+r0*Math.sin(k)],s=[x+r1*Math.cos(k),u,z+r1*Math.sin(k)],r=[x+r1*Math.cos(a),u,z+r1*Math.sin(a)];quad(t,p,r,s,q);t.push([[x,b,z],p,q],[[x,u,z],s,r]);}triMesh(name,t,c);}
  function gable(name,x,y,z,w,h,d,c){const a=x-w/2,b=x+w/2,f=z-d/2,g=z+d/2;const v=[[a,y,f],[b,y,f],[x,y+h,f],[a,y,g],[b,y,g],[x,y+h,g]];const t=[[v[0],v[2],v[1]],[v[3],v[4],v[5]]];quad(t,v[0],v[3],v[5],v[2]);quad(t,v[1],v[2],v[5],v[4]);quad(t,v[0],v[1],v[4],v[3]);triMesh(name,t,c);}
  function window(name,x,y,z,w,h){box(name+"_frame",x,y,z,w+.16,h+.16,.12,"white");box(name+"_pane",x,y,z+.08,w,h,.08,"glass");box(name+"_mullion",x,y,z+.14,.055,h,.04,"white");box(name+"_sill",x,y-h/2-.09,z+.14,w+.23,.10,.23,"wood");}
  function ring(name,x,y,z,R,r,c,from=0,to=Math.PI*2){const t=[],steps=Math.max(2,Math.ceil((to-from)*12/Math.PI)),tube=10;function pt(a,b){return [x+(R+r*Math.cos(b))*Math.cos(a),y+(R+r*Math.cos(b))*Math.sin(a),z+r*Math.sin(b)];}for(let i=0;i<steps;i++){const a=from+(to-from)*i/steps,A=from+(to-from)*(i+1)/steps;for(let j=0;j<tube;j++){const b=j*2*Math.PI/tube,B=(j+1)*2*Math.PI/tube;quad(t,pt(a,b),pt(A,b),pt(A,B),pt(a,B));}}triMesh(name,t,c);}
  function hull(name,lo,hi,y0,y1,c,cap=true){const t=[],n=lo.length;for(let i=0;i<n;i++){const k=(i+1)%n;quad(t,[lo[i][0],y0,lo[i][1]],[lo[k][0],y0,lo[k][1]],[hi[k][0],y1,hi[k][1]],[hi[i][0],y1,hi[i][1]]);t.push([[0,y0,0],[lo[k][0],y0,lo[k][1]],[lo[i][0],y0,lo[i][1]]]);if(cap)t.push([[0,y1,0],[hi[i][0],y1,hi[i][1]],[hi[k][0],y1,hi[k][1]]]);}triMesh(name,t,c);}
  function gunwale(name,outer,inner,y0,y1,c){const t=[],n=outer.length;for(let i=0;i<n;i++){const k=(i+1)%n;const p=(arr,j,y)=>[arr[j][0],y,arr[j][1]];quad(t,p(outer,i,y0),p(outer,k,y0),p(outer,k,y1),p(outer,i,y1));quad(t,p(inner,i,y1),p(inner,k,y1),p(inner,k,y0),p(inner,i,y0));quad(t,p(outer,i,y1),p(outer,k,y1),p(inner,k,y1),p(inner,i,y1));}triMesh(name,t,c);}
  design({box,cylinder,gable,window,ring,hull,gunwale});
  const j={asset:{version:"2.0",generator:"Zaylins curated harbor geometry v1",extras:{id}},scene:0,scenes:[{nodes:nodes.map((_,i)=>i)}],nodes,meshes,materials,accessors,bufferViews:views,buffers:[{byteLength:bin.length}]};
  // ASCII names only; pad JSON with spaces and buffer with zeroes.
  const json=JSON.stringify(j);const jb=Array.from(json,c=>c.charCodeAt(0));while(jb.length%4)jb.push(32);while(bin.length%4)bin.push(0);
  const total=28+jb.length+bin.length,bytes=new Uint8Array(total),d=new DataView(bytes.buffer);[0x46546c67,2,total,jb.length,0x4e4f534a].forEach((v,i)=>d.setUint32(i*4,v,true));bytes.set(jb,20);d.setUint32(20+jb.length,bin.length,true);d.setUint32(24+jb.length,0x004e4942,true);bytes.set(bin,28+jb.length);
  if(d.getUint32(8,true)!==bytes.length||j.meshes.length<3||j.materials.length<2)throw Error(id+" validation");
  out[id]={bytes,parts:meshes.length,materials:materials.length,triangles:accessors.filter((a,i)=>i%2===0).reduce((s,a)=>s+a.count/3,0)};
 }
 model("building_harbor_master_hall_exterior_v01",({box,cylinder,gable,window})=>{
  box("stone_plinth",0,.25,0,14,.5,10,"metal");box("civic_main_block",0,3.25,0,13,5.5,9,"cream");gable("main_roof",0,6,0,14,2,10,"navy");
  box("entrance_portico",0,3,5.1,5,.4,2.4,"teal");for(const x of [-2,2]){cylinder("portico_column",x,1.6,5.6,.23,.20,3.2,"white",12);box("column_cap",x,3.05,5.6,.65,.22,.65,"white");}
  box("double_entry_doors",0,1.6,4.58,2.2,2.9,.18,"navy");box("door_divider",0,1.6,4.72,.08,2.7,.06,"metal");for(const x of [-.22,.22])box("brass_handle",x,1.5,4.77,.12,.28,.1,"gold");
  for(const x of [-4.6,-2.7,2.7,4.6]){window("lower_front_window",x,2.1,4.55,1.05,1.55);window("upper_front_window",x,4.55,4.55,1.05,1.25);}
  box("horizontal_cornice",0,5.75,4.59,13.3,.24,.36,"white");box("sign_panel",0,4.7,4.64,3.5,.85,.18,"teal");box("sign_border",0,4.7,4.76,3.25,.60,.08,"navy");
  for(let i=0;i<3;i++)box("entry_step",0,.12+i*.12,5.9-i*.34,4.9,.24+i*.1,.65,"metal");
  box("lookout_cupola",0,8,0,2.8,2.1,2.8,"cream");for(const x of [-.85,.85])window("cupola_window",x,8,1.43,.6,.9);gable("cupola_roof",0,9.1,0,3.3,1.2,3.3,"navy");cylinder("flagpole",0,11.0,0,.055,.055,2.1,"metal",8);box("harbor_flag",.65,11.55,0,1.3,.7,.05,"teal");
 });
 model("building_harbor_waterfront_house_a_v01",({box,gable,window})=>{
  box("raised_foundation",0,.4,0,7,.8,5.6,"metal");box("cottage_siding",0,2.35,0,6.8,3.1,5.2,"teal");gable("pitched_shingle_roof",0,3.9,0,7.5,1.85,5.9,"roof");
  for(let i=0;i<8;i++)box("horizontal_siding",0,1.0+i*.37,2.64,6.84,.045,.06,"cream");
  box("front_door",0,1.85,2.71,1.0,2.05,.14,"wood");box("door_trim",0,2.92,2.78,1.24,.13,.12,"white");box("door_knob",.34,1.84,2.82,.13,.13,.12,"gold");
  window("left_sash",-2.0,2.1,2.71,1.2,1.28);window("right_sash",2.0,2.1,2.71,1.2,1.28);window("attic_sash",0,4.37,2.71,.65,.65);
  box("porch_deck",0,.64,3.25,6.8,.25,1.6,"wood");for(const x of [-3.1,3.1])box("porch_post",x,2.1,3.9,.16,2.8,.16,"white");box("porch_awning",0,3.52,3.28,7,.17,1.65,"roof");
  for(const x of [-2.8,-2.1,-1.4,1.4,2.1,2.8])box("porch_baluster",x,1.25,3.95,.085,.85,.085,"white");for(const x of [-2.05,2.05])box("porch_rail",x,1.7,3.95,2.1,.12,.12,"white");
  for(let i=0;i<3;i++)box("front_stair",0,.12+i*.19,4.55-i*.34,1.8,.24+i*.18,.48,"wood");
  box("brick_chimney",2.0,5.0,-.8,.65,2,.65,"roof");box("chimney_cap",2,6,-.8,.83,.16,.83,"metal");
 });
 model("building_breakwater_lighthouse_exterior_v01",({box,cylinder})=>{
  cylinder("rock_foundation",0,.35,0,3.1,3,.7,"metal",20);
  const h=3.4;for(let i=0;i<6;i++)cylinder("tapered_tower_band_"+i,0,.7+h*(i+.5),0,2.5-i*.19,2.5-(i+1)*.19,h,i%2?"red":"white",24);
  box("entry_door",0,1.75,2.48,1.05,2.1,.18,"navy");box("door_frame_top",0,2.85,2.53,1.35,.18,.2,"metal");
  for(let i=0;i<4;i++)box("tower_slit_window",0,5+i*3.7,2.29-i*.2,.38,.85,.12,"glass");
  cylinder("gallery_platform",0,21.3,0,2.3,2.3,.52,"navy",24);
  for(let i=0;i<16;i++){const a=i*Math.PI/8;box("gallery_rail_post",2.14*Math.cos(a),22.0,2.14*Math.sin(a),.09,.98,.09,"metal");}
  cylinder("lantern_base",0,21.75,0,1.65,1.65,.32,"metal",20);cylinder("lantern_glazing",0,23,0,1.53,1.53,2.2,"glass",20);cylinder("beacon_lens",0,23,0,.55,.55,1.25,"gold",20);
  for(let i=0;i<12;i++){const a=i*Math.PI/6;box("lantern_mullion",1.54*Math.cos(a),23,1.54*Math.sin(a),.10,2.2,.10,"navy");}
  cylinder("lantern_roof",0,24.8,0,1.9,.16,1.4,"navy",24);cylinder("finial",0,25.7,0,.075,.075,.5,"metal",8);
 });
 model("prop_harbor_life_ring_a_v01",({ring,box})=>{
  // Vertical ring with a true open center and four white reflective bands.
  for(let i=0;i<8;i++)ring("buoy_sector_"+i,0,.78,0,.57,.17,i%2?"white":"red",i*Math.PI/4,(i+1)*Math.PI/4);
  ring("outer_grab_rope",0,.78,0,.79,.026,"cream");for(let i=0;i<4;i++){const a=i*Math.PI/2;box("rope_retainer",.72*Math.cos(a),.78+.72*Math.sin(a),0,.12,.12,.23,"white");}
 });
 model("vehicle_harbor_rental_boat_a_v01",({box,cylinder,hull,gunwale})=>{
  const top=[[-1.1,-2.6],[-1.35,-1.9],[-1.35,1.15],[-.84,2.35],[0,3.0],[.84,2.35],[1.35,1.15],[1.35,-1.9],[1.1,-2.6]],bottom=top.map(([x,z])=>[x*.63,z*.84]);
  hull("shaped_hull",bottom,top,.12,.85,"blue",false);gunwale("white_gunwale",top,top.map(([x,z])=>[x*.86,z*.87]),.75,1.02,"white");hull("deck_floor",top.map(([x,z])=>[x*.86,z*.87]),top.map(([x,z])=>[x*.86,z*.87]),.72,.79,"wood");
  box("stern_bench",0,1.16,-1.5,2.1,.24,.64,"cream");box("stern_bench_back",0,1.47,-1.78,2.1,.42,.14,"cream");box("forward_bench",0,1.12,1.4,1.75,.23,.59,"cream");
  box("center_console",.32,1.26,.12,.64,.94,.65,"white");box("console_windscreen",.32,1.91,.33,.63,.40,.09,"glass");box("instrument_panel",.32,1.72,-.20,.49,.21,.07,"navy");box("throttle",.65,1.64,-.05,.13,.22,.12,"metal");
  box("outboard_mount",0,.9,-2.65,.7,.48,.25,"metal");box("outboard_motor",0,1.32,-2.92,.58,.78,.58,"navy");box("lower_motor_leg",0,.55,-2.94,.25,.78,.25,"metal");box("propeller",0,.24,-3.08,.57,.09,.10,"metal");
  for(const x of [-1.0,1.0])for(const z of [-1.8,1.2]){box("mooring_cleat",x,1.06,z,.25,.12,.13,"metal");}cylinder("bow_navigation_light",0,1.12,2.55,.11,.11,.22,"red",10);
 });
 return out;
}
const dir = fileURLToPath(new URL('../public/assets/models/curated/fishing-harbor/', import.meta.url));
mkdirSync(dir,{recursive:true});
for(const [id,asset] of Object.entries(buildCuratedAssets())) { writeFileSync(dir+id+'.glb',asset.bytes); console.log(id, asset.parts, asset.triangles); }
