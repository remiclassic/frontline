// Use an isolated browser profile and a fixed simulation clock. All campaign
// progress goes through normal inputs, choices and locker transactions.
import {strict as assert} from 'node:assert';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {preview} from 'vite';
import {chromium} from 'playwright-core';
const shots=process.env.WAKE_SHOTS;
if(shots)mkdirSync(shots,{recursive:true});
const live=process.env.WAKE_URL;
const server=live?undefined:await preview({build:{outDir:process.env.WAKE_DIST||'dist'},
  preview:{host:'127.0.0.1',port:5530,strictPort:false},logLevel:'error'});
const base=(live||server.resolvedUrls.local[0]+'play.html')+'?debug&nowarm&blackwake'+(process.env.WAKE_GPU?'':'&webgl');
const browser=await chromium.launch({channel:'chrome'});
const errors=[];
try{
  for(const order of process.env.WAKE_ONLY?[process.env.WAKE_ONLY]:['evacuate','hold']){
    const mobile=order==='hold',url=base+(mobile?'&touch':'');
    const p=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1366,height:768},hasTouch:mobile});
    p.setDefaultTimeout(85000);
    p.on('response',r=>{if(r.status()>=400)console.log('Resource',r.status(),r.url().slice(0,160))});
    p.on('pageerror',e=>{errors.push(e.message);console.log('Error',e.message.slice(0,180))});
    p.on('console',m=>{if(m.type()==='error'||m.text().includes('Using still captions')){
      errors.push(m.text());console.log(m.text().slice(0,175));
    }});
    const show=id=>p.locator('#gull-quay[data-mode="'+id+'"]').waitFor();
    const act=id=>p.locator('[data-wake="'+id+'"]').click();
    const skip=()=>p.locator('[data-blackwake-film=skip]').click();
    const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('frontline.blackwake.v1')));
    const locker=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('frontline.locker.v1')));
    const snap=async id=>{
      console.log(order,id);
      if(!shots)return;
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      await p.screenshot({path:join(shots,order+'-'+id+'.jpg'),quality:90});
    };
    const fight=async expected=>{
      const outcome=await p.evaluate(()=>{
        const {input,camp:{quay:q}}=window.__game;
        input.buttons[0]=true;input.press('KeyE');input.press('KeyF');
        for(let i=0;i<7200&&q.mode==='play';i++)q.advance(1/30);
        input.buttons[0]=false;input.release('KeyE');input.release('KeyF');
        return [q.mode,q.run.room,q.run.hero.hp,q.run.hero.x,q.run.hero.z,q.run.message,q.root.textContent?.slice(0,140)];
      });
      console.log('room',outcome.slice(0,3));
      assert.equal(outcome[0],expected,JSON.stringify(outcome));
    };
    await p.goto(url);await show('book');
    console.log('renderer',await p.evaluate(()=>window.__game.gr.renderer.backend.isWebGPUBackend?'WebGPU':'WebGL'));
    if(process.env.WAKE_PRIOR){
      await p.evaluate(mobile=>{
        const {camp,choice}=window.__game,h=camp.hearth;
        const captain={cls:choice.cls,look:camp.walker.outfit};
        for(const e of [{type:'intro',...captain},{type:'race',time:19},{type:'choose',route:mobile?'beacon':'alongside'},
          {type:'rescued'},{type:'ending'},{type:'sign'}])if(!h.advanceQuay(e))throw Error(e.type);
        for(const e of [{type:'depart',...captain},{type:'midway'},{type:'land'},{type:'passage'},
          {type:'speak',worker:mobile?'porter':'baker'},{type:'speak',worker:mobile?'baker':'porter'},
          {type:'letters'},{type:'post'},{type:'sign'}])if(!h.advanceBank(e))throw Error(e.type);
      },mobile);
      await p.reload();await show('book');
    }
    if(process.env.WAKE_COMBAT){
      // Fresh saves and the real controller. No actor edits, no guided movement,
      // no touch autocasts. Allow the patrol to overrun the idle player.
      await p.evaluate(()=>window.__game.settings.set('touchAutoAbilities',false));
      if(mobile)await act('level');
      await act('start');await show('film');await skip();await act('go');await show('play');
      await p.waitForFunction(()=>window.__game.input.active&&window.__game.camp.quay.field);
      const landing=await p.evaluate(()=>{
        const {input,camp:{quay:q}}=window.__game,r=q.run;
        let ticks=0;
        while(ticks<1200&&q.mode==='play'){q.advance(1/30);input.endFrame();ticks++}
        return {difficulty:r.options.difficulty,assist:r.options.assist,mode:q.mode,seconds:ticks/30,
          hp:r.hero.hp,ally:r.allyStats,playerShots:r.shotId};
      });
      console.log('Idle landing',landing);
      assert.equal(landing.difficulty,mobile?'veteran':'normal');
      assert.equal(landing.assist,false);assert.equal(landing.playerShots,0);
      assert.ok(landing.ally.shots>0&&landing.ally.damage>0);
      assert.equal(landing.mode,'dead');
      await show('dead');await act('restart');await show('play');
      await p.waitForFunction(()=>window.__game.input.active);
      const controls=await p.evaluate(()=>{
        const {input,camp:{quay:q}}=window.__game,{pc,match:m}=q.field,p=m.player;
        const run=n=>{for(let i=0;i<n&&q.mode==='play';i++){q.advance(1/30);input.endFrame()}};
        const tap=k=>{input.press(k);run(1);input.release(k)};
        const start=p.pos.clone();
        input.press('KeyW');input.press('ShiftLeft');run(18);input.release('ShiftLeft');input.release('KeyW');
        const sprint=p.sprinting,travel=start.distanceTo(p.pos);
        input.press('KeyQ');input.mouseDX=140;input.mouseDY=-100;run(1);input.release('KeyQ');run(1);
        const order=q.run.allyOrder;
        tap('Digit2');run(19);
        const slot=p.cur,ammo=p.slot.ammo;
        input.setButton(0,true);run(3);input.setButton(0,false);
        const fired=p.slot.ammo<ammo;
        tap('KeyR');run(2);
        const reload=p.reloadT;
        tap('KeyV');run(45);
        return {sprint,travel,order,slot,fired,reload,perspective:pc.thirdPerson,mode:q.mode};
      });
      console.log('Match controls',controls);
      assert.ok(controls.travel>1&&controls.sprint);
      assert.equal(controls.order,'attack');assert.equal(controls.slot,1);
      assert.ok(controls.fired&&controls.reload>0);assert.equal(controls.mode,'play');
      assert.ok(await p.evaluate(()=>window.__game.camp.quay.field.match.player.reloadT<=0));
      await snap('fight');
      await p.keyboard.press('Backspace');await show('pack');await snap('pack');
      const stored={ammo:Number((await p.locator('[data-wake=pack-ammo]').textContent()).split('×').pop())};
      assert.equal(stored.ammo,1);
      await act('pack-ammo');
      await p.waitForFunction(n=>JSON.parse(localStorage.getItem('frontline.locker.v1'))?.supplies.ammo===n-1,stored.ammo,{timeout:8000});
      assert.equal(await p.evaluate(()=>window.__game.camp.quay.field.match.player.slot.reserve),
        await p.evaluate(()=>window.__game.camp.quay.field.match.player.slot.def.reserve));
      await act('pack-slot-0');await show('play');
      assert.equal(await p.evaluate(()=>window.__game.camp.quay.field.match.player.cur),0);
      await p.reload();await show('book');
      assert.equal((await locker()).supplies.ammo,stored.ammo-1);
      await p.close();continue;
    }
    await snap('book');
    await act('kit');await show('kit');await snap('training');
    await p.locator('[data-wake$=":warden"]').click();
    assert.equal((await locker()).expeditions.blackwake.training.warden,1);
    await p.locator('[data-wake$=":reset"]').click();
    assert.deepEqual((await locker()).expeditions.blackwake.training,{});
    await act('kit:forge');await snap('forge');await act('kit:relics');await act('kit-back');
    await act('atlas');await show('atlas');await snap('atlas');await act('region-7');await act('menu');
    await act('level');await act('level');await act('start');await show('film');
    await snap('wake');await skip();await show('brief');await snap('brief');
    await act('go');await show('play');await snap('coast');
    await p.waitForFunction(()=>window.__game.camp.quay.field?.pc&&window.__game.input.active);
    if(mobile)assert.equal(await p.evaluate(()=>{
      const buttons=Array.from(document.querySelectorAll('#touch[data-expedition] :is(.t-map,.t-view,.t-fire,.t-pause),.bw-mag'))
        .map(e=>e.getBoundingClientRect()).filter(r=>r.width>1);
      return buttons.some((a,i)=>buttons.slice(i+1).some(b=>
        Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2));
    }),false,'Overlapping touch controls');
    if(process.env.WAKE_PRIOR){
      const d=await read();
      assert.equal(d.first,mobile?'porter':'baker');
      assert.equal(d.route,mobile?'beacon':'alongside');
      assert.equal(await p.evaluate(()=>window.__game.camp.quay.run.hero.x),mobile?14:-14);
    }
    if(!mobile){
      const perspective=await p.evaluate(()=>window.__game.camp.quay.field.pc.thirdPerson);
      await p.keyboard.press('v');
      await p.waitForFunction(old=>window.__game.camp.quay.field.pc.thirdPerson!==old,perspective);
      await snap('first');
      await p.mouse.down({button:'right'});await snap('aim');await p.mouse.up({button:'right'});
      await p.keyboard.press('v');
      const trace=await p.evaluate(()=>{
        const {input,camp:{quay:q}}=window.__game;
        for(let i=0;i<16;i++){q.advance(.05);input.endFrame()}
        const start=q.yaw,ammo=q.run.ammo;
        input.mouseDX=40;input.mouseDY=-5;input.setButton(0,true);q.advance(.05);
        input.buttons[0]=false;input.endFrame();
        return [q.yaw!==start,q.run.ammo<ammo];
      });
      assert.deepEqual(trace,[true,true]);
    }else{
      const tap=id=>p.locator('#touch [data-tb="'+id+'"]').tap();
      await p.waitForFunction(()=>window.__game.camp.quay.field.pc.switchT<=0);
      const [ammo,third]=await p.evaluate(()=>{const q=window.__game.camp.quay;return [q.run.ammo,q.field.pc.thirdPerson]});
      await tap('fire');
      await p.waitForFunction(old=>window.__game.camp.quay.run.ammo<old,ammo);
      await tap('view');
      await p.waitForFunction(old=>window.__game.camp.quay.field.pc.thirdPerson!==old,third);
      await snap('first');await tap('view');
    }
    if(mobile)await p.locator('#touch [data-tb=map]').tap();else await p.keyboard.press('m');
    await show('map');await snap('map');await act('resume');
    await p.evaluate(()=>window.__game.camp.quay.pause());
    await show('pause');await act('help');await show('play');
    await fight('film');await snap('gate');await skip();await act('assist');await snap('ferryman');
    await fight('chest');await snap('chest');
    await p.reload();await show('book');await act('start');await show('brief');
    assert.equal((await locker()).bosses,1);
    await act('assist');await snap('canal');await fight('chest');await act('start');
    assert.equal((await read()).checkpoint.depths.key,true);
    await show('film');await snap('truth');await skip();await act('assist');await snap('sanctum');
    await fight('chest');await snap('exotic');await act('start');await skip();await show('order');
    await snap('order');await act(mobile?'evacuate':'hold');await act('order');
    assert.equal((await read()).ending,undefined);
    await act(order);await act('sign');await show('film');await snap('dawn');
    assert.equal((await read()).ending,order);
    await p.reload();await act('start');await skip();await show('complete');await snap('reward');
    await act('equip');const bag=await locker();
    assert.equal(bag.bosses,3);assert.equal(bag.items.find(i=>i.id===bag.equipped.chest)?.named,'blackwake');
    await act('watch-dawn');await skip();await show('complete');
    assert.equal((await locker()).revision,bag.revision);
    await act('visit');await p.waitForFunction(()=>!window.__game.camp.quay);
    await p.waitForFunction(()=>{
      const g=window.__game,c=g.gr.camera,w=g.camp.walker;
      return Math.hypot(c.position.x-w.x,c.position.z-w.z)<6&&Math.abs(c.rotation.y-w.yaw)<.04;
    });
    console.log('arrival',await p.evaluate(()=>{const w=window.__game.camp.walker;return [w.x,w.z,w.yaw,w.pitch]}));
    await snap('bridge');
    assert.match(await p.evaluate(()=>window.__game.camp.post.prompt),mobile?/garrison/i:/hospital/i);
    await p.reload();await show('complete');await act('return');await show('brief');
    await p.reload();await show('book');
    const again=await read();
    assert.equal(again.returning.cycle,1);assert.equal(again.ending,order);
    assert.equal(again.returning.route,again.route);
    await act('atlas');await act('region-7');await act('deploy');
    await p.waitForFunction(()=>window.__game.state==='playing'&&window.__game.match.frontier?.trail?.t.id==='sun');
    await snap('expedition');
    // The dig can be discovered during an ordinary deployment.
    const walk=await p.evaluate(()=>{
      const {match:m}=window.__game,t=m.frontier.trail;
      return [t.target.distanceTo(m.player.pos),t.visible,t.label];
    });
    assert.ok(walk[0]>0&&walk[1],JSON.stringify(walk));
    await p.close();
  }
  assert.deepEqual(errors,[]);
}finally{await browser.close();await server?.close()}
