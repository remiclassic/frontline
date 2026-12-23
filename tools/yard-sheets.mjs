import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const dir='docs/warcamp/yard/';
const view=(id,title,p='yardFinalGPU')=>[p+'-'+id+'.jpg',title];
const pair=(id,title)=>[view(id,'Original / '+title,'yardOldGPU'),view(id,'Ironwild / '+title)];
const groups={
 comparison:[...pair('front','Approach'),...pair('inside','Workshop')],
 concept:[['concept.png','Supplied concept'],view('hero','In game / Daylight')],
 form:[...pair('silhouette','Silhouette'),...pair('clay','Untextured geometry')],
 exterior:[view('angle','Three-quarter view'),view('roof','Slate courses'),view('left','West'),view('right','East'),view('rear','Rear truss'),view('street','Street level')],
 mechanics:[view('board','Blueprint easel'),view('desk','Drafting table'),view('machine','Coupled shafts'),view('hook','Overhead hoist','yardCurrent'),view('tools','Vise and hand tools'),view('inside','Central aisle')],
 light:[...pair('front','Day'),...pair('night','Night')],
 lod:['Skyline','Far','Medium','Close'].map((k,i)=>view('lod'+i,k+' / Forced shell detail')),
 services:[view('talk','Ash'),view('service','Workshop services'),view('forge','Gear workshop'),view('forge','Gear workshop / Touch emulation','yardFinalGL')],
 routes:['salvage','smith','tailor','construction'].map(k=>view(k,'Current settlement / '+k,'yardCurrent')),
 touch:['front','inside','street','machine'].map(k=>view(k,'WebGL 2 touch emulation / '+k,'yardFinalGL'))
};
const header='<meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Engineers&#8217; Yard · Ironwild</title><style>body{margin:0;color:#ffe4ac;background:#19151d;font:18px Segoe UI,sans-serif}section{display:grid;grid-template-columns:repeat(2,1fr);gap:4px;margin:0 auto 6px;max-width:2304px}a{display:block;background:#342330;color:inherit;text-decoration:none}img{width:100%;display:block;aspect-ratio:16/9;object-fit:contain;background:#101715}div{border-top:2px solid #c69446;padding:12px 18px;font-weight:600}h1{text-align:center;font:32px Georgia}@media(max-width:800px){section,section.comparison{display:block}}</style>';
const html=(name,items)=>'<section class="'+name+'">'+items.map(([src,label])=>'<a href="'+src+'"><div>'+label+'</div><img alt="'+label+'" src="'+src+'"></a>').join('')+'</section>';
writeFileSync(dir+'index.html',header+'<h1>Engineers&#8217; Yard &nbsp; / &nbsp; Warcamp</h1><video preload="none" aria-label="Mechanical demonstration" style="display:block;width:min(100%,900px);margin:0 auto 15px" src="transmission.mp4" controls muted loop></video>'+Object.entries(groups).map(([k,v])=>html(k,v)).join(''));
const browser=await chromium.launch({channel:'chrome'});
try{
 const page=await browser.newPage({viewport:{width:2100,height:200}});
 await page.goto(pathToFileURL(resolve(dir+'index.html')).href);
 for(const [name,items] of Object.entries(groups)){
  await page.evaluate(content=>document.body.innerHTML=content,html(name,items));
  await page.evaluate(()=>Promise.all([...document.images].map(img=>img.decode())));
  await page.screenshot({path:dir+name+'.jpg',quality:95,fullPage:true});
 }
}finally{await browser.close()}
