import {createServer} from 'vite'
// Only the capture harness exposes the layer and imports archived geometry.
const server=await createServer({configFile:false,cacheDir:'node_modules/.vite-fort',
 define:{'import.meta.env.VITE_IRONWILD_RC':JSON.stringify('1')},
 plugins:[{name:'rc-capture',enforce:'pre',transform(code,id){
  if(id.endsWith('/warcamp/Settlement.ts'))return code.replace('timberGate(w,inscribe);','{const root=w.world.scenery,n=root.children.length;timberGate(w,inscribe);window.layer=root.children.slice(n)}')
  if(id.includes('/output/ironwild-rc/prior/')&&id.endsWith('.ts')){
   return code.replaceAll("'../","'/src/").replace("'./Places'","'/src/warcamp/Places'").replace("'./Settlement'","'/src/warcamp/Settlement'")
   .replace("c.finish.apply(g,c.uv,'C',c.near)","c.finish.apply(g,c.uv,'C',c.near);paintTimber(g,glass,[])")
   +"\nimport {paintTimber} from '/src/warcamp/DirectionalTimber.ts'"
  }
 }}],optimizeDeps:{entries:['play.html']},server:{watch:null,hmr:false,host:'127.0.0.1',port:54988,strictPort:true}})
await server.listen();server.printUrls()
