// node tools/portrait-check.mjs http://localhost:5173/play.html
// Use the Warcamp entrance on both the dev server and the published site.
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const target=new URL(process.argv[2] || 'http://localhost:5173/play.html');
target.searchParams.set('camp','');
const out='node_modules/.portrait-check/';
mkdirSync(out,{recursive:true});
const faces={leader:'fox',rifleman:'badger',medic:'rabbit',engineer:'otter',support:'stag',marksman:'owl',scout:'squirrel',crewman:'beaver'};
const browser=await chromium.launch({channel:'chrome',headless:true});
const failures=[];

async function inspect(page,live,label) {
  const rows=live?'#squad .sm':'#classes .card, #depSquad .sq-row';
  await page.waitForFunction(selector=>{
    const entries=[...document.querySelectorAll(selector)];
    return entries.length && entries.every(el=>el.querySelector('img.portrait')?.naturalWidth>0);
  }, rows, {timeout:10000});
  const {issues,counts}=await page.evaluate(({faces,live})=>{
    const g=window.__game;
    const issues=[], counts={};
    const team=g.match.squad.filter(s=>!live || !s.isPlayer).map(s=>s.isPlayer?g.choice.cls:s.cls);
    const groups=live?[['#squad','.sm',team]]:[
      ['#classes .classgrid','.card',Object.keys(faces)],
      ['#depSquad','.sq-row',team],
    ];
    const fits=(inner,outer)=>inner.left>=outer.left-1 && inner.right<=outer.right+1 &&
      inner.top>=outer.top-1 && inner.bottom<=outer.bottom+1;
    const overflow=el=>el.scrollWidth>el.clientWidth+1;
    for (const [selector,rowSelector,expected] of groups) {
      const root=document.querySelector(selector);
      const rows=[...root.querySelectorAll(rowSelector)];
      counts[selector]=rows.length;
      if (!expected.length || rows.length!==expected.length) issues.push(selector+' count '+rows.length+' expected '+expected.length);
      const bounds=root.getBoundingClientRect();
      if (live && root.closest('#hud')) {
        const health=document.querySelector('#vitals').getBoundingClientRect();
        if (bounds.bottom+4>health.top) issues.push('Squad overlaps health panel');
      }
      if (overflow(root)||bounds.left< -1||bounds.right>innerWidth+1) issues.push(selector+' overflow');
      const unique=new Set();
      rows.forEach((row,i)=>{
        const frame=row.querySelector('.portrait-frame'), img=frame?.querySelector('img.portrait');
        const id=faces[row.dataset.v ?? expected[i]];
        const key=selector+' '+id;
        if (!img || !id || img.dataset.portrait!==id || !img.complete || !img.naturalWidth || !img.naturalHeight) {
          issues.push(key+' invalid portrait');
          return;
        }
        unique.add(img.currentSrc);
        if (img.alt!=='' || frame.getAttribute('role')!=='img' || !frame.getAttribute('aria-label')?.trim()) issues.push(key+' missing accessible name');
        const r=row.getBoundingClientRect(), f=frame.getBoundingClientRect(), p=img.getBoundingClientRect();
        if (overflow(row)||overflow(frame)||!fits(r,bounds)||!fits(f,r)||!fits(p,f)) issues.push(key+' exceeds container');
        if (p.width<14 || Math.abs(p.width-p.height)>1 || f.width-p.width>4 || !img.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})) issues.push(key+' image hidden or distorted');
        if (frame.nextElementSibling?.getBoundingClientRect().left<f.right-1) issues.push(key+' overlaps label');
      });
      if (!live && rowSelector==='.card' && unique.size!==expected.length) issues.push('Expected eight different class portraits');
    }
    return {issues,counts};
  },{faces,live});
  console.log(label,counts,issues);
  failures.push(...issues.map(error=>label+' '+error));
}

// Spoil the inline resource, then spoil its successful PNG replacement. Pick a
// class outside this squad because a terminal failure is cached for this page.
async function fallback(page) {
  const slot=await page.evaluate(()=>{
    const used=[...document.querySelectorAll('#depSquad img')].map(img=>img.dataset.portrait);
    return [...document.querySelectorAll('#classes img')].find(img=>!used.includes(img.dataset.portrait)).dataset.portrait;
  });
  const frame=page.locator('#classes .portrait-frame:has(img[data-portrait="'+slot+'"])');
  const label=await frame.getAttribute('aria-label');
  const original=await frame.boundingBox();
  const corrupt=()=>frame.locator('img').evaluate(img=>{img.src='data:,'});
  await corrupt();
  await page.waitForFunction(id=>{
    const img=document.querySelector('#classes img[data-portrait="'+id+'"]');
    return img?.currentSrc.endsWith('/portraits/'+id+'.png') && img.naturalWidth>0;
  },slot,{timeout:10000});
  await corrupt();
  const symbol=page.getByRole('img',{name:label,exact:true});
  await symbol.locator('img').waitFor({state:'detached'});
  assert.ok((await symbol.innerText()).trim(),'Missing class glyph');
  assert.deepEqual(await symbol.boundingBox(),original,'Fallback shifted the class grid');
  await symbol.scrollIntoViewIfNeeded();
  await page.screenshot({path:out+'fallback.jpg',quality:92});
  console.log('PNG and glyph fallback passed for '+slot);
}

async function check(touch,sizes) {
  const url=new URL(target);
  url.searchParams.set('debug','1');
  url.searchParams.set('nowarm','1');
  url.searchParams.set(touch?'touch':'notouch','1');
  const viewport=([width,height])=>({width,height});
  const page=await browser.newPage({viewport:viewport(sizes[0]),hasTouch:touch,isMobile:touch});
  page.setDefaultTimeout(60000);
  page.on('pageerror',e=>failures.push(e.message));
  const activate=selector=>page.locator(selector).first()[touch?'tap':'click']();
  async function capture(size,live) {
    const label=size.join('x')+(live?'-hud':'-deploy');
    await page.setViewportSize(viewport(size));
    await page.evaluate(async live=>{
      await document.fonts.ready;
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      for (const selector of live?['#squad']:['#classes','#depSquad']) {
        document.querySelector(selector).scrollIntoView({block:'nearest'});
      }
    },live);
    await page.screenshot({path:out+label+'.jpg',quality:92});
    await inspect(page,live,label);
  }
  try {
    await page.addInitScript(()=>{
      localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'medium',dynRes:false}));
      localStorage.setItem('frontline.warcamp.arrival.v1','1');
    });
    await page.goto(url.href);
    await page.waitForFunction(()=>window.__game?.camp && __game.state==='menu' && __game.bootMs>0);
    if(!await page.locator('#wc-panel[data-page=command]').isVisible())await activate('#warcamp .wc-bar [data-camp="command"]');
    await activate('#wc-panel [data-camp="mode:conquest"]');
    await page.locator('#classes .card').first().waitFor();
    await capture(sizes[0],false);
    const change='#classes .card:not(.sel):enabled';
    const cls=await page.locator(change).first().getAttribute('data-v');
    await activate(change);
    await page.locator('#classes .card.sel[data-v="'+cls+'"]').waitFor();
    for (const size of sizes.slice(1)) await capture(size,false);
    if (!touch) await fallback(page);
    await activate('#deployBtn');
    await page.waitForFunction(()=>window.__game.state==='playing');
    if (touch) await page.keyboard.press('m'); // Touch HUD lists squadmates in the tactical map.
    await page.locator('#squad .sm').first().waitFor();
    for (const size of [...sizes].reverse()) await capture(size,true);
  } catch(e) {
    await page.screenshot({path:out+(touch?'touch':'desktop')+'-failure.jpg'}).catch(()=>{});
    failures.push(String(e));
    console.error(e);
  } finally { await page.close(); }
}

try {
  await check(false,[[1920,1080],[1366,768],[1024,640]]);
  await check(true,[[844,390],[667,320]]);
} finally { await browser.close(); }
assert.deepEqual(failures,[]);
console.log('Portrait checks passed. Captures in '+out);
