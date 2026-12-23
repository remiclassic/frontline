import {createServer} from 'vite';
const server=await createServer({configFile:false,cacheDir:'node_modules/.living-vite',optimizeDeps:{entries:['play.html']},server:{port:35183,host:'127.0.0.1',strictPort:true,hmr:false,watch:{ignored:["**/output/**","**/tmp/**"]}}});
await server.listen();
console.log(server.resolvedUrls.local[0]+'play.html?camp&living&debug');
