// Run with node tools/hud-audit.mjs and the optional Playwright Core install.
import {createRequire} from 'node:module';
import {createServer} from 'vite';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const {chromium} = require(require.resolve('playwright-core', {
  paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']
}));
const server = await createServer({server:{host:'127.0.0.1',port:5297,hmr:false,watch:null},logLevel:'error'});
await server.listen();
let browser;
const errors = [];
let checks=0;
try {
  browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  for (const [touch, sizes] of [
    [true, [[568,320],[667,320],[844,390],[932,430]]],
    [false, [[1024,576],[1366,768],[1920,1080],[2560,1440],[3440,1440]]]
  ]) {
    const page = await browser.newPage({isMobile:touch,hasTouch:touch});
    page.on('pageerror',error=>errors.push(error.message));
    const url=server.resolvedUrls.local[0];
    await page.route('**/seed',r=>r.fulfill({contentType:'text/html',body:'<!doctype html>'}));
    await page.goto(url+'seed');
    const modes=await page.evaluate(async()=>{
      const {newProfile,validProfile,LOCKER_KEY}=await import('/src/loot/Store.ts');
      const {acquire,roll,BAG_CAP,STASH_CAP,PENDING_CAP}=await import('/src/loot/Economy.ts');
      const {NAMED,SETS}=await import('/src/loot/Catalog.ts');
      const {MODES,CLASSES}=await import('/src/config.ts');
      const {Career,MEDALS,ACHIEVEMENTS}=await import('/src/core/Career.ts');
      const {newHunter,HUNTER_KEY,validHunter}=await import('/src/core/Hunts.ts');
      const {storyKey,freshStory,chapterIds,reportIds,validStory}=await import('/src/core/StorySave.ts');
      const story=freshStory();
      story.selected='16';
      story.choices={repair:'mast',train:'printers',seal:'public',basin:'orchard'};
      for(const id of [...chapterIds,...reportIds])
        story.progress[id]={solved:true,done:true,assisted:false,battles:['08','D02'].includes(id)?2:1,losses:0};
      if(!validStory(story))throw Error('Invalid story');
      localStorage.setItem(storyKey,JSON.stringify(story));
      const {DRILL_IDS}=await import('/src/core/Training.ts');
      localStorage.setItem('frontline.training.v1',JSON.stringify({done:DRILL_IDS,featured:'Crown'}));
      const hunter=newHunter();
      hunter.xp=999999;
      for(const k in hunter.inventory)hunter.inventory[k]=999;
      for(const record of Object.values(hunter.records))Object.assign(record,{attempts:100,wins:100,best:90,broken:7,crafted:true});
      if(!validHunter(hunter))throw Error('Invalid hunter');
      localStorage.setItem(HUNTER_KEY,JSON.stringify(hunter));
      const p=newProfile('audit');
      p.expeditions={blackwake:{xp:5000,training:{warden:3,chorus:3},clears:{story:5,normal:10,veteran:15},divers:15,vaults:10,trials:20}};
      p.collection=Object.keys(NAMED);
      p.history=Array.from({length:30},(_,n)=>'Boss chest · Legendary expedition '+n+' · Overflow recycled · +100 XP · +115 credits');
      p.xp=999650;p.credits=9999999;
      p.blueprints=[...Object.keys(NAMED),...Object.keys(SETS)];
      for(const key in p.materials)p.materials[key]=99999;
      for(const key in p.supplies)p.supplies[key]=20;
      p.specs={assault:5,commander:5,hunter:5,driver:5,medic:5};
      const {SLOTS}=await import('/src/loot/Types.ts');
      const {POWERS}=await import('/src/sim/Powers.ts');
      const secondPower=Object.keys(POWERS).find(id=>id!=='mending');
      for(const slot of SLOTS){
        const opts=slot==='skill1'?{baseId:'mending'}:slot==='skill2'?{baseId:secondPower}:{};
        const item=roll(p,'Expedition','equipped-'+slot,{slot,...opts,rarity:slot==='primary'?6:4});
        acquire(p,item);
        p.equipped[slot]=item.id;
      }
      while(p.next<=BAG_CAP+STASH_CAP+PENDING_CAP)
        acquire(p,roll(p,'Legendary expedition','reward-'+p.next,{risk:3,rarity:5+p.next%2}),true);
      if(!validProfile(p))throw Error('Invalid profile');
      localStorage.setItem(LOCKER_KEY,JSON.stringify(p));
      const c=new Career();
      c.data.xp=999999;
      for(const k in CLASSES)c.data.classXp[k]=50000;
      for(const k in MEDALS)c.data.medals[k]=999;
      for(const k in ACHIEVEMENTS)c.data.achievements[k]=Date.now();
      if(!c.save())throw Error('Career save failed');
      return Object.keys(MODES);
    });
    await page.goto(url+'play.html?map=valley&nowarm&webgl&'+(touch?'touch':'notouch'),{waitUntil:'commit',timeout:150000});
    await page.waitForFunction(()=>window.__game?.bootMs>0,null,{timeout:180000});
    await page.addStyleTag({content:'*{animation:none!important;transition:none!important}'});
    assert.deepEqual(await page.evaluate(async()=>{
      const g=__game;
      if(!(await import('/src/render/creatures/Culture.ts')).WOODLAND)throw Error('Expected Woodland cast');
      g.choice.cls='leader';
      g.input.fakeLock=true;
      const p=(await import('/src/loot/Store.ts')).readProfile();
      return [g.state,!!g.touch,g.career.data.xp,p.items.length,p.pending.length];
    }),['menu',touch,999999,216,72]);
    await page.evaluate(async()=>{
      const {Locker}=await import('/src/ui/Locker.ts');
      window.locker=new Locker();
      locker.open();
    });
    for(const name of ['Inventory','Stash','Records','Loadout','Skills','Workshop','Merchant','Garage']){
      await page.locator('.lk-tabs button').filter({hasText:name}).first().click();
      for(const [width,height] of sizes){
        await page.setViewportSize({width,height});
        const bad=await page.evaluate(()=>[...document.querySelectorAll('#locker,.lk-main,.lk-body,[data-pane],[data-scroll],.lk-tabs button,.lk-toolbar,.lk-sections,.lk-tile,.lk-row,.lk-hero,#locker header,#locker footer')]
          .filter(el=>el.offsetWidth&&(el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2&&!['auto','scroll'].includes(getComputedStyle(el).overflowY)))
          .map(el=>[el.className,el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight]));
        if(bad.length)console.log(name,width,bad.slice(0,2)),errors.push([name,width,bad[0]]);
      }
    }
    await page.evaluate(()=>locker.close());
    const scenarios=['conquest',...modes.filter(x=>x!=='conquest'),'frost','night','nightmare','frontier','hunt','frostfang','stonemaw','training'];
    const only=process.argv.find(arg=>arg.startsWith('--only='))?.slice(7).split(',');
    if(only)for(const mode of only)assert.ok(scenarios.includes(mode),mode);
    for(const mode of only??scenarios){
      console.log('starting',mode);
      await page.evaluate(async mode=>{
        const g=__game;
        if(g.match)g.quit();
        if(mode==='frost'){
          const {Frostfall,FROST_CONTRACTS}=await import('/src/core/Frostfall.ts');
          const {frostEntries}=await import('/src/world/Frostfall.ts');
          const f=new Frostfall();
          if(!f.start(FROST_CONTRACTS[0].id,true,frostEntries[0].name).ok)throw Error('Frostfall start failed');
          g.startFrostfall(f);
        }else if(mode==='nightmare'){
          const {HollowNight,hollowKey}=await import('/src/core/HollowNight.ts');
          localStorage.setItem(hollowKey,JSON.stringify({powers:3,escapes:['story','normal','nightmare'],equipped:false}));
          g.hollow=new HollowNight();
          g.startZombies('nightmare');
          const z=g.match.zombies;
          z.phase='boss';z.cleared=z.wave=z.waves;z.timer=0;
          z.raiseSovereign();
          if(!z.crown||!z.boss)throw Error('Nightmare boss or crown missing');
        }else if(mode==='night')g.startZombies('normal');
        else if(mode==='frontier')g.startFrontier(g.ui.frontiers.order);
        else if(['hunt','frostfang','stonemaw'].includes(mode))g.startHunt(mode==='hunt'?'thornback':mode);
        else {
          const {MECH_MAP_IDS}=await import('/src/world/maps/index.ts');
          const map=mode.startsWith('mech')?MECH_MAP_IDS[0]:['duel','breakthrough'].includes(mode)?'titans-reach':mode==='skyfall'?'ravenspike':'valley';
          g.startMatch(mode==='training',false,{...g.battle,mode,map});
          if(mode!=='training'&&g.match.battle.mode!==mode)throw Error('Mode fallback '+mode);
        }
        if(g.state==='deploy')g.deploy();
      },mode);
      await page.waitForFunction(()=>__game.state==='playing',null,{timeout:15000});
      if(mode==='conquest')await page.evaluate(async()=>{
        const g=__game,v=g.lootView;
        const {grantReward,previewReward}=await import('/src/loot/Rewards.ts');
        const award={source:'boss',map:'valley',risk:3,faction:'nwc',complete:true,won:true,support:10};
        for(let n=0;n<20000;n++){
          award.id='audit-boss-'+n;
          if(previewReward(v.profile,award).rarity===6)break;
        }
        const result=grantReward(award);
        if(!result.ok||result.prize.item.rarity!==6)throw Error(result.message);
        window.prize=result.prize;
        for(let i=0;i<3;i++)v.field.spawn(v.field.award('cache'),g.match.player.pos);
        v.nextCheck=0;v.update();
        if(v.prompt.hidden)throw Error('Missing pickup');
        const {item,xp,message}=result.prize;
        v.reveal(item,false,xp,message);
        v.revealUntil=Infinity;
      });
      for(const [width,height] of sizes){
        await page.setViewportSize({width,height});
        for(const scale of [1,1.5]){
          const result=await page.evaluate(({scale,mode})=>{
            const g=__game;
            if(mode==='training'&&g.touch)g.pc.prompt='[E] Enter Warden Armored Vehicle';
            g.touch?.update();g.ui.frame(.2);
            g.settings.data.hudScale=scale;
            g.access.layoutHud();
            const list=[];
            for(const el of document.querySelectorAll('.t-stick,.ability-shield,#touch .crown-stock,.sky-banner,.sky-hint,.loot-pickup,.loot-find,.hud-top,#modeLine,#compass,#minimap,#radio,#killfeed,#fieldStatus,#vitals,#weapon,#mechCall,#prompt,#hint,#toast,#train,#hollowHud,#hollowCrew,#huntHud,#ffHud,#wfHud,#ironStatus,#ironTouch,#abilityBar,#vehHud,#touch .t-btn')){
              if(!el.checkVisibility({opacityProperty:true,visibilityProperty:true}))continue;
              const {x,y,width:w,height:h}=el.getBoundingClientRect();
              // The map and swap hit targets intentionally cover their respective displays.
              if(!w||!h||el.id===(g.touch?'fieldStatus':'vitals')||el.closest('.t-map,.t-swap'))continue;
              list.push([el.id||el.className,...[x,y,w,h].map(Math.round)]);
            }
            return list;
          },{scale,mode});
          assert.ok(result.length,mode+' HUD missing');
          if(touch&&mode==='training')assert.ok(result.some(([name])=>name==='t-btn ctx'),'Training action missing');
          checks++;
          for(const [i,[a,x,y,w,h]] of result.entries()){
            if(x < -1||y < -1||x+w>width+1||y+h>height+1)errors.push([mode,width,scale,a,'bounds']);
            for(const [b,l,t,u,v] of result.slice(i+1)){
              if(Math.min(x+w,l+u)-Math.max(x,l)>2&&Math.min(y+h,t+v)-Math.max(y,t)>2){
                console.log(mode,width,scale,a,b);
                errors.push([mode,width,scale,a,b]);
              }
            }
          }
          if(scale===1&&(width===568||width===1024)&&(['conquest','mechcontrol','duel','breakthrough','frontier','hunt','frost','skyfall','training'].includes(mode)||process.argv.includes('--captures')))await page.screenshot({path:'node_modules/.hud-check/'+mode+width+'.jpg'});
        }
      }
      await page.evaluate(()=>{__game.settings.data.hudScale=1;__game.access.layoutHud()});
      if(mode==='conquest')await rewards(page,sizes);
    }
    console.log(touch?'Mobile':'Desktop',checks,'cumulative HUD checks',errors.length,'issues');
    await page.close();
  }
  assert.deepEqual(errors,[]);
} finally {
  await browser?.close();
  await server.close();
}

async function rewards(page,sizes){
  const summary=await page.evaluate(async()=>{
    const g=__game;
    const {rankOf,MEDALS,ACHIEVEMENTS}=await import('/src/core/Career.ts');
    const {item,summary}=window.prize;
    g.lootView.reportItem=item;
    g.lootView.field.summary=summary;
    g.state='results';
    g.ui.hud(false);g.lootView.update();
    g.match.winner=g.match.player.team;
    g.ui.showResults(g.match,{rank:rankOf(g.career.data.xp),xp:12500,laurels:1500,medals:Object.keys(MEDALS),
      achievements:Object.keys(ACHIEVEMENTS).slice(0,8),dailyDone:['Complete three expeditions','Secure ten objectives']});
    return summary;
  });
  console.log('reward',summary);
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height});
    const bad=await page.evaluate(()=>{
      const item=document.querySelector('#results .loot-result');
      item.scrollIntoView({block:'center'});
      return [...document.querySelectorAll('#results,#results .recap,#results .loot-result,#results .acts button,#results .medal,#results .xp')]
        .filter(el=>{
          const r=el.getBoundingClientRect();
          return el.scrollWidth>el.clientWidth+2||r.left< -1||r.right>innerWidth+1||
            (el.matches('.acts button,.loot-result')&&(r.top<0||r.bottom>innerHeight+1));
        }).map(el=>el.className);
    });
    if(bad.length)errors.push(['rewards',width,bad]);
    if([568,1024].includes(width))await page.screenshot({path:'node_modules/.hud-check/rewards'+width+'.jpg'});
  }
}
