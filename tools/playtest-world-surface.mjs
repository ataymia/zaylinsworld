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
 await page.waitForFunction(()=>window.ZW?.regionalSurface?.()?.beacons===9,{},{timeout:180000});
 await page.waitForFunction(()=>window.ZW?.ppos?.(),{},{timeout:60000});
 const pos=await page.evaluate(()=>window.ZW.ppos());assert(Math.hypot(pos.x-250,pos.z+1350)<5,'off-road saved arrival preserved');
 await page.screenshot({path:out+'/countryside.png'});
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
 await page.reload();await page.locator('#creator-continue').click({timeout:120000});
 await page.waitForFunction(()=>window.ZW?.regionalSurface?.()?.unlocked?.length===9,{},{timeout:180000});
 report.reload=true;
 assert.deepEqual(report.errors,[]);
}finally{await writeFile(out+'/report.json',JSON.stringify(report,null,2));await browser.close();}
