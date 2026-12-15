// Run after npm install and npx playwright install chromium.
// Start Vite separately: npm run dev -- --host 127.0.0.1
// Captures ACTUAL game screenshots, never external references.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const out='reports/casino-browser';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-webgl','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:900}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const base=process.env.CASINO_TEST_URL||'http://127.0.0.1:5173';
try{
 await page.goto(base+'/casino-strip.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__casinoStrip?.report,{timeout:120000});
 await page.screenshot({path:out+'/01-arrival-night.png'});
 const visit=async id=>{await page.keyboard.press('Escape');assert(await page.evaluate(id=>window.__casinoStrip.testVisit(id),id));await page.keyboard.press('e');await page.locator('#panel').waitFor({state:'visible'});};
 const snap=async name=>page.screenshot({path:out+'/'+name+'.png'});
 const openGame=async(site,label,id)=>{await visit(site);await page.getByRole('button',{name:'Play '+label,exact:true}).click();await page.locator('.casino-art-board svg').waitFor();assert.equal(await page.locator('.casino-art-board svg').getAttribute('aria-label'),id+' game board');await snap(id);await page.keyboard.press('Escape');};
 await openGame('ticket-town','Claw Crane','claw');
 await openGame('ticket-town','Neon Lane Racer','lanes');
 await openGame('grand-aurora','Bellhop Delivery','dispatch');
 await openGame('operations','Neon Circuit Repair','circuits');
 await visit('parking');await page.getByRole('button',{name:'Shop Strip vehicles'}).click();
 for(const name of ['Aurora Executive','Velvet GT','Neon Apex']){
  await page.getByRole('button',{name,exact:true}).click();
  await page.locator('.strip-car-preview canvas').waitFor();await snap('car-'+name.toLowerCase().replaceAll(' ','-'));
  await page.getByRole('button',{name:'Rotate actual model'}).click();await snap('car-'+name.toLowerCase().replaceAll(' ','-')+'-rotated');
 }
 await visit('boutique');await page.getByRole('button',{name:'Shop exclusive fashion and shoes'}).click();
 for(const [name,price] of [['Aurora Gold Dinner Jacket',240],['Velvet Night Dinner Jacket',220],['Velvet Night Slacks',125],['Aurora Gold Oxfords',170],['Neon Strip Platforms',150],['Neon Strip Bomber',180]]){
  await page.getByRole('button',{name:name+' · '+price+' DB',exact:true}).click();
  await page.locator('.strip-fitting-room canvas').waitFor({timeout:60000});
  await page.getByRole('button',{name:'Buy and equip · '+price+' DB',exact:true}).waitFor();
  await snap('fashion-'+name.toLowerCase().replaceAll(' ','-'));
 }
 await page.keyboard.press('Escape');await page.getByRole('button',{name:'Day view'}).click();await snap('02-arrival-day');
 await page.setViewportSize({width:390,height:844});await visit('ticket-town');await page.getByRole('button',{name:'Play Claw Crane'}).click();await page.locator('.casino-art-board svg').waitFor();await snap('mobile-claw');
 assert.deepEqual(errors,[]);console.log('Casino browser screenshot pass',out);
}finally{await browser.close();}
