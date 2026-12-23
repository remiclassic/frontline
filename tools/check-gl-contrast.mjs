import {createRequire} from 'node:module';
import {createServer} from 'vite';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const server=await createServer({configFile:false,optimizeDeps:{noDiscovery:true},server:{watch:null,hmr:false,host:'127.0.0.1',port:5698}});
await server.listen();
const browser=await chromium.launch({channel:'chrome'});
try{
 const page=await browser.newPage();
 await page.route('**/test.html',route=>route.fulfill({contentType:'text/html',body:'<html></html>'}));
 await page.goto(server.resolvedUrls.local[0]+'test.html');
 console.log(await page.evaluate(async()=>{
  const {GLContrastTile}=await import('/src/ui/GLContrastTile.ts');
  for(const antialias of [true,false]){
   const canvas=document.createElement('canvas'),g=canvas.getContext('webgl2',{antialias});
   const tile=new GLContrastTile(g,48,30);
   for(const width of [320,640]){
    canvas.width=width;canvas.height=180;
    g.disable(g.SCISSOR_TEST);g.clearColor(1,0,0,1);g.clear(g.COLOR_BUFFER_BIT);
    g.enable(g.SCISSOR_TEST);g.scissor(0,90,width,90);g.clearColor(0,1,0,1);g.clear(g.COLOR_BUFFER_BIT);
    const pixels=await tile.pixels();
    if(!pixels||pixels.length!==5760||pixels[1]!==255||pixels[5756]!==255)throw Error('Orientation or readback failure');
    if(!g.isEnabled(g.SCISSOR_TEST)||g.getError()||[g.PIXEL_PACK_BUFFER_BINDING,g.READ_FRAMEBUFFER_BINDING,g.DRAW_FRAMEBUFFER_BINDING,g.RENDERBUFFER_BINDING].some(k=>g.getParameter(k)))throw Error('GL state changed');
   }
   const ext=g.getExtension('WEBGL_lose_context');
   if(!ext)throw Error('No loss simulation');
   const lost=new Promise(resolve=>canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();resolve()},{once:true}));
   ext.loseContext();
   await lost;
   if(tile.valid)throw Error('Stale framebuffer after loss');
   const restored=new Promise(resolve=>canvas.addEventListener('webglcontextrestored',resolve,{once:true}));
   await new Promise(resolve=>setTimeout(resolve,50));
   ext.restoreContext();
   await restored;
   if(tile.valid)throw Error('Old tile reused after restore');
   tile.dispose();
   const fresh=new GLContrastTile(g,48,30);
   g.clearColor(0,0,1,1);g.clear(g.COLOR_BUFFER_BIT);
   if((await fresh.pixels())?.[2]!==255)throw Error('No restored pixels');
   fresh.dispose();
  }
  return 'Passed orientation, resize, context restoration and GL state with AA on and off';
 }));
}finally{await browser.close();await server.close()}
