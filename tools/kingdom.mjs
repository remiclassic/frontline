// Run with node tools/kingdom.mjs [--touch] [--webgl]. Fresh Chrome profile.
// Finish the first battle by exhausting opposing tickets after testing damage.
import {createRequire} from 'node:module';
import {strict as assert} from 'node:assert';
import {mkdirSync} from 'node:fs';
import {createServer} from 'vite';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const touch=process.argv.includes('--touch'),gl=process.argv.includes('--webgl');
const out='node_modules/.kingdom-checks/'+(touch?'touch':'desktop')+'/';
mkdirSync(out,{recursive:true});
const server=await createServer({cacheDir:'node_modules/.vite-kingdom',server:{port:5361,host:'127.0.0.1',watch:null,hmr:false},logLevel:'error'});
await server.listen();
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1366,height:768},isMobile:touch,hasTouch:touch});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.stack);console.error(e.stack)});
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,300))}});
  page.setDefaultTimeout(60000);
  await page.addInitScript(()=>localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'medium',dynRes:false})));
  const press=async k=>page.keyboard.press(k);
  const action=async selector=>{
    const el=page.locator(selector+':visible').first();
    await (touch?el.tap():el.click());
  };
  const act=async (id,v)=>action('[data-act="realm-'+id+'"]'+(v!==undefined?'[data-v="'+v+'"]':''));
  const snap=async label=>{
    await page.screenshot({path:out+label+'.jpg',quality:90});
    console.log(label);
  };
  const save=()=>page.evaluate(()=>JSON.parse(localStorage['frontline.realm.1.0']));
  const open=async()=>{
    await page.waitForFunction(()=>window.__game?.camp&&__game.state==='menu'&&__game.bootMs>0);
    await press('p');await action('[data-camp="modal:realm"]');
  };
  try {
    await page.goto(server.resolvedUrls.local[0]+'play.html?nowarm'+(touch?'&touch':'&notouch')+(gl?'&webgl':''));
    await open();
    await page.fill('#realmSeed','321');
    await page.selectOption('#realmDifficulty','veteran');
    await snap('found');
    await act('new','nwc');
    assert.equal((await save()).kingdom.seed,321);
    await snap('frontier');
    await act('manage');
    await act('work','upgrade/-1');
    await act('work','road/3');
    assert.deepEqual((await save()).kingdom.roads,[[0,3]]);
    await snap('settlements');
    await act('visit');
    await page.waitForFunction(()=>!!__game.visit);
    const visit=async name=>action('[data-visit="'+name+'"]');
    await visit('talk');
    await snap('visit');
    for(const [n,key] of [[1,'a'],[2,'d']]) {
      if(touch){
        const b=await page.locator('.visitStick').boundingBox();
        const x=b.x+b.width/2,y=b.y+b.height/2;
        await page.mouse.move(x,y);await page.mouse.down();
        await page.mouse.move(x+(n===1?-39:39),y);
      } else await page.keyboard.down(key);
      await page.waitForFunction(id=>__game.visit.nearest===id,n);
      if(touch)await page.mouse.up();else await page.keyboard.up(key);
      await page.waitForTimeout(300);
      await visit('talk');
    }
    await visit('home');await visit('talk');
    assert.equal((await save()).kingdom.towns[0].helped,true);
    await snap('delivered');
    await visit('leave');
    await act('library');await act('book',0);
    assert.equal(await page.locator('.chronicle article .locked').count(),0);
    await snap('journal');
    await page.reload();await open();
    assert.equal((await save()).kingdom.towns[0].level,1);
    await act('target',1);await act('go');
    await page.waitForFunction(()=>__game.state==='deploy');
    assert.equal(await page.evaluate(()=>__game.active.difficulty),'veteran');
    await snap('deployment');
    await action('#deployBtn');
    await page.waitForFunction(()=>__game.state==='playing');
    await page.waitForTimeout(600);
    await page.evaluate(()=>{
      const m=__game.match;
      m.damageSection(m.dyn.sections.find(p=>p.kind==='span'),3);
      m.player.score+=500;m.tickets[1-m.player.team]=0;
    });
    await page.waitForFunction(()=>__game.state==='results');
    await act('return');
    const r=await save();
    assert.equal(r.turn,2);
    assert.equal(r.kingdom.contracts,1);
    assert(r.kingdom.towns[1].damage.parts.some(([k,stage])=>k.startsWith('span/')&&stage===3));
    await act('manage');await act('town',1);
    await snap('aftermath');
    const crossing=async broken=>{
      await act('visit');await page.waitForFunction(()=>!!__game.visit);
      assert.deepEqual(await page.evaluate(()=>{
        const g=__game,b=g.world.dyn.sections.find(p=>p.kind==='span');
        return [b.stage===3,b.col===null,!g.match];
      }),[broken,broken,true]);
      await visit('leave');
    };
    await crossing(true);
    await act('work','rebuild/-1');
    assert.equal((await save()).kingdom.towns[1].damage.parts.length,0);
    await crossing(false);
    await act('frontier');await act('auto');await act('auto');
    assert.equal((await save()).turn,3);
    await snap('autumn');
    assert.deepEqual(errors,[]);
    console.log('Passed Grand Campaign browser check',await page.evaluate(()=>__game.gr.backend));
  } catch (err) {
    await snap('error');
    console.error(await page.evaluate(()=>({state:window.__game?.state,modal:document.querySelector('#modalBox')?.innerText?.slice(0,1300),visit:document.querySelector('#settlementVisit')?.innerText})));
    throw err;
  }
}finally{await browser.close();await server.close()}
