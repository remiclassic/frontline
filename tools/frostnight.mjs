import assert from 'node:assert/strict';

// One disposable profile per browser. Use normal departure, suspension,
// resume and map controls. Move between streets and skip the idle time
// between encounters without changing positions or health of the packs.
export async function watch({page,touch,click,snap,deploy,url}){
  const map=()=>touch?click('[data-tb=map]'):page.keyboard.press('m');
  const use=()=>touch?click('[data-tb=ctx-E]'):page.keyboard.press('e');
  const move=async(x,z,y=8)=>page.evaluate(([x,y,z])=>{
    const g=__game;
    g.match.player.pos.set(x,y,z);g.pc.yaw=0;g.pc.pitch=-.055;
  },[x,y,z]);
  const phase=async name=>{
    try{await page.waitForSelector('#ffChase[data-stage='+name+']:visible',{timeout:45000});}
    catch(error){
      console.log('Missing phase',name,await page.evaluate(()=>{
        const m=__game.match,f=m.frostfall,n=f.night,p=m.player;
        return [m.time,p.pos,p.state,f.safe(p.pos),n.active?.stage,n.active?.until,n.last,n.survived,__game.state];
      }));
      throw error;
    }
  };
  const pause=ms=>page.evaluate(async ms=>{
    const start=__game.match.time;
    while(__game.match.time<start+ms/1000&&!__game.match.over)await new Promise(r=>requestAnimationFrame(r));
  },ms);
  await click('[data-act=frost-shift][data-v=night]');
  await snap('departure');
  await deploy();
  const time=await page.evaluate(()=>[__game.gr.hour,__game.gr.look.night.value,__game.match.frostfall.night.enabled,
    __game.match.frostfall.night.packs.length,__game.match.battle.time]);
  console.log('Night lighting and patrols',time);
  assert.ok(time[0]>=23&&time[1]>.95&&time[2]&&time[3]===5&&time[4]==='night');
  await snap('yard');
  await move(-10,114);
  const cause=()=>page.evaluate(()=>{__game.match.player.lastShotT=__game.match.time});
  await cause();
  await pause(920);
  const resident=()=>page.evaluate(()=>{
    const c=__game.frost.city,p=c.tracks.find(t=>t.id==='pippa');
    return [c.flight.count,c.flight.state(p.id),p.x,p.y,p.z];
  });
  const sprint=await resident();
  console.log('Fleeing',sprint);
  await snap('flight');
  await pause(3300);
  const hid=await resident();
  console.log('In cover',hid);assert.ok(hid[0]>0&&hid[1]==='hiding');
  await move(hid[2],hid[4],hid[3]);
  await page.waitForFunction(()=>__game.pc.prompt.includes('Pippa'),undefined,{timeout:3100});
  await use();
  await page.waitForSelector('.ffEnvelope');
  await snap('cover');
  await click('footer [data-act=frost-return]');
  await move(-50,50);
  await phase('warning');
  assert.equal(await page.evaluate(()=>__game.match.frostfall.night.active.district),'outer');
  await snap('outer');
  if(!touch){
    await page.evaluate(()=>__game.pause());
    await click('#pause [data-act=quit]');
    await page.waitForFunction(()=>__game.state==='menu'&&!!__game.camp);
    await page.goto(url);
    await page.waitForSelector('[data-act=frost-play]');
    await deploy();
    await phase('warning');
    console.log('Suspended patrol restored',await page.evaluate(()=>[__game.gr.hour,__game.match.frostfall.night.active.name]));
  }
  await phase('pursuit');
  await snap('pursuit');
  // Break sight beneath the street, away from windows and protected shelters.
  await move(-19,-82,3);
  await phase('search');
  await snap('search');
  await page.waitForFunction(()=>__game.match.frostfall.night.survived.includes('outer'),undefined,{timeout:36000});
  await map();
  await page.waitForSelector('.ffWatch');
  console.log('Pending',await page.locator('.ffWatch').innerText());
  await snap('pay');
  await click('footer [data-act=frost-return]');
  for(const [district,x,z,offX,offZ] of [['hollow',50,-150,50,-129],['mile',-200,0,-218,0]]){
    await move(x,z);
    await page.evaluate(()=>{__game.match.frostfall.night.next=0});
    await phase('warning');
    assert.equal(await page.evaluate(()=>__game.match.frostfall.night.active.district),district);
    await snap(district);
    await move(offX,offZ);
    await page.waitForFunction(d=>__game.match.frostfall.night.last?.district===d,district,{timeout:45000});
    assert.equal(await page.evaluate(()=>__game.match.frostfall.night.last.reason),'evaded');
    console.log('Evaded',district);
  }
  await move(0,-35,3);
  await page.waitForFunction(()=>__game.pc.prompt.includes('quietly'),undefined,{timeout:4000});
  await use();
  await page.waitForSelector('#results.ffReport.show');
  const reward=await page.evaluate(()=>__game.frost.ledger.state.report);
  console.log('Extraction',reward.result,reward.nightPay);
  assert.equal(reward.result,'extracted');assert.equal(reward.nightPay,35);
  await snap('reward');
}
