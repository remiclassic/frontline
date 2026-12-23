import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/tmp/mobile-tools']}));
const output='tmp/'+(process.argv[2]||'mobile-modes');
mkdirSync(output,{recursive:true});
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
const errors=[],report={};
try{
 const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 p.setDefaultTimeout(120000);
 await p.addInitScript(()=>localStorage.getItem('frontline.settings.v1')||localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'low',renderScale:.55,dynRes:false})));
 await p.goto((process.argv[3]||'http://127.0.0.1:5394')+'/play.html?camp&touch&gpu&nowarm',{waitUntil:'commit'});
 await p.waitForFunction(()=>window.__game?.bootMs&&__game.camp);
 const run=fn=>p.evaluate(fn);
 const matrix=process.argv.includes('--matrix')?[568,667,812,915,932,1024,1366,1920,844]:[568,844];
 const shot=async(name,widths=matrix)=>{
   for(const width of widths){
     const height=({568:320,667:375,812:375,844:390,915:412,932:430,1024:768,1366:1024,1920:1080})[width];
     if(p.viewportSize().width!==width)await p.setViewportSize({width,height});await p.waitForTimeout(500);
     const key=name+'-'+width;
     report[key]=await run(()=>{
       const visible=[...document.querySelectorAll('button,select,[data-tb],input,[role=button],summary,#buildMenu [data-k]')].filter(b=>b.checkVisibility({visibilityProperty:true,opacityProperty:true})).map(b=>{
         const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
         return [b.id||b.dataset.tb||b.innerText?.slice(0,22)||b.className,Math.round(r.width),Math.round(r.height),x>=0&&x<innerWidth&&y>=0&&y<innerHeight&&b.contains(document.elementFromPoint(x,y))];
       });
       return {state:__game.state,visible};
     });
     await p.screenshot({path:output+'/'+key+'.png'});console.log(key);
     writeFileSync(output+'/report.json',JSON.stringify({report,errors},null,2));
   }
 };
 await run(()=>{__game.camp.walker.skip();__game.camp.close()});
 const tap=async sel=>p.locator(sel).first().tap({timeout:6000});
 const modes=process.argv.slice(4);
 for(const mode of modes.length?modes:['hunt','night','training','frontier','frostfall']){
   console.log('loading',mode);
   await p.evaluate(mode=>{
     const g=__game;g.camp.walker.skip();g.camp.close();
     if(mode==='hunt')g.startHunt('thornback',undefined,true);
     else if(mode==='night')g.startZombies('normal');
     else if(mode==='training')g.startTraining('outposts');
     else g.ui.openModal(mode);
   },mode);
   if(mode==='frontier'||mode==='frostfall')await tap(mode==='frontier'?'.wfGo':'.ffGo');
   await p.waitForFunction(()=>__game.state==='playing',null,{timeout:60000});
   await shot(mode,[568,844]);
   if(mode==='training'){
     await run(()=>{__game.pause();__game.openPhoto()});
     await shot('photo',[568,844]);
     assert.doesNotMatch(await p.locator('#photoMode').innerText(),/WASD|Shift/);
     await tap('#photoBack');
     await run(()=>__game.resume());
     await p.waitForFunction(()=>__game.state==='playing'&&!__game.still);
   }
   await run(()=>__game.quit());
   await p.waitForFunction(()=>__game.state==='menu'&&__game.camp);
 }
}finally{await browser.close()}
assert.deepEqual(errors,[]);
for(const [key,v] of Object.entries(report)){
 const small=v.visible.filter(([,w,h,hit])=>hit&&(w<44||h<44));
 assert.deepEqual(small,[],key);
}
