import {chromium} from 'playwright';
import {writeFile,mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const out='artifacts/character-art';
await mkdir(out,{recursive:true});
for(let n=0;n<60;n++){try{if((await fetch('http://127.0.0.1:5173/art-review.html')).ok)break;}catch{}await new Promise(r=>setTimeout(r,1000));}
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-webgl','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1100,height:850},deviceScaleFactor:1});
 page.on('pageerror',e=>console.error(e));
 await page.goto('http://127.0.0.1:5173/art-review.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ZW_ART_REVIEW!==undefined,{},{timeout:120000});
 const result=await page.evaluate(()=>window.ZW_ART_REVIEW);
 await writeFile(out+'/fit-evidence.json',JSON.stringify(result,null,2));
 await page.screenshot({path:out+'/lineup-comparison.png',fullPage:true});
 assert(result.ready,result.error||'Art render failed');
 assert.equal(result.views,10);
 assert.equal(result.evidence.reference,'ZW_Hair_CloseCrop');
 assert(result.evidence.trimmedTriangles>0);
 for(let n=0;n<3;n++)assert(result.evidence.candidateBounds[n]<=result.evidence.referenceBounds[n]+.00001);
 console.log(JSON.stringify(result));
 console.log('Rendered ten reference/candidate views. Visual sign-off remains a separate requirement.');
}finally{await browser.close();}
