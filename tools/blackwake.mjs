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
    if(mobile)assert.equal(await p.evaluate(()=>{
      const buttons=Array.from(document.querySelectorAll('.bw-field button,.bw-mag,[data-pad=stick]'))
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
      await p.keyboard.press('v');await snap('first');
      await p.mouse.down({button:'right'});await snap('aim');await p.mouse.up({button:'right'});
      await p.keyboard.press('v');
      const trace=await p.evaluate(()=>{
        const {input,camp:{quay:q}}=window.__game;
        const start=q.yaw;
        input.mouseDX=40;input.mouseDY=-5;input.buttons[0]=true;q.advance(.05);
        input.buttons[0]=false;input.endFrame();
        return [q.yaw!==start,q.run.ammo<q.run.capacity];
      });
      assert.deepEqual(trace,[true,true]);
    }else{
      await p.locator('[data-pad=fire]').tap();
      await p.waitForFunction(()=>{const r=window.__game.camp.quay.run;return r.ammo<r.capacity});
      await act('view');await snap('first');await act('view');
    }
    if(mobile)await act('map');else await p.keyboard.press('m');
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
