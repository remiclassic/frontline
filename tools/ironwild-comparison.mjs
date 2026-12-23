import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const dir=process.env.WARCAMP_CAPTURES||'docs/warcamp/ironwild';
const browser=await chromium.launch({channel:'chrome'});
try {
  const page=await browser.newPage({viewport:{width:1932,height:600}});
  const pair=(name,width,height,x=0,y=0)=>['v4before','v4'].map(pass=>{
    const data=readFileSync(`${dir}/${pass}-${name}.jpg`).toString('base64');
    return `<div style="height:${height}px"><img width="${width}" style="margin:-${y}px 0 0 -${x}px" src="data:image/jpeg;base64,${data}"></div>`;
  }).join('');
  await page.setContent(`<style>
    body{margin:0;background:#17141b;display:grid;grid-template-columns:960px 960px;gap:12px}
    header{padding:20px 28px 8px;color:#efdbc1;font:600 21px Segoe UI;letter-spacing:3px}
    b{color:#fcb954;margin-right:20px}div{overflow:hidden}
    </style><header><b>V3</b>ARMORY</header><header><b>V4</b>ARMORY</header>
    ${pair('hero',960,540)}${pair('hero',1920,395,480,90)}
    ${pair('detail',1920,416,370,265)}${pair('steps',1920,400,440,460)}`);
  await page.screenshot({path:dir+'/v4-comparison.jpg',quality:96,fullPage:true});
  await page.setViewportSize({width:966,height:960});
  await page.addStyleTag({content:'body{zoom:.5}'});
  await page.screenshot({path:dir+'/v4-preview.jpg',quality:94,fullPage:false});
} finally {await browser.close()}
