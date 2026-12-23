// Run with Vite active. Optional second argument is a frozen baseline server.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright-core', {paths:[process.cwd(), process.cwd()+'/node_modules/.phase8-tools']}));
const pass = process.argv[2] ?? 'after', base = process.argv[3] ?? 'http://localhost:5173/';
if (!/^[a-z0-9-]+$/i.test(pass)) throw Error('Expected an alphanumeric pass name');
const gpu = process.argv.includes('--webgpu');
const dir = 'docs/characters10/';
mkdirSync(dir,{recursive:true});
const browser = await chromium.launch({ channel:'chrome', headless:true });
try {
  const page = await browser.newPage({viewport:{width:1280,height:720}});
  page.on('pageerror',e=>console.log(e.message));
  // Expose the existing dev studio in this tab only so that we can capture its transparent framebuffer.
  await page.route('**/src/dev/Showcase.ts*',async route=>{
    const response = await route.fetch();
    const body = (await response.text()).replace('antialias: true','alpha: true, antialias: true')
      + '\nwindow.studio10={renderer,scene,camera,studio,update};';
    await route.fulfill({response,body});
  });
  await page.goto(base+'showcase.html?clean&avatar'+(gpu?'':'&webgl'));
  await page.waitForFunction(()=>window.__show&&window.studio10);
  const isGPU = await page.evaluate(()=>!!window.studio10.renderer.backend.isWebGPUBackend);
  if(gpu!==isGPU) throw Error('Unexpected rendering backend');
  const {sheets,portraits,counts}=await page.evaluate(()=>{
    const {renderer,scene,camera,studio,update}=window.studio10;
    const h=window.__show, {st}=h;
    st.t=0.75; st.speed=0; st.spin=false;
    const sheets={},portraits={},counts={};
    function size(w,h) { renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix(); }
    function render() { update(); renderer.info.reset(); renderer.render(scene,camera); return renderer.domElement; }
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
    h.setLineup(false);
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
    return {sheets,portraits,counts};
  });
  const save=(name,url)=>writeFileSync(name+'.webp',Buffer.from(url.split(',')[1],'base64'));
  for(const [k,v] of Object.entries(sheets)) save(dir+pass+'-'+k,v);
  if(pass==='after'){
    mkdirSync('public/portraits',{recursive:true});
    for(const [k,v] of Object.entries(portraits)) save('public/portraits/'+k,v);
  }
  console.table(counts);
  if(!pass.startsWith('pass')){
    // Staged fixed positions in the live match, immediately before simulation steps.
    await page.route('**/src/dev/Review.ts*',async route=>{
      const response=await route.fetch();
      const body=(await response.text()).replace('g.last = t;',`
      const squad=game.match, player=squad.player;
      const set=(s,x,z,angle)=>{
        if(!s.spawnCount) squad.spawn(s,'hq');
        if(s.vehicle) squad.exitVehicle(s);
        s.pos.set(x,squad.terrain.heightAt(x,z),z);
        s.yaw=angle;
      };
      set(player,-115,-75,0);game.pc.yaw=0;game.pc.pitch=-0.03;
      squad.teams[player.team].filter(s=>s!==player).slice(0,3).forEach((s,i)=>set(s,-116.5+i*1.7,-77+i*-0.7,2.75+i*0.45));
      g.last = t;`);
      if(!body.includes('const squad=game.match')) throw Error('Missing review camera anchor');
      await route.fulfill({response,body});
    });
    const patrol=base+'review.html?scene=play&map=valley&friends&step&hud'+(gpu?'':'&webgl');
    await page.goto(patrol+'&frames=2');
    await page.waitForFunction(()=>document.querySelector('canvas + img')?.naturalWidth>0,null,{timeout:90000});
    await page.screenshot({path:dir+pass+'-patrol.jpg',quality:95});
    await page.goto(patrol+'&frames=38');
    await page.waitForFunction(()=>document.querySelector('canvas + img')?.naturalWidth>0,null,{timeout:90000});
    await page.screenshot({path:dir+pass+'-field.jpg',quality:95});
  }
} finally {await browser.close()}
