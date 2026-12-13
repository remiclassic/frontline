// Exercise the developer tools and play.html in an isolated profile.
import { createRequire } from 'node:module';
import { strict as assert } from 'node:assert';
import { writeFileSync, mkdirSync } from 'node:fs';
import { createServer, preview } from 'vite';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const out=process.env.FRONTLINE_CHECK_DIR??'docs/realms/';
mkdirSync(out,{recursive:true});
const server=await createServer({cacheDir:'node_modules/.vite-realms-check',server:{watch:null,hmr:false,port:5260,host:'127.0.0.1'},logLevel:'error'});
await server.listen();
const browser=await chromium.launch({channel:'chrome'});
const root=server.resolvedUrls.local[0];
const built=process.argv.includes('--production')?await preview({configFile:false,preview:{port:5280,host:'127.0.0.1'}}):null;
const webgl=process.argv.includes('--webgl'), api=webgl?'gl':'gpu';
const report={errors:[]};
try {
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  page.setDefaultTimeout(120000);
  page.on('pageerror',e=>report.errors.push(e.message));
  page.on('response',response=>{if(response.status()>=400)report.errors.push(response.status()+' '+response.url())});
  page.on('console',m=>{if(m.type()==='error'||/validationerror|shader_error|context_lost|post-processing failed|destroyed texture/i.test(m.text()))report.errors.push(m.text().slice(0,500))});
  const flags=webgl?'&webgl':'';
  const app=built?.resolvedUrls.local[0]??root;
  if(process.argv.includes('--gallery')){
    await page.goto(app+'docs/realms/index.html');
    const images=await page.evaluate(async()=>{
      const photos=[...document.querySelectorAll('#list a')];
      const keys=photos.map(a=>a.hash.slice(1));
      const pairs=photos.filter(a=>a.textContent.includes('Before')).map(a=>a.hash.slice(1));
      const check=async url=>{
        const img=new Image();
        img.src=url;
        await img.decode();
        if(img.naturalWidth!==1280||img.naturalHeight!==720) throw Error(url);
      };
      await Promise.all([...keys.map(k=>check('after/'+k+'.jpg')),...pairs.map(k=>check('before/'+k+'.jpg'))]);
      return {total:keys.length,pairs:pairs.length};
    });
    assert.deepEqual(images,{total:33,pairs:14});
    await page.screenshot({path:out+'gallery.jpg',quality:90});
    await page.getByRole('button',{name:'After',exact:true}).click();
    assert.equal(await page.locator('#range').inputValue(),'0');
    await page.locator('#filter').selectOption('iron');
    await page.locator('a[href="#station"]').click();
    await page.waitForFunction(()=>document.querySelector('#after').src.endsWith('/station.jpg'));
    assert.ok(await page.locator('#range').isHidden());
    await page.setViewportSize({width:390,height:820});
    assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth));
    await page.setViewportSize({width:1280,height:720});
    report.gallery=images;
    console.log('gallery',images);
  }
  await page.goto(app+'review.html?scene=camp&quality=high&nowarm'+flags);
  await page.waitForFunction(()=>!!window.review?.game?.fixedCam);
  await page.waitForTimeout(800);
  const before=await page.evaluate(()=>window.review.game.fixedCam.x);
  await page.keyboard.down('w');await page.waitForTimeout(320);await page.keyboard.up('w');
  const after=await page.evaluate(()=>window.review.game.fixedCam.x);
  assert.ok(after<before);
  await page.getByLabel('Sun path').fill('18.5');
  await page.getByLabel('Tree range').fill('1.1');
  await page.getByLabel('Field of view').fill('60');
  await page.getByText('Bookmark view').click();
  const bookmark=page.url();
  assert.ok(bookmark.includes('view=')&&bookmark.includes('hour=18.5'));
  await page.reload();await page.waitForFunction(()=>!!window.review?.game?.fixedCam);
  await page.waitForTimeout(800);
  const pose=await page.evaluate(()=>{
    const g=window.review.game;
    return {x:g.fixedCam.x,hour:g.gr.hour,fov:g.gr.camera.fov,near:g.world.veg.r.near};
  });
  assert.ok(Math.abs(pose.x-after)<.05);
  assert.equal(pose.hour,18.5);assert.equal(pose.fov,60);assert.equal(pose.near,44);
  await page.screenshot({path:out+'studio-'+api+'.jpg',quality:90});
  const download=page.waitForEvent('download');
  await page.getByText('Save PNG').click();
  assert.ok((await download).suggestedFilename().endsWith('.png'));
  report.studio={pose,exported:true};
  console.log('studio',api,pose);
  await page.goto(app+'play.html?classic&debug&nowarm'+flags);
  await page.waitForSelector('[data-act=play]:visible');
  await page.evaluate(()=>{
    const g=window.__game;
    g.startMatch(false,false,{...g.battle,map:'valley',seed:93,teamSize:12,mode:'conquest'});
  });
  await page.waitForSelector('#deployBtn:visible');
  await page.locator('#deployBtn').click();
  await page.waitForSelector('#hud.show');
  await page.evaluate(()=>window.__game.settings.set('dynRes',false));
  report.quality=[];
  for(const quality of ['low','medium','high','ultra','medium']){
    const start=await page.evaluate(quality=>{
      window.__game.settings.set('quality',quality);
      return window.__game.match.time;
    },quality);
    const expected={low:'off',medium:'grade',high:'grade + bloom',ultra:'grade + bloom + ambient occlusion'}[quality];
    await page.waitForFunction(({start,expected})=>window.__game.match.time>start+.5 &&
      window.__game.gr.postActive===expected,{start,expected},{timeout:30000});
    const row=await page.evaluate(()=>{
      const g=window.__game;
      return {backend:g.gr.backend,quality:g.settings.data.quality,mode:g.state,time:g.match.time,post:g.gr.postActive,
        draws:g.gr.frameCalls,tris:g.gr.frameTris,resolution:g.gr.renderSize(),hour:g.gr.hour};
    });
    console.log(row.quality,row.backend,row.post,row.draws,row.tris);
    assert.equal(row.mode,'playing');
    assert.ok(row.draws>10 && row.tris>10000 && !row.post.includes('failed'));
    report.quality.push(row);
  }
  assert.ok(report.quality.at(-1).hour>report.quality[0].hour);
  await page.screenshot({path:out+'playing-'+api+'.jpg',quality:94});
  report.integrationBuild=built?'production':'dev';
  await page.goto((built?.resolvedUrls.local[0]??root)+'play.html?selftest'+flags);
  await page.waitForFunction(()=>window.__selftest!==undefined,null,{timeout:180000});
  report.integration=await page.evaluate(()=>window.__selftest);
  const failures=report.integration.filter(t=>!t.ok);
  console.log('selftest',report.integration.length,'checks',failures);
  assert.deepEqual(failures,[]);
  assert.deepEqual([...new Set(report.errors)],[]);
} finally {
  writeFileSync(out+'checks-'+api+'.json',JSON.stringify(report,null,2)+'\n');
  await browser.close(); await server.close();await built?.close();
}
