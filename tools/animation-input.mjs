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
    page.setDefaultTimeout(180000);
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
      m.ev.on('shot',e=>{
        if(e.s===m.player)window.review.lastShot={height:e.oy-e.s.pos.y,rise:e.ey-e.oy};
      });
    });
    const sample=n=>page.evaluate(count=>{
      const g=window.review.game,p=g.match.player,pc=g.pc;
      for(let i=0;i<count;i++){
        g.gr.renderer._nodes?.nodeFrame?.update?.();
        g.frame(g.last+1000/30);
      }
      return {backend:g.gr.backend,mode:p.gait.mode,speed:p.gait.speed,lateral:p.gait.lateral,third:p.showBody,yaw:pc.yaw,
        first:g.vm.root.visible,ground:pc.onGround,crouch:p.crouch,ads:pc.ads,
        prone:p.prone,lean:p.lean,brace:p.wallBrace,pitch:p.pitch,ammo:p.slot.ammo,shot:window.review.lastShot,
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
    if(!touch){
      await page.mouse.down({button:'right'});
      const aimed=await sample(12);
      assert.ok(aimed.first&&!aimed.third&&aimed.aligned,JSON.stringify(aimed));
      assert.equal(await page.locator('#crosshair').getAttribute('data-radius'),'0');
      assert.ok(await page.locator('#crosshair > svg > circle').isVisible());
      await page.mouse.up({button:'right'});
      const released=await sample(12);
      assert.ok(released.third&&!released.first,JSON.stringify(released));
      assert.notEqual(await page.locator('#crosshair').getAttribute('data-radius'),'0');
    }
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
    // Keep the sights up. Use the actual touch targets so the second finger
    // has to reach Fire while the first controls movement or holds a lean.
    const buttonPoint=async(name,id)=>{
      const box=await page.locator('#touch [data-tb="'+name+'"]').boundingBox();
      assert.ok(box,'Missing touch control: '+name);
      return {id,x:Math.round(box.x+box.width/2),y:Math.round(box.y+box.height/2)};
    };
    const fire=touch?await buttonPoint('fire',2):null;
    const low=await press('prone','KeyH',10);
    assert.ok(low.prone&&low.ads>.9,JSON.stringify(low));
    const forward={...stick,y:stick.y-90};
    if(touch){
      assert.equal(await page.locator('#touch .t-prone').getAttribute('aria-pressed'),'true');
      await send('touchStart',stick);
      await send('touchMove',forward);
    }else await page.keyboard.down('KeyW');
    await sample(6);
    if(touch)await send('touchStart',forward,fire);
    else await page.mouse.down();
    const crawl=await sample(6);
    if(touch)await send('touchEnd');
    else {await page.mouse.up();await page.keyboard.up('KeyW');}
    assert.ok(crawl.prone&&crawl.mode==='crawl'&&crawl.speed>.5&&crawl.ads>.9,JSON.stringify(crawl));
    assert.ok(crawl.ammo<low.ammo&&crawl.shot?.height<.6,JSON.stringify(crawl));
    assert.equal((await press('prone','KeyH',10)).prone,false);

    // Put a wall against the supporting shoulder. Test each side with an
    // upward drag, including the direction of the shot and release of contact.
    for(const side of [-1,1]){
      if(!touch){await page.mouse.move(480,510);await sample(1);}
      const wall=await page.evaluateHandle(dir=>{
        const g=window.review.game,m=g.match,p=m.player.pos;
        g.pc.yaw=g.pc.pitch=0;
        return m.col.addBox(p.x-dir*.55,p.z,.05,2,0,p.y-1,p.y+4);
      },side);
      const key=side<0?'KeyZ':'KeyX';
      const lean=touch?await buttonPoint(side<0?'lean-left':'lean-right',1):null;
      if(touch)await send('touchStart',lean);
      else await page.keyboard.down(key);
      const ready=await sample(9);
      assert.ok(ready.lean*side>.9&&ready.brace>.9,JSON.stringify(ready));
      if(touch){
        assert.ok(await page.locator('#touch.braced').isVisible());
        await send('touchStart',lean,fire);
        await send('touchMove',lean,{...fire,y:32});
      }else{
        await page.mouse.move(480,18);
        await page.mouse.down();
      }
      const high=await sample(6);
      assert.ok(high.lean*side>.9&&high.brace>.9&&high.pitch>.5,JSON.stringify(high));
      assert.ok(high.ammo<ready.ammo&&high.shot?.rise>0,JSON.stringify(high));
      if(touch)await send('touchEnd');
      else {await page.mouse.up();await page.keyboard.up(key);}
      const free=await sample(10);
      assert.ok(Math.abs(free.lean)<.05&&free.brace<.05,JSON.stringify(free));
      await page.evaluate(w=>window.review.game.match.col.remove(w),wall);
      await wall.dispose();
    }
    await page.evaluate(()=>{const pc=window.review.game.pc;pc.pitch=pc.yaw=0;});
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
      crawlSpeed:crawl.speed,crawlFireHeight:crawl.shot.height,
      aimStrafe:aim.lateral,reloadStrafe:reload.lateral,reloadGrip:reload.grip,sprint:run.speed,
      look:run.yaw-rest.yaw,brake:brake.speed,switch:switched.held});
    if(!touch){
      await page.keyboard.press('F3');
      const link=page.getByRole('link',{name:/F4.*Motion lab/});
      await link.waitFor({state:'visible'});
      const opened=page.context().waitForEvent('page');
      await page.keyboard.press('F4');
      const lab=await opened;
      await lab.waitForURL('**/motion.html');
      await lab.waitForFunction(()=>parseFloat(document.querySelector('#clock')?.textContent)>.1);
      assert.equal(await page.evaluate(()=>window.review.game.state),'paused');
      await lab.close();
    }
    assert.deepEqual(errors,[]);
    await page.close();
  }
} finally {
  await browser?.close();
  await server.close();
}
