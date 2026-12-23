import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/tmp/mobile-tools']}));
const dir='tmp/'+(process.argv[2]||'pc-after');mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome'});
try{
 const p=await browser.newPage({viewport:{width:1600,height:900}});
 p.on('pageerror',e=>console.error(e.message));p.setDefaultTimeout(100000);
 await p.addInitScript(()=>localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'low',renderScale:.55,dynRes:false})));await p.goto('http://127.0.0.1:5394/play.html?camp&notouch&nowarm&webgl',{waitUntil:'commit'});
 await p.waitForFunction(()=>window.__game?.camp&&__game.bootMs);
 const run=fn=>p.evaluate(fn);
 const shot=async name=>{await p.waitForTimeout(350);await p.screenshot({path:dir+'/'+name+'.jpg',quality:89});console.log(name)};
 await run(()=>__game.camp.walker.skip());await p.waitForFunction(()=>__game.camp.browsing);await shot('table');

 console.log(await run(()=>__game.gr.backend));
 const input=p.locator('.pc-index input');
 await input.fill('no game with this name');await shot('empty');
 await p.keyboard.press('Escape');await input.fill('Custom Battle');
 await p.locator('.pc-go').click();await shot('custom');
 await run(()=>{__game.ui.closeModal();__game.camp.close()});
 for(const [type,keys] of Object.entries({
 camp:'barracks hearth shop stitches tailor celebrations lodge market motor mechs board hall infirmary workshop fire social gate archive map emotes rangebook training march',
 locker:'build stash skills forge vendor garage records inventory',
 ui:'journal training ops scen browse keys stats about battle realm story frontier iron zombies frostfall lists settings'
 })){
 for(const key of keys.split(' ')){
 try{
 await p.evaluate(([type,key])=>{if(type==='ui')__game.ui.openModal(key);else __game[type].open(key)},[type,key]);
 await shot(type+'-'+key);
 }catch(e){console.log('FAIL',key,e.message)}
 await p.evaluate(type=>type==='ui'?__game.ui.closeModal():__game[type].close(),type);
 }}
 await run(()=>__game.ui.openModal('settings'));
 await p.locator('#modalBox nav button').filter({hasText:'Accessibility'}).click({timeout:5000});
 await p.locator('[data-pc-hud]').click({timeout:4000});
 await p.locator('[data-preset=Competitive]').click();
 await p.locator('#pc-hud-editor input[name=scale]').fill('150');
 await p.locator('#pc-hud-editor input[name=x]').fill('5');
 await shot('editor');
 await p.locator('[data-save]').click();
 await p.waitForTimeout(350);
 await p.locator('[data-pc-hud]').click({timeout:4000});await p.locator('[data-reset]').click();
 await p.keyboard.press('Escape');await p.waitForTimeout(350);
 console.log('saved + cancel',await run(()=>[__game.ui.desktop.prefs,!!document.querySelector('#pc-hud-editor'),__game.ui.desktop.prefs.scale===150&&__game.ui.desktop.prefs.offset[0][0]===5]));
}finally{await browser.close()}
