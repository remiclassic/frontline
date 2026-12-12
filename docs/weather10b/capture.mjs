// Fixed-camera comparison on the existing Vite review route, no frame timing claims.
import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
const require=createRequire(process.cwd()+'/package.json');
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
import {createServer} from 'vite';
const [label='after',backend='webgl',quality='medium']=process.argv.slice(2);
const server=await createServer({server:{watch:null,hmr:false,port:5211,host:'127.0.0.1'},cacheDir:'node_modules/.vite-weather',logLevel:'error'});
await server.listen();
const base=server.resolvedUrls.local[0];
if(!/^[a-z0-9-]+$/.test(label))throw Error('Invalid sample label');
const dir='docs/weather10b/'+label;
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:900,height:504}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error'&&/SHADER_ERROR|CONTEXT_LOST|GPUValidation/.test(m.text()))errors.push(m.text())});
 await page.addInitScript(()=>{let n=31;Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)});
 await page.goto(base+'review.html?scene=camp&map=valley&step&frames=6&hud&nowarm&size=12&view=-57,7,10,-1.12,0.06&quality='+quality+(backend==='webgl'?'&webgl':''));
 await page.waitForFunction(()=>!!window.review && !!document.querySelector('canvas + img'),null,{timeout:90000});
 const rows=[];
 for(const [name,time,weather] of [['morning','morning','clear'],['midday','afternoon','clear'],['golden','afternoon','clear'],['sunset','sunset','clear'],['overcast','afternoon','overcast'],['night','night','clear'],['rain','afternoon','rain'],['mist','morning','fog']]){
  const result=await page.evaluate(({name,time,weather})=>{
    const {game,report}=window.review,gr=game.gr;
    // Midday is a neutral reference rig, not a new player preset.
    const look={sun:name==='midday'?0xfffaff:0xffffff,sky:0xffffff,fog:1,exposure:1};
    gr.setEnvironment(time,weather,look);
    if(name==='midday'){gr.sunDir.set(-0.35,0.92,0.23).normalize();gr.sun.color.set(0xfff1dc)}
    gr.update(1/60,1/60);gr.render();
    return {report:report(),url:gr.renderer.domElement.toDataURL('image/png')};
  },{name,time,weather});
  if(errors.length)throw Error(errors.join(' '));
  writeFileSync(dir+'/'+name+'.png',Buffer.from(result.url.split(',')[1],'base64'));
  rows.push({name,...result.report});
  console.log(label,name,result.report.backend,result.report.calls);
 }
 writeFileSync(dir+'/stats.json',JSON.stringify(rows,null,2)+'\n');
}finally{await browser.close();await server.close()}
