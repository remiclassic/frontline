import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const dir='docs/warcamp/hall/';
const pairs=(k,title)=>[['legacy-'+k,'Original  /  '+title],['sculpt-'+k,'Ironwild  /  '+title]];
const after=(k,title)=>['sculpt-'+k,title];
const groups={
 interactions:[['elm3-menu','Archivist Elm'],['elm3-archive','Hall of keepsakes'],['elm3-lodge','Trophy gallery destination'],['elm3-stats','Service record']],
 comparison:[...pairs('clear','Front'),...pairs('inside','Ceremonial aisle')],
 form:[...pairs('silhouette','Silhouette'),...pairs('clay','Untextured geometry')],
 exterior:[after('angle','Gate approach'),after('tower','Twin towers'),after('rear','Rear elevation'),after('side','Side elevation')],
 light:[after('clear','Daylight'),after('moon','Nightfall'),after('entry','Threshold'),after('sign','Lettering and standard')],
 exhibits:[after('monument','The champion'),after('gold','Gold'),after('silver','Silver'),after('bronze','Bronze')],
 street:[...pairs('street','Street distance'),after('aisle','Hall at night'),['finalTouch-inside','WebGL 2  /  Touch emulation']]
};
const style='<meta charset="utf-8"><title>Hall of Champions · Ironwild</title><style>body{margin:0;background:#121321;color:#f8e8ca;font:18px Segoe UI,sans-serif}main{max-width:1800px;margin:auto;display:grid;grid-template-columns:1fr 1fr;gap:4px}a{display:block;background:#252233;color:inherit;text-decoration:none}div{padding:13px 21px;border-top:2px solid #b58a53;letter-spacing:1px}img{display:block;width:100%}h1{font:32px Georgia;padding:18px;text-align:center}@media(max-width:700px){main{display:block}}</style>';
const cards=items=>items.map(([file,title])=>'<a href="'+file+'.jpg"><div>'+title+'</div><img src="'+file+'.jpg"></a>').join('');
writeFileSync(dir+'index.html',style+'<h1>Hall of Champions &nbsp; / &nbsp; Warcamp</h1><main>'+cards([...Object.values(groups).slice(1).flat(),...groups.interactions])+'</main>');
const browser=await chromium.launch({channel:'chrome'});
try{
 const page=await browser.newPage({viewport:{width:1760,height:700}});
 await page.goto(pathToFileURL(resolve(dir+'index.html')).href);
 for(const [name,items] of Object.entries(groups)){
  await page.evaluate(html=>document.body.innerHTML='<main>'+html+'</main>',cards(items));
  await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));
  await page.screenshot({path:dir+name+'.jpg',quality:94,fullPage:true});
 }
}finally{await browser.close()}
