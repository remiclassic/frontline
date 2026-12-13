// Local browser regression for presentation changes. Uses real browser input
// events and the review scene's fixed steps. This does not measure frame rate.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createServer} from 'vite';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const server=await createServer({cacheDir:'node_modules/.vite-animation-input',optimizeDeps:{entries:['review.html','viewmodel.html']},
  server:{host:'127.0.0.1',port:5299,strictPort:true,watch:null,hmr:false},logLevel:'error'});
const gpu=process.argv.includes('--gpu');
let browser;
try {
  await server.listen();
  const base=server.resolvedUrls.local[0], backend=gpu?'':'&webgl';
  browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
  for(const touch of [true,false]){
    const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:960,height:540},
      hasTouch:touch,isMobile:touch});
    page.setDefaultTimeout(90000);
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});
    page.on('console',m=>{
      if(m.type()==='error')console.error(m.text().slice(0,240));
      if(/GPUValidationError|Invalid CommandBuffer|shader error|Post-processing failed/i.test(m.text()))errors.push(m.text().slice(0,240));
    });
    await page.addInitScript(()=>{
      localStorage.setItem('frontline.settings.v1',JSON.stringify({thirdPerson:true,hints:false,quality:'low',dynRes:false}));
      localStorage.setItem('frontline.battle.v1',JSON.stringify({seed:93}));
    });
    await page.goto(base+'review.html?scene=play&map=valley&size=6&step&frames=2&nowarm&hud&quality=low'+backend+(touch?'&touch':'&notouch'));
    await page.waitForFunction(()=>document.querySelector('canvas + img')?.naturalWidth>0 ||
      document.querySelector('#review')?.textContent?.includes('Error:'));
    assert.ok(await page.evaluate(()=>window.review?.game?.match!==undefined),await page.locator('#review').textContent());
    await page.evaluate(()=>{
      const g=window.review.game, m=g.match;
      m.player.pos.set(-115,m.terrain.heightAt(-115,-75),-75);
      g.pc.yaw=g.pc.pitch=0;
    });
    const sample=n=>page.evaluate(count=>{
      const g=window.review.game,p=g.match.player,pc=g.pc;
      for(let i=0;i<count;i++){
        g.gr.renderer._nodes?.nodeFrame?.update?.();
        g.frame(g.last+1000/30);
      }
      return {backend:g.gr.backend,mode:p.gait.mode,speed:p.gait.speed,lateral:p.gait.lateral,third:p.showBody,yaw:pc.yaw,
        first:g.vm.root.visible,ground:pc.onGround,crouch:p.crouch,ads:pc.ads,
        slot:p.slot.def.id,held:g.vm.cur,aligned:g.vm.aimDotVisible,grip:g.vm.motion.magHand};
    },n);
    const tap=id=>page.locator('#touch [data-tb="'+id+'"]').tap();
    const press=async(id,key,n=4)=>{
      if(touch)await tap(id);
      else await page.keyboard.press(key);
      return sample(n);
    };
    const start=await sample(10);
    assert.equal(start.backend,gpu?'WebGPU':'WebGL 2');
    assert.equal(start.third,true);
    assert.equal((await press('crouch','KeyC')).crouch,true);
    assert.equal((await press('crouch','KeyC')).crouch,false);
    const flight=await press('jump','Space');
    assert.equal(flight.ground,false);
    assert.equal((await sample(22)).ground,true);
    assert.equal((await press('dodge','Backslash')).mode,'dodge');
    await sample(12);
    const eyes=await press('view','KeyV');
    assert.ok(eyes.first&&!eyes.third);
    const driver=touch?await page.context().newCDPSession(page):null;
    const send=(type,...touchPoints)=>driver.send('Input.dispatchTouchEvent',{type,touchPoints});
    const stick={id:1,x:185,y:266}, look={id:2,x:480,y:139};
    const strafe=async(side,n)=>{
      const key=side>0?'KeyD':'KeyA';
      if(touch){
        await send('touchStart',stick);
        await send('touchMove',{...stick,x:stick.x+60*side});
      }else await page.keyboard.down(key);
      const sampleAtSpeed=await sample(n);
      if(touch)await send('touchEnd');
      else await page.keyboard.up(key);
      return sampleAtSpeed;
    };
    if(touch)await tap('aim');
    else await page.mouse.down({button:'right'});
    const aim=await strafe(1,10);
    assert.ok(aim.ads>.9&&aim.aligned&&aim.lateral>.95);
    if(touch)await tap('aim');
    else await page.mouse.up({button:'right'});
    const rest=await sample(9);
    // Start one round short. The normal button and slot clock drive the
    // whole reload while the player steers in the opposite direction.
    const duration=await page.evaluate(()=>{
      const slot=window.review.game.match.player.slot;
      slot.ammo--;
      return slot.def.reload;
    });
    await press('reload','KeyR',1);
    const reload=await strafe(-1,Math.ceil(duration*.35*30));
    assert.ok(reload.lateral<-.95&&reload.grip===1,JSON.stringify(reload));
    let run;
    if(touch){
      await send('touchStart',stick);
      await send('touchStart',stick,look);
      await send('touchMove',{...stick,y:176},{...look,x:543});
      run=await sample(12);
      await send('touchEnd');
    }else{
      await page.keyboard.down('KeyW');
      await page.keyboard.down('ShiftLeft');
      await page.mouse.move(552,198);
      run=await sample(12);
      await page.keyboard.up('ShiftLeft');
      await page.keyboard.up('KeyW');
    }
    assert.ok(Math.abs(run.yaw-rest.yaw)>.02,JSON.stringify({rest,run}));
    assert.equal(run.mode,'sprint');
    const brake=await sample(12);
    assert.ok(brake.speed<.05);
    const switched=await press('swap','Digit2',15);
    assert.notEqual(switched.held,start.slot);
    assert.equal(switched.slot,switched.held);
    console.log({touch,backend:start.backend,flight:flight.mode,aligned:aim.aligned,
      aimStrafe:aim.lateral,reloadStrafe:reload.lateral,reloadGrip:reload.grip,sprint:run.speed,
      look:run.yaw-rest.yaw,brake:brake.speed,switch:switched.held});
    assert.deepEqual(errors,[]);
    await page.close();
  }
} finally {
  await browser?.close();
  await server.close();
}
