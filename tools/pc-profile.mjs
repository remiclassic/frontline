import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/tmp/mobile-tools']}));
const dir='tmp/'+(process.argv[2]||'pc-after');mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome'});
try{
 const p=await browser.newPage({viewport:{width:1920,height:1080}});
 p.on('pageerror',e=>console.error(e.message));p.setDefaultTimeout(100000);
 await p.goto((process.argv[3]||'http://127.0.0.1:5394')+'/play.html?camp&notouch&nowarm&gpu',{waitUntil:'commit'});
 await p.waitForFunction(()=>window.__game?.camp&&__game.bootMs);
 const run=fn=>p.evaluate(fn);
 const shot=async name=>{await p.waitForTimeout(350);await p.screenshot({path:dir+'/'+name+'.jpg',quality:89});console.log(name)};
 await run(()=>__game.camp.walker.skip());await p.waitForFunction(()=>__game.camp.browsing);await shot('table');
 await p.keyboard.press('Escape');await shot('camp');
 await run(()=>__game.startMatch(false,false,{...__game.recommended(),map:'valley',mode:'conquest',layer:'',vehicles:true}));
 await p.waitForFunction(()=>__game.state==='deploy');await p.locator('#deployBtn').click();await p.waitForFunction(()=>__game.state==='playing');
 await shot('third');
 const result=await run(async()=>{
 const samples=[];let t=performance.now();
 for(let i=0;i<100;i++){await new Promise(requestAnimationFrame);const n=performance.now();if(i>=10)samples.push(n-t);t=n}
 const boxes={};let area=0;
 for(const e of document.querySelectorAll('#hud > :is(#minimap,#fieldStatus,#weapon,#abilityBar,.hud-top,#mechCall),#fieldwork.closed')){
 if(!e.checkVisibility({visibilityProperty:true,opacityProperty:true}))continue;
 const r=e.getBoundingClientRect();boxes[e.id||e.className]=[r.x,r.y,r.width,r.height];area+=r.width*r.height;
 }
 return {backend:__game.gr.backend,boxes,area,median:samples.sort((a,b)=>a-b)[45],p95:samples[85]};
 });console.log(result);writeFileSync(dir+'/profile.json',JSON.stringify(result,null,2));
 await p.keyboard.press('v');await shot('first');
 await run(()=>__game.pause());await shot('pause');
 if(await p.locator('#pc-edit').count()){await p.locator('#pc-edit').click();await shot('editor');await p.keyboard.press('Escape');await p.waitForTimeout(300);console.log('cancel',await run(()=>[__game.state,!!document.querySelector('#pc-hud-editor')]));}
}finally{await browser.close()}
