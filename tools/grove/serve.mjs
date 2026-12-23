import {createServer} from 'vite'
const server=await createServer({configFile:false,cacheDir:'node_modules/.west-wood-ui',
 server:{watch:null,hmr:false,host:'127.0.0.1',port:5197,strictPort:true},
 optimizeDeps:{noDiscovery:true,include:['three','three/webgpu','three/tsl','three/addons/controls/OrbitControls.js','@supabase/supabase-js']}})
await server.listen()
console.log(server.resolvedUrls.local[0]+'tools/forest-v3/')
