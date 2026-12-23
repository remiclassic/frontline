import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/tmp/mobile-tools']}));
const output='tmp/'+(process.argv[2]||'game-review');
mkdirSync(output,{recursive:true});
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
const errors=[],report={};
try{
 const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 p.setDefaultTimeout(120000);
 await p.addInitScript(()=>localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'low',renderScale:.55,dynRes:false})));
 await p.goto((process.argv[3]||'http://127.0.0.1:5394')+'/play.html?camp&touch&webgl&nowarm',{waitUntil:'commit'});
 await p.waitForFunction(()=>window.__game?.bootMs&&__game.camp);
 const run=fn=>p.evaluate(fn);
 const matrix=process.argv.includes('--matrix')?[568,667,812,915,932,1024,1366,1920,844]:[568,844];
 const shot=async(name,widths=matrix)=>{
   for(const width of widths){
     const height=({568:320,667:375,812:375,844:390,915:412,932:430,1024:768,1366:1024,1920:1080})[width];
     if(p.viewportSize().width!==width)await p.setViewportSize({width,height});await p.waitForTimeout(500);
     const key=name+'-'+width;
     report[key]=await run(()=>{
       const visible=[...document.querySelectorAll('button,select,[data-tb],input,[role=button]')].filter(b=>b.checkVisibility({visibilityProperty:true,opacityProperty:true})).map(b=>{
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
 if(process.argv.includes('--extras')){
 for(const page of ['homes','tavern','gym','mechs','celebrations','workshop','infirmary','emotes','projects','archive','fire']){
   await p.evaluate(page=>__game.camp.open(page),page);
   await shot(page,[568,844]);await run(()=>__game.camp.close());
 }
 for(const page of ['contracts','forge','bestiary','tonic','craft','gather','stats','settings']){
   await p.evaluate(page=>{
     const g=__game;
     if(['stats','settings'].includes(page))g.ui.openModal(page);
     else if(['craft','gather'].includes(page))g.openWorkshop(page);
     else g.openHunts(page);
   },page);
   await shot('extra-'+page,[568,844]);
   if(page==='settings')for(const tab of ['Audio','Graphics','Accessibility']){
     await p.locator('#modal').getByText(tab,{exact:true}).first().tap({timeout:5000});await shot(tab,[568]);
   }
   await run(()=>__game.ui.closeModal());
 }
 }else{
 for(const page of ['inventory','build','skills','vendor','garage','forge','stash','records']){
   await p.evaluate(page=>__game.locker.open(page),page);await shot(page,['inventory','build'].includes(page)?undefined:[844]);if(page==='inventory'){
     await run(()=>{
       const item=document.querySelector('#locker .lk-id')?.closest('button');
       if(!item)throw Error('Inventory item missing');
       const parent=item.parentElement;
       for(let i=0;i<90;i++)parent.append(item.cloneNode(true));
       parent.lastElementChild.scrollIntoView({block:'end'});
     });
     await shot('inventory-stress',[844]);
   }
   await run(()=>__game.locker.close());
 }
 for(const page of ['settings','battle','story','journal','training','zombies','frontier','frostfall']){
   await p.evaluate(page=>__game.ui.openModal(page),page);await shot(page,page==='settings'?undefined:[844]);await run(()=>__game.ui.closeModal());
 }
 await run(()=>__game.worldMap.open());
 await p.waitForSelector('#world-map[open]');await shot('world-map',[568,844]);await run(()=>__game.worldMap.close());
 await run(()=>__game.startMatch(false,false,{...__game.recommended(),map:'valley',layer:'',mode:'conquest',vehicles:true}));
 await p.waitForFunction(()=>__game.state==='deploy');
 await shot('deploy');
 await p.locator('.dep-tabs button').last().tap();
 await shot('team',[568]);await p.locator('.dep-tabs button').first().tap();
 await p.locator('#deployBtn').tap();
 await p.waitForFunction(()=>__game.state==='playing');
 await shot('combat');
 for(const width of [568,844]){
   await p.setViewportSize({width,height:width===568?320:390});await p.waitForTimeout(500);
   await p.locator('.t-morebtn').tap();await p.locator('.t-more.show').waitFor();
   await shot('actions',[width]);await p.locator('.t-morebtn').tap();
 }
 await run(()=>{const g=__game;g.touch.surface.notify('Mission complete','The last bell');g.touch.surface.notify('Level up','New rank');g.touch.surface.notify('Save failed','Check storage',1)});
 await shot('notifications',[568]);
 const rig=await run(()=>{const m=__game.match;return m.vehicles.some(v=>v.team===m.player.team&&v.spec.move==='ground'&&m.enterVehicle(m.player,v))});
 if(rig){await shot('vehicle',[568,844]);await run(()=>__game.match.exitVehicle(__game.match.player))}
 await run(()=>{__game.match.player.state='down';__game.match.player.downT=22});
 await shot('downed',[568,844]);await run(()=>__game.match.player.state='alive');
 await run(()=>__game.pause());await shot('pause');
 await p.getByText('Edit controls',{exact:true}).tap();
 await shot('controls',[568,844]);
 const first=await p.locator('#combat-layout [data-tb=jump]').boundingBox(),last=await p.locator('#combat-layout [data-tb=dodge]').boundingBox();
 await p.mouse.move(first.x+20,first.y+20);await p.mouse.down();await p.mouse.move(last.x+20,last.y+20);await p.mouse.up();
 await p.locator('#combat-layout header button').last().tap();
 console.log('swapped',await run(()=>__game.settings.data.touchOrder));
 await run(()=>{__game.ui.setPause(false);__game.ui.hud(false);__game.ui.showResults(__game.match)});await shot('results');await p.locator('.results-toggle').tap();await shot('scoreboard',[568,844]);
 }
}finally{await browser.close()}
if(errors.length)throw Error(errors.join('\n'));
for(const [name,{visible}] of Object.entries(report)){
 const small=visible.filter(([,w,h,hit])=>hit&&(w<44||h<44));
 if(small.length)throw Error(name+' undersized controls '+JSON.stringify(small));
}

