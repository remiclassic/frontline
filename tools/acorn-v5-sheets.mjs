import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const dir='docs/warcamp/acorn/v5/';
const browser=await chromium.launch({channel:'chrome'});
const source=file=>'data:image/'+(file.endsWith('png')?'png':'jpeg')+';base64,'+readFileSync(dir+file).toString('base64');
const sheets={
 overview:[['V4  /  Night','../v4/V4-hero.jpg'],['V5  /  Night','V5-hero.jpg'],['Supplied concept','../concept.png']],
 details:['roof','angle','timber','front','inside','first'].flatMap(key=>[['V4   /   '+key,'../v4/V4-'+key+'.jpg'],['V5   /   '+key,'V5-'+key+'.jpg']]),
 mobile:[['V4  /  WebGL 2 touch','Prev5-front.jpg'],['V5  /  WebGL 2 touch','Next5-front.jpg']]
};
try{
 for(const [name,list] of Object.entries(sheets)){
   if(process.argv[2]&&process.argv[2]!==name)continue;
   const page=await browser.newPage();
   const content=list.map(([label,file])=>'<article><header>'+label+'</header><div><img src="'+source(file)+'"></div></article>').join('');
   await page.setContent('<style>body{margin:0;background:#10131b;color:#ffe1aa;display:grid;grid-template-columns:1fr 1fr;gap:.35vw}header{font:600 1.19vw Segoe UI;padding:1.22vw 1.42vw .81vw;letter-spacing:.16vw;text-transform:uppercase}div{height:29.9vw;overflow:hidden;background:#08090c}img{width:100%;height:100%;display:block;object-fit:contain;object-position:50% 60%}img[src^="data:image/png"]{height:100%;object-fit:contain}'+(name==='overview'?'body{grid-template-columns:repeat(6,1fr)}article{grid-column:span 2}div{height:20.8vw}img{object-fit:contain;height:100%}':'')+(name==='geometry'?'div{height:31vw}':'')+'</style>'+content);
   for(const width of [1600,name==='overview'?5100:2600]){
     await page.setViewportSize({width,height:200});
     await page.screenshot({path:dir+name+(width===1600?'-small':'')+'.jpg',fullPage:true,quality:96});
   }
   await page.close();
 }
}finally{await browser.close()}
