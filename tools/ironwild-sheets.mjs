import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const dir=process.env.WARCAMP_CAPTURES||'docs/warcamp/ironwild';
const browser=await chromium.launch({channel:'chrome'});
try{
 for(const [mode,views] of Object.entries({
   black:['black-front.png','black-quarter.png'],clay:['clay-front.png','clay-quarter.png'],
   flat:['flat-front.png','flat-quarter.png'],illustrated:['hero.jpg','angle.jpg'],
   gameplay:['third.jpg','first.jpg','inside.jpg'],entry:['steps.jpg','detail.jpg','forge.jpg']
 })){
   const page=await browser.newPage({viewport:{width:1208,height:400}});
   const imgs=views.flatMap(view=>['base5',process.argv[2]||'hero5'].map(pass=>{
     const data=readFileSync(dir+'/'+pass+'-'+view).toString('base64');
     return '<img src="data:image/'+(view.endsWith('png')?'png':'jpeg')+';base64,'+data+'">';
   }));
   await page.setContent(`<style>body{margin:0;background:#191920;color:#f2e5c9;display:grid;grid-template-columns:1fr 1fr;gap:8px;font:600 18px Segoe UI;letter-spacing:3px}img{width:100%;min-width:0}header{padding:14px 20px 6px}b{color:#f6ba61;margin-right:20px}</style>
   <header><b>V4</b>${mode.toUpperCase()}</header><header><b>V5</b>${mode.toUpperCase()}</header>${imgs.join('')}`);
   for(const width of [1208,2568]){
     await page.setViewportSize({width,height:400});
     await page.screenshot({path:dir+'/v5-'+mode+(width===1208?'-small':'')+'.jpg',fullPage:true,quality:96});
   }
   await page.close();
 }
}finally{await browser.close()}
