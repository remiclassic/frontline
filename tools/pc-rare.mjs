import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/tmp/mobile-tools']}));
const dir='tmp/'+(process.argv[2]||'pc-after');mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome'});
try{
 const p=await browser.newPage({viewport:{width:1366,height:768}});
 p.on('pageerror',e=>console.error(e.message));p.setDefaultTimeout(180000);
 await p.addInitScript(()=>localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'low',renderScale:.55,dynRes:false})));await p.goto('http://127.0.0.1:5394/play.html?camp&notouch&nowarm&gpu',{waitUntil:'commit'});
 await p.waitForFunction(()=>window.__game?.camp&&__game.bootMs);
 const run=fn=>p.evaluate(fn);
 const shot=async name=>{await p.waitForTimeout(350);await p.screenshot({path:dir+'/'+name+'.jpg',quality:89});console.log(name)};
 await run(()=>__game.camp.walker.skip());await p.waitForFunction(()=>__game.camp.browsing);await shot('table');
 await p.keyboard.press('Escape');await shot('camp');await run(()=>__game.locker.open('inventory'));await run(()=>{const e=document.querySelector('#locker .lk-tile');for(let i=0;i<100;i++)e.parentElement.append(e.cloneNode(true));e.parentElement.lastElementChild.scrollIntoView()});await shot('inventory-stress');
 const clipped=await run(()=>[...document.querySelectorAll('#locker .lk-tile')].filter(b=>b.scrollHeight>b.clientHeight+2).length);
 console.log('clipped rows',clipped);if(clipped)throw Error('clipped inventory');await run(()=>__game.locker.close());
 await run(()=>__game.startMatch(false,false,{...__game.recommended(),map:'valley',mode:'conquest',layer:'',vehicles:true}));
 await p.waitForFunction(()=>__game.state==='deploy');await p.locator('#deployBtn').click();await p.waitForFunction(()=>__game.state==='playing');
 await shot('third');

 await p.keyboard.press('2');await shot('switch');
 await p.keyboard.down('Tab');await shot('scoreboard');await p.keyboard.up('Tab');
 await run(()=>{const m=__game.match;for(const s of m.squad)s.name='AlexandertheUnforgotten';m.player.slot.ammo=0});
 await shot('empty-ammo');
 for(const type of ['heli','boat','tank']){
   const seat=await p.evaluate(type=>{
     const m=__game.match,s=m.player;
     const v=new m.vehicles[0].constructor(m.nextId++,{team:s.team,type,x:s.pos.x,z:s.pos.z,yaw:0});
     m.vehicles.push(v);return m.enterVehicle(s,v)&&s.seat;
   },type);console.log(type,seat);
   if(seat!==0)throw Error(type);
   await shot(type);
   await run(()=>{const m=__game.match;if(m.player.vehicle)m.exitVehicle(m.player)});
 }
 await run(()=>{const m=__game.match,s=m.player;s.state='down';s.downT=22});
 await shot('downed');
 await run(()=>{const m=__game.match;m.revive(m.player,m.player)});
 await shot('revived');
 await p.keyboard.press('m');await p.waitForFunction(()=>__game.ui.mapOpen,null,{timeout:5000});
 await run(()=>{const m=__game.match;m.kill(m.player)});
 await shot('death');if(await run(()=>__game.ui.mapOpen))throw Error('stale map');
 await p.waitForFunction(()=>__game.state==='deploy',null,{timeout:15000});await shot('respawn');
 await p.locator('#deployBtn').click({timeout:8000});await p.waitForFunction(()=>__game.state==='playing');
 await run(()=>__game.pause());
 await p.locator('#pc-edit').click({timeout:5000});
 await p.locator('[data-preset=Competitive]').click();
 await p.locator('#pc-hud-editor input[name=scale]').fill('150');
 await shot('preset');await p.locator('[data-save]').click();
 await p.locator('#pause [data-act=resume]').click({timeout:5000});
 await shot('scaled');
 console.log('finished',await run(()=>[__game.state,__game.ui.mapOpen,__game.ui.desktop.prefs.rotate]));
}finally{await browser.close()}
