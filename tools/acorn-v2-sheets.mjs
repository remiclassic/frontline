import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const dir='docs/warcamp/acorn/v2/';
const browser=await chromium.launch({channel:'chrome'});
const source=file=>'data:image/'+(file.endsWith('png')?'png':'jpeg')+';base64,'+readFileSync(dir+file).toString('base64');
const hero=label=>label==='Concept'?'../concept.png':(label==='V2'?'Final':label)+'-hero.jpg';
const sheets={
 overview:['Original','V1','V2','Concept'].map(k=>[k==='Concept'?'Supplied concept':k==='Original'?'Original':k==='V1'?'Ironwild V1':'Ironwild V2',hero(k)]),
 passes:['passA','passB','Final','Concept'].map((k,i)=>[['A   /   Roof & framing','B   /   Copper & joinery','C   /   Light & interior','Supplied concept'][i],hero(k)]),
};
for(const [name,keys] of Object.entries({
 architecture:['front','angle','roof','timber'],craft:['emblem','sign','entry'],
 interior:['inside','bar','left','right'],light:['day','sunset','night','nightInside'],
 geometry:['black-front','clay-front','clay-quarter'],play:['third','first','interaction','service']
})){
 sheets[name]=keys.flatMap(k=>['V1','V2'].map(v=>[v+'   /   '+({left:'Fireplace',right:'Seating',nightInside:'After hours'}[k]||k),(v==='V2'?'Final':v)+'-'+k+(/clay|black/.test(k)?'.png':'.jpg')]));
}
try{
 for(const [name,list] of Object.entries(sheets)){
   const page=await browser.newPage();
   const content=list.map(([label,file])=>'<article><header>'+label+'</header><div><img src="'+source(file)+'"></div></article>').join('');
   await page.setContent('<style>body{margin:0;background:#10131b;color:#ffe1aa;display:grid;grid-template-columns:1fr 1fr;gap:.35vw}header{font:600 1.19vw Segoe UI;padding:1.22vw 1.42vw .81vw;letter-spacing:.16vw;text-transform:uppercase}div{height:29.9vw;overflow:hidden;background:#08090c}img{width:100%;height:103%;display:block;object-fit:cover;object-position:50% 60%}img[src^="data:image/png"]{height:100%;object-fit:contain}'+(name==='geometry'?'div{height:31vw}':'')+'</style>'+content);
   for(const width of [1320,3328]){
     await page.setViewportSize({width,height:200});
     await page.screenshot({path:dir+name+(width===1320?'-small':'')+'.jpg',fullPage:true,quality:96});
   }
   await page.close();
 }
}finally{await browser.close()}
