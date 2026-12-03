// Real Chromium/WebGL smoke, independent of the Node-only geometry assertions.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
const output='reports/browser-polish';await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage']});
const context=await browser.newContext({viewport:{width:1280,height:800},serviceWorkers:'block'});
const page=await context.newPage();const errors=[];
page.on('pageerror',error=>errors.push(String(error)));
page.on('console',message=>{if(message.type()==='error')console.log('[browser console]',message.text().slice(0,250));});
try{
 await page.goto(process.env.ZW_TEST_URL||'http://127.0.0.1:5173/',{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForFunction(()=>window.ZW&&document.querySelector('#creator-enter')?.offsetParent!==null,{},{timeout:180000});
 await page.evaluate(()=>window.ZW.acceptance.setGraphics('low'));
 await page.locator('#creator-enter').click({timeout:60000});
 await page.waitForFunction(()=>window.ZW?.polishReport().started&&window.ZW.area()==='city'&&window.ZW.polishReport().world,{},{timeout:240000});
 await page.waitForFunction(()=>window.ZW.polishReport().gemSites.length===81,{},{timeout:60000});
 await page.waitForFunction(()=>window.ZW.polishReport().map.orientation==='heading-up',{},{timeout:60000});
 const initial=await page.evaluate(()=>window.ZW.polishReport());
 assert(initial.world.buildingAssets.placed>=1100,'world must contain real buildings, not empty parcel markers');
 assert(initial.population.traffic>=128,'traffic budget applied at low quality');
 assert(initial.population.pedestrians>=112,'pedestrian budget applied at low quality');
 assert(initial.sky.visible,'sky must be visible in city');
 await page.waitForFunction(()=>{const l=document.getElementById('loading');return !l||getComputedStyle(l).display==='none'||getComputedStyle(l).opacity==='0';},{},{timeout:90000});
 await page.screenshot({path:output+'/starter-arrival.png'});
 const gem=initial.gemSites.find(g=>!g.collected&&g.value===10);
 const before=await page.evaluate(()=>window.ZW.money());
 await page.evaluate(g=>window.ZW.teleport(g.x,g.z),gem);
 await page.waitForFunction(id=>window.ZW.polishReport().gemSites.find(g=>g.id===id)?.collected,gem.id,{timeout:45000});
 assert(await page.evaluate(()=>window.ZW.money())>=before+10,'gem collection must pay');
 await page.evaluate(()=>window.ZW.summonCar());
 const restored=await page.evaluate(()=>window.ZW.polishReport().ownedCar);
 assert.equal(restored.fuel,100);assert.equal(restored.damage,0);assert.equal(restored.smoke,false);
 await page.evaluate(()=>{window.ZW.teleport(12,-156);window.ZW.yaw(0);});
 await page.waitForTimeout(800);
 const heading1=await page.evaluate(()=>window.ZW.polishReport().map.heading);
 await page.evaluate(()=>window.ZW.yaw(Math.PI/2));
 await page.waitForFunction(old=>Math.abs(Math.atan2(Math.sin(window.ZW.polishReport().map.heading-old),Math.cos(window.ZW.polishReport().map.heading-old)))>.5,heading1,{timeout:30000});
 const heading2=await page.evaluate(()=>window.ZW.polishReport().map.heading);
 assert(Math.abs(Math.atan2(Math.sin(heading2-heading1),Math.cos(heading2-heading1)))>.5,'radar heading must change with camera');
 await page.evaluate(()=>{window.ZW.state().timeMin=720;});
 await page.waitForFunction(()=>window.ZW.polishReport().sky.daylight>.9,{},{timeout:30000});
 await page.screenshot({path:output+'/dreamdrop-day.png'});
 await page.evaluate(()=>{window.ZW.state().timeMin=0;});
 await page.waitForFunction(()=>window.ZW.polishReport().sky.daylight<.1,{},{timeout:30000});
 await page.screenshot({path:output+'/dreamdrop-night.png'});
 await page.evaluate(()=>window.ZW.press('m'));
 await page.waitForFunction(()=>window.ZW.polishReport().monster.enemies.length>=3,{},{timeout:30000});
 await page.evaluate(()=>window.ZW.press('t'));
 await page.waitForFunction(()=>window.ZW.polishReport().monster.rig==='sentinel',{},{timeout:30000});
 await page.screenshot({path:output+'/monster-form.png'});
 await page.evaluate(()=>window.ZW.press('t'));
 await page.waitForFunction(()=>window.ZW.polishReport().monster.rig==='human',{},{timeout:30000});
 await page.evaluate(()=>window.ZW.press('m'));
 await page.waitForFunction(()=>!window.ZW.polishReport().monster.active,{},{timeout:30000});
 assert.deepEqual(errors,[],'uncaught browser errors');
 console.log('[browser-polish] World entered, gem collected, owned car restored, heading changed, day/night sky verified.');
}finally{
 try{await writeFile(output+'/runtime-report.json',JSON.stringify({errors,report:await page.evaluate(()=>window.ZW?.polishReport?.()),acceptance:await page.evaluate(()=>window.ZW?.acceptance?.snapshot?.())},null,2));}catch{}
 try{await page.screenshot({path:output+'/final.png'});}catch{}
 await browser.close();
}
