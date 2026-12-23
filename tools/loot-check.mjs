// Smoke the real game in a disposable Chrome context. No player save is touched.
// node tools/loot-check.mjs [--touch] [--webgl] [--stress] [--built]
// --built uses the isolated output of npm run build -- --outDir node_modules/.loot-build
import { strict as assert } from 'node:assert';
import {createRequire} from 'node:module';
import {createServer,preview} from 'vite';
const require=createRequire(import.meta.url);
const { chromium }=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const mobile=process.argv.includes('--touch'), webgl=process.argv.includes('--webgl');
const stress=process.argv.includes('--stress');
const label=(mobile?'touch':'desktop')+(webgl?'-gl':'-gpu');
const built=process.argv.includes('--built');
const address={host:'127.0.0.1',port:mobile?5568:5567};
const server=built?await preview({build:{outDir:process.env.LOOT_DIST||'node_modules/.loot-build'},preview:address,logLevel:'error'}):
  await createServer({cacheDir:'node_modules/.vite-loot-'+label,server:{...address,watch:null,hmr:false},logLevel:'error'});
if(!built)await server.listen();
let browser;
try {
  browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--enable-unsafe-webgpu']});
  const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1366,height:768},isMobile:mobile,hasTouch:mobile});
  page.setDefaultTimeout(100000);
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});
  page.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(0,320));errors.push(m.text().slice(0,140));}});
  const pic=async id=>page.screenshot({path:'node_modules/.loot-'+label+'-'+id+'.jpg',quality:88});
  // Force the expensive proximity/render-buffer refresh with all 36 cases
  // nearby. This measures the CPU work per refresh, separate from GPU time.
  const measure=async scene=>{
    const stats=await page.evaluate(()=>{
      const g=__game,v=g.lootView,f=v.field,p=g.match.player.pos;
      const old=f.drops.splice(0);
      try{
        for(let i=0;i<36;i++){
          const a=i*Math.PI/18,r=.55+i%6*.52;
          f.spawn(f.award('cache'),{x:p.x+r*Math.cos(a),y:p.y,z:p.z+r*Math.sin(a)});
        }
        const refresh=()=>{v.nextCheck=0;v.update();};
        for(let i=0;i<32;i++)refresh();
        const times=[];
        for(let i=0;i<100;i++){
          const start=performance.now();
          for(let j=0;j<10;j++)refresh();
          times.push((performance.now()-start)/10);
        }
        times.sort((a,b)=>a-b);
        return {actors:g.match.soldiers.length,markers:v.gems.count,meshes:v.group.children.length,
          medianMs:+times[49].toFixed(3),p95Ms:+times[94].toFixed(3)};
      }finally{
        f.drops.splice(0,f.drops.length,...old);
        v.nextCheck=0;v.update();
      }
    });
    console.log(scene,stats);
    assert.equal(stats.markers,36);
    assert.equal(stats.meshes,3);
    if(scene==='Conquest')assert.equal(stats.actors,128);
  };
  const press=async selector=>{
    const btn=page.locator(selector).filter({visible:true}).first();
    await (mobile?btn.tap():btn.click());
  };
  await page.addInitScript(()=>{
    localStorage.setItem('frontline.warcamp.arrival.v1','1');
    localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'low',reducedMotion:true,dynRes:false}));
  });
  const url=server.resolvedUrls.local[0]+'play.html?nowarm&'+(mobile?'touch':'notouch')+(webgl?'&webgl':'');
  await page.goto(url);
  await page.waitForFunction(()=>window.__game?.bootMs>0&&__game.camp);
  const backend=await page.evaluate(()=>__game.gr.backend);
  console.log('Loaded',backend);
  await pic('camp');
  await press('[data-camp="locker:inventory"]:visible');
  await page.waitForSelector('#locker[open]');
  await pic('inventory');
  await press('#locker .lk-tile:has-text("Sentinel")');
  await press('#locker button:has-text("Equip · Primary")');
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('frontline.locker.v1'))?.equipped.primary);
  const profile=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('frontline.locker.v1')));
  const p=await profile();
  assert(p.equipped.primary);
  const equipped=p.items.find(i=>i.id===p.equipped.primary);
  await press('#locker .lk-tabs button:has-text("Garage")');
  await press('#locker .lk-sections button:has-text("Systems")');
  await pic('systems');
  await press('#locker .lk-row:has-text("Ridge suspension") button');
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('frontline.locker.v1')).garage?.rigs.rover?.drive==='springs');
  assert.equal((await profile()).credits,p.credits-42);
  await press('#locker .lk-tabs button:has-text("Workshop")');
  await pic('forge');
  await press('#locker .lk-close');
  if(!mobile){
    await page.keyboard.press('l');
    await page.waitForSelector('#locker[open]');
    await page.keyboard.press('Escape');
    await page.waitForSelector('#locker',{state:'detached'});
  }
  await page.evaluate(teamSize=>{const g=__game;g.startMatch(false,false,{...g.battle,map:'valley',mode:'conquest',teamSize,events:false});},stress?64:8);
  await page.waitForFunction(()=>__game.state==='deploy');
  await page.waitForFunction(name=>document.querySelector('#classInfo .load')?.textContent.includes(name),equipped.name);
  const state=await page.evaluate(()=>{
    const g=__game;
    g.input.fakeLock=true;
    g.deploy();
    const m=g.match, f=g.lootView.field;
    const d=f.drops[0];
    m.player.pos.set(d.x,d.y,d.z);
    return {name:m.player.slots[0].def.name,all:f.drops.length,actors:m.soldiers.length};
  });
  console.log('Deployed',state);
  assert.equal(state.name,equipped.name);
  assert(state.all>0);
  await page.waitForSelector('.loot-pickup:visible');
  if(stress)await measure('Conquest');
  await pic('pickup');
  if(mobile)await press('.loot-pickup:visible');
  else await page.keyboard.press('Semicolon');
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('frontline.locker.v1')).items.length===5);
  if(await page.locator('.loot-find').isVisible())await pic('reveal');
  await page.evaluate(()=>{
    const m=__game.match;
    m.over=true;m.winner=m.player.team;m.endReason='Locker smoke test';
    m.ev.emit('matchEnd',m.winner);
  });
  await page.waitForFunction(()=>__game.lootView.field.summary);
  await page.evaluate(()=>__game.finishMatch(__game.match));
  await press('[data-act=locker]:visible');
  await page.waitForSelector('#locker .lk-body[data-page=records]');
  await pic('report');
  const after=await profile();
  assert.equal(after.items.length,6);
  assert.equal(after.weekly.missions,1);
  await page.reload();
  await page.waitForFunction(()=>window.__game?.bootMs>0&&__game.camp);
  await press('[data-camp="locker:inventory"]:visible');
  assert.equal((await profile()).equipped.primary,equipped.id);
  assert.equal((await profile()).garage.rigs.rover.drive,'springs');
  assert.equal((await profile()).items.length,6);
  await press('#locker .lk-tabs button:has-text("Records")');
  await press('#locker button:has-text("Weekly operation")');
  await pic('operation');
  await press('#locker button:has-text("Deploy · Stage 1")');
  await page.waitForFunction(()=>__game.state==='deploy'&&__game.weekly?.stage===0);
  await page.evaluate(()=>{
    const g=__game;
    g.input.fakeLock=true;g.deploy();
    const m=g.match;
    m.over=true;m.winner=0;m.endReason='Operation settlement';
    m.ev.emit('matchEnd',0);
  });
  await page.waitForFunction(()=>__game.lootView.field.summary);
  const op=await profile();
  assert(Object.keys(op.receipts).some(k=>k.startsWith('weekly-op-')),await page.evaluate(()=>__game.lootView.field.summary));
  assert.equal(op.items.length,8);
  console.log('Operation settled. Starting a Beast Hunt');
  await page.reload();
  await page.waitForFunction(()=>window.__game?.bootMs>0&&__game.camp);
  await press('[data-camp="all-modes"]');
  await press('[data-camp="hunts:contracts"]');
  await press('[data-act="hunt-pick"][data-v="thornback"]');
  await press('[data-act="hunt-start"]');
  await page.waitForFunction(()=>__game.state==='playing'&&__game.match.hunt?.id==='thornback'&&__game.match.time>.35);
  if(stress)await measure('Thornback');
  // Accelerate the battle, then use the same harvest, settlement and craft controls as a player.
  await page.evaluate(()=>{
    const m=__game.match,h=m.hunt;
    h.stun(2);
    h.hit(m.player,430,0);
    h.hit(m.player,h.maxHp,-1);
    for(let i=0;i<38;i++)m.update(.04);
    m.player.pos.copy(h.pos);
    m.player.pos.z+=3;
    m.player.pos.y=m.terrain.heightAt(m.player.pos.x,m.player.pos.z);
    if(!h.canHarvest())throw Error('Hunt setup failed at '+h.state+' · '+h.hp);
  });
  await page.waitForFunction(()=>__game.pc.prompt.includes('Harvest'));
  if(mobile)await press('[data-tb="ctx-E"]');
  else await page.keyboard.press('e');
  await page.waitForSelector('.huntResults .loot-result');
  console.log('Hunt completed. Checking the workshop');
  const harvest=await profile();
  assert(harvest.blueprints.includes('ironfang')&&harvest.materials.hide>=3&&harvest.materials.core>=1);
  assert(harvest.materials.horn>0);
  await pic('hunt');
  await press('.huntResults [data-act=locker]');
  await press('#locker .lk-tabs button:has-text("Workshop")');
  await page.selectOption('#locker [data-filter=filter]','hunt');
  await page.selectOption('#locker [data-filter=status]','ready');
  await page.fill('#locker [data-search]','Thornback');
  const set=page.locator('#locker .lk-tile');
  assert.equal(await set.count(),4);
  await press('#locker .lk-tile:has-text("Amber barricade")');
  await pic('patterns');
  await page.selectOption('#locker [data-filter=filter]','');
  await page.selectOption('#locker [data-filter=status]','');
  await page.fill('#locker [data-search]','Ironfang');
  await page.waitForSelector('#locker .lk-tile[aria-pressed=true] .lk-id b:text-is("The Ironfang")');
  await pic('ironfang');
  await press('#locker .lk-toolbar button:has-text("Craft")');
  await page.waitForFunction(rev=>JSON.parse(localStorage.getItem('frontline.locker.v1')).revision>rev,harvest.revision);
  const crafted=await profile();
  assert.equal(crafted.items.at(-1).named,'ironfang');
  assert.equal(crafted.materials.core,harvest.materials.core-1);
  assert.equal(crafted.materials.hide,harvest.materials.hide-3);
  assert.equal(crafted.credits,harvest.credits-130);
  await press('#locker .lk-tabs button:has-text("Inventory")');
  await press('#locker .lk-tile:has(.lk-id b:text-is("The Ironfang"))');
  await press('#locker .lk-sections button:has-text("3D")');
  await page.waitForSelector('#locker .lk-stand canvas');
  await page.waitForFunction(()=>document.querySelector('#locker .lk-stand canvas')?.width>300);
  await pic('inspect');
  await press('#locker [data-turn="right"]');
  await press('#locker [data-turn="in"]');
  await press('#locker .lk-tile:has-text("Cuirass")');
  await page.waitForSelector('#locker .lk-stand canvas');
  await page.waitForTimeout(180);
  await pic('cuirass');
  await press('#locker .lk-tabs button:has-text("Records")');
  await press('#locker button:has-text("Legendary mission")');
  await page.selectOption('#locker [data-filter=target]','set-hunter');
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('frontline.locker.v1')).target==='set-hunter');
  await pic('legendary');
  await press('#locker button:has-text("Deploy · Legendary")');
  await page.waitForFunction(()=>__game.state==='deploy'&&__game.weekly?.legendary==='set-hunter');
  await page.evaluate(()=>{
    const g=__game;
    g.input.fakeLock=true;g.deploy();
    const m=g.match;
    m.over=true;m.winner=0;m.endReason='Legendary settlement';
    m.ev.emit('matchEnd',0);
  });
  await page.waitForFunction(()=>__game.lootView.field.summary);
  const clear=await profile();
  assert.equal(clear.receipts['legendary-wins'],1,await page.evaluate(()=>__game.lootView.field.summary));
  assert.equal(clear.items.at(-1).set,'hunter');
  assert.equal(clear.items.at(-1).rarity,4);
  assert.deepEqual(errors,[]);
  console.log(label,backend,'OK · equipped, collected, settled, reloaded, advanced operation, harvested, crafted, inspected in 3D and cleared Legendary');
}finally{
  await browser?.close();
  await server.close();
}
