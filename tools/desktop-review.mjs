import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/tmp/mobile-tools']}));
const out='tmp/'+(process.argv[2]||'desktop-review');
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome'});
const errors=[],report={};
try{
 const p=await browser.newPage({viewport:{width:1366,height:768},hasTouch:false});
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 p.setDefaultTimeout(90000);
 await p.addInitScript(()=>localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'low',renderScale:.55,dynRes:false})));
 await p.goto('http://127.0.0.1:5394/play.html?camp&gpu&notouch&nowarm',{waitUntil:'commit'});
 const run=fn=>p.evaluate(fn);
 await p.waitForFunction(()=>window.__game?.camp&&__game.bootMs);
 await run(()=>__game.camp.walker.skip());
 await p.waitForFunction(()=>__game.camp.browsing);
 assert.equal(await run(()=>!!__game.touch),false);
 const sizes=process.argv.includes('--full')?['1280x720','1366x768','1280x1024','1600x900','1920x1080','1920x1200','2560x1440','2560x1080','3440x1440','3840x2160','5120x1440','1536x640']:[1280,3440];
 const shot=async(name,widths=sizes)=>{
 for(const size of widths){const width=parseInt(size);
   const height=Number(String(size).split('x')[1])||({1280:720,1366:768,1440:900,1920:1080,2560:1440,3440:1440,3840:2160})[width];
   await p.setViewportSize({width,height});await p.waitForTimeout(400);
   const key=name+'-'+size;
   report[key]=await run(()=>{
     const rect=e=>{const r=e.getBoundingClientRect();return [e.id||e.className,r.x,r.y,r.width,r.height,getComputedStyle(e).fontSize]};
     const boxes=[...document.querySelectorAll('#wc-hud>*,#wc-panel,#fieldwork,#modalBox,#locker .lk-main,#deploy .dep-body,#pause .panel,#results .panel,#hud>:is(#weapon,#minimap,#prompt,#hint,.hud-top,#vitals,#squad,#abilityBar)')].filter(e=>e.checkVisibility({visibilityProperty:true,opacityProperty:true})).map(rect);
     const clipped=[...document.querySelectorAll('button,select')].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+3&&e.checkVisibility({visibilityProperty:true})).map(e=>e.id||e.innerText.slice(0,30));
     const rail=[...document.querySelectorAll('#wc-rail,#wc-rail button,#wc-rail button svg')].map(e=>{
       const r=e.getBoundingClientRect();
       return [r.x,r.y,r.width,r.height,getComputedStyle(e).fontSize];
     });
     return {state:__game.state,boxes,clipped,rail};
   });
   if(!process.argv.includes('--baseline')){
     const problems=await p.evaluate(name=>{
       const check={camp:'#wc-me,.wc-account button,.wc-bar button,#wc-world,#wc-mouse,#wc-tips',deploy:'#deployBtn',pause:'#pause .box',results:'#results .acts',table:'#wc-panel',map:'#bigMap,.map-side',battle:'#hud>#minimap,#hud>#fieldStatus,#hud>#weapon,#hud>#abilityBar,#hud>.hud-top'}[name];
       const issues=[];
       if(['table','quick','board'].includes(name)){
         const rail=document.querySelector('#wc-rail').getBoundingClientRect();
         const panel=document.querySelector('#wc-panel').getBoundingClientRect();
         if(rail.right>panel.left)issues.push('navigation covers panel');
         if(Math.abs(rail.left)>1)issues.push('sidebar moved from left edge');
         const go=document.querySelector('#wc-panel .pc-go');
         if(go&&go.scrollWidth>go.clientWidth+3)issues.push('clipped primary action');
       }
       const primary={table:'.pc-go',quick:'.pc-go',camp:'.wc-bar [data-camp="command"]',deploy:'#deployBtn',pause:'#pc-edit',locker:'.lk-tile[aria-pressed=true]',settings:'#modalBox nav button[aria-pressed=true]'}[name];
       if(primary){
         const button=document.querySelector(primary),r=button?.getBoundingClientRect();
         if(!button||!r||r.width<10||r.height<10||!button.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))issues.push('blocked '+primary);
       }
       if(document.documentElement.scrollWidth>innerWidth+1)issues.push('page overflow');
       
       const items=check?[...document.querySelectorAll(check)].filter(e=>e.checkVisibility({visibilityProperty:true})&&e.offsetWidth):[];
       for(const [i,e] of items.entries()){
         const r=e.getBoundingClientRect();
         if(r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5)issues.push('bounds '+(e.id||e.innerText));
         for(const other of items.slice(i+1)){
           const b=other.getBoundingClientRect();
           if(Math.min(r.right,b.right)-Math.max(r.left,b.left)>1&&Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)>1)issues.push('overlap '+e.id+' '+other.id);
         }
       }
       if(['pause','results'].includes(name)&&document.querySelector('#hint').checkVisibility({visibilityProperty:true,opacityProperty:true}))issues.push('hint');
       return issues;
     },name);
     if(['quick','board','armory'].includes(name)&&
        JSON.stringify(report[key].rail)!==JSON.stringify(report['table-'+size].rail))
       problems.push('sidebar geometry changed');
     report[key].issues=problems;
     if(problems.length)console.log(key,problems);
   }
   await p.screenshot({path:out+'/'+key+'.jpg',quality:84});console.log(key);
   writeFileSync(out+'/report.json',JSON.stringify(report,null,2));
 }};
 await shot('table');
 await p.keyboard.press('Escape');await p.waitForFunction(()=>!__game.camp.browsing);
 await shot('camp');
 await p.locator('.wc-bar [data-camp=command]').click();await p.waitForFunction(()=>__game.camp.browsing);
 await p.keyboard.press('Escape');
 await p.keyboard.press('q');await p.waitForFunction(()=>__game.camp.browsing,null,{timeout:5000});await shot('quick');await p.keyboard.press('Escape');
 await run(()=>__game.camp.open('board'));await shot('board');await run(()=>__game.camp.close());
 await p.locator('#wc-world').click();await p.locator('#world-map[open]').waitFor();await shot('atlas',[1366,3440,3840]);await p.keyboard.press('Escape');
 await p.waitForFunction(()=>!document.querySelector('#world-map[open]'),null,{timeout:5000});
 await run(()=>__game.camp.open('armory'));await shot('armory');await run(()=>__game.camp.close());
 await run(()=>__game.locker.open('inventory'));await shot('locker');await run(()=>__game.locker.close());
 await run(()=>__game.ui.openModal('settings'));await shot('settings');await run(()=>__game.ui.closeModal());
 await run(()=>__game.startMatch(false,false,{...__game.recommended(),map:'valley',layer:'',mode:'conquest',vehicles:true}));
 await p.waitForFunction(()=>__game.state==='deploy');
 await shot('deploy');await p.locator('#deployBtn').click();await p.waitForFunction(()=>__game.state==='playing');
 await shot('battle');
 await p.keyboard.press('m');
 await p.waitForFunction(()=>__game.ui.mapOpen,null,{timeout:5000});
 await shot('map',[1366,3440,3840]);
 await p.locator('#mapOverlay [data-cmd=zoom][data-v=in]').click({timeout:5000});
 assert.ok(await run(()=>__game.ui.bigMap.zoom>1));
 await p.locator('#mapOverlay [data-cmd=zoom][data-v=reset]').click({timeout:5000});
 assert.equal(await run(()=>__game.ui.bigMap.zoom),1);
 await p.keyboard.press('m');await p.waitForFunction(()=>!__game.ui.mapOpen,null,{timeout:5000});
 await run(()=>__game.enterCommand(true));await shot('command',[1366,3440,3840]);await run(()=>__game.exitCommand());await run(()=>__game.pause());await shot('pause');
 await run(()=>{__game.ui.setPause(false);__game.ui.hud(false);__game.ui.showResults(__game.match)});await shot('results');
 assert.deepEqual(errors,[]);
 assert.deepEqual(Object.values(report).flatMap(r=>r.issues||[]),[]);
}finally{await browser.close()}
