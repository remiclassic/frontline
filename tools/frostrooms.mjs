import assert from 'node:assert/strict';

// Exercise both routes on independent profiles. Move to the standing
// surface, not inside a clue, and use the real prompt and map controls.
export async function oldWorld({page,touch,click,snap,deploy,url}){
  const play=()=>page.waitForFunction(()=>__game.state==='playing');
  const close=async()=>{await click('footer [data-act=frost-return]');await play()};
  const open=async()=>{
    await (touch?click('[data-tb=map]'):page.keyboard.press('m'));
    await click('[data-act=frost-page][data-v=stories]');
    await page.getByText('Left in the Old World',{exact:true}).waitFor();
    assert.ok(await page.evaluate(()=>[...document.querySelectorAll('.ffPages,.ffOrders')].every(n=>n.clientWidth+1>=n.scrollWidth)));
  };
  async function move(id){
    return page.evaluate(async id=>{
      const g=__game;
      const q=typeof id==='string'?g.frost.city.tracks.find(p=>p.id==='qs-'+id):id;
      if(!q)throw Error('No waypoint for '+id);
      const dx=q.prop==='divider'?-.92:q.prop==='records'?1:0;
      g.match.player.pos.set(q.x+dx,q.y,q.z+.77);
      g.pc.yaw=Math.sign(dx)*.48;g.pc.pitch=q.prop?.12:-.045;
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      return q;
    },id);
  }
  async function use(text){
    try{await page.waitForFunction(text=>__game.pc.prompt.includes(text),text,{timeout:5000});}
    catch(e){
      console.error(text,await page.evaluate(()=>[__game.pc.prompt,__game.state,__game.match.player.pos,__game.frost?.ledger.state.stories]));
      await snap('missed');throw e;
    }
    await (touch?click('[data-tb=ctx-E]'):page.keyboard.press('e'));
  }
  await deploy();
  await open();
  await click('[data-act=frost-track][data-v=qs-roll-nell]');
  assert.equal(await page.evaluate(()=>__game.frost.target.id),'qs-roll-nell');
  await snap('stories');
  await close();
  const jobs=['roll-nell','roll-list','roll-bo','roll-stamp',touch?'roll-air':'roll-home',
    'line-len','line-guest','line-fay',...touch?['line-fuse','line-quiet']:['line-lure','line-trap'],
    'paper-ada','paper-lot','paper-esme','paper-audit',touch?'paper-print':'paper-settle'];
  for(const id of jobs){
    const q=await move(id);
    await use(q.action);
    await page.waitForFunction(id=>__game.frost.ledger.state.stories?.includes(id),id,{timeout:5200});
    console.log(id,q.name);
    if(id==='roll-nell'){
      await page.locator('#ffWhisper').getByText(/twenty names/).waitFor();
      if(touch)assert.ok(await page.evaluate(()=>{
        const a=document.getElementById('ffWhisper').getBoundingClientRect(),p=document.getElementById('prompt').getBoundingClientRect();
        return a.left>innerWidth*.32&&a.bottom<p.top;
      }));
      await snap('nell');
      await page.evaluate(()=>__game.pause());
      await click('#pause [data-act=quit]');
      await page.waitForFunction(()=>__game.state==='menu'&&!!__game.camp);
      await page.goto(url);
      await page.waitForSelector('[data-act=frost-play]');await deploy();
      assert.equal(await page.evaluate(()=>__game.frost.target.id),'qs-roll-list');
    }
    if(id==='roll-stamp'){await open();await snap('decision');await close();}
  }
  await open();
  await page.getByText('3 / 3 resolved',{exact:true}).waitFor();
  await snap('journal');await close();
  await move({x:-26.4,y:8,z:71.4});await use('Vi');
  console.log('Talked to Vi after all three stories.');
  if(touch)return;
  // Expedite only the idle period. The warning and escape are played
  // in real time and the real simulation handles the aftermath.
  await move({x:-25,y:8,z:80.5});
  await page.evaluate(()=>{
    const b=__game.frost.city.breach;
    b.quietUntil=0;b.spent.clear();b.active=undefined;b.inLot='aid';b.strain=28;
  });
  await page.waitForFunction(()=>!!__game.frost.city.breach.warning);
  await page.waitForSelector('#ffHud.warning');
  await snap('collapse');
  await move({x:-25,y:8,z:75});
  await page.waitForFunction(()=>!__game.frost.city.breach.warning);
  assert.equal(await page.evaluate(()=>__game.frost.city.breach.active?.hit),false);
  console.log('Ceiling fell, player clear.');
  await page.evaluate(()=>{
    const b=__game.frost.city.breach;
    b.quietUntil=0;b.spent.clear();b.active=undefined;b.inLot='aid';b.strain=28;
  });
  await page.waitForFunction(()=>!!__game.frost.city.breach.warning);
  await page.waitForFunction(()=>__game.frost.city.breach.active?.hit);
  const cost=await page.evaluate(()=>[__game.match.player.hp,__game.frost.exposure]);
  console.log('Debris hit, remaining health and exposure',cost);
  assert.ok(cost[0]<=76&&cost[1]>=25);
}
