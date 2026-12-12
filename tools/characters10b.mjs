// Run with Vite active. Optional second argument is a frozen baseline server.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright-core', {paths:[process.cwd(), process.cwd()+'/node_modules/.phase8-tools']}));
const pass = process.argv[2] ?? 'after', base = process.argv[3] ?? 'http://localhost:5173/';
if (!/^[a-z0-9-]+$/i.test(pass)) throw Error('Expected an alphanumeric pass name');
const gpu = process.argv.includes('--webgpu');
const dir = 'docs/characters10b/';
mkdirSync(dir,{recursive:true});
const browser = await chromium.launch({ channel:'chrome', headless:true });
try {
  const page = await browser.newPage({viewport:{width:1280,height:720}});
  page.on('pageerror',e=>console.log(e.message));
  // Expose the existing dev studio in this tab only so that we can capture its transparent framebuffer.
  await page.route('**/src/dev/Showcase.ts*',async route=>{
    const response = await route.fetch();
    const body = (await response.text()).replace('function update() {','function update(step) {')
      .replace('dt = Math.min(.05, (now - last) / 1e3) * st.speed;', 'dt = step ?? (Math.min(0.05,(now-last)/1000)*st.speed);')
      .replace('antialias: true','alpha: true, antialias: true')
      + '\nwindow.studio10={renderer,scene,camera,studio,update};';
    await route.fulfill({response,body});
  });
  await page.goto(base+'showcase.html?clean&avatar'+(gpu?'':'&webgl'));
  await page.waitForFunction(()=>window.__show&&window.studio10);
  const isGPU = await page.evaluate(()=>!!window.studio10.renderer.backend.isWebGPUBackend);
  if(gpu!==isGPU) throw Error('Unexpected rendering backend');
  const {sheets,portraits,counts,frames}=await page.evaluate(()=>{
    const {renderer,scene,camera,studio,update}=window.studio10;
    const h=window.__show, {st}=h;
    st.t=0.75; st.speed=0; st.spin=false;
    const sheets={},portraits={},counts={};
    function size(w,h) { renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix(); }
    function render(step=0) { update(step); renderer.info.reset(); renderer.render(scene,camera); return renderer.domElement; }
    function sheet(name,w,h,cols,frames,pose) {
      const c=document.createElement('canvas');
      c.width=w*cols*frames; c.height=h*Math.ceil(8/cols);
      const ctx=c.getContext('2d');
      size(w*2,h*2); ctx.imageSmoothingQuality='high';
      hRoster.forEach(({id},i)=>{
        window.__show.setCharacter(id);
        for(let j=0;j<frames;j++){
          pose(id,j);
          ctx.drawImage(render(),(i%cols*frames+j)*w, Math.floor(i/cols)*h,w,h);
          if(name==='faces') {
            const out=document.createElement('canvas'); out.width=w; out.height=h;
            const layer=out.getContext('2d'); layer.imageSmoothingQuality='high';
            layer.drawImage(renderer.domElement,0,0,w,h);
            portraits[id]=out.toDataURL('image/webp',0.93);
          }
          if(name==='turnaround'&&!j) counts[id]=renderer.info.render.triangles;
        }
      });
      sheets[name]=c.toDataURL('image/webp',0.94);
    }
    const hRoster=h.cast;
    size(1920,650); h.setLineup(true);
    sheets.roster=render().toDataURL('image/webp',0.94);
    st.lod=1; sheets.near=render().toDataURL('image/webp',0.94);
    st.lod=2; sheets.far=render().toDataURL('image/webp',0.94);
    st.lod=0; h.setLineup(false);
    size(900,1000); h.setCharacter('fox'); h.setView('portrait');
    st.target.set(0,h.rig.headWorldY()+0.12,-0.035); st.dist=1.91; st.yaw=0.54;
    sheets.hawthorn=render().toDataURL('image/webp',0.96);
    sheet('turnaround',205,370,2,4,(_,j)=>h.setView(['front','three-quarter','side','rear'][j]));
    scene.background=null; studio.visible=false; renderer.setClearColor(0,0);
    sheet('faces',320,320,4,1,id=>{
      h.setView('face');
      st.target.set(0,h.rig.headWorldY()+(id==='rabbit'||id==='stag'?0.306:id==='squirrel'?0.239:0.216),-0.035);
      st.dist=id==='rabbit'?1.78:id==='stag'?2.06:id==='fox'?1.27:id==='squirrel'?1.22:1.16;
      st.yaw=id==='owl'?0.18:id==='fox'?0.38:0.43;
    });
        size(560,500); scene.background=null; renderer.setClearColor(0x443729,1);
    h.setCharacter('rabbit');h.setView('three-quarter');st.yaw=0.85;st.target.set(0,1,0);st.dist=5.2;
    const frames=[]; st.speed=1;
    for (const pose of ['idle','walk','sprint','crouch','prone','walk','cheer']){
      st.pose=pose;
      for(let j=0;j<7;j++){
        update(1/30);update(1/30);
        frames.push(render(1/30).toDataURL('image/webp',0.88));
      }
    }
    return {sheets,portraits,counts,frames};
  });
  const save=(name,url)=>writeFileSync(name+'.webp',Buffer.from(url.split(',')[1],'base64'));
  for(const [k,v] of Object.entries(sheets)) save(dir+pass+'-'+k,v);
  if(pass==='after'){
    mkdirSync('public/portraits',{recursive:true});
    for(const [k,v] of Object.entries(portraits)) save('public/portraits/'+k,v);
  }
  console.table(counts);

  sequence(dir+pass+'-motion.webp',frames,560,500,100);
  if(!pass.startsWith('pass')){
    await page.setViewportSize({width:800,height:450});
    await page.route('**/src/dev/Review.ts*',async route=>{
      const response=await route.fetch();
      const body=(await response.text()).replace('g.last = t;',`
      const m=game.match,p=m.player;
      if (!p.vehicle&&!params.has('swim')&&!params.has('carry')){
        p.pos.set(-115,m.terrain.heightAt(-115,-75),-75);
        game.pc.yaw=p.yaw=0; game.pc.pitch=-0.03;
      }
      if (params.has('stroke')) game.pc.thirdPerson=false;
      g.last = t;`).replace('g.frame(t += 1e3 / 60);',`
        if(i===12) game.input.keys.add('KeyW');
        if(i===24) game.input.keys.add('ShiftLeft');
        if(i===38) game.input.keys.clear();
        g.frame(t+=1000/30);
        if(i%3===0) (window.frames10??=[]).push(canvas.toDataURL('image/webp',0.83));`);
      if(!body.includes('window.frames10')) throw Error('Check Vite step hook');
      await route.fulfill({response,body});
    });
    for (const [name,params,n] of [['patrol','',52],['swim','swim&stroke',43],['carry','carry',22],['ride','ride=sidecar',16]]){
      await page.goto(base+'review.html?scene=play&map=valley&step&hud&size=6&quality=medium&nowarm&frames='+n+'&'+params+(gpu?'':'&webgl'));
      await page.waitForFunction(()=>document.querySelector('canvas + img')?.naturalWidth>0,null,{timeout:90000});
      const images=await page.evaluate(()=>window.frames10);
      sequence(dir+pass+'-'+name+'.webp',images,800,450,100);
      save(dir+pass+'-'+name+'-still',images.at(-1));
    }
  }
} finally { await browser.close(); }

// Wrap real browser WebP frames in a lossless animation container without re-encoding them.
function sequence(file,frames,w,h,millis){
  const n=(i,k=3)=>{const b=Buffer.alloc(k);b.writeUIntLE(i,0,k);return b;};
  const chunk=(tag,...parts)=>{
    const bytes=Buffer.concat(parts);
    return Buffer.concat([Buffer.from(tag),n(bytes.length,4),bytes,Buffer.alloc(bytes.length%2)]);
  };
  // Chrome sometimes prefixes still frames with VP8X and an ICC profile.
  // Only image data and an optional alpha plane belong in each animation frame.
  const chunks=frames.map(url=>{
    const b=Buffer.from(url.split(',')[1],'base64'), payload=[];
    for(let i=12;i<b.length;){
      const type=b.toString('ascii',i,i+4), len=b.readUInt32LE(i+4);
      const end=i+8+len+len%2;
      if(type==='VP8 '||type==='VP8L'||type==='ALPH') payload.push(b.subarray(i,end));
      i=end;
    }
    if(!payload.length)throw Error('No WebP data');
    return chunk('ANMF',Buffer.alloc(6),n(w-1),n(h-1),n(millis),n(2,1),...payload);
  });
  writeFileSync(file,chunk('RIFF',Buffer.from('WEBP'),chunk('VP8X',n(2,4),n(w-1),n(h-1)),chunk('ANIM',Buffer.alloc(6)),...chunks));
}
