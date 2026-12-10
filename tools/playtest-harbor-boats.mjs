import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const out='artifacts/harbor-boats';await mkdir(out,{recursive:true});
for(let n=0;n<60;n++){try{if((await fetch('http://127.0.0.1:5173/')).ok)break;}catch{}await new Promise(r=>setTimeout(r,1000));}
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-webgl','--enable-unsafe-swiftshader']});
const report=[];
try{
 const page=await browser.newPage({viewport:{width:1280,height:800}});
 page.on('pageerror',e=>console.error('[browser]',e.message));
 await page.goto('http://127.0.0.1:5173/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!!window.ZW?.harborBoatStatus,{},{timeout:120000});
 await page.evaluate(async()=>{const {defaultState,saveState}=await import('/src/state.js');const s=defaultState();s.money=5000;s.pos={x:690,z:-2818};s.world.townId='fishing-harbor';s.world.largeWorldEnabled=true;saveState(s);});
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#creator-continue').click({timeout:120000});
 await page.waitForFunction(()=>window.ZW?.mode()==='play'&&window.ZW.harborBoatStatus().visualPosition,{},{timeout:180000});
 await page.waitForFunction(()=>getComputedStyle(document.getElementById('loading')).display==='none',{},{timeout:180000});
 const berths=await page.evaluate(()=>window.ZW.harborBoatStatus().berths);
 assert.equal(berths.length,10);
 for(const berth of berths){
  await page.evaluate(({x,z})=>window.ZW.teleport(x,z),berth.exit);
  await page.waitForFunction(name=>window.ZW.prompt()?.includes(name),berth.name,{timeout:20000});
  await page.keyboard.press('f');
  await page.waitForFunction(id=>window.ZW.harborBoatStatus().inBoat&&window.ZW.harborBoatStatus().boat.boatId===id,berth.id,{timeout:20000});
  const first=await page.evaluate(()=>window.ZW.harborBoatStatus());
  assert(first.visible&&!first.playerVisible);
  await page.keyboard.down('w');
  await page.waitForFunction(({x,z})=>{const b=window.ZW.harborBoatStatus().boat;return Math.hypot(b.x-x,b.z-z)>2;},first.boat,{timeout:30000});
  await page.keyboard.up('w');
  const moving=await page.evaluate(()=>window.ZW.harborBoatStatus());
  assert(Math.hypot(moving.visualPosition[0]-moving.boat.x,moving.visualPosition[2]-moving.boat.z)<.1);
  await page.keyboard.press('r');
  await page.waitForFunction(()=>window.ZW.harborBoatStatus().boat.speed===0,{},{timeout:20000});
  await page.keyboard.press('f');
  await page.waitForFunction(()=>!window.ZW.harborBoatStatus().inBoat&&window.ZW.harborBoatStatus().playerVisible,{},{timeout:20000});
  report.push({id:berth.id,prompt:true,board:true,keyboardThrottle:true,visualMatches:true,dock:true});
  console.log(JSON.stringify(report.at(-1)));
 }
 await page.screenshot({path:out+'/last-berth.png'});
 assert.equal(report.length,10);
}finally{await writeFile(out+'/report.json',JSON.stringify(report,null,2));await browser.close();}
