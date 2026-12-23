import {createRequire} from 'node:module';
import {readdirSync,writeFileSync,existsSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/tmp/mobile-tools']}));
const b=await chromium.launch({channel:'chrome'});
try{
const p=await b.newPage({viewport:{width:1080,height:250}});
const base='<meta charset=utf-8><title>Frontline · Desktop</title><style>body{background:#111d29;color:#ffe2ad;font:14px system-ui}section{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}img{display:block;width:100%}a{color:inherit}</style>';
let full=base+'<h1>Frontline · Desktop review</h1><p>Choose a display width, then open any image at full resolution.</p>';
const links=[];
for(const dir of ['desktop-review','desktop-before']){
 if(!existsSync('tmp/'+dir))continue;
 const files=readdirSync('tmp/'+dir).filter(f=>f.endsWith('.jpg'));
 for(const size of [...new Set(files.map(f=>f.split('-').pop()))].sort((a,b)=>parseInt(a)-parseInt(b))){
 const title=(dir==='desktop-before'?'Before':'Updated')+' · '+parseInt(size)+' px';
 const anchor=dir+parseInt(size);
 links.push('<a href="#'+anchor+'">'+title+'</a>');
 const html='<h2 id="'+anchor+'">'+title+'</h2><section>'+files.filter(f=>f.endsWith('-'+size)).map(f=>'<a href="'+dir+'/'+f+'">'+f.split('.')[0]+'<img src="'+dir+'/'+f+'"></a>').join('')+'</section>';
 full+=html;
 writeFileSync('tmp/desktop-sheet.html',base+html);
 await p.goto(pathToFileURL('tmp/desktop-sheet.html').href);
 await p.screenshot({path:'tmp/'+dir+'/'+parseInt(size)+'.png',fullPage:true});
 }
}
writeFileSync('tmp/desktop-gallery.html',full.replace('</p>','</p><nav>'+links.join(' &nbsp; / &nbsp; ')+'</nav>'));
}finally{await b.close()}
