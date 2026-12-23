// Run through tools/hollow.mjs --life. Use a fresh Chrome profile and the
// actual HUD, prompt, action bindings, pause flow and locker. Set field
// positions between contacts to keep patrol randomness out of UI checks.
import assert from 'node:assert/strict';
export async function playCity({page,touch,click,snap,deploy,url}){
  const button=(action,v)=>'[data-act=frost-'+action+']'+(v?'[data-v="'+v+'"]':'');
  const tab=v=>click(button('page',v));
  const act=v=>click(button('do',v));
  const open=async()=>{
    await (touch?click('[data-tb=map]'):page.keyboard.press('m'));
    await page.waitForSelector(button('page','home'));
  };
  const close=async()=>{
    await click('footer [data-act=frost-return]');
    await page.waitForFunction(()=>__game.state==='playing');
  };
  const move=async(x,y,z,yaw=0)=>{
    await page.evaluate(([x,y,z,yaw])=>{
      __game.match.player.pos.set(x,y,z);__game.pc.yaw=yaw;__game.pc.pitch=-.065;
    },[x,y,z,yaw]);
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  };
  const use=async prompt=>{
    console.log('Looking for',prompt);
    try{await page.waitForFunction(t=>__game.pc.prompt.includes(t),prompt,{timeout:8500})}
    catch(e){
      console.log('At',await page.evaluate(()=>[__game.pc.prompt,__game.match.player.pos,__game.state,__game.frost.error]));
      await snap('blocked');throw e;
    }
    await (touch?click('[data-tb=ctx-E]'):page.keyboard.press('e'));
  };
  const state=()=>page.evaluate(()=>__game.frost.ledger.state);
  await snap('prepare');
  if(await page.locator(button('district','west')).count()){
    await click(button('district','west'));await snap('mile');
    if(process.argv.includes('--stories')){
      await click(button('team','solo'));
      await deploy();
      assert.equal((await state()).active.mission,'window');
      // Cover both west contracts' interactions using a real active trip.
      for(const [i,[x,y,z]] of [[-222,8,75],[-222,16,25]].entries()){
        await move(x,y,z);await use('Search');
        await page.waitForFunction(n=>__game.frost.ledger.run.stage===n,i+1);
      }
      const drawer=async (x,z)=>{await move(x+1.79,8,z-4.65);await use('drawer')};
      await drawer(-265,25);await drawer(-265,-25);
      await move(-259,8,18);
      await use('Freight lift');
      await page.waitForFunction(()=>__game.match.player.pos.y<4);
      await move(-265,3,29);await use('manifest');
      await page.waitForFunction(()=>__game.frost.ledger.state.city.manifest);
      for(const [i,[x,z]] of [[75,-25],[25,25],[-75,25],[-25,-175],[-25,-25]].entries()){
        await move(x+1.79,8,z-4.65);
        await use('Investigate');
        await page.waitForFunction(n=>__game.frost.ledger.state.city.cases===n,i+1);
      }
      await move(-19,8,-82);
      await use('Freight lift');
      await page.waitForFunction(()=>__game.match.player.pos.y<4);
      await move(-27,3,-75);await use('transmitter');
      await page.waitForFunction(()=>__game.frost.ledger.state.city.cases===6);
      await open();await tab('cases');await snap('cases');await close();
      console.log('Both mysteries and both basement lifts verified');
      await move(0,3,-35);await use('Leave quietly');
      await page.waitForSelector('#results.ffReport.show');
      await snap('finished');
      assert.ok(await page.evaluate(()=>__game.frost.ledger.state.report.completed));
      console.log('Window shopping complete and extracted');
      return;
    }
    await click(button('district','south'));
  }
  await deploy();
  await move(-7.8,8,118,1.57);
  await use('Mara');
  await page.waitForSelector(button('do','buy/coat'));
  await snap('mara');
  await act('buy/coat');
  assert.ok((await state()).city.owned.includes('coat'));
  await tab('radio');await act('lamp');
  assert.equal((await state()).active.field.lamp,true);
  await tab('cases');await snap('clues');
  await click(button('track','file-dispatch'));
  assert.equal(await page.evaluate(()=>__game.frost.target.id),'file-dispatch');
  await tab('crews');await snap('crews');
  await tab('pack');await click(button('goal'));await close();
  await move(8,8,118,-1.57);
  await use('Kit');
  for(let i=0;i<4;i++)await act('buy/stock');
  assert.equal((await state()).city.supplies,11);
  await act('project/heat');
  await close();
  await move(-25,8,30.3);
  await use('Apartment');
  await act('claim');await act('furnish/stove');await act('furnish/rug');
  await snap('apartment');
  assert.deepEqual((await state()).city.home,{id:'orchard',floor:0,decor:['stove','rug']});
  await close();
  await move(-23.21,8,20.35);
  await use('drawer');
  await page.waitForFunction(()=>__game.frost.ledger.run.field.drawers.includes('orchard'));
  await move(-25,8,29);await snap('home');
  await move(-12,3,12);
  await use('Restore train');
  await page.waitForFunction(()=>__game.frost.ledger.state.city.rail);
  await move(9,3,12,-1.15);
  await snap('station');await use('Ride to Hollow');
  await page.waitForFunction(()=>__game.match.player.pos.z< -160);
  await move(-13,3,-165);
  await open();await tab('radio');await snap('rail');
  await close();
  console.log('Yard, home, cabinet, power and electric train verified.');
  await page.waitForFunction(()=>__game.frost.city.director.active?.kind==='distress',null,{timeout:85000});
  await open();await tab('radio');await snap('signal');
  const call=await page.evaluate(()=>__game.frost.city.director.active);
  await click(button('track',call.id));await close();
  await move(call.x,call.y,call.z);
  await use(call.action);
  await page.waitForFunction(()=>__game.frost.ledger.state.city.residents===1);
  await move(0,8,115,Math.PI);
  await page.evaluate(()=>__game.pause());
  await click('#pause [data-act=quit]');
  await page.waitForFunction(()=>__game.state==='menu'&&!!__game.camp);
  await page.goto(url);
  await page.waitForSelector(button('play'));await deploy();
  const restored=await state();
  assert.ok(restored.city.owned.includes('coat')&&restored.city.rail&&restored.city.yard.includes('heat'));
  assert.equal(restored.city.residents,1);
  assert.equal(restored.city.home.id,'orchard');
  assert.equal(restored.active.field.events.length,1);
  assert.equal(restored.active.field.lamp,true);
  await move(-5,8,112);await use('Wren');await snap('rescued');
  console.log('Distress, resident, saved home and reload verified.');
}
