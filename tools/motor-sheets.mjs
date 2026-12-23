import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const dir='docs/warcamp/motor/';
const browser=await chromium.launch({channel:'chrome'});
const page=await browser.newPage();
const label=process.argv[2]||'review';
const pairs={
 comparison:['base-front.jpg','front.jpg','concept.png','night.jpg'],
 massing:['base-black.png','black.png','base-clay.png','clay.png','base-quarter.png','quarter.png'],
 equipment:['tools.png','transmission.png','drawing.png','trolley.png','rack.png','pulley.png'],
 lighting:['day.jpg','sunset.jpg','night.jpg','inside.jpg'],
 exterior:['front.jpg','angle.jpg','side.jpg','rear.jpg','roof.jpg','street.jpg'],
 details:['badge.jpg','bench.jpg','gears.jpg','plans.jpg'],
 distance:['front.jpg','medium.jpg','far.jpg','skyline.jpg']
};
try{
for(const [name,files] of Object.entries(pairs)){
 const grid=files.map(file=>{
  const path=dir+(/^(base-|concept)/.test(file)?file:label+'-'+file);
  return '<section>'+file.split('.')[0].replace('base-','Original / ')+'<img src="data:image/'+(file.endsWith('png')?'png':'jpeg')+';base64,'+readFileSync(path).toString('base64')+'"></section>';
 }).join('');
 await page.setContent('<style>body{margin:0;display:grid;grid-template-columns:1fr 1fr;gap:.5vw;background:#121621;color:#f1d296;font:bold 1.3vw Segoe UI;letter-spacing:.17vw;text-transform:uppercase}section{padding:.7vw}img{display:block;width:100%;margin-top:.65vw}</style>'+grid);
 for(const width of [900,2020]){
  await page.setViewportSize({width,height:200});
  await page.screenshot({path:dir+name+(width===900?'-small':'')+'.jpg',quality:95,fullPage:true});
 }
}
}finally{await browser.close()}
