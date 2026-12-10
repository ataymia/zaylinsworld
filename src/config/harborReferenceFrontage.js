// Reference-driven frontage master plan. Coordinates remain in the existing Harbor authoring space.
export function planHarborFrontage({roads,highway,reserved=[],pedestrians=[],shift=2600}){
 const policies={
  'dockside-drive':{district:'market-wharf',type:'mixed',step:28,setback:18,w:20,d:16,h:15},
  'netmakers-avenue':{district:'netmakers-row',type:'mixed',step:29,setback:18,w:20,d:16,h:14},
  'coastal-drive':{district:'coastal-village',type:'townhouse',step:28,setback:19,w:19,d:15,h:13},
  'west-wharf-road':{district:'waterfront-homes',type:'townhouse',step:28,setback:18,w:18,d:15,h:13},
  'tackle-lane':{district:'tackle-lane-homes',type:'cottage',step:25,setback:17,w:16,d:13,h:10},
  'sea-glass-way':{district:'fisher-cottages',type:'cottage',step:25,setback:17,w:16,d:13,h:10},
  'east-quay-street':{district:'village-apartments',type:'apartment',step:34,setback:22,w:25,d:20,h:21},
  'saltgrass-bend':{district:'saltgrass-homes',type:'cottage',step:25,setback:17,w:16,d:13,h:10},
  'seaglass-crescent':{district:'seaglass-homes',type:'townhouse',step:27,setback:18,w:18,d:15,h:12},
  'oyster-court':{district:'oyster-court-homes',type:'cottage',step:25,setback:17,w:16,d:13,h:10},
  'driftwood-court':{district:'driftwood-court-homes',type:'cottage',step:25,setback:17,w:16,d:13,h:10},
  'gull-court':{district:'gull-court-homes',type:'cottage',step:24,setback:17,w:17,d:13,h:10},
  'cedar-bend':{district:'cedar-bend-homes',type:'cottage',step:24,setback:16,w:16,d:13,h:10},
  'saltmarsh-lane':{district:'saltmarsh-village',type:'townhouse',step:25,setback:17,w:18,d:15,h:13},
  'quayside-court':{district:'quayside-homes',type:'townhouse',step:26,setback:18,w:19,d:15,h:13},
  'netmakers-court':{district:'netmakers-court-homes',type:'cottage',step:25,setback:17,w:16,d:13,h:10},
 };
 const distance=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z;const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a.x-dx*t,z-a.z-dz*t);};
 const roadList=[highway,...roads].filter(Boolean);
 const footpaths=pedestrians.flatMap(p=>p.loop.map((a,i)=>[{x:a[0],z:a[1]},{x:p.loop[(i+1)%p.loop.length][0],z:p.loop[(i+1)%p.loop.length][1]}]));
 const lots=[];
 // Streets are selected by their authored role. No seeded/random filler.
 for(const [id,p] of Object.entries(policies)){
  const r=roads.find(r=>r.id===id);if(!r)continue;
  let sequence=0;
  for(let j=1;j<r.points.length;j++){
   const a=r.points[j-1],b=r.points[j],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
   if(len<32)continue;
   const nx=-dz/len,nz=dx/len;
   for(const side of [-1,1])for(let t=18+(side===1?9:0),slot=0;t<len-13;t+=p.step+(slot++%3===1?5:-2)){
    // Each side has its own rhythm, varied lot sizes and frontage depth.
    const seed=(j*7+slot*3+(side===1?5:0)+Object.keys(policies).indexOf(id)*11)%17;
    const residential=p.type!=='mixed',sizeScale=residential?.85+(seed%5)*.075:1;
    const w=p.w*sizeScale,d=p.d*(residential?.87+(seed%4)*.08:1),h=p.h*(residential?.85+(seed%6)*.06:1);
    const setback=p.setback+(residential?(seed%4)*3:0);
    const curb=r.width/2+setback,x=a.x+dx*t/len+nx*side*curb,z=a.z+dz*t/len+nz*side*curb-shift;
    if(x<-1100||x>1120||z<-5310||z>-4140)continue;
    const yaw=Math.atan2(-nx*side,-nz*side),hw=Math.abs(Math.cos(yaw))*w/2+Math.abs(Math.sin(yaw))*d/2,hd=Math.abs(Math.sin(yaw))*w/2+Math.abs(Math.cos(yaw))*d/2;
    const radius=Math.hypot(w,d)/2;
    if(roadList.some(o=>o.points.slice(1).some((q,k)=>distance(x,z+shift,o.points[k],q)<o.width/2+radius+3)))continue;
    if(footpaths.some(([a,b])=>distance(x,z+shift,a,b)<radius+4))continue;
    if([...reserved,...lots].some(q=>Math.abs(x-q.x)<hw+(q.hw??q.w/2)+5&&Math.abs(z-q.z)<hd+(q.hd??q.d/2)+5))continue;
    const variant=(sequence+Object.keys(policies).indexOf(id)*2)%6;
    lots.push({id:id+'-'+(++sequence),district:p.district,type:p.type,variant,x,z,yaw,w,d,h,hw,hd,frontX:-nx*side,frontZ:-nz*side,curb:setback});
   }
  }
 }
 return lots;
}
