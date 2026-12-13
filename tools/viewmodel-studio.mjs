// With npm run dev active. Reuse the project's optional Playwright install.
import { createRequire } from 'node:module';
import { mkdirSync,writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const gpu=process.argv.includes('--gpu'), full=process.argv.includes('--full');
const dir=process.argv.includes('--publish')?'docs/viewmodel':'node_modules/viewmodel';
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({viewport:{width:1120,height:700},hasTouch:true});
const errors=[];
page.on('pageerror',e=>{console.error(e);errors.push(e.message)});
page.on('console',m=>{
  if(['warning','error'].includes(m.type()))console.log(m.text().slice(0,220));
  if(/GPUValidationError|Invalid CommandBuffer|shader error/i.test(m.text()))errors.push(m.text().slice(0,140));
});
await page.routeWebSocket('**/*',()=>{});
const base=process.env.VITE_URL||'http://localhost:5173/';
try{
  await page.goto(base+'viewmodel.html?capture&paused'+(gpu?'':'&webgl'));
  await page.waitForFunction(()=>window.studio);
  await page.screenshot({path:dir+'/studio.png'});
  const out=await page.evaluate(({full,gpu})=>{
    const {demo,draw,renderer}=window.studio;
    if(!!renderer.backend.isWebGPUBackend!==gpu)throw Error('Unexpected backend');
    const [cast,equipment,animation]=[...document.querySelectorAll('select')].map(s=>[...s.options].map(o=>o.value));
    const result={};
    function sheet(name,cols,w,h,poses){
      const card=document.createElement('canvas');
      const rows=Math.ceil(poses.length/cols);
      card.width=cols*w;card.height=rows*h;
      const ctx=card.getContext('2d');
      ctx.fillStyle='#262329';ctx.fillRect(0,0,card.width,card.height);
      renderer.setSize(w,h,false);
      demo.camera.aspect=w/h;
      for(let i=0;i<poses.length;i++){
        const [id,item,clip='idle',t=.48]=poses[i];
        demo.select(id,item,clip);demo.seek(t);draw();
        const x=i%cols*w,y=Math.floor(i/cols)*h;
        ctx.drawImage(renderer.domElement,x,y,w,h);
        ctx.fillStyle='#fff';ctx.font='13px system-ui';ctx.fillText(id+'  /  '+demo.model.cur+'  /  '+clip,x+12,y+20);
        ctx.strokeStyle='#ffffff60';ctx.strokeRect(x+w/2-5,y+h/2-5,10,10);
        if(renderer.info.render.triangles<300)throw Error([id,item,clip,'empty'].join(' '));
      }
      result[name]=card.toDataURL('image/webp',.92);
    }
    sheet('roster',2,630,360,cast.map((id,i)=>[id,['carbine','rifle','medkit','repair','lmg','dmr','optic','pdw'][i]]));
    sheet('equipment',3,455,280,equipment.map(id=>['badger',id]).concat([['badger','rifle','aim']]));
    sheet('movement',4,384,216,animation.map((c,i)=>[cast[i%8],'rifle',c,c==='switch'?.25:c==='throw'?.33:.48]));
    if(full){
      for(const [name,w,h] of [['wide',420,180],['mobile',366,178],['desktop',320,180]]){
        sheet(name,8,w,h,equipment.flatMap(item=>cast.map(id=>[id,item])));
      }
    }
    return result;
  },{full,gpu});
  for(const [name,data] of Object.entries(out))writeFileSync(dir+'/'+name+'.webp',Buffer.from(data.split(',')[1],'base64'));
  await page.evaluate(()=>{
    const checks=document.querySelectorAll('#debug input');
    for(const box of checks)box.checked=true;
    window.studio.draw();
  });
  await page.locator('#next').tap();
  await page.locator('details').last().locator('summary').tap();
  await page.locator('#save').tap();
  assert.match(await page.locator('#note').textContent(),/Saved/);
  assert.deepEqual(errors,[]);
  console.log(gpu?'WebGPU':'WebGL 2',Object.keys(out));
}finally{await browser.close()}
