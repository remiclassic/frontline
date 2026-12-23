import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';

// Use a disposable profile. Jump to each building, feed the real escort
// the player's footsteps through the door, and skip the long inter-block
// trip to an exit. The route tests cover long turns, stairs and ramps.
export async function rescue({page,touch,click,deploy,url,art,has}){
  const start=async()=>{
    await deploy();
    // The photo pass leaves the player standing in the open for long
    // intervals with no human at the controls. Protect only this in-memory
    // test player, leaving the patrols, escort, timers and payout intact.
    if(has('staged'))await page.evaluate(()=>{
      const m=__game.match,damage=m.damage.bind(m);
      m.damage=(actor,...args)=>actor===m.player?false:damage(actor,...args);
    });
  };
  const folder='node_modules/.frostfall/rescue'+(touch?'-touch':art?'-art':'');
  mkdirSync(folder,{recursive:true});
  const snap=name=>page.screenshot({path:folder+'/'+name+'.jpg',quality:93,timeout:60000});
  const use=async text=>{
    try{await page.waitForFunction(s=>__game.pc.prompt.includes(s),text,{timeout:12000})}
    catch(e){console.log('Missed prompt',text,await page.evaluate(()=>[__game.pc.prompt,__game.state,__game.match.player.pos,__game.frost.escort.pos]));await snap('missed');throw e}
    await (touch?click('[data-tb=ctx-E]'):page.keyboard.press('e'));
  };
  const picture=async(name,eye,look,fov=56)=>{
    if(!art)return;
    await page.evaluate(async([eye,look,fov])=>{
      const g=__game,c=g.gr.camera;
      g.pause();document.getElementById('ui').style.visibility='hidden';
      c.position.set(...eye);c.lookAt(...look);c.fov=fov;
      c.updateProjectionMatrix();c.updateMatrixWorld();
      const f=g.frost;
      f.view.draw(f.ledger.state,f.escape,g.match.time,false,f.grounded,f.target);
      g.frost.city.rooms?.draw(c,0,false,g.frost.ledger.state);
      for(let i=0;i<6;i++){g.gr.render();await new Promise(r=>requestAnimationFrame(r))}
    },[eye,look,fov]);
    await snap(name);
    await page.evaluate(()=>{document.getElementById('ui').style.visibility='';__game.resume()});
  };
  const names=['Etta','Soren','Miko'];
  for(const [i,name] of names.entries()){
    const id='rescue-'+name.toLowerCase();
    if(i) {
      await click('#results [data-act=quit]');
      await page.waitForFunction(()=>__game.state==='menu'&&!!__game.camp);
      await page.goto(url);
      await page.waitForSelector('[data-act=frost-play]');
    }
    await click('[data-act=frost-passenger][data-v='+id+']');
    const mission=page.locator('.ffRescueOrder[aria-pressed=true]');
    assert.equal(await mission.getAttribute('data-v'),id);
    assert.equal(await page.locator('[data-act=frost-shift][data-v=night]').getAttribute('aria-pressed'),'true');
    assert.ok(await page.evaluate(()=>[...document.querySelectorAll('.ffPages,.ffOrders')].every(n=>n.clientWidth+1>=n.scrollWidth)));
    await snap('call-'+i);
    await start();
    const q=await page.evaluate(()=>{
      const g=__game,e=g.frost.escort,q=e.rescue;
      if(g.gr.hour<23||g.frost.target.id!==q.id||e.phase!=='hiding')throw Error('Wrong deployment');
      g.match.player.pos.set(q.x+1.4,8,q.z+6);
      g.pc.yaw=0;g.pc.pitch=-.07;
      return q;
    });
    console.log('Searching',q.person,q.building);
    await page.waitForFunction(()=>!document.getElementById('ffWhisper').hidden);
    await picture('shelter-'+i,[q.x+1.25,9.24,q.z+3.6],[q.x,8.94,q.z]);
    await picture('near-'+i,[q.x-1.1,9.04,q.z+2.3],[q.x,8.96,q.z],48);
    await page.evaluate(q=>{__game.match.player.pos.set(q.x+1.4,8,q.z);__game.pc.yaw=1.52;},q);
    await use('Escort '+name);
    await page.waitForFunction(()=>__game.frost.escort.following);
    await snap('found-'+i);
    await (touch?click('[data-tb=map]'):page.keyboard.press('m'));
    await page.waitForSelector('.ffPassenger');
    assert.ok((await page.locator('.ffPassenger').innerText()).includes(name.toUpperCase()));
    await snap('route-'+i);
    await click('footer [data-act=frost-return]');
    if(i===0&&!touch){
      await page.evaluate(()=>__game.pause());
      await click('#pause [data-act=quit]');
      await page.waitForFunction(()=>__game.state==='menu'&&!!__game.camp);
      await page.goto(url);
      await page.waitForSelector('[data-act=frost-play]');
      await start();
      assert.ok(await page.evaluate(()=>__game.frost.escort.following&&__game.frost.ledger.run.stage===1));
      console.log('Passenger restored');
    }
    const trace=tag=>page.evaluate(tag=>{
      const g=__game,m=g.match,e=g.frost.escort,b=e.snapshot();
      return [tag,m.time,g.state,m.player.pos,m.player.state,e.pos,e.phase,e.distance,e.stride,b?.trail.length,b?.trail.slice(0,2)];
    },tag);
    await page.evaluate(async q=>{
      const g=__game,m=g.match,p=m.player.pos,start=m.time;
      g.pc.yaw=Math.PI;
      while(m.time-start<2.5&&!m.over){
        p.set(q.x+1.4,8,q.z+(m.time-start)*6.2);
        await new Promise(r=>requestAnimationFrame(r));
      }
    },q);
    try{
      await page.waitForFunction(()=>__game.frost.escort.stride>10&&__game.frost.escort.distance<3,undefined,{timeout:18000});
    }catch(err){
      console.log(await trace('Door blocked'));await snap('stuck');throw err;
    }
    console.log('Followed through doorway',await page.evaluate(()=>__game.frost.escort.stride));
    const x=q.x+1.4,z=q.z+15.4;
    await picture('walk-'+i,[x+4.6,9.25,z+2.3],[x,9.16,z-1]);
    // End at Last Bell or take the sheltered Service Line.
    const bell=i===1;
    await page.evaluate(bell=>{
      const g=__game,e=g.frost.escort;
      const [x,y,z]=bell?[100,8,-239]:[0,3,-26];
      g.match.player.pos.set(x,y,z);e.travelTo({x:x-1.15,y,z:z+1.4});
      g.pc.yaw=-.22;g.pc.pitch=.06;
    },bell);
    if(bell)await picture('departure',[101.7,9.6,-235],[100,9.7,-251],62);
    await page.evaluate(async bell=>{
      const m=__game.match,start=m.time;
      while(m.time-start<1.85&&!m.over){
        m.player.pos.z=(bell?-239:-26)-(bell?11:9)*(m.time-start)/1.85;
        await new Promise(r=>requestAnimationFrame(r));
      }
    },bell);
    await use('with '+name);
    await page.waitForFunction(()=>__game.frost.escape.index>=0);
    await snap('ring-'+i);
    await page.waitForSelector('#results.ffReport.show');
    const result=await page.evaluate(()=>__game.frost.ledger.state);
    console.log(result.report.result,result.report.credits,'safe',result.rescued);
    await snap('arrival-'+i);
    assert.equal(result.report.completed,true);
    assert.equal(result.report.mission,id);
    assert.equal(result.rescued.length,i+1);
    assert.ok(result.rescued.includes(id));
    assert.ok((await page.locator('#results .ffLandfall').innerText()).includes(name));
  }
}
