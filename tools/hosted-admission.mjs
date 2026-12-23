import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const endpoint=process.env.VITE_FLEET_ALLOCATOR;
assert.match(endpoint,/^https:\/\/[a-z0-9]{10}\.execute-api\.us-east-1\.amazonaws\.com\/qa\/allocate$/);
const browser=await chromium.launch({channel:'chrome'});
try{
 await Promise.all([0,1].map(async()=>{
   const page=await browser.newPage();
   await page.goto('https://frontlineascendant.com/play.html',{waitUntil:'domcontentloaded'});
   const status=await page.evaluate(async url=>(await fetch(url,{
     method:'POST',headers:{'content-type':'application/json'},body:'{}',redirect:'error'
   })).status,endpoint);
   assert.equal(status,401,'The allocator must reject anonymous requests before waking the fleet');
 }));
 console.log('Two anonymous browser requests rejected by the allocator');
}finally{await browser.close()}
