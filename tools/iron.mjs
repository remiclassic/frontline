// Run the UI, keyboard and touch smoke checks. Set FIELD_SITE to test a live deployment.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { createServer, preview } from 'vite';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const touch=process.argv.includes('--touch');
const photos=process.argv.includes('--photos');
const duel=process.argv.includes('--duel');
const defend=process.argv.includes('--defend');
const deck=process.argv.includes('--deck');
const native=process.argv.includes('--native');
const dir='node_modules/.iron-check/'+(photos?'photos':touch?'touch':'desktop');
mkdirSync(dir,{recursive:true});
const live=process.env.FIELD_SITE;
const config={port:5691+Number(touch)+Number(photos)*2,host:'127.0.0.1'};
const server=live?null:process.env.FIELD_BUILD?await preview({configFile:false,build:{outDir:process.env.FIELD_BUILD},preview:config}):
  await createServer({cacheDir:'node_modules/.iron-check/vite-'+config.port,server:{...config,hmr:false,watch:null},logLevel:'error'});
if(server?.listen)await server.listen();
const base=live??server.resolvedUrls.local[0];
let browser;
try {
  browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1366,height:768},isMobile:touch,hasTouch:touch});
  const errors=[];
  page.on('pageerror',e=>{console.error(e.stack);errors.push(e.message);});
  page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,200));});
  page.setDefaultTimeout(120000);
  await page.addInitScript(high=>{
    localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:high?'high':'low',autoQuality:false,dynRes:false,hints:false}));
  },photos);
  const click=async s=>{
    const el=page.locator(s).first();
    await (touch?el.tap():el.click());
  };
  const snap=async(name,clean=false)=>{
    await page.screenshot({path:dir+'/'+name+'.jpg',quality:94,style:clean?'#ui,#touch {display:none!important}':''});
    console.log(name,await page.evaluate(()=>[__game.state,__game.gr.backend,__game.match?.time,__game.match?.colossus?.units.map(u=>u.state)]));
  };
  await page.goto(base+'play.html?colossus'+(duel?'=duel':'')+(native?'':'&webgl&nowarm&'+(touch?'touch':'notouch'))+(photos?'&debug':''));
  await page.waitForSelector('[data-act=iron-play]');
  await page.evaluate(async()=>{
    const hero=getComputedStyle(document.querySelector('.ironArt')).backgroundImage.match(/url\("([^"]+)"\)/)?.[1];
    if(!hero)throw Error('Missing battlefield art');
    const img=new Image();img.src=hero;await img.decode();
  });
  await snap('brief');
  await click('[data-act=iron-size][data-v="12"]');
  await click('[data-act=iron-play]');
  await page.waitForFunction(()=>__game.state==='deploy' && !document.querySelector('#deployBtn').disabled);
  assert.deepEqual(await page.evaluate(()=>[__game.match.colossus.units.length,__game.match.objectives.length,__game.match.soldiers.length]),[duel?2:1,7,24]);
  if(defend){
    await click('[data-act=team][data-v="1"]');
    await page.waitForFunction(()=>__game.match.player.team===1);
  }
  await snap('deploy');
  await click('#deployBtn');
  await page.waitForFunction(()=>__game.match?.time>.25);
  await snap('spawn');
  if(photos){
    await page.evaluate(()=>{
      const m=__game.match;
      m.colossus.command(m.player,'advance');
      for(let i=0;i<138;i++)m.update(.05);
      m.colossus.command(m.player,'hold');
    });
    const view=async(name,x,y,z,tx,ty,tz,fov)=>{
      await page.evaluate(([x,y,z,tx,ty,tz,fov])=>{
        const g=__game;
        g.fixedCam={x,y,z,fov,yaw:Math.atan2(x-tx,z-tz),pitch:Math.atan2(ty-y,Math.hypot(x-tx,z-tz))};
      },[x,y,z,tx,ty,tz,fov]);
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))));
      await snap(name,true);
    };
    const [x,y,z]=await page.evaluate(()=>__game.match.colossus.units[0].pos.toArray());
    console.log('position',x,y,z);
    await view('march',x+55,y+5,z+62,x+2,y+17,z,44);
    await view('advance',x+60,y+13,z+46,x+4,y+17,z,43);
    await view('profile',x+40,y+7,z-70,x,y+19,z,43);
    await view('bronze',x+83,y+16,z+61,x+5,y+19,z,45);
    await view('escort',x+86,y+6,z+39,x+7,y+20,z,43);
    await view('golden',x+74,y+17,z-54,x+3,y+19,z,45);
    await view('woods',x+51,y+23,z+86,x,y+18,z,39);
    await view('divide',-268,56,36,-160,33,-32,54);
    await view('gate',324,72,17,387,71,0,54);
    await view('sanctuary',522,81,41,614,75,0,48);
    await page.evaluate(()=>__game.fixedCam=null);
  }
  if(touch)await click('#ironTouch');
  else await page.keyboard.down('Comma');
  await page.waitForSelector('#ironWheel:visible');
  if(!touch)await page.mouse.move(680,240);
  await snap('orders');
  if(touch)await click(defend?'[data-iron=sabotage]':'[data-iron=advance]');
  else await page.keyboard.up('Comma');
  await page.waitForSelector('#ironWheel:visible',{state:'hidden'});
  await page.waitForFunction(()=>__game.match.colossus.units[0].active);
  await snap('awake');
  if(deck){
    const ramp=async()=>{
      if(touch){
        await click('#ironTouch');
        await click('[data-iron=ramp]');
      }else assert.ok(await page.evaluate(()=>{
        const m=__game.match;
        return m.colossus.command(m.player,'ramp');
      }));
    };
    await ramp();
    await page.waitForFunction(()=>__game.match.colossus.units[0].trip?.phase==='carry');
    await page.waitForFunction(()=>__game.match.colossus.units[0].progress>.48);
    await snap('rising');
    await page.waitForFunction(()=>__game.match.colossus.units[0].trip?.phase==='dock');
    await snap('crossing');
    await page.waitForFunction(()=>__game.match.colossus.platforms.riders.get(__game.match.player)?.surface==='deck');
    await snap('deck');
    if(!touch){
      const start=await page.evaluate(()=>__game.match.time);
      await page.keyboard.down('KeyW');
      await page.waitForFunction(t=>__game.match.time>t+1.3,start);
      await page.keyboard.up('KeyW');
      await page.keyboard.down('KeyC');
      await page.waitForFunction(t=>__game.match.time>t+2,start);
      await snap('rail');
      await page.keyboard.up('KeyC');
    }
    const gap=await page.evaluate(()=>{
      const m=__game.match;
      return Math.abs(m.player.pos.y-m.colossus.units[0].deck.y);
    });
    assert.ok(gap<.01,'Lost contact with deck');
    await ramp();
    await page.waitForFunction(()=>__game.match.colossus.units[0].trip?.phase==='carry');
    await snap('return');
    await page.waitForFunction(()=>!__game.match.colossus.riding(__game.match.player));
    await snap('disembarked');
    assert.equal(await page.evaluate(()=>__game.match.player.state),'alive');
  }else if(touch&&!duel&&!defend){
    await click('#ironTouch');
    await click('[data-iron=pickup]');
    await page.waitForFunction(()=>__game.match.colossus.riding(__game.match.player));
    await snap('board');
    await page.waitForFunction(()=>__game.match.colossus.units[0].trip?.phase==='carry');
    await page.waitForFunction(()=>__game.match.colossus.units[0].progress>.46);
    await snap('aboard');
    await page.waitForFunction(()=>!__game.match.colossus.riding(__game.match.player));
    assert.equal(await page.evaluate(()=>__game.match.player.state),'alive');
    await snap('landed');
  }
  if(touch)await click('.t-map');else await page.keyboard.press('KeyM');
  await page.waitForFunction(()=>__game.ui.mapOpen);
  await snap('map');
  assert.deepEqual(errors,[]);
} finally {await browser?.close();await server?.close();}
