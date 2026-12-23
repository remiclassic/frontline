import {createServer} from 'vite'
const server=await createServer({configFile:false,cacheDir:'node_modules/.vite-fort-local'+(process.argv[2]||''),optimizeDeps:{entries:['play.html']},server:{host:'127.0.0.1',port:Number(process.argv[2]||5388),strictPort:true,watch:null,hmr:false}})
await server.listen()
server.printUrls()

