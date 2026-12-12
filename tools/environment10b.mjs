import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
import {createServer} from 'vite';
const require=createRequire(process.cwd()+'/package.json');
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const mode=process.argv[2]??'after';
if(!/^[a-z0-9-]+$/.test(mode))throw Error('Choose a sample name');
const dir='docs/environment10b/'+mode;
mkdirSync(dir,{recursive:true});
const scenes=[
 ['camp','valley',[-266,2.12,9.15,1.66,0.036]],
 ['village','valley',[-57,6,10,-1.12,0.06]],
 ['woods','valley',[-65,3.2,20,-1.12,0.01]],
 ['winter','frostwatch',[-111,3.6,-30,-1.57,0.05]],
 ['oakheart','oakheart',[-112,4.6,0,-1.57,0.035]],
 ['court','oakheart',[-52,2.8,7,1.33,0.085]],
 ['sunstone','sunstone',[-111,4,-52,-1.57,0.045]],
 ['patrol','valley',null],
 ['forest','valley',[-298,2.16,11,1.55,0.02]],
 ['room','oakheart',null],
 ['rubble','oakheart',null],
 ['watch','valley',[-235,2.7,37,0.78,0.2]],
 ['yard','valley',[-263,1.7,-5,1.01,0.05]],
];
const server=await createServer({cacheDir:'node_modules/.vite-environment',server:{watch:null,hmr:false,port:5198,host:'127.0.0.1'},logLevel:'error'});
await server.listen();
const base=process.env.FRONTLINE_REVIEW_URL??server.resolvedUrls.local[0];
const browser=await chromium.launch({channel:'chrome'});
const rows=[];
try{
 const page=await browser.newPage({viewport:{width:1000,height:550}});
 await page.addInitScript(()=>{
   if(new URLSearchParams(location.search).has('friends'))return;
   let n=31;
   Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
 });
 const errors=new Set();
 page.on('pageerror',e=>errors.add(e.message));
 page.on('console',m=>{
   if(m.type()==='error'&&/GPUValidationError|SHADER_ERROR|CONTEXT_LOST/.test(m.text()))errors.add(m.text());
 });
 for(const [name,map,view] of scenes){
  if(process.argv[3]&&!process.argv[3].split(',').includes(name))continue;
  const scripted=name==='room'||name==='rubble';
  const target=base+'review.html?scene='+(view?'camp':'play')+'&map='+map+'&quality=medium&step&frames=12&hud&nowarm&size=12'+(mode.endsWith('gpu')?'':'&webgl')+(view?'&view='+view.join(','):scripted?'&siege&'+name:'');
  const started=Date.now();
  await page.goto(target);
  await page.waitForFunction(()=>!!window.review && !!document.querySelector('canvas + img'),null,{timeout:60000});
  const result=await page.evaluate(()=>window.review.report());
  if(errors.size)throw Error([...errors].join('\n'));
  rows.push({name,view,...result,elapsedMs:Date.now()-started});
  console.log(name,result.backend,result.calls,result.triangles);
  await page.screenshot({path:dir+'/'+name+'.png'});
  writeFileSync(dir+'/samples.json',JSON.stringify(rows,null,2)+'\n');
 }
}finally{await browser.close();await server.close()}
