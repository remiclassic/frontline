import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/tmp/mobile-tools']}));
const output='tmp/'+(process.argv[2]||'mobile-rare');
mkdirSync(output,{recursive:true});
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
const errors=[],report={};
try{
 const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 p.setDefaultTimeout(120000);
 await p.addInitScript(()=>localStorage.getItem('frontline.settings.v1')||localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'low',renderScale:.55,dynRes:false})));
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
 const snap=async name=>{await shot(name,[568]);console.log(report[name+'-568'].visible.filter(x=>x[3]&&(x[1]<44||x[2]<44)).map(x=>x[0]).slice(0,8))};
 await p.setViewportSize({width:568,height:320});
 await run(()=>__game.startMatch(false,false,{...__game.recommended(),map:'valley',layer:'',mode:'conquest',vehicles:true}));
 await p.waitForFunction(()=>__game.state==='deploy');
 await run(()=>__game.setSpectate(true));await snap('spectate');
 await tap('[data-act=spec-next]');await tap('[data-act=spec-back]');
 await run(()=>__game.enterCommand());await snap('command');await run(()=>__game.exitCommand());
 await tap('#deployBtn'); await p.waitForFunction(()=>__game.state==='playing');
 // Hold real touch fire while a nested dialog takes over.
 const session=await p.context().newCDPSession(p);
 const fire=await p.locator('.t-fire').boundingBox();
 await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:fire.x+fire.width/2,y:fire.y+fire.height/2}]});
 assert.equal(await run(()=>__game.input.buttons[0]),true);
 await run(()=>{for(let i=0;i<2;i++){const d=document.createElement('dialog');d.setAttribute('data-test','nested');document.body.append(d);d.showModal()}});
 await p.waitForFunction(()=>__game.touch.surface.blocked&&!__game.input.buttons[0]);
 await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await run(()=>document.querySelectorAll('[data-test=nested]')[1].close());
 await p.waitForTimeout(120);
 assert.equal(await run(()=>__game.touch.surface.blocked),true);
 await run(()=>{for(const d of document.querySelectorAll('[data-test=nested]')){d.close();d.remove()}});
 await p.waitForFunction(()=>!__game.touch.surface.blocked);
 await tap('.t-map');await snap('map');await tap('#mapOverlay summary');await snap('layers');await tap('.t-closemap');
 await tap('.t-morebtn');
 const tray=await p.locator('.t-more.show').boundingBox();
 await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:tray.x+6,y:tray.y+tray.height/2}]});
 assert.equal(await run(()=>__game.touch.fingers.size),0,'Action tray padding captured gameplay input');
 await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await tap('.t-m-score');await snap('score');await tap('.t-closescore');
 await run(()=>__game.enterCommand(true));await snap('tactical');await run(()=>__game.exitCommand());
 await tap('.t-morebtn');await tap('.t-m-build');await snap('field-note');
 await run(()=>{const m=__game.match,s=m.player;__game.pc.build.close();m.installFob(s.team,s.pos.x+9,s.pos.z,0,500,90)});
 await tap('.t-morebtn');await tap('.t-m-build');await snap('build');
 assert.equal(await run(()=>__game.pc.build.open),true);
 const tile=await p.locator('#buildMenu [data-k=Digit1]').first().boundingBox();
 await p.touchscreen.tap(tile.x+tile.width/2,tile.y+tile.height/2);
 await snap('placing');
 assert.equal(await run(()=>{
   const a=document.querySelector('#buildMenu').getBoundingClientRect(),b=document.querySelector('#prompt').getBoundingClientRect();
   return a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
 }),false,'Placement prompt intersects build information');
 assert.ok(await run(()=>__game.pc.build.kind));
 await tap('.t-aim');await p.waitForFunction(()=>!__game.pc.build.kind,null,{timeout:3000});
 await tap('.t-aim');await p.waitForFunction(()=>!__game.pc.build.open,null,{timeout:3000});
 for(const type of ['heli','boat','tank']){
   const seat=await p.evaluate(type=>{
     const m=__game.match,s=m.player;
     const v=new m.vehicles[0].constructor(m.nextId++,{team:s.team,type,x:s.pos.x,z:s.pos.z,yaw:0});
     m.vehicles.push(v);return m.enterVehicle(s,v)&&s.seat;
   },type);console.log(type,seat);
   assert.equal(seat,0);
   await snap(type);
   if(type==='heli'){
     await tap('.t-seat');
     await p.waitForFunction(()=>__game.match.player.seat>0,null,{timeout:5000});
     await snap('gunner');
   }
   await run(()=>{const m=__game.match;if(m.player.vehicle)m.exitVehicle(m.player)});
 }
 await run(()=>{const m=__game.match,s=m.player;s.state='down';s.downT=22;m.revive(s,s)});
 await snap('revived');
 assert.equal(await run(()=>__game.match.player.state),'alive');
 await run(()=>{const m=__game.match;m.kill(m.player)});
 await snap('death');
 assert.equal(await run(()=>__game.match.player.state),'dead');
 await p.waitForFunction(()=>__game.state==='deploy',null,{timeout:15000});await snap('respawn');
 await p.locator('#deployBtn').tap({timeout:18000});await p.waitForFunction(()=>__game.state==='playing');
 await p.setViewportSize({width:390,height:844});await p.waitForTimeout(500);
 console.log('portrait',await run(()=>__game.state));await p.screenshot({path:output+'/portrait.png'});
 await snap('rotated');
 assert.equal(await run(()=>__game.state),'paused');
 await run(()=>{const s=__game.settings;s.set('touchSize',1.1);s.set('campLeft',true);s.set('touchOrder',['nade','jump','orders','reload','dodge','crouch'])});
 await p.reload({waitUntil:'commit'});
 await p.waitForFunction(()=>window.__game?.camp&&__game.bootMs>0);
 const prefs=await run(()=>__game.settings.data);
 assert.equal(prefs.campLeft,true);assert.equal(prefs.touchOrder[0],'nade');assert.equal(prefs.touchSize,1.1);
 console.log('preferences restored');
}finally{await browser.close()}
assert.deepEqual(errors,[]);
for(const [key,view] of Object.entries(report)){
 assert.deepEqual(view.visible.filter(([,w,h,hit])=>hit&&(w<44||h<44)),[],key);
}
