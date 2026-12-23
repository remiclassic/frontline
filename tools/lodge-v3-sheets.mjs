import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const dir='docs/warcamp/lodge/v3/';
const view=(id,title,p='crafted')=>[p+'-'+id+'.jpg',title];
const pair=(id,title)=>[view(id,'V2 / '+title,'baselineV2'),view(id,'V3 / '+title)];
const groups={
 comparison:[view('front','Original','../oldLodge'),...pair('front','Approach')],
 concept:[['../concept.png','Concept supplied by the artist'],view('won','V3 / All three wins previewed')],
 form:[...pair('silhouette','Silhouette'),...pair('clay','Untextured geometry')],
 roof:[...pair('roof','Roofline'),view('detailRoof','Shingle overlap'),view('timber','Hewn post and stone footing')],
 crest:[view('crest','Antlers and paw'),view('angle','Entrance')],
 trophies:[view('trophies','Temporary preview / All three hunts','display'),...['thornback','frostfang','stonemaw'].map(k=>view(k,k.toUpperCase(),'display'))],
 interior:[...pair('inside','Before first win'),view('desk','Survey desk'),view('gear','Bow rack'),view('entry','Trail pack and threshold'),view('lark','Warden Lark')],
 board:[view('board','Notices'),view('visit','Warden Lark interaction','warden'),view('visit','Board interaction','visit3'),view('hunts','Contract menu','visit3')],
 street:[view('lane','Street level'),view('plaza','Above the camp')],
 light:[...pair('full','Daylight'),...pair('night','Night'),view('sunset','Sunset'),view('front','Daylight')],
 lod:['Skyline','Far','Medium','Close'].map((k,i)=>view('lod'+i,k+' / Forced detail')),
 touch:['front','inside','street','trophies'].map(k=>view(k,'WebGL 2 touch emulation / '+k,'craftedTouch'))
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
