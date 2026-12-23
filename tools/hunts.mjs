// Run with node tools/hunts.mjs [--webgl] [--touch]. Uses a disposable browser profile.
// Shorten combat through the actual damage path. Movement, phases and collision
// are independently exercised in beastEncounter.test.ts.
import {createRequire} from 'node:module';
import {strict as assert} from 'node:assert';
import {mkdirSync} from 'node:fs';
import {createServer} from 'vite';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const touch=process.argv.includes('--touch'),gl=process.argv.includes('--webgl');
const out='node_modules/.hunt-checks/'+(touch?'touch':'desktop')+'/';
mkdirSync(out,{recursive:true});
const server=await createServer({cacheDir:'node_modules/.vite-hunts',server:{port:5371,host:'127.0.0.1',watch:null,hmr:false},logLevel:'error'});
await server.listen();
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1366,height:768},isMobile:touch,hasTouch:touch});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.stack);console.error(e.stack)});
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,500))}});
  page.setDefaultTimeout(process.argv.includes('--valley')?90000:35000);
  await page.addInitScript(()=>localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'medium',dynRes:false})));
  const click=async sel=>{
    const el=page.locator(sel+':visible').first();
    await (touch?el.tap():el.click());
  };
  const act=(id,v)=>click('[data-act="'+id+'"]'+(v?'[data-v="'+v+'"]':''));
  const snap=async name=>{
    await page.screenshot({path:out+name+'.jpg',quality:91});
    console.log(name);
  };
  const ready=()=>page.waitForFunction(()=>window.__game?.camp&&__game.state==='menu'&&__game.bootMs>0);
  const data=()=>page.evaluate(()=>JSON.parse(localStorage['frontline.hunter.v1']));
  try {
    await page.goto(server.resolvedUrls.local[0]+'play.html?nowarm'+(touch?'&touch':'&notouch')+(gl?'&webgl':''));
    await ready();
    const valley=process.argv.includes('--valley');
    await click('[data-camp="all-modes"]');
    if(valley||touch)await click('[data-camp="hunts:contracts"]');
    else {
      await click('[data-camp="modal:realm"]');
      await page.fill('#realmSeed','321');
      await act('realm-new','nwc');
      await snap('campaign');
      await act('realm-hunt');
    }
    await page.waitForFunction(()=>Array.from(document.querySelectorAll('.huntArt image')).length===3);
    await page.waitForTimeout(450);
    assert.equal((await page.locator('[data-act="hunt-pick"][data-v="thornback"] .huntCaption b').innerText()).trim(),'Thornback');
    await snap('contracts');
    await act('hunt-pick','frostfang');
    assert.ok(await page.locator('[data-act="hunt-start"]').isDisabled());
    await act('hunt-pick','thornback');
    const ids=['thornback','frostfang','stonemaw'];
    for(const id of ids){
      await act('hunt-start');
      await page.waitForFunction(id=>__game.state==='playing'&&__game.match.hunt.id===id&&__game.match.time>.35,id);
      await snap(id);
      if(valley){
        // Draw a small encounter into the clear trailhead. Let the squad
        // respond before the player fires or discovers the boss.
        await page.evaluate(()=>{
          const g=__game,m=g.match,p=m.player,v=m.hunt.valley;
          for(const [a,x,z] of [[v.leaders[0],7,-2],[v.herd.find(a=>!a.leader&&!a.cave&&!a.pack),6,2]]){
            a.pos.copy(p.pos);a.pos.x+=x;a.pos.z+=z;
            a.pos.y=m.terrain.heightAt(a.pos.x,a.pos.z);
          }
          for(let i=0;i<10;i++)m.update(.04);
        });
        await page.waitForFunction(()=>__game.match.squad.some(s=>s.ai&&s.lastShotT>0));
        await snap('herd');
        await page.evaluate(()=>{
          const m=__game.match,h=m.hunt,a=h.valley.leaders[0];
          h.hit(m.player,a.maxHp,-2-a.id);
          for(let i=0;i<18;i++)m.update(.04);
        });
        await snap('fallen-leader');
        await page.evaluate(()=>{
          const g=__game,m=g.match,h=m.hunt;
          const rock=h.valley.rocks[0];
          h.pos.copy(rock);h.pos.z+=29;
          m.player.pos.copy(rock);m.player.pos.z+=9;m.player.pos.x+=11;
          for(const p of [m.player.pos,h.pos])p.y=m.terrain.heightAt(p.x,p.z);
          g.pc.yaw=m.player.yaw=Math.PI-.9;
          h.hit(m.player,1,-1);
          m.update(.05);
        });
        await snap('lure');
      }
      if(id==='frostfang'){
        assert.equal((await data()).tonic,true);
        assert.equal(await page.evaluate(()=>{
          const m=__game.match;
          m.damage(m.player,55,null);
          return m.player.hp;
        }),75);
        assert.equal((await data()).tonic,false);
      }
      await page.evaluate(()=>{
        const m=__game.match,h=m.hunt;
        if(h.valley){
          // Stage a charge down the sightline to a real boulder.
          const rock=h.valley.rocks[0];
          for(const [p,d] of [[h.pos,29],[m.player.pos,8]]){
            p.copy(rock);p.z+=d;p.y=m.terrain.heightAt(p.x,p.z);
          }
          h.yaw=0;m.player.yaw=Math.PI;__game.pc.yaw=Math.PI;
        }else if(h.mountain){
          // The new trailheads are several hundred metres from the den.
          const p=m.player.pos;
          p.copy(h.pos);p.x-=14;p.y=m.terrain.heightAt(p.x,p.z);
          h.yaw=Math.PI/2;m.player.yaw=__game.pc.yaw=-Math.PI/2;
        }
        h.hit(m.player,2,-1);
        for(let i=0;i<250&&!(h.state==='windup'&&h.progress>.22);i++)m.update(.04);
      });
      await page.waitForTimeout(180);
      await snap(id+'-attack');
      if(id!=='stonemaw'){
        await page.evaluate(()=>{
          const g=__game,m=g.match,h=m.hunt;
          const t=h.id==='frostfang'?.43:.55;
          for(let i=0;i<90&&!(h.state==='attack'&&h.progress>=t);i++)m.update(.03);
          if(h.id==='frostfang')g.pc.pitch+=.29;
        });
        await page.waitForFunction(()=>__game.match.hunt.state==='attack');
        await snap(id+'-rush');
      }
      await page.evaluate(()=>{
        const g=__game,m=g.match,h=m.hunt;
        if(h.valley){
          for(let i=0;i<90&&h.state!=='stagger';i++)m.update(.03);
          if(h.deflecting)throw Error('Thornback missed the boulder');
        }
      });
      if(valley){
        await page.waitForSelector('#huntHud .valleyStep.open');
        await page.evaluate(()=>{
          const g=__game,m=g.match,h=m.hunt;
          for(let i=0;i<15;i++)m.update(.04);
          const p=m.player.pos,dx=h.pos.x-p.x,dz=h.pos.z-p.z;
          g.pc.yaw=m.player.yaw=Math.atan2(-dx,-dz);
          g.pc.pitch=Math.atan2(h.pos.y+2.7-p.y-m.player.eye,Math.hypot(dx,dz));
        });
        await snap('stun');
      }
      await page.evaluate(()=>{
        const g=__game,m=g.match,h=m.hunt;
        const scale=h.mountain?.multiplier??1;
        h.hit(m.player,430/scale,0);
        h.hit(m.player,h.maxHp/scale,-1);
        for(let i=0;i<38;i++)m.update(.04);
        m.player.pos.copy(h.pos);
        m.player.pos.z+=3;
        m.player.pos.y=m.terrain.heightAt(m.player.pos.x,m.player.pos.z);
      });
      await page.waitForFunction(()=>__game.pc.prompt.includes('Harvest'));
      await snap(id+'-harvest');
      if(touch)await click('[data-tb="ctx-E"]');
      else await page.keyboard.press('e');
      await page.waitForFunction(()=>__game.state==='results');
      await snap(id+'-report');
      assert.equal((await data()).records[id].wins,1);
      if(valley){
        assert.deepEqual(errors,[]);
        console.log('Thornback Valley browser check passed');
        break;
      }
      if(!touch&&id==='thornback'){
        const realm=await page.evaluate(()=>JSON.parse(localStorage['frontline.realm.1.0']));
        assert.deepEqual([realm.turn,realm.kingdom.huntTurn,realm.stores],[1,1,4]);
      }
      await act('hunt-home','forge');
      await act('hunt-make');
      assert.equal((await data()).equipped,id);
      await snap(id+'-crafted');
      if(id==='thornback'){
        await act('hunt-tab','tonic');
        await act('hunt-brew','Tusks');
        assert.equal((await data()).tonic,true);
      }
      await act('hunt-tab','bestiary');
      if(id==='stonemaw')await snap('research');
      await act('hunt-tab','contracts');
      if(id!=='stonemaw')await act('hunt-pick',ids[ids.indexOf(id)+1]);
    }
    if(!valley){
      await act('close');
      await page.reload();
      await ready();
      assert.equal((await data()).equipped,'stonemaw');
      await snap('returned');
      await click('[data-camp="hunts:contracts"]');await act('hunt-tab','forge');
      await act('hunt-pick','stonemaw');
      await act('hunt-make');
      assert.equal((await data()).equipped,null);
      await act('hunt-tab','contracts');
      await act('hunt-start');
      await page.waitForFunction(()=>__game.state==='playing');
      await page.evaluate(()=>{const m=__game.match;m.time=m.duration-.01});
      await page.waitForFunction(()=>__game.state==='results');
      await snap('expired');
      assert.equal((await data()).records.stonemaw.wins,1);
      assert.equal((await data()).records.stonemaw.attempts,2);
      await act('again');
      await page.waitForFunction(()=>__game.state==='playing');
      assert.equal(await page.evaluate(()=>__game.match.hunt.id),'stonemaw');
      await page.evaluate(()=>__game.quit());
      await ready();
      await page.evaluate(()=>__game.quickPlay());
      await page.waitForFunction(()=>__game.state==='playing');
      assert.ok(await page.evaluate(()=>!__game.match.hunt&&__game.match.teams[1].length&&!document.querySelector('#huntHud')));
      assert.deepEqual(errors,[]);
      console.log('Beast Hunts browser check passed',await page.evaluate(()=>__game.gr.backend));
    }
  }catch(e){
    await snap('error');
    console.error(await page.evaluate(()=>({state:window.__game?.state,modal:document.querySelector('#modalBox')?.innerText?.slice(0,500),text:document.body.innerText.slice(0,550)})));
    throw e;
  }
}finally{await browser.close();await server.close()}
