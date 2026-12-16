// Run after npm install and npx playwright install chromium.
// Start Vite separately: npm run dev -- --host 127.0.0.1
// Captures ACTUAL game screenshots, never external references.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {HERO_SITES} from '../src/config/casinoStripPlan.js';
import {RETRO_GAMES} from '../src/runtime/RetroArcade.js';
const out='reports/casino-browser';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-webgl','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:900}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const base=process.env.CASINO_TEST_URL||'http://127.0.0.1:5173';
try{
 await page.goto(base+'/casino-strip.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__casinoStrip?.report,null,{timeout:120000});
 await page.screenshot({path:out+'/01-arrival-night.png'});
 const visit=async id=>{await page.keyboard.press('Escape');assert(await page.evaluate(id=>window.__casinoStrip.testVisit(id),id));await page.keyboard.press('e');await page.locator('#panel').waitFor({state:'visible'});};
 const snap=async name=>page.screenshot({path:out+'/'+name+'.png'});
 const openGame=async(site,label,id)=>{await visit(site);await page.getByRole('button',{name:'Play '+label,exact:true}).click();if(site==='ticket-town')await page.getByRole('button',{name:'Free practice (no rewards)',exact:true}).click();await page.locator('.casino-art-board svg').waitFor();assert.equal(await page.locator('.casino-art-board svg').getAttribute('aria-label'),id+' game board');await snap(id);await page.keyboard.press('Escape');};
 // Real ATM interaction and balance conservation (no extra wallet).
 const bankBefore=await page.evaluate(()=>({wallet:window.__casinoStrip.money,bank:window.__casinoStrip.bank}));
 assert(await page.evaluate(()=>window.__casinoStrip.testATM('luckyline')));
 await page.keyboard.press('e');await page.getByRole('heading',{name:'DreamBank ATM'}).waitFor();
 await page.getByRole('button',{name:'Deposit all',exact:true}).click();
 assert.equal(await page.evaluate(()=>window.__casinoStrip.money),0);
 assert.equal(await page.evaluate(()=>window.__casinoStrip.bank),bankBefore.wallet+bankBefore.bank);
 await snap('dreambank-deposited');
 await page.locator('#panel input[type=number]').fill(String(bankBefore.wallet));
 await page.getByRole('button',{name:'Withdraw amount',exact:true}).click();
 assert.equal(await page.evaluate(()=>window.__casinoStrip.money),bankBefore.wallet);
 assert.equal(await page.evaluate(()=>window.__casinoStrip.bank),bankBefore.bank);
 await page.keyboard.press('Escape');
 await openGame('ticket-town','Claw Crane','claw');
 await openGame('ticket-town','Neon Lane Racer','lanes');
 await openGame('grand-aurora','Bellhop Delivery','dispatch');
 await openGame('operations','Neon Circuit Repair','circuits');
 // Actual retro screens, with separate practice and paid wallet paths.
 for(const g of RETRO_GAMES){
  await visit('ticket-town');await page.getByRole('button',{name:'Retro Arcade · 24 cabinets'}).click();
  await page.getByRole('button',{name:g.name+' · '+g.type,exact:true}).click();
  const balance=await page.evaluate(()=>window.__casinoStrip.money);
  await page.getByRole('button',{name:'Free practice (no rewards)',exact:true}).click();
  await page.locator('.retro-cabinet canvas').waitFor();await snap('retro-'+g.id);
  await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>window.__casinoStrip.money),balance);
 }
 await visit('ticket-town');await page.getByRole('button',{name:'Retro Arcade · 24 cabinets'}).click();
 await page.getByRole('button',{name:'Zay-Man · maze',exact:true}).click();
 const beforeCoin=await page.evaluate(()=>window.__casinoStrip.money);
 await page.getByRole('button',{name:'Insert 1 DB and play',exact:true}).click();
 await page.locator('.retro-cabinet canvas').waitFor();assert.equal(await page.evaluate(()=>window.__casinoStrip.money),beforeCoin-1);
 await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>window.__casinoStrip.money),beforeCoin-1);
 for(const name of ['Star Reels','Rocket Dice','Rainbow Wheel','Fish Match','Constellation Reels']){
  await visit('grand-chance');await page.getByRole('button',{name:'Family chance games'}).click();
  await page.getByRole('button',{name,exact:true}).click();const cash=await page.evaluate(()=>window.__casinoStrip.money);
  await page.locator('#panel input[type=number]').fill('20');if(name==='Star Reels'||name==='Constellation Reels'){assert(await page.locator('.chance-paytable').textContent().then(t=>t.includes('Three matching: '+(name==='Star Reels'?120:24)+' DB')));}await page.getByRole('button',{name:'Free practice round',exact:true}).click();assert.equal(await page.evaluate(()=>window.__casinoStrip.money),cash);await snap('chance-'+name.toLowerCase().replaceAll(' ','-'));
 }
 await visit('parking');await page.getByRole('button',{name:'Shop Strip vehicles'}).click();
 for(const name of ['Aurora Executive','Velvet GT','Neon Apex']){
  await page.getByRole('button',{name,exact:true}).click();
  await page.locator('.strip-car-preview canvas').waitFor();await snap('car-'+name.toLowerCase().replaceAll(' ','-'));
  await page.getByRole('button',{name:'Rotate actual model'}).click();await snap('car-'+name.toLowerCase().replaceAll(' ','-')+'-rotated');
 }
 await page.keyboard.press('Escape');await page.evaluate(()=>window.__casinoStrip.testVisit('ticket-town'));
 await page.keyboard.press('m');await page.waitForFunction(()=>window.__casinoStrip.monster.active&&window.__casinoStrip.monster.count>0);await snap('monster-encounter');
 await page.keyboard.press('t');await page.waitForFunction(()=>window.__casinoStrip.monster.transformed);await snap('monster-form');
 await page.keyboard.press('t');await page.waitForFunction(()=>!window.__casinoStrip.monster.transformed);
 await page.keyboard.press('m');await page.waitForFunction(()=>!window.__casinoStrip.monster.active&&window.__casinoStrip.monster.count===0);
 await page.keyboard.press('i');await page.getByRole('heading',{name:'Inventory',exact:true}).waitFor();await page.keyboard.press('Escape');
 await page.keyboard.press('c');await page.getByRole('heading',{name:'Wardrobe',exact:true}).waitFor();await page.keyboard.press('Escape');
 await visit('boutique');await page.getByRole('button',{name:'Shop exclusive fashion and shoes'}).click();
 for(const [name,price] of [['Aurora Gold Dinner Jacket',240],['Velvet Night Dinner Jacket',220],['Velvet Night Slacks',125],['Aurora Gold Oxfords',170],['Neon Strip Platforms',150],['Neon Strip Bomber',180]]){
  await page.getByRole('button',{name:name+' · '+price+' DB',exact:true}).click();
  await page.locator('.strip-fitting-room canvas').waitFor({timeout:60000});
  await page.getByRole('button',{name:'Buy and equip · '+price+' DB',exact:true}).waitFor();
  await snap('fashion-'+name.toLowerCase().replaceAll(' ','-'));
  await page.getByRole('button',{name:'Rotate outfit'}).click();await snap('fashion-'+name.toLowerCase().replaceAll(' ','-')+'-side');
  if(/Oxfords|Platforms/.test(name)){await page.getByRole('button',{name:'Shoe close-up'}).click();await snap('fashion-'+name.toLowerCase().replaceAll(' ','-')+'-shoe');}
 }
 await page.keyboard.press('Escape');await page.getByRole('button',{name:'Day view'}).click();await snap('02-arrival-day');
 const performanceReports=[];
 for(const site of HERO_SITES){
  await visit(site.id);await snap('exterior-'+site.id);
  await page.getByRole('button',{name:'Enter '+site.name,exact:true}).click();
  await page.waitForFunction(id=>window.__casinoStrip.interior===id,site.id);
  await snap('interior-'+site.id);
  assert(await page.evaluate(id=>window.__casinoStrip.testInterior(id),site.id),'Interior spawn/service clearance '+site.id);
  performanceReports.push({site:site.id,...await page.evaluate(()=>window.__casinoStrip.performance)});
  await page.keyboard.press('e');await page.waitForFunction(()=>!window.__casinoStrip.interior);
 }
 await writeFile(out+'/performance.json',JSON.stringify({device:'CI Chromium software WebGL; not representative physical hardware',reports:performanceReports},null,2));
 await page.setViewportSize({width:390,height:844});await visit('ticket-town');await page.getByRole('button',{name:'Play Claw Crane'}).click();await page.getByRole('button',{name:'Free practice (no rewards)',exact:true}).click();await page.locator('.casino-art-board svg').waitFor();await snap('mobile-claw');
 assert.deepEqual(errors,[]);console.log('Casino browser screenshot pass',out);
}finally{await browser.close();}
