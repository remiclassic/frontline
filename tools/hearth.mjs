// Local wardrobe and fishing smoke test. Uses the same optional Chrome harness as warcamp.mjs.
import {createRequire} from 'node:module';
import {strict as assert} from 'node:assert';
import {mkdirSync} from 'node:fs';
import {createServer} from 'vite';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const server=await createServer({server:{watch:null,hmr:false,port:5406,host:'127.0.0.1'},logLevel:'error'});
await server.listen();
const browser=await chromium.launch({channel:'chrome'});
const page=await browser.newPage({viewport:{width:1366,height:768}}),errors=[];
const gl=process.argv.includes('--webgl'),out='node_modules/.hearth-check/'+(gl?'gl/':'gpu/');
mkdirSync(out,{recursive:true});
page.setDefaultTimeout(60000);
page.on('pageerror',e=>{console.error(e);errors.push(e.message)});
page.on('console',m=>{if(m.type()==='error'||/validationerror|shader_error|context_lost|post-processing failed/i.test(m.text()))errors.push(m.text().slice(0,500))});
const click=k=>page.locator('[data-camp="'+k+'"]:visible').first().click();
const key=k=>page.keyboard.press(k);
const ready=()=>page.waitForFunction(()=>window.__game?.camp&&__game.state==='menu'&&__game.bootMs>0,null,{timeout:90000});
const snap=async n=>{
  await page.waitForTimeout(390);
  await page.screenshot({path:out+n+'.jpg',quality:88});
  console.log(n,await page.evaluate(()=>__game.gr.backend));
};
try{
  await page.goto(server.resolvedUrls.local[0]+'play.html?debug&notouch&nowarm'+(gl?'&webgl':''));
  await ready();await key('Enter');await key('q');await click('tailor');
  await snap('tailor');
  for(const [slot,item] of Object.entries({cape:'brook',scarf:'sage',gloves:'tan',boots:'red',shoulders:'copper',badge:'star',celebration:'wave'})){
    await click('fit:slot-'+slot);await click('fit:look-'+item);await click('fit:apply');
    assert.equal(await page.evaluate(k=>k==='celebration'?__game.career.celebrationFor(__game.camp.walker.actor.rig.character):__game.career.data.look[k],slot),item);
    if(['cape','badge','celebration'].includes(slot))await snap(slot);
  }
  await click('fit:look-bow');
  assert.equal(await page.locator('[data-camp="fit:apply"]').count(),0);
  await snap('preview');
  await page.setViewportSize({width:844,height:390});await snap('compact');
  await page.setViewportSize({width:390,height:844});await snap('portrait');
  await page.setViewportSize({width:1366,height:768});
  await page.reload();await ready();await key('Enter');
  assert.equal(await page.evaluate(()=>__game.career.celebrationFor(__game.camp.walker.actor.rig.character)),'wave');
  await key('j');await click('member:0');await click('recruit:0');await snap('company');
  await click('badge:0:star');
  assert.equal(await page.evaluate(()=>__game.camp.hearth.data.members[0].badge),'star');
  await click('back');await click('projects');await click('build:workshop');
  await page.reload();await ready();await key('Enter');
  assert.equal(await page.evaluate(()=>__game.camp.hearth.data.members[0].badge),'star');
  await page.evaluate(()=>__game.camp.open('training'));await click('practice:race');
  await page.locator('#wc-activity [data-camp="stop"]').waitFor();
  // Open the company roll before the old activity bar can clear.
  await page.evaluate(()=>{__game.camp.key('Escape');__game.camp.key('KeyJ')});
  await click('river');await page.locator('#wc-activity [data-camp="fish"]').waitFor();await snap('river');
  await key('e');await snap('float');await page.waitForFunction(()=>document.getElementById('wc-activity').textContent.includes('A bite'));
  await key('e');await snap('catch');
  assert.equal(await page.evaluate(()=>__game.camp.hearth.data.catches),1);
  await click('stop');await key('j');
  assert.equal(await page.evaluate(()=>__game.camp.hearth.data.crowns),2);
  assert.deepEqual(errors,[]);console.log('PASS',out);
}catch(e){
  console.error(e,errors);await snap('failure').catch(()=>{});process.exitCode=1;
}finally{
  await browser.close();await server.close();
}
