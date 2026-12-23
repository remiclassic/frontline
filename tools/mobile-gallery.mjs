import {createRequire} from 'node:module';
import {readdirSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/tmp/mobile-tools']}));
const root='tmp/mobile-review/';
const files=dir=>readdirSync('tmp/'+dir).filter(n=>n.endsWith('.png')&&!/failure|sheet/.test(n)).map(n=>'../'+dir+'/'+n);
const camp=files('mobile-review'),game=files('game-release'),social=files('mobile-social');
const groups={
 'Before':camp.filter(n=>n.includes('before')).concat(files('game-before')),
 'Warcamp':camp.filter(n=>!n.includes('before')),
 'Captains and multiplayer':social,
 'Field and combat':game.filter(n=>/-(568|844)\./.test(n)),
 'Stations and settings':files('game-extra'),
 'Spectating, command, vehicles and recovery':files('mobile-rare'),
 'Special modes and photo controls':files('mobile-modes'),
 'More sizes':game.filter(n=>!/-(568|844)\./.test(n))
};
const base='<meta charset=utf-8><title>Frontline • Mobile review</title><style>body{background:#0b1623;color:#ffe1b3;font:14px system-ui}section{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}img{width:100%;display:block}a{color:inherit}</style>';
const grid=arr=>'<section>'+arr.map(x=>'<a href="'+x+'">'+x.split('/').pop().slice(0,-4)+'<img src="'+x+'"></a>').join('')+'</section>';
writeFileSync(root+'full.html',base+Object.entries(groups).map(([name,arr])=>'<h2>'+name+'</h2>'+grid(arr)).join(''));
const browser=await chromium.launch({channel:'chrome'});
try{
const p=await browser.newPage({viewport:{width:790,height:300}});
let i=0;
for(const arr of Object.values(groups).slice(2)){
 for(let j=0;j<arr.length;j+=18){
  writeFileSync(root+'review-sheet.html',base+grid(arr.slice(j,j+18)));
  await p.goto(pathToFileURL(root+'review-sheet.html').href);
  await p.screenshot({path:root+'review-sheet-'+i+++'.png',fullPage:true});
 }
}
}finally{await browser.close()}
