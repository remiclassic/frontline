// Run after tools/lodge.mjs with oldLodge --short, lodgeV2, v2Touch --mobile --webgl and contracts --visit and ridgeL --art --survey.
import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const dir='docs/warcamp/lodge/';
const view=(id,title)=>['lodgeV2-'+id+'.jpg',title];
const groups={
 comparison:[['oldLodge-front.jpg','Original'],['concept.png','Supplied concept'],view('front','Lodge V2 · Same camera')],
 exterior:[view('full','Front elevation'),view('angle','From the Engineers’ Yard'),view('left','Left elevation and notices'),['ridgeL-east.jpg','Right side and Hall passage']],
 fittings:[view('board','Hunting contracts'),view('crest','Carved paw and ivory tines'),view('roof','Slate courses and timber'),view('gear','Bows and trail supplies')],
 interior:[view('entry','Threshold'),view('desk','Expedition desk'),view('lark','Warden Lark · Study animation'),view('inside','New hunter · Empty stands')],
 honours:[['oldLodge-trophies.jpg','Original · All three wins previewed'],view('trophies','V2 · All three wins previewed'),view('won','Earned displays · Preview'),['ridgeL-lane.jpg','Street distance']],
 sky:[view('front','Day'),view('sunset','Sunset'),view('night','Night'),['ridgeL-plaza.jpg','Across Warcamp']],
 touch:[['v2Touch-front.jpg','Touch emulation · WebGL 2'],['v2Touch-inside.jpg','Touch emulation · Interior'],['v2Touch-street.jpg','Touch emulation · Street'],['v2Touch-trophies.jpg','Touch emulation · Trophy preview']],
 board:[['contracts-visit.jpg','Interact at board · Lodge menu'],['contracts-hunts.jpg','Hunting contracts · Existing quest data']]
};
const header='<meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Huntsmaster’s Lodge · Ironwild</title><style>body{margin:0;color:#ffe4ac;background:#101e1c;font:18px Segoe UI,sans-serif}section{display:grid;grid-template-columns:repeat(2,1fr);gap:4px;margin:0 auto 6px;max-width:2304px}section.comparison{grid-template-columns:repeat(3,1fr)}a{display:block;background:#20332b;color:inherit;text-decoration:none}img{width:100%;display:block;aspect-ratio:16/9;object-fit:contain;background:#101715}div{border-top:2px solid #c69446;padding:12px 18px;font-weight:600}h1{text-align:center;font:32px Georgia}@media(max-width:800px){section,section.comparison{display:block}}</style>';
const html=(name,items)=>'<section class="'+name+'">'+items.map(([src,label])=>'<a href="'+src+'"><div>'+label+'</div><img alt="'+label+'" src="'+src+'"></a>').join('')+'</section>';
writeFileSync(dir+'index.html',header+'<h1>Huntsmaster’s Lodge &nbsp; / &nbsp; Warcamp</h1>'+Object.entries(groups).map(([k,v])=>html(k,v)).join(''));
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
