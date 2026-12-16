import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {FAST_TRAVEL_NODES} from '../src/config/WorldSurfacePlan.js';
const out='artifacts/world-surface';await mkdir(out,{recursive:true});
const base='http://127.0.0.1:5173';
for(let i=0;i<90;i++){try{if((await fetch(base)).ok)break;}catch{}await new Promise(r=>setTimeout(r,1000));}
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-webgl','--enable-unsafe-swiftshader']});
const report={towns:[],errors:[]};
try{
 const page=await browser.newPage({viewport:{width:1280,height:800}});
 page.on('pageerror',e=>report.errors.push(e.message));
 await page.goto(base);
 await page.evaluate(async()=>{const {defaultState,saveState}=await import('/src/state.js');const s=defaultState();s.createdCharacter=true;s.pos={x:250,z:-1350};s.world.largeWorldEnabled=true;s.world.surfaceVersion=1;saveState(s);});
 await page.reload();await page.locator('#creator-continue').click({timeout:120000});
 await page.waitForFunction(()=>window.ZW?.regionalSurface?.()?.beacons===8,{},{timeout:180000});
 await page.waitForFunction(()=>window.ZW?.ppos?.(),{},{timeout:60000});
 const pos=await page.evaluate(()=>window.ZW.ppos());assert(Math.hypot(pos.x-250,pos.z+1350)<5,'off-road saved arrival preserved');
 await page.waitForFunction(()=>!document.getElementById('loading-screen')||document.getElementById('loading-screen').classList.contains('hidden'),{},{timeout:25000}).catch(()=>{});
 await page.screenshot({path:out+'/countryside.png'});
 // Begin on the authored east gateway, then use the real vehicle input to
 // cross the old Starter Town terrain envelope without a teleport.
 await page.evaluate(()=>window.ZW.teleport(1140,0));
 await page.evaluate(()=>window.ZW.summonCar());
 await page.keyboard.press('f');await page.waitForFunction(()=>window.ZW.inCar(),{},{timeout:15000});
 const before=await page.evaluate(()=>window.ZW.carPos());
 await page.keyboard.down('w');try{await page.waitForFunction(x=>window.ZW.carPos().x>x+90,before.x,{timeout:30000});}finally{await page.keyboard.up('w');}
 assert((await page.evaluate(()=>window.ZW.carPos())).x>1200,'car crosses former town envelope continuously');
 await page.screenshot({path:out+'/east-valley-driving.png'});
 await page.keyboard.press('f');await page.waitForFunction(()=>!window.ZW.inCar(),{},{timeout:15000});report.continuousDrive=true;
 // QA setup moves the avatar to each pad; real runtime E interaction verifies
 // that it remains in that town and unlocks the pad. Not a full road drive.
 for(const n of FAST_TRAVEL_NODES){
  await page.evaluate(({x,z})=>window.ZW.teleport(x,z),n);
  await page.waitForFunction(id=>window.ZW.regionalSurface().town===id,n.id,{timeout:20000});
  await page.keyboard.press('e');
  await page.waitForFunction(id=>window.ZW.regionalSurface().unlocked.includes(id),n.id,{timeout:20000});
  await page.screenshot({path:out+'/'+n.id+'.png'});
  await page.keyboard.press('Escape');
  report.towns.push(n.id);
 }
 // Travel as a driver while wanted, keeping the owned car at the departure point.
 const tech=FAST_TRAVEL_NODES.find(n=>n.id==='tech-city'),starter=FAST_TRAVEL_NODES.find(n=>n.id==='starter-town');
 await page.evaluate(({x,z})=>{window.ZW.teleport(x,z);window.ZW.summonCar();},tech);
 await page.keyboard.press('f');await page.waitForFunction(()=>window.ZW.inCar(),{},{timeout:15000});
 const parked=await page.evaluate(()=>window.ZW.carPos());
 await page.evaluate(()=>{window.ZW.state().wanted=2;window.ZW.state().heat=20;});
 await page.keyboard.press('e');await page.getByRole('button',{name:'Fast travel · Starter Town',exact:true}).click({timeout:15000});
 await page.waitForFunction(()=>!window.ZW.inCar());
 const after=await page.evaluate(()=>({pos:window.ZW.ppos(),car:window.ZW.carPos(),wanted:window.ZW.state().wanted}));
 assert(Math.hypot(after.pos.x-starter.x,after.pos.z-starter.z)<6);assert(Math.hypot(after.car.x-parked.x,after.car.z-parked.z)<3);assert.equal(after.wanted,2);
 report.wantedTravel=true;
 await page.screenshot({path:out+'/wanted-fast-travel.png'});
 // Use QA positioning to isolate a stationary pursuit in TechTown. The
 // actual scene update drives responders, disembarkation, chase and arrest.
 await page.evaluate(()=>{const s=window.ZW.state();s.money=100;s.bank.balance=123;s.wanted=3;s.heat=40;window.ZW.teleport(5200,-5200);});
 await page.waitForFunction(()=>window.ZW.pursuitReport().cars.length>0,{},{timeout:60000});
 const first=await page.evaluate(()=>window.ZW.pursuitReport());
 assert(first.cars.every(c=>Math.hypot(c.x-5200,c.z+5200)>25),'response must arrive from a distance');
 await page.screenshot({path:out+'/police-dispatch.png'});
 await page.waitForFunction(()=>window.ZW.pursuitReport().foot.length>0,{},{timeout:90000});
 assert((await page.evaluate(()=>window.ZW.pursuitReport())).foot.every(u=>u.scale===1));
 await page.screenshot({path:out+'/police-foot.png'});
 await page.waitForFunction(()=>window.ZW.state().wanted===0,{},{timeout:90000});
 assert.equal(await page.evaluate(()=>window.ZW.state().money),0,'stationary suspect should be arrested, not merely forgotten');
 assert.equal(await page.evaluate(()=>window.ZW.state().bank.balance),123);
 report.arrest=true;
 await page.reload();await page.locator('#creator-continue').click({timeout:120000});
 await page.waitForFunction(()=>window.ZW?.regionalSurface?.()?.unlocked?.length===8,{},{timeout:180000});
 report.reload=true;
 assert.deepEqual(report.errors,[]);
}finally{await writeFile(out+'/report.json',JSON.stringify(report,null,2));await browser.close();}
