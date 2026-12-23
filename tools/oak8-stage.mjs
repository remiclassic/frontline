// A private review server substitutes the crown builder for one tagged
// import only. The original V7 import remains available for comparison.
import {createServer} from 'vite'
import {readFileSync} from 'node:fs'
const server=await createServer({
 configFile:'tools/crown-vite.mjs',
 server:{host:'127.0.0.1',port:5793,strictPort:true},
 plugins:[{name:'oak-review-scaffold',enforce:'pre',load(id){
  if(!id.endsWith('/src/world/OakMaster.ts?stageB'))return
  const source=readFileSync(id.split('?')[0],'utf8')
  if(!source.includes("from './OakAssembly'"))throw Error('Scaffold import changed')
  return source.replace("from './OakAssembly'","from '/tools/oak8-crown.js'")
 }}]
})
await server.listen()
server.printUrls()
