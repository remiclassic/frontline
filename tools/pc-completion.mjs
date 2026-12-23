import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/tmp/mobile-tools']}));
const dir='tmp/pc-completion';mkdirSync(dir,{recursive:true});
const b=await chromium.launch({channel:'chrome'});
const p=await b.newPage({viewport:{width:1440,height:900}});
const run=fn=>p.evaluate(fn),wait=fn=>p.waitForFunction(fn,null,{timeout:180000});
const errors=[],report={};
p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
p.setDefaultTimeout(4500);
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
 await p.goto((process.argv[2]||'http://127.0.0.1:5395')+'/play.html?'+mode+'&notouch&gpu&nowarm',{waitUntil:'commit',timeout:50000});
 await shot('loading-'+mode);await wait(()=>window.__game?.bootMs);
};
try{
 await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.abort());
 await p.addInitScript(()=>localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'low',renderScale:.55,dynRes:false})));
 if(!process.argv.includes('battle')){
 await open();await run(()=>__game.camp.walker.skip());await wait(()=>__game.camp.browsing);
 await p.keyboard.press('Escape');
 for(const page of ['homes','stores','life','board','hearth','market','workshop','social']){
 await attempt(page,()=>p.evaluate(page=>__game.camp.open(page),page));
 if(page==='homes')await attempt('furniture',()=>click('[data-camp^="home:preview:"]'));
 await run(()=>__game.camp.close());
 }
 await attempt('dialogue',()=>run(()=>__game.camp.talk(__game.camp.residents.people[0])));await run(()=>__game.camp.close());
 await attempt('decorating',()=>run(()=>{const c=__game.camp;c.open(c.residence.act('edit','201'))}));await run(()=>__game.camp.close());
 await attempt('resource',()=>run(()=>__game.fieldwork.harvest('wood')));await p.waitForTimeout(3500);
 await attempt('fieldwork',()=>p.keyboard.press('F6'));await p.keyboard.press('F6');
 await attempt('tracking',()=>run(()=>__game.camp.act('track:armory')));
 await run(()=>__game.camp.close());
 await run(()=>__game.ui.openModal('settings'));
 const tabs=await p.locator('#modalBox nav button').allTextContents();
 for(const t of tabs)await attempt('settings-'+t,()=>p.locator('#modalBox nav button').filter({hasText:t}).first().click());
 await run(()=>__game.ui.closeModal());
 await run(()=>__game.ui.openModal('realm'));
 await attempt('difficulty',async()=>{});
 await attempt('territories',()=>click('[data-act=realm-new]'));
 await run(()=>__game.ui.closeModal());
 await run(()=>__game.locker.open('inventory'));
 await attempt('modify',()=>hint(/^Modify$/i));
 await attempt('manage',()=>hint(/^Manage$/i));
 await attempt('salvage',()=>p.locator('#locker .lk-right button:enabled').filter({hasText:'Dismantle'}).first().click({timeout:15000}));
 await run(()=>__game.locker.close());
 await attempt('arena',()=>run(()=>__game.camp.open('arena')));
 await attempt('sword',()=>run(()=>__game.camp.arena.start(false)));
 await open('classic');await shot('menu');
 }
 await run(()=>{__game.camp?.walker.skip();__game.camp?.close();__game.startMatch(false,false,{...__game.recommended(),map:'kingsfall',layer:'',mode:'siege',vehicles:true})});
 await wait(()=>__game.state==='deploy'||__game.state==='playing');await shot('siege-deploy');
 if(await run(()=>__game.state==='deploy')){
 await attempt('spectating',()=>run(()=>__game.setSpectate(true)));
 await run(()=>__game.setSpectate(false));await click('#deployBtn');
 }
 await wait(()=>__game.state==='playing');await shot('siege');
 await attempt('event',()=>run(()=>{const m=__game.match;if(m.events)m.events.nextT=-1}));
 await p.keyboard.down('q');await shot('orders');console.log('hint visible',await run(()=>document.querySelector('#hint').checkVisibility({visibilityProperty:true,opacityProperty:true})));await p.keyboard.up('q');
 await attempt('ping',()=>p.mouse.click(720,450,{button:'middle'}));
 
 await attempt('healing',()=>run(()=>{const s=__game.match.player;s.hp=27;s.bleed=true;__game.pc.treatProg=.45}));
 await attempt('revive',()=>run(()=>{const m=__game.match,s=m.squad.find(s=>s!==m.player);s.state='down';s.downT=25;s.pos.copy(m.player.pos);s.pos.z-=1}));
 await attempt('notification',()=>run(()=>__game.ui.note('Squad regrouped')));
 await run(()=>{__game.pause();__game.ui.setPause(false);__game.ui.hud(false)});
 for(const win of [true,false])await attempt(win?'victory':'defeat',()=>p.evaluate(win=>{const g=__game,m=g.match;m.winner=win?m.player.team:1-m.player.team;g.ui.showResults(m,{rank:{name:'Captain',progress:.5},xp:340,laurels:12,medals:[],achievements:[],dailyDone:[]})},win));
 await attempt('replay',()=>run(()=>{__game.state='results';__game.ui.openModal('highlights')}));
}finally{await b.close()}

