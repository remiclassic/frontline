import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/tmp/mobile-tools']}));
const dir='tmp/pc-finalcheck';mkdirSync(dir,{recursive:true});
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

 await attempt('profile',()=>run(()=>__game.camp.open('companion')));await run(()=>__game.camp.close());
 await run(()=>__game.locker.open('inventory'));await hint(/^Manage$/i);await shot('inventory');
 const destroy=p.locator('#locker .lk-right button').filter({hasText:'Dismantle'}).first();
 console.log('enabled',await destroy.isEnabled(),await destroy.boundingBox());
 await attempt('salvage',()=>destroy.click({timeout:12000}));
 await run(()=>__game.locker.close());
 await run(()=>__game.ui.openModal('realm'));await click('[data-act=realm-new]');await shot('realm');
 await run(()=>__game.ui.closeModal());
 await run(()=>__game.startMatch(false,false,{...__game.recommended(),map:'ebbgate',mode:'conquest',layer:'',vehicles:true,events:true}));
 await wait(()=>__game.state==='deploy');await click('#deployBtn');await wait(()=>__game.state==='playing');
 await run(()=>{const m=__game.match;if(m.events)m.events.nextT=0});
 await shot('world-event');console.log('event',await run(()=>__game.match.events?.active?.title));
 const water=await run(()=>{const m=__game.match,s=m.player;for(let x=-250;x<=250;x+=3)for(let z=-200;z<=210;z+=3)if(m.terrain.heightAt(x,z)<-1.15){Object.assign(s.pos,{x,y:-1.2,z});return [x,z]}});
 if(!water)throw Error('No water found'); await wait(()=>__game.match.player.swimming);await shot('swim');console.log('swimming',await run(()=>__game.match.player.swimming));
}finally{await b.close()}

