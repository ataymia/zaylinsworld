import {mkdirSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
function buildCuratedAssets(){
 const out={};
 const palette={cream:[.87,.82,.66,1],navy:[.055,.19,.27,1],teal:[.08,.43,.46,1],wood:[.42,.24,.12,1],roof:[.28,.13,.11,1],glass:[.18,.49,.63,1],white:[.94,.94,.88,1],red:[.86,.16,.10,1],rubber:[.055,.065,.075,1],metal:[.48,.54,.57,1],gold:[.94,.67,.20,1],blue:[.09,.30,.58,1],brick:[.53,.22,.13,1],slate:[.18,.22,.27,1],purple:[.30,.14,.46,1],yellow:[.98,.72,.12,1],black:[.035,.04,.055,1],green:[.10,.35,.22,1],silver:[.65,.72,.77,1]};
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
  const j={asset:{version:"2.0",generator:"Zaylins curated Starter Town commercial architecture v1",extras:{id}},scene:0,scenes:[{nodes:nodes.map((_,i)=>i)}],nodes,meshes,materials,accessors,bufferViews:views,buffers:[{byteLength:bin.length}]};
  // ASCII names only; pad JSON with spaces and buffer with zeroes.
  const json=JSON.stringify(j);const jb=Array.from(json,c=>c.charCodeAt(0));while(jb.length%4)jb.push(32);while(bin.length%4)bin.push(0);
  const total=28+jb.length+bin.length,bytes=new Uint8Array(total),d=new DataView(bytes.buffer);[0x46546c67,2,total,jb.length,0x4e4f534a].forEach((v,i)=>d.setUint32(i*4,v,true));bytes.set(jb,20);d.setUint32(20+jb.length,bin.length,true);d.setUint32(24+jb.length,0x004e4942,true);bytes.set(bin,28+jb.length);
  if(d.getUint32(8,true)!==bytes.length||j.meshes.length<3||j.materials.length<2)throw Error(id+" validation");
  out[id]={bytes,parts:meshes.length,materials:materials.length,triangles:accessors.filter((a,i)=>i%2===0).reduce((s,a)=>s+a.count/3,0)};
 }

 // Each building has its own structural profile and functional front. All
 // entries face +Z, centered on the existing gameplay door anchor.
 model("frostbox",({box,window,cylinder})=>{
  box("stone_plinth",0,.18,0,12,.36,10,"slate");box("jewelry_showroom",0,2.5,-.4,11.6,4.6,9,"navy");box("silver_parapet",0,4.92,-.4,12,.3,9.4,"silver");
  for(const x of [-3.65,3.65]){box("display_bay",x,2.1,4.16,3.3,3.1,.22,"silver");box("display_glass",x,2.1,4.31,2.98,2.82,.1,"glass");box("display_plinth",x,.89,4.38,2.6,.55,.08,"white");for(const dx of [-.72,0,.72]){box("jewel_display_stand",x+dx,1.36,4.43,.26,.43,.07,"black");box("gold_display",x+dx,1.64,4.48,.20,.15,.06,"gold");}}
  box("central_glass_entry",0,1.55,4.22,2.1,2.9,.15,"glass");box("entry_mullion",0,1.55,4.34,.09,2.9,.07,"silver");for(const x of [-1.4,1.4])box("metal_entry_pier",x,2.55,4.27,.36,4.8,.36,"silver");
  box("backlit_brand_panel",0,4.08,4.31,6.3,.9,.2,"navy");box("silver_canopy",0,3.37,4.55,4.3,.22,.84,"silver");
  for(const x of [-5.35,5.35]){box("facade_light_strip",x,2.5,4.28,.14,4.1,.13,"white");box("stone_column",x,2.5,4.05,.45,4.8,.4,"slate");}
  for(const x of [-3,3])box("roof_mechanical_unit",x,5.28,-1.9,1.15,.46,1.0,"metal");
 });
 model("kicks-fits",({box,window,gable})=>{
  box("streetwear_foundation",0,.18,0,12,.36,10,"metal");box("retail_hall",0,2.6,-.5,11.8,4.8,8.9,"cream");box("offset_roof_block",-2.6,5.1,-.7,6.5,.7,9,"green");box("low_roof",3.1,4.9,-.5,5.6,.3,9.3,"black");
  for(const x of [-3.9,3.9]){box("display_frame",x,2.05,4.0,3.1,3.2,.2,"black");box("display_glass",x,2.05,4.13,2.85,2.95,.1,"glass");for(const y of [1.05,1.75,2.45]){box("shoe_display_shelf",x,y,4.23,2.5,.08,.10,"white");for(const dx of [-.65,.65]){box("sneaker_sole",x+dx,y+.09,4.28,.6,.10,.12,"white");box("sneaker_upper",x+dx-.09,y+.23,4.28,.42,.18,.12,y>1.5?"red":"green");}}}
  box("entrance_glass",0,1.55,4.06,2.0,2.85,.15,"glass");box("door_mullion",0,1.55,4.18,.08,2.85,.06,"black");box("streetwear_marquee",0,4.17,4.08,7.8,1.0,.25,"green");
  for(const x of [-5.65,-1.75,1.75,5.65])box("storefront_column",x,2.45,4.05,.25,4.6,.25,"black");
  for(let i=0;i<9;i++)box("awning_slat",-4.8+i*1.2,3.65,4.43,1.17,.18,.9,i%2?"black":"green");
 });
 model("block-supply",({box,window})=>{
  box("concrete_base",0,.15,0,12,.3,10,"metal");box("utility_store",0,2.6,-.45,11.8,4.9,9.1,"brick");box("industrial_roof",0,5.1,-.45,12,.36,9.4,"slate");
  box("reinforced_entry_surround",0,1.7,4.15,3.1,3.3,.32,"purple");box("double_entry",0,1.55,4.37,2.15,2.95,.12,"glass");box("door_center",0,1.55,4.47,.1,2.95,.08,"black");
  for(const x of [-3.8,3.8]){box("hardware_display_frame",x,2.12,4.13,3.1,2.5,.2,"black");box("hardware_display_glass",x,2.12,4.26,2.85,2.28,.08,"glass");for(const dx of [-.95,0,.95])box("security_mullion",x+dx,2.12,4.35,.07,2.25,.05,"metal");box("brick_lower_sill",x,.58,4.2,3.2,.58,.18,"slate");}
  box("purple_sign_fascia",0,4.12,4.22,9.3,.92,.2,"purple");for(const x of [-5.45,5.45])box("corner_protective_pier",x,2.45,4.18,.33,4.5,.31,"slate");
  box("rear_service_door",0,1.7,-5.03,2.8,3.1,.18,"metal");for(let i=0;i<7;i++)box("roller_door_seam",0,.5+i*.43,-5.14,2.8,.045,.05,"slate");
  for(const x of [-3.9,3.9])box("roof_vent",x,5.42,-2.0,1.2,.4,.9,"metal");
 });
 model("auto-haus",({box,cylinder})=>{
  box("showroom_plinth",0,.16,0,15,.32,12,"metal");box("rear_service_core",0,2.55,-3.25,14.8,4.8,5.0,"slate");box("showroom_roof",0,5.07,0,15,.42,11.8,"silver");
  for(const x of [-7.1,-3.7,3.7,7.1])for(const z of [-.65,5.54])box("showroom_structural_column",x,2.55,z,.28,4.8,.28,"black");
  for(const x of [-5.35,-2.65,2.65,5.35]){box("full_height_showroom_glass",x,2.6,5.5,2.48,4.6,.12,"glass");box("glass_horizontal_mullion",x,2.6,5.6,2.48,.07,.05,"silver");}
  box("double_showroom_entry",0,1.65,5.55,2.55,3.1,.14,"glass");box("entry_mullion",0,1.65,5.65,.09,3.1,.06,"black");
  for(const x of [-7.18,7.18]){box("side_showroom_glass",x,2.6,2.5,.13,4.6,5.5,"glass");box("side_glass_mullion",x,2.6,2.5,.18,.08,5.5,"silver");}
  box("dealer_marquee",0,5.45,5.6,8.0,.7,.28,"navy");box("entry_portal_header",0,3.36,5.65,3.4,.24,.5,"silver");
  for(const x of [-4.0,4.0]){box("display_vehicle_silhouette",x,1.0,4.0,2.8,.64,.8,"blue");box("display_vehicle_cabin",x+.1,1.43,4.0,1.25,.36,.7,"black");for(const dx of [-.8,.8])box("display_vehicle_wheel",x+dx,.72,4.45,.42,.42,.1,"black");}
 });
 model("city-garage",({box,cylinder})=>{
  box("shop_slab",0,.15,0,12,.3,10,"metal");box("workshop_hall",0,2.9,-.4,11.8,5.5,9.1,"slate");box("corrugated_roof",0,5.78,-.4,12,.37,9.4,"metal");
  for(const x of [-3.8,3.8]){box("service_bay_frame",x,2.25,4.23,3.5,4.3,.24,"black");box("roller_shutter",x,2.24,4.38,3.22,4.04,.13,"silver");for(let i=0;i<12;i++)box("shutter_rib",x,.42+i*.32,4.48,3.22,.06,.06,"slate");box("bay_header",x,4.45,4.38,3.7,.28,.22,"yellow");}
  box("customer_office_entry",0,1.55,4.22,1.75,2.85,.17,"glass");box("door_mullion",0,1.55,4.34,.07,2.85,.05,"black");box("service_sign",0,5.15,4.31,8.2,.74,.2,"black");
  for(const x of [-1.55,1.55]){box("yellow_safety_column",x,1.0,4.47,.23,1.7,.22,"yellow");for(let i=0;i<3;i++)box("black_safety_band",x,.47+i*.5,4.6,.25,.18,.04,"black");}
  for(let i=0;i<5;i++)box("roof_raised_rib",-4.4+i*2.2,6.0,-.4,.14,.1,9.1,"slate");
  cylinder("exhaust_vent",-4.2,6.4,-2.8,.28,.28,1.0,"metal",12);box("exhaust_cap",-4.2,6.95,-2.8,.75,.12,.75,"slate");
 });
 model("worktower",({box,window})=>{
  box("office_podium",0,.16,0,13,.32,11,"slate");box("lobby_volume",0,1.9,0,12.5,3.5,10.5,"navy");box("office_tower_core",0,8.0,-.6,10.4,9.0,8.7,"slate");
  for(const x of [-3.9,-1.3,1.3,3.9])for(const y of [4.4,6.2,8.0,9.8,11.6]){box("office_window",x,y,3.80,2.1,1.35,.12,"glass");box("office_window_sill",x,y-.72,3.88,2.15,.12,.12,"silver");}
  for(const x of [-5.3,5.3]){for(const y of [4.4,6.2,8.0,9.8,11.6])for(const z of [-2.7,0,2.7])box("side_window",x,y,z,.12,1.35,2.1,"glass");}
  for(const x of [-4.1,4.1]){box("lobby_glass",x,1.9,5.29,3.6,3.1,.16,"glass");box("lobby_mullion",x,1.9,5.4,.09,3.1,.05,"silver");}
  box("central_lobby_entry",0,1.55,5.29,2.4,2.95,.15,"glass");box("door_mullion",0,1.55,5.4,.09,2.95,.06,"silver");box("lobby_canopy",0,3.45,5.23,5.7,.24,.54,"silver");
  box("roof_crown",0,12.72,-.6,10.8,.42,9.1,"navy");box("elevator_penthouse",0,13.55,-1.3,4.7,1.2,3.6,"slate");
  box("office_brand_panel",0,3.4,5.37,6.9,.62,.12,"navy");for(const x of [-5.0,5.0])box("vertical_architectural_trim",x,8.0,3.85,.18,9.0,.18,"silver");
 });
 model("zaylins-home",({box,gable,window})=>{
  box("raised_foundation",0,.3,0,12,.6,10,"metal");box("family_house",0,2.35,-.3,11.4,3.5,9,"cream");gable("main_pitched_roof",0,4.1,-.3,12,2.0,9.5,"roof");
  box("porch_deck",0,.55,4.17,5.3,.25,1.2,"wood");for(const x of [-2.4,2.4])box("porch_post",x,2.15,4.61,.22,3.0,.22,"white");box("porch_canopy",0,3.7,4.18,5.5,.2,1.45,"roof");
  box("front_door",0,1.83,4.23,1.6,2.5,.15,"green");box("door_knob",.53,1.82,4.34,.13,.15,.11,"gold");
  for(const x of [-3.9,3.9]){window("living_room_window",x,2.24,4.23,2.0,1.65);for(const dx of [-1.24,1.24])box("window_shutter",x+dx,2.24,4.36,.37,1.75,.09,"green");}
  for(let i=0;i<8;i++)box("siding_course",0,.78+i*.42,4.22,11.42,.04,.03,"white");
  for(const x of [-1.95,1.95]){box("porch_rail",x,1.38,4.65,1.12,.13,.12,"white");for(const dx of [-.37,0,.37])box("porch_baluster",x+dx,.99,4.65,.08,.75,.08,"white");}
  box("chimney",3.5,5.06,-1.1,.85,2.4,.85,"brick");box("chimney_cap",3.5,6.27,-1.1,1.05,.18,1.05,"slate");
  box("front_step",0,.15,4.75,2.3,.3,.45,"metal");box("attic_vent",0,4.73,4.49,.65,.5,.08,"slate");
 });
 return out;
}

const dir=fileURLToPath(new URL('../public/assets/models/curated/starter-town/',import.meta.url));mkdirSync(dir,{recursive:true});for(const [id,a] of Object.entries(buildCuratedAssets()))writeFileSync(dir+id+'.glb',a.bytes);
