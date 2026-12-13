// Chrome rendering regression. Compare exactly the same third-person pose as
// the number of registered actor parts passes the current texture capacity.
import { createRequire } from 'node:module';
import { strict as assert } from 'node:assert';
import { mkdirSync } from 'node:fs';
import { createServer, preview } from 'vite';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const webgl=process.argv.includes('--webgl');
const size=Number(process.env.FIELD_SIZE||20);
assert.ok([20,32,50].includes(size),'Set FIELD_SIZE to 20, 32 or 50 to cross the old actor limit');
const dir='node_modules/.iron-check/actors-'+(webgl?'gl':'gpu')+'-'+size;
mkdirSync(dir,{recursive:true});
const live=process.env.FIELD_SITE;
const config={port:webgl?5864:5863,host:'127.0.0.1'};
const server=live?null:process.env.FIELD_BUILD?await preview({configFile:false,build:{outDir:process.env.FIELD_BUILD},preview:config}):
  await createServer({cacheDir:dir+'/vite',server:{...config,hmr:false,watch:null},logLevel:'error'});
if(server?.listen)await server.listen();
const base=live??server.resolvedUrls.local[0];
let browser;
try{
  browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:1200,height:675}});
  page.setDefaultTimeout(75000);
  const errors=[];
  page.on('pageerror',e=>{console.error(e.stack);errors.push(e.message);});
  page.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&/texture|binding|buffer/i.test(m.text()))console.log(m.text().slice(0,240))});
  await page.addInitScript(q=>localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:q,lod:'full',autoQuality:false,dynRes:false,hints:false})),webgl?'low':'high');
  await page.goto(base+'play.html?colossus&notouch&actors'+(webgl?'&webgl':''));
  await page.click('[data-act=iron-size][data-v="'+size+'"]');
  await page.click('[data-act=iron-play]');
  await page.waitForFunction(()=>__game.state==='deploy'&&!document.querySelector('#deployBtn').disabled);
  await page.click('#deployBtn');
  const info=()=>page.evaluate(()=>{
    const g=__game,m=g.match,b=g.views.batch,p=b.pools[0];
    return {backend:g.gr.backend,t:Math.round(m.time*10)/10,x:Math.round(m.player.pos.x),n:p.inst,capacity:p.maxInst,verts:p.verts,draws:p.mesh._multiDrawCount,visible:b.shown,rigs:g.views.soldiers.filter(v=>v.rig).length,third:m.player.showBody};
  });
  const shot=async(name)=>{
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))));
    console.log(name,await info());
    return page.screenshot({path:dir+'/'+name+'.png'});
  };
  await page.waitForFunction(()=>__game.match.time>1);
  const initial=(await info()).capacity;
  await shot('spawn');
  // Run along the escort lane through the first ranks.
  await page.keyboard.down('Shift');
  await page.keyboard.down('w');
  await page.waitForFunction(()=>__game.match.time>5);
  await page.keyboard.up('w');
  await page.keyboard.up('Shift');
  await shot('run');
  await page.evaluate(()=>{
    const g=__game,m=g.match;
    g.debug.skip(17);
    m.player.pos.set(-535,m.terrain.heightAt(-535,-24),-24);
    g.pc.yaw=-1.75;g.pc.pitch=.03;
  });
  await page.waitForFunction(()=>__game.match.time>25);
  await shot('trench');
  const current=await info();
  assert.equal(current.capacity,initial,'Full-detail cast exhausted the initial instance budget');
  assert.ok(current.third && current.n>1024,'Expected a third-person crowd past the old capacity');
  await page.evaluate(()=>{
    const g=__game;
    // Keep the very same render pass active. Switching targets could mask a
    // stale texture binding by compiling a clean pass for the screenshot.
    g.frame=()=>g.gr.render();
    document.getElementById('ui').style.setProperty('display','none','important');
  });
  const before=await shot('before');
  await page.evaluate(()=>{
    const pool=__game.views.batch.pools[0];
    const largest=[...pool.geo.keys()].sort((a,b)=>b.attributes.position.count-a.attributes.position.count)[0];
    const cap=pool.maxVerts;
    while(pool.maxVerts===cap)pool.geometry(largest.clone());
  });
  const geometry=await shot('geometry');
  await page.evaluate(()=>{
    const batch=__game.views.batch,pool=batch.pools[0];
    const part=batch.list.find(p=>p.batch===pool.mesh).mesh;
    // Use invisible copies to trigger only a texture resize. No geometry,
    // actor placement, clipping or camera parameters change for this test.
    const spare=pool.maxInst-pool.inst;
    const extra=batch.root.clone(false); extra.visible=false;
    for(let i=0;i<=spare;i++) extra.add(part.clone(false));
    batch.root.add(extra);
    batch.adopt(extra);
    batch.sync();
  });
  const after=await shot('after');
  await page.evaluate(()=>{
    const batch=__game.views.batch;
    // The next pose must reach the GPU even after textures have changed.
    batch.root.position.y-=5;
    batch.sync();
  });
  const moved=await shot('moved');
  await page.evaluate(()=>{__game.views.batch.pools[0].mesh.visible=false});
  const hidden=await shot('hidden');
  const diff=await page.evaluate(async images=>{
    const ctx=document.createElement('canvas').getContext('2d');
    ctx.canvas.width=1200;ctx.canvas.height=675;
    const pixels=await Promise.all(images.map(async data=>{
      const im=new Image();im.src='data:image/png;base64,'+data;await im.decode();
      // Compare the player silhouette, excluding clouds and distant dust.
      ctx.drawImage(im,0,0);return ctx.getImageData(425,390,170,260).data;
    }));
    function changes(a,b){
      let n=0;
      for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>50)n++;
      return n;
    }
    return {before:changes(pixels[0],pixels[2]),after:changes(pixels[1],pixels[2]),delta:changes(pixels[0],pixels[1]),geometry:changes(pixels[0],pixels[3]),moved:changes(pixels[1],pixels[4])};
  },[before,after,hidden,geometry,moved].map(img=>img.toString('base64')));
  console.log('Actor pixels',diff);
  assert.ok(diff.before>1800,'Expected visible bodies while running');
  assert.ok(diff.geometry<diff.before*.05,'Actor models changed on geometry growth');
  assert.ok(diff.after>diff.before*.95&&diff.delta<diff.before*.05,'Actor models changed on batch growth');
  assert.ok(diff.moved>diff.before*.6,'Actor transforms stopped updating after growth');
  assert.deepEqual(errors,[]);
}finally{await browser?.close();await server?.close();}
