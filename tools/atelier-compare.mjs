// Both dev servers should use the current studio with the same light rig.
// Start one with the previous character modules and one with today's cast.
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright-core', { paths: [process.cwd(), process.cwd() + '/node_modules/.phase8-tools'] }));
const [before, after] = process.argv.slice(2);
if (!before || !after) throw Error('Expected URLs for the previous and revised cast.');
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage({ viewport: {width: 1184, height: 720} });
  page.on('pageerror', error => console.error(error));
  page.on('console', m => { if(m.type() === 'error') console.error(m.text().slice(0,220)); });
  await page.routeWebSocket('**/*', () => {});
  const rows = [];
  const w = 2320, height = 644;
  for (const endpoint of [before,after]) {
    await page.goto(new URL('showcase.html?lineup&pose=idle&capture&clean',endpoint).href);
    await page.waitForFunction(() => window.__show?.capture,null,{timeout:40000});
    rows.push(await page.evaluate(({w,height}) => {
      const h = window.__show, {st} = h;
      const {renderer,camera,scene,advance} = h.capture;
      if(!renderer.backend.isWebGPUBackend) throw Error('Expected WebGPU');
      renderer.setSize(Math.round(w*1.5), Math.round(height*1.5), false);
      camera.aspect = w / height;
      h.setPose('idle'); h.setLineup(true); h.setLight('studio');
      st.yaw = 0; st.pitch = .035; st.angle = .54; st.t = .13;
      for(let i=0;i<45;i++) advance(1/60);
      renderer.render(scene,camera);
      return renderer.domElement.toDataURL('image/png');
    },{w,height}));
  }
  const plate = await page.evaluate(async ({w,height,rows}) => {
    const c=document.createElement('canvas');
    const title=72;
    c.width=w; c.height=(height+title)*rows.length;
    const ctx=c.getContext('2d');
    ctx.imageSmoothingQuality='high';
    ctx.fillStyle='#251e20'; ctx.fillRect(0,0,w,c.height);
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#ffdfa4';ctx.letterSpacing='3px';
    ctx.font='32px Georgia,serif';
    for(let i=0;i<rows.length;i++){
      const picture=new Image();picture.src=rows[i];await picture.decode();
      const y=i*(height+title);
      ctx.fillText(i?'REVISED CAST    ·    GAMEPLAY IDLE':'PREVIOUS CAST    ·    GAMEPLAY IDLE',w/2,y+title/2+2);
      ctx.drawImage(picture,0,y+title,w,height);
    }
    return c.toDataURL('image/webp',.963);
  },{w,height,rows});
  writeFileSync('docs/atelier/comparison.webp',Buffer.from(plate.split(',')[1], 'base64'));
} finally { await browser.close(); }
