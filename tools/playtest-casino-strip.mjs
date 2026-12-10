import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const out='artifacts/casino-strip';await mkdir(out,{recursive:true});
for(let i=0;i<60;i++){try{if((await fetch('http://127.0.0.1:5173/casino-strip.html')).ok)break;}catch{}await new Promise(r=>setTimeout(r,1000));}
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-webgl','--enable-unsafe-swiftshader']});
const report={};
try{
 const page=await browser.newPage({viewport:{width:1280,height:800}});
 page.on('pageerror',e=>console.error('[browser]',e.message));
 await page.goto('http://127.0.0.1:5173/casino-strip.html');
 await page.evaluate(async()=>{const {defaultState,saveState}=await import('/src/state.js');const s=defaultState();s.money=1000;s.pos={x:0,z:-1550};s.world.townId='fishing-harbor';s.world.largeWorldEnabled=true;saveState(s);});
 await page.reload();
 await page.waitForFunction(()=>window.__casinoStrip?.report,{},{timeout:180000});
 report.assets=await page.evaluate(()=>window.__casinoStrip.report);assert.equal(report.assets.failed.length,0);assert(report.assets.placed>0);assert(report.assets.npcs>=60);assert(await page.evaluate(()=>window.__casinoStrip.shared));
 await page.screenshot({path:out+'/gateway.png'});
 await page.keyboard.press('f');await page.waitForFunction(()=>window.__casinoStrip.driving);
 const before=await page.evaluate(()=>window.__casinoStrip.position);
 await page.keyboard.down('w');await page.waitForFunction(z=>window.__casinoStrip.position.z<z-12,before.z,{timeout:30000});await page.keyboard.up('w');await page.keyboard.press('f');await page.waitForFunction(()=>!window.__casinoStrip.driving);report.drive=true;
 await page.evaluate(()=>window.__casinoStrip.testVisit('academy'));await page.keyboard.press('e');await page.getByRole('button',{name:'Start Odds Match'}).click();
 for(const a of ['1 in 2','1 in 4','50%','Roll 1–6'])await page.getByRole('button',{name:a,exact:true}).click();
 assert.equal(await page.evaluate(()=>window.__casinoStrip.money),1035);assert.equal(await page.evaluate(()=>window.__casinoStrip.progress.tickets),4);
 report.activity=true;await page.getByRole('button',{name:'Close',exact:true}).click();
 await page.evaluate(()=>window.__casinoStrip.testVisit('grand-aurora'));await page.screenshot({path:out+'/hotel-row.png'});
 await page.evaluate(()=>window.__casinoStrip.testVisit('ticket-town'));await page.screenshot({path:out+'/arcade.png'});
 const saved=await page.evaluate(async()=>{const {loadState}=await import('/src/state.js');return loadState();});assert.equal(saved.money,1035);assert.equal(saved.casinoStrip.tickets,4);report.sharedSave=true;
 await page.getByRole('button',{name:'Harbor shuttle'}).click();await page.getByRole('button',{name:'Travel',exact:true}).click();await page.waitForURL('**/index.html');report.return=true;
 console.log(JSON.stringify(report));
}finally{await writeFile(out+'/report.json',JSON.stringify(report,null,2));await browser.close();}
