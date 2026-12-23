// Run with Playwright Core and Chrome against a local production preview.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/tmp/mobile-tools']}));
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'low',renderScale:.55,dynRes:false})));
 await p.goto((process.argv[2]||'http://localhost:5173')+'/play.html?camp&touch&webgl&nowarm',{waitUntil:'commit'});
 await p.waitForFunction(()=>window.__game?.camp&&__game.bootMs>0,null,{timeout:120000});
 await p.evaluate(()=>{__game.camp.walker.skip();__game.camp.close()});
 const shot=async name=>{console.log(name);await p.waitForTimeout(360);await p.screenshot({path:'tmp/mobile-review/'+name+'.png',timeout:90000})};
 const tap=async selector=>p.locator(selector).first().tap({timeout:60000});
 await shot('camp');
 console.log('Idle HUD',await p.evaluate(()=>{
   const rects=[...document.querySelectorAll('#wc-hud button,#wc-stick,#fieldwork button')].filter(el=>getComputedStyle(el).visibility!=='hidden').map(el=>el.getBoundingClientRect()).filter(r=>r.width&&r.height);
   return {controls:rects.length,coverage:rects.reduce((a,r)=>a+r.width*r.height,0)*100/(innerWidth*innerHeight)};
 }));
 const stick=await p.locator('#wc-stick').boundingBox();
 await p.mouse.move(stick.x+stick.width/2,stick.y+stick.height/2);
 await p.mouse.down();
 await p.mouse.move(stick.x+stick.width/2,stick.y-20);
 assert.equal(await p.evaluate(()=>__game.camp.my>.9),true);
 await p.mouse.up();
 await p.waitForFunction(()=>__game.camp.my===0);

 await tap('.mc-deploy');
 await tap('.mc-list button:has-text("Conquest")');
 assert.equal(await p.locator('.mc-detail button').getAttribute('data-camp'),'mode:conquest');
 await shot('conquest');
 await tap('.mc-head [data-camp=back]');
 await tap('.mc-tools [data-camp=quick]');
 await tap('.mc-list button:has-text("System")');
 await tap('.mc-detail button:has-text("Touch layout")');
 await shot('settings');
 await tap('.mc-options button:has-text("Move controls")');
 await shot('editor');
 await tap('#camp-layout button:has-text("Cancel")');
 await tap('.mc-list button:has-text("World")');
 await tap('.mc-detail button:has-text("Fieldwork")');
 await p.waitForSelector('#fieldwork.open',{timeout:60000});
 await shot('fieldwork');
 await tap('#fieldwork button:has-text("Close")');
 console.log('touch flow passed');
 // Let the live camera settle after each viewport change.

 for(const [width,height] of [[568,320],[667,375],[812,375],[844,390],[915,412],[932,430],[1024,768],[1366,1024],[1920,1080]]){
   await p.setViewportSize({width,height});
   for(const page of ['','quick','command']){
     const bad=await p.evaluate(page=>{
       __game.camp.close();
       if(page)__game.camp.open(page);
       const buttons=document.querySelectorAll(page?'.mc-head button,.mc-list button:first-child,.mc-detail button:first-of-type':'.mc-deploy,.mc-tools button,#wc-stick,.wc-touch [data-camp=jump],.wc-touch [data-camp=dodge]');
       return [...buttons].filter(el=>{
         const r=el.getBoundingClientRect();
         return r.width<44||r.height<44||r.left<0||r.top<0||r.right>innerWidth||r.bottom>innerHeight||!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
       }).map(el=>el.outerHTML.slice(0,100));
     },page);
     assert.deepEqual(bad,[]);
     await shot(width+'-'+(page||'camp'));
   }
 }
 await p.setViewportSize({width:844,height:390});
 for(const page of ['board','market','map','social','hearth','shop','barracks','armory','tailor','gate','hall','training','motor','lodge']){
   await p.evaluate(page=>{__game.camp.close();__game.camp.open(page)},page);
   await shot('station-'+page);
 }
 assert.deepEqual(errors,[]);
}finally{await b.close()}

