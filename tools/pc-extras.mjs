import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/tmp/mobile-tools']}));
const dir='tmp/pc-extras';mkdirSync(dir,{recursive:true});
const b=await chromium.launch({channel:'chrome'});
const p=await b.newPage({viewport:{width:1440,height:900}});
const run=fn=>p.evaluate(fn),wait=fn=>p.waitForFunction(fn,null,{timeout:180000});
const errors=[],report={};
p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
p.setDefaultTimeout(15000);
const shot=async name=>{
 await p.waitForTimeout(420);
 await p.screenshot({path:dir+'/'+name+'.jpg',quality:86,timeout:60000});
 report[name]=await run(()=>({state:window.__game?.state,words:document.body.innerText.slice(0,1600),clips:[...document.querySelectorAll('button')].filter(e=>e.offsetWidth&&e.scrollWidth>e.clientWidth+5&&e.checkVisibility({visibilityProperty:true})).map(e=>e.innerText.slice(0,36))}));
 writeFileSync(dir+'/evidence.json',JSON.stringify({report,errors},null,2));console.log(name,report[name].clips);
};
const attempt=async(name,fn)=>{try{await fn();await shot(name)}catch(e){console.log('FAIL',name,e.message.slice(0,180))}};
const click=s=>p.locator(s).first().click();
const hint=s=>p.getByRole('button',{name:s}).first().click();
const open=async(mode='camp')=>{
 await p.goto((process.argv[2]||'http://127.0.0.1:5396')+'/play.html?'+mode+'&notouch&gpu&nowarm',{waitUntil:'commit',timeout:50000});
 await shot('loading-'+mode);await wait(()=>window.__game?.bootMs);
};
try{
 await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.abort());
 await p.addInitScript(()=>localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'low',renderScale:.55,dynRes:false})));

 await open();await run(()=>__game.camp.walker.skip());await wait(()=>__game.camp.browsing);await p.keyboard.press('Escape');
 await run(()=>__game.locker.open('inventory'));
 await hint(/^Manage$/i);
 await attempt('salvage',()=>p.locator('#locker .lk-right button:enabled').filter({hasText:'Dismantle'}).first().click({timeout:15000}));
 await run(()=>{__game.locker.close();__game.locker.open('inventory',undefined,false,{filter:'weapon',section:'modify'})});
 await shot('attachments');
 await run(()=>{__game.locker.close();__game.ui.openModal('realm')});
 await click('[data-act=realm-new]');
 await shot('campaign');
 console.log(await run(()=>[...document.querySelectorAll('.atlas button')].map(t=>[t.textContent,t.clientWidth,t.scrollWidth,getComputedStyle(t).whiteSpace,t.innerHTML.slice(0,90)])));
 await attempt('trade',()=>hint(/Settlements/i));
 await run(()=>{__game.ui.closeModal();__game.ui.mechBattles.open(__game)});
 await shot('mech-setup');await click('[data-arena-start]');await wait(()=>__game.state==='playing');await shot('mech');
 await run(()=>__game.quit());await wait(()=>__game.state==='menu'&&__game.camp);
 await run(()=>{__game.camp.walker.skip();__game.camp.close();__game.ui.openModal('frontier')});await click('.wfGo');await wait(()=>__game.state==='playing');
 await run(()=>__game.match.frontier.changePhase(4));await shot('extraction');
 await run(()=>__game.quit());await wait(()=>__game.state==='menu'&&__game.camp);
 await run(()=>{__game.camp.walker.skip();__game.camp.close();__game.startTraining('outposts')});await wait(()=>__game.state==='playing');
 await run(()=>{__game.pause();__game.openPhoto()});await shot('photo');console.log('sliders',await run(()=>[...document.querySelectorAll('#photoMode input')].map(i=>i.offsetHeight)));
}finally{await b.close()}
