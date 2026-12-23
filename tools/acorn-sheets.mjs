// Matched Original and Ironwild captures plus the supplied target. Detail crops are
// identical between game versions, with the concept framed independently.
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const dir='docs/warcamp/acorn';
const browser=await chromium.launch({channel:'chrome'});
const source=file=>'data:image/'+(file.endsWith('png')?'png':'jpeg')+';base64,'+readFileSync(dir+'/'+file).toString('base64');
const versions=['originalA','newA'];
try{
 for(const [name,views] of Object.entries({
   comparison:['hero.jpg'],exterior:['front.jpg','angle.jpg'], elevations:['side.jpg','rear.jpg'],
   details:['emblem.jpg','bar.jpg','inside.jpg'],hearth:['left.jpg','right.jpg'],props:['props.png'],lighting:['day.jpg','sunset.jpg','night.jpg','nightInside.jpg'],
   gameplay:['third.jpg','first.jpg'],silhouette:['black-front.png','black-quarter.png'],
   geometry:['clay-front.png','clay-quarter.png']
 })){
   const triple=name==='comparison',solo=name==='props';
   const page=await browser.newPage({viewport:{width:1280,height:200}});
   const labels=triple?['Original','Ironwild','Concept']:solo?['The Copper Acorn   /   Sculpted forms']:['Original','Ironwild'];
   let grid=labels.map(label=>'<header>'+label+'</header>').join('');
   for(const view of views){
     const files=versions.slice(solo?1:0).map(v=>v+'-'+view);
     if(triple)files.push('concept.png');
     const imgs=files.map(source);
     grid+=imgs.map(url=>'<img src="'+url+'">').join('');
     if(triple)for(const [width,left,top,cw,cl,ct] of [
       [181,40,2,126,13,1],[186,43,46,135,17,38]
     ]){
       grid+=imgs.map((url,i)=>`<div><img src="${url}" style="width:${i===2?cw:width}%;margin-left:-${i===2?cl:left}%;margin-top:-${i===2?ct:top}%"></div>`).join('');
     }
   }
   await page.setContent(`<style>
     body{margin:0;display:grid;grid-template-columns:repeat(${labels.length},minmax(0,1fr));gap:.32vw;background:#12141d;color:#ffdfa4}
     header{font:600 ${triple?1.27:1.51}vw Segoe UI;letter-spacing:.21vw;padding:1vw 1.35vw .69vw;text-transform:uppercase}
     ${triple?'body>img{height:21.4vw;object-fit:cover;object-position:center 65%}':''}
     img{width:100%;display:block}div{overflow:hidden;height:14.7vw;position:relative}div img{position:absolute;top:0;left:0}
   </style>${grid}`);
   for(const width of [1260,triple?3840:2560]){
     await page.setViewportSize({width,height:180});
     await page.screenshot({path:dir+'/review-'+name+(width===1260?'-small':'')+'.jpg',fullPage:true,quality:96});
   }
   await page.close();
 }
}finally{await browser.close()}
