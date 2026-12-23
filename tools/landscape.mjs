// Run with node tools/landscape.mjs and the optional Playwright Core install.
import {createRequire} from 'node:module';
import {createServer} from 'vite';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const {chromium} = require(require.resolve('playwright-core', {
  paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']
}));
const server = await createServer({server:{host:'127.0.0.1',port:5294,hmr:false,watch:null},logLevel:'error'});
await server.listen();
let browser;
const errors = [];
try {
  browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  for (const [touch, sizes] of [
    [true, [[568,320],[667,320],[844,390],[932,430]]],
    [false, [[1024,576],[1024,768],[1280,720],[1366,768],[1920,1080],[2560,1440],[3421,1282],[3440,1440],[3840,2160]]]
  ]) {
    const page = await browser.newPage({isMobile:touch,hasTouch:touch});
    page.on('pageerror',error=>errors.push(error.message));
    await page.addInitScript(()=>{
      localStorage.setItem('frontline.warcamp.arrival.v1','1');
      // Limit 3D buffer allocations during repeated 4K resizes. DOM pixels stay native.
      localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'low',autoQuality:false,renderScale:.55,dynRes:false}));
    });
    await page.goto(server.resolvedUrls.local[0]+'play.html?camp&nowarm&webgl',{waitUntil:'commit',timeout:150000});
    await page.waitForFunction(()=>window.__game?.camp && __game.bootMs>0,null,{timeout:180000});
    await page.addStyleTag({content:'*{animation:none!important;transition:none!important}'});
    for (const [width,height] of sizes) {
      await page.setViewportSize({width,height});
      // Warcamp restores its root on the first game tick after a modal closes.
      await page.waitForSelector('#warcamp:not([hidden])',{state:'attached'});
      {
        const metrics=await page.evaluate(async()=>{
          const {camp}=__game;
          await document.fonts.ready;
          const font=selector=>parseFloat(getComputedStyle(document.querySelector(selector)).fontSize);
          const campSize=font('#warcamp');
          camp.open('command',true);
          document.querySelector('.wt-tools [data-camp=shop] span').lastChild.textContent='999,999';
          const tableSize=font('#wc-panel');
          const boxes=['#wc-rail','.wt-layout','.wt-tools','.wt-character','.wt-play']
            .map(selector=>document.querySelector(selector).getBoundingClientRect());
          const [rail,board,tools,hero,play]=boxes;
          return {campSize,tableSize,toolbar:font('.wt-tools button'),
            aligned:Math.abs(rail.top-board.top)<1,
            fits:boxes.every(r=>r.width&&r.height&&r.top>=0&&r.left>=0&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1)
              && tools.bottom<=hero.top && board.right<=Math.min(tools.left,hero.left,play.left)};
        });
        console.log(width,'camp',metrics);
        if((!touch && (metrics.tableSize>metrics.campSize+.01||metrics.campSize>16))||!metrics.aligned||!metrics.fits)
          errors.push({width,metrics});
        if(process.argv.includes('--captures')&&[1024,1366,3421].includes(width))
          await page.screenshot({path:'node_modules/.landscape-check/table-'+width+'.jpg'});
      }
      const result = await page.evaluate(async()=>{
        const {camp,ui} = window.__game;
        const failures = [];
        const checks = {};
        function measure(name,box) {
          const r = box.getBoundingClientRect();
          checks[name] = [Math.round(r.width),Math.round(r.height),box.scrollHeight-box.clientHeight];
          if (!r.width || !r.height || r.x < -1 || r.y < -1 || r.right > innerWidth+1 || r.bottom > innerHeight+1)
            failures.push(name+' outside viewport '+JSON.stringify(r));
          if (box.scrollWidth>box.clientWidth+2)
            failures.push(name+' horizontal overflow '+(box.scrollWidth-box.clientWidth));
        }
        const menu = document.getElementById('menu');
        menu.classList.add('show');
        measure('menu',menu);
        menu.classList.remove('show');
        const panel = document.getElementById('wc-panel');
        for (const name of ('command quick map march bench hearth companion projects archive lodge shop stitches celebrations '+
          'tailor armory barracks rangebook training market board hall workshop infirmary fire motor mechs social gate').split(' ')) {
          camp.open(name,true);
          measure('camp/'+name,panel);
        }
        const modal = document.getElementById('modalBox');
        for (const name of ('settings keys about battle class kits arsenal abilities stats ops realm scen browse packages custom lists '+
          'training hunts workshop mechBattles mech zombies iron frontier frontierLodge frostfall story journal').split(' ')) {
          ui.openModal(name);
          if (name==='journal') {
            // The first opening also loads the journal stylesheet asynchronously.
            const deadline = performance.now()+15000;
            while (modal.dataset.page==='loading' && performance.now()<deadline)
              await new Promise(resolve=>setTimeout(resolve,50));
            if (modal.dataset.page!=='journal') failures.push('Journal did not mount');
          }
          measure(name,modal);
          if (name==='battle' && modal.querySelector('.maps').clientHeight < 60)
            failures.push('Battlefield cards collapsed');
          if (name==='training') measure('start drill',modal.querySelector('.tg-launch'));
          if (name==='settings') {
            for (const button of modal.querySelectorAll('nav button')) {
              button.click();
              measure('settings/'+button.textContent,modal.querySelector('.settings-page:not([hidden])'));
            }
          }
        }
        ui.closeModal();
        const pause = document.getElementById('pause');
        pause.classList.add('show');
        measure('pause',pause.firstElementChild);
        pause.classList.remove('show');
        return {checks,failures};
      });
      console.log(width+'x'+height,Object.keys(result.checks).length,'layouts',result.failures);
      if (process.argv.includes('--details')) console.table(result.checks);
      errors.push(...result.failures);
    }
    await page.evaluate(()=>window.__game.startMatch(false,true));
    await page.waitForSelector('#deploy.show',{timeout:90000});
    for (const [width,height] of sizes) {
      await page.setViewportSize({width,height});
      const failures = await page.evaluate(()=>{
        const {ui,match} = window.__game;
        const issues = [];
        function check(selector) {
          const el = document.querySelector(selector);
          const r = el.getBoundingClientRect();
          if (!r.width || !r.height || r.left < -1 || r.top < -1 ||
              r.right > innerWidth+1 || r.bottom > innerHeight+1 || el.scrollWidth>el.clientWidth+2)
            issues.push(selector+' '+JSON.stringify(r)+' overflow '+(el.scrollWidth-el.clientWidth));
        }
        check('#deploy');
        check('#deployBtn');
        ui.shop.show();
        check('#matchShop');
        ui.shop.close();
        ui.command.show(true);
        check('#command');
        ui.command.show(false);
        ui.openModal('squads');
        check('#modalBox');
        check('.sqm-main');
        ui.closeModal();
        ui.setMap(true);
        check('#mapOverlay');
        ui.setMap(false);
        ui.setScoreboard(true);
        check('#scoreboard');
        ui.setScoreboard(false);
        ui.showResults(match);
        check('#results');
        document.getElementById('results').classList.remove('show');
        return issues;
      });
      console.log(width+'x'+height,'match',failures);
      errors.push(...failures);
    }
    // Render sample end states without recording rewards or ending the live match.
    for (const report of ['night','hunt','frontier','frost']) {
      await page.evaluate(async report=>{
        const g=window.__game, {ui,match}=g, el=document.getElementById('results');
        const sample=Object.create(match);
        sample.endReason='Time expired';
        if (report==='night') {
          sample.zombies={difficulty:'normal',powers:2,kills:42,cleared:4,waves:8,best:12};
          ui.zombieResults(g,sample);
        } else if (report==='hunt') {
          const {BEAST_IDS,loadHunter}=await import('/src/core/Hunts.ts');
          ui.hunts.results(g,{id:BEAST_IDS[0],next:loadHunter(),won:false,saved:true,xp:0,breaks:1,elapsed:150});
        } else if (report==='frontier') {
          sample.frontier={order:ui.frontiers.order,keeps:[1,1],scores:[30,42],banks:[{},{}],contracts:[],personal:0,xp:12};
          ui.frontiers.results(g,sample,true);
        } else {
          const {FROST_MISSIONS}=await import('/src/core/Frostfall.ts');
          const report={mission:FROST_MISSIONS[0].id,result:'extracted',secured:[],lost:[],time:120,distance:620,kills:1,value:0,xp:10,credits:0,rep:2};
          ui.frostPanel.results({frost:{ledger:{state:{report}}},returnsToCamp:true},el);
        }
      },report);
      for(const [width,height] of sizes) {
        await page.setViewportSize({width,height});
        const issues=await page.evaluate(()=>[...document.querySelectorAll('#results, #results :is(.hnRecap,.huntBook,.wfBook,.ffBook,footer,.acts)')]
          .filter(el=>el.scrollWidth>el.clientWidth+2 || el.getBoundingClientRect().width>innerWidth+1)
          .map(el=>el.className+' overflow '+(el.scrollWidth-el.clientWidth)));
        if(issues.length)errors.push({report,width,height,issues});
        if(process.argv.includes('--captures') && [568,1366].includes(width))
          await page.screenshot({path:'node_modules/.landscape-check/'+report+'-'+width+'.jpg'});
      }
    }
    await page.evaluate(()=>{ __game.deploy(); __game.pause(); });
    await page.waitForFunction(()=>__game.state==='paused');
    for (const screen of ['pack','field-emotes','photo','editor','open','layers','io']) {
      await page.evaluate(async screen=>{
        const g=window.__game;
        if (screen==='editor') {
          g.closePhoto();
          await g.openEditor();
        } else if (screen==='photo') {
          g.ui.closeModal();
          g.openPhoto();
        } else if (g.state==='editor') g.editor.setModal(screen);
        else g.ui.openModal(screen);
      },screen);
      for (const [width,height] of sizes) {
        await page.setViewportSize({width,height});
        const issues=await page.evaluate(screen=>{
          const selectors=screen==='photo'?['#photoMode > div','#photoMode footer']:
            screen==='editor'?['#edTop','#edBar']:['open','layers','io'].includes(screen)?['#edModal']:['#modalBox'];
          const issues=[];
          for(const selector of selectors){
            const el=document.querySelector(selector);
            const r=el.getBoundingClientRect();
            if(!r.width || !r.height || r.x < -1 || r.y < -1 || r.right>innerWidth+1 || r.bottom>innerHeight+1 ||
              (el.scrollWidth>el.clientWidth+2 && getComputedStyle(el).overflowX!=='auto'))
              issues.push(selector+' '+JSON.stringify(r)+' overflow '+(el.scrollWidth-el.clientWidth));
          }
          return issues;
        },screen);
        if(issues.length)errors.push({screen,width,height,issues});
        if(process.argv.includes('--captures') && [568,1366].includes(width))
          await page.screenshot({path:'node_modules/.landscape-check/'+screen+'-'+width+'.jpg'});
      }
      console.log(screen,errors.length,'cumulative issues');
      if(screen==='editor' && touch) {
        await page.locator('[data-ed=tool][data-v=road]').click();
        await page.evaluate(()=>__game.editor.clickGround(10,10));
        await page.locator('[data-ed=road-cancel]').click();
        await page.waitForSelector('[data-ed=road-cancel]',{state:'detached'});
        await page.evaluate(()=>{__game.editor.clickGround(10,10);__game.editor.clickGround(40,40)});
        await page.locator('[data-ed=road-finish]').click();
        await page.waitForSelector('[data-ed=road-finish]',{state:'detached'});
      }
    }
    await page.close();
  }
  assert.deepEqual(errors,[]);
} finally {
  await browser?.close();
  await server.close();
}
