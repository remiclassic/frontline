import {createRequire} from 'node:module';
import {sandboxServer} from './shop-sandbox.mjs';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const server=sandboxServer();
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port+'/dawn';
let browser;
try{
  browser=await chromium.launch({channel:'chrome',headless:true});
  const page=async()=>{
    const p=await (await browser.newContext()).newPage();
    p.setDefaultTimeout(5000);
    await p.goto(url);
    await p.getByText('Start test checkout').waitFor();
    await p.locator('summary').click();
    return p;
  };
  const a=await page(),b=await page();
  const key=await a.locator('#key').inputValue();
  assert.notEqual(await b.locator('#key').inputValue(),key);
  await a.getByText('Start test checkout').click();
  await a.getByText('Confirm test purchase').waitFor();
  await b.locator('#key').fill(key);
  await b.getByText('Restore purchases').click();
  await b.getByText('Confirm test purchase').click();
  await b.getByText('Test entitlement granted.').waitFor();
  await a.getByText('Confirm test purchase').click();
  await a.getByText('Simulate full refund').waitFor();
  assert.equal(await a.locator('li').count(),1);
  await a.getByText('Simulate full refund').click();
  await a.getByText('Test entitlement revoked.').waitFor();
  await b.reload();await b.getByText('Start test checkout').waitFor();
  assert.match(await b.locator('li').innerText(),/refunded/);
  console.log('PASS: two Chrome contexts restored a pending order, retried fulfillment and observed a refund after reload.');
}finally{await browser?.close();server.close();}
