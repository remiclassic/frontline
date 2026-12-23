import {createRequire} from 'node:module';
import {readdirSync,writeFileSync,existsSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/tmp/mobile-tools']}));
const b=await chromium.launch({channel:'chrome'});
try{
const p=await b.newPage({viewport:{width:1000,height:200}});
const head='<meta charset=utf-8><title>Interface Reforged</title><style>body{background:#10151d;color:#ffe1af;font:14px system-ui}section{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}img{display:block;width:100%}a{color:inherit}</style>';
let full=head+'<h1>Interface Reforged</h1><p>Open any capture for its original resolution.</p><nav>'+process.argv.slice(2).map(name=>'<a href="#'+name+'">'+name+'</a>').join(' · ')+'</nav>';
for(const dir of process.argv.slice(2)){
 if(!existsSync('tmp/'+dir))continue;
 const files=readdirSync('tmp/'+dir).filter(f=>/\.(jpg|png)$/.test(f)&&!f.startsWith('sheet')&&!f.startsWith('failure'));
 for(let i=0;i<files.length;i+=12){
 const html='<h2>'+dir+'</h2><section>'+files.slice(i,i+12).map(f=>'<a href="'+dir+'/'+f+'">'+f.split('.')[0]+'<img src="'+dir+'/'+f+'"></a>').join('')+'</section>';
 full+=(i===0?'<div id="'+dir+'"></div>':'')+html.replaceAll('<img ', '<img loading=lazy ');
 writeFileSync('tmp/pc-sheet.html',head+html);
 await p.goto(pathToFileURL('tmp/pc-sheet.html').href);
 await p.screenshot({path:'tmp/'+dir+'/sheet'+(i/12)+'.png',fullPage:true});
 }}
writeFileSync('tmp/pc-gallery.html',full);
}finally{await b.close()}

