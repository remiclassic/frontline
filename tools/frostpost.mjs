// Run via tools/hollow.mjs --people. Move the player between contacts to
// isolate prompts from travel time. The game handles all UI and saves.
import assert from 'node:assert/strict';
export async function postRun({page,touch,click,snap,deploy,url}){
  const play=()=>page.waitForFunction(()=>__game.state==='playing');
  const close=async()=>{await click('footer [data-act=frost-return]');await play()};
  const use=async text=>{
    try{await page.waitForFunction(s=>__game.pc.prompt.includes(s),text,{timeout:11000})}
    catch(e){
      console.log('Missed',text,await page.evaluate(()=>[__game.pc.prompt,__game.match.player.pos,__game.frost.contact?.id,__game.state]));
      await snap('blocked');throw e;
    }
    await (touch?click('[data-tb=ctx-E]'):page.keyboard.press('e'));
  };
  const move=async p=>{
    await page.evaluate(({x,y,z})=>{
      const g=__game;
      g.match.player.pos.set(x,y,z+.67);
      g.pc.yaw=0;g.pc.pitch=-.025;
    },p);
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  };
  const post=async(verb,id)=>{
    await click('[data-act=frost-post][data-v="'+verb+'/'+id+'"]');
    await page.waitForFunction(([verb,id])=>{
      const p=__game.frost.ledger.state.post;
      return verb==='collect'?p?.carrying===id:p?.delivered.length&&!p.carrying;
    },[verb,id]);
  };
  await deploy();
  const names=['pippa','moss','nia','sylvie','ivo','abe','orin','lotte','vale','pippa'];
  const addresses=await page.evaluate(names=>names.map(id=>__game.frost.city.tracks.find(c=>c.id===id)),names);
  for(let i=0;i<addresses.length;i++){
    const c=addresses[i];
    await move(c);
    await use(c.name);
    await page.waitForSelector('.ffEnvelope');
    if(i===0){
      await snap('letter');
      const fits=await page.evaluate(()=>Array.from(document.querySelectorAll('.ffOrders,.ffPages')).every(el=>el.scrollWidth<=el.clientWidth+1));
      assert.ok(fits,'Phone chart fits horizontally');
    }
    if(i)await post('deliver',c.id);
    console.log('Reached',c.name);
    if(i===9||touch&&i===1){await snap('received');await close();break}
    await post('collect',c.id);
    assert.equal(await page.evaluate(()=>__game.frost.target.id),names[i+1]);
    await close();
    if(!i){
      await page.evaluate(()=>__game.pause());
      await click('#pause [data-act=quit]');
      await page.waitForFunction(()=>__game.state==='menu'&&!!__game.camp);
      await page.goto(url);
      await page.waitForSelector('[data-act=frost-play]');await deploy();
      assert.equal(await page.evaluate(()=>__game.frost.ledger.state.post.carrying),'pippa');
      console.log('Sealed letter safe after reload');
    }
  }
  if(touch)return;
  assert.equal(await page.evaluate(()=>__game.frost.ledger.state.post.delivered.length),9);
  // Advance the radio schedule to trigger two calls in each district.
  // The director selects the job, then every stop uses the ordinary prompt.
  const jobs=new Set();
  for(const [x,z] of [[0,98],[50,-150],[-244,0],[0,98],[50,-150],[-244,0]]){
    await move({x,y:8,z});
    await page.evaluate(()=>{
      const d=__game.frost.city.director;
      if(d.active)d.active.until=0;
      d.tick();d.serial+=d.serial%2?0:1;d.next=0;d.tick();
    });
    const start=await page.evaluate(()=>__game.frost.city.director.active);
    assert.ok(start?.district);
    jobs.add(start.kind);
    let call=start;
    for(let i=0;call&&i<4;i++){
      await move(call);
      if(!i){
        await page.keyboard.press('m');
        await click('[data-act=frost-page][data-v=radio]');
        await click('[data-act=frost-track][data-v="'+call.id+'"]');
        await snap('call-'+start.kind);
        await close();
      }
      await use(call.action);
      await page.waitForFunction(phase=>(__game.frost.city.director.active?.phase??-1)!==phase,call.phase);
      call=await page.evaluate(()=>__game.frost.city.director.active);
    }
    assert.ok(!call);
    assert.ok(await page.evaluate(id=>__game.frost.ledger.run.field.events.includes(id),start.id));
    console.log('Answered',start.district,start.name);
  }
  assert.equal(jobs.size,6);
}
