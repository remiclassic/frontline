// Isolated browser profile. Uses accelerated outcomes for persistence checks.
import {createRequire} from 'node:module';
import {strict as assert} from 'node:assert';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const base='http://localhost:5173/';
const browser=await chromium.launch({channel:'chrome'});
try{
 const page=await browser.newPage({hasTouch:true,viewport:{width:824,height:420}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(20000);
 await page.goto(base+'play.html?nowarm&webgl&touch');
 const act=async a=>page.locator('[data-act="'+a+'"]:visible').first().tap();

 await page.evaluate(()=>localStorage.setItem('frontline.realm.1.0','bad'));
 await act('ops');await act('realm');await act('realm-archive');await act('realm-archive');
 assert.ok(await page.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('frontline.recovery.')&&JSON.parse(localStorage[k]).raw==='bad')));
 await act('realm-new');
 for(const i of [1,2,1,7,8]){
  await page.locator('[data-act="realm-target"][data-v="'+i+'"]').tap();
  if(i===7)await page.screenshot({path:'docs/phase9b/kingdom.png'});
  await act('realm-go');await page.locator('#deployBtn').tap();await page.waitForSelector('#hud.show');await page.waitForTimeout(1100);
  if(i===2)await page.screenshot({path:'docs/phase9b/frostwatch.png'});
  await page.evaluate(()=>{const m=window.__game.match;m.tickets[1-m.player.team]=0;if(m.battle.mode==='siege')m.objectives.forEach(o=>{o.owner=0;o.control=-1});});
  if(i===1&&await page.evaluate(()=>window.__game.expedition.realm.turn===1)){
  await act('highlights');await page.locator('#modalBox select').selectOption('2');await page.waitForTimeout(350);await page.screenshot({path:'docs/phase9b/highlights.png'});await page.locator('#modalBox [data-act=close]').tap();}
  await act('realm-return');console.log((await page.locator('#modalBox').innerText()).slice(0,90));
  if(i===2||i===8){await page.reload();await act('ops');await act('realm');console.log('resumed', (await page.locator('#modalBox').innerText()).slice(-165));}
 }
 assert.match(await page.locator('#modalBox').innerText(),/Victory/);
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
