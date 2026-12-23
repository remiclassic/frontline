import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const dir='docs/warcamp/ironwild';
const browser=await chromium.launch({channel:'chrome'});
try{
 const paired=views=>views.flatMap(v=>['base6-'+v,'final6-'+v]);
 const tasks=process.argv.length>2?[process.argv.slice(2)]:[
   ['clay',...paired(['clay-front.png','clay-quarter.png'])],
   ['silhouette',...paired(['black-front.png','black-quarter.png'])],
   ['exterior',...paired(['hero.jpg','angle.jpg'])],
   ['lighting',...paired(['day.jpg','night.jpg','nightInside.jpg'])],
   ['gameplay',...paired(['third.jpg','first.jpg','inside.jpg'])],
   ['craft',...paired(['detail.jpg','steps.jpg','forge.jpg'])],
   ['neutral','paint6-hero.jpg','paint6-detail.jpg'],
   ['concept','armory-reference.png','final6-hero.jpg']
 ];
 for(const [mode,...files] of tasks){
 const pair=files.length>1,compare=files[0].startsWith('base6');
 const page=await browser.newPage({viewport:{width:1064,height:200}});
 const imgs=files.map(file=>{
   const data=readFileSync(dir+'/'+file).toString('base64');
   return '<img src="data:image/'+(file.endsWith('png')?'png':'jpeg')+';base64,'+data+'">';
 });
 await page.setContent(`<style>body{margin:0;background:#191920;color:#f2e5c9;display:grid;grid-template-columns:${pair?'1fr 1fr':'1fr'};gap:6px;font:600 16px Segoe UI;letter-spacing:3px}img{width:100%;min-width:0}header{padding:12px 20px 6px;text-transform:uppercase}</style>
 ${mode==='concept'?'<header>Supplied concept</header><header>V6 in game</header>':''}
 ${compare?'<header>V5 &nbsp; / &nbsp; '+mode+'</header><header>V6 &nbsp; / &nbsp; '+mode+'</header>':''}${imgs.join('')}`);
 for(const width of [1064,2566]){
   await page.setViewportSize({width,height:200});
   await page.screenshot({path:dir+'/v6-'+mode+(width===1064?'-small':'')+'.jpg',fullPage:true,quality:96});
 }
 await page.close();
 }
}finally{await browser.close()}
