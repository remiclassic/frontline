// Distributed with the isolated Windows/Linux staging build. Bind loopback only.
import {createReadStream,statSync} from 'node:fs';
import {createServer} from 'node:http';
import {fork} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {resolve,extname,sep} from 'node:path';
import {once} from 'node:events';
const root=fileURLToPath(new URL('./web/',import.meta.url));
const env={BIND_HOST:'127.0.0.1',LOCAL_PEERS:'1',LOCAL_PEER_NO_STUN:'1',LOCAL_GUILDS:'1',CAMP_LIMIT:'4',TEST_PORT:'44700'};
for(const key of ['SystemRoot','WINDIR','PATH','TEMP','TMP','HOME','USERPROFILE'])if(process.env[key])env[key]=process.env[key];
const backend=fork(fileURLToPath(new URL('./server/fixture.mjs',import.meta.url)),[],{env,execArgv:[]});
const servers=[];
let closing=false;
function stop(code){
 if(closing)return;
 closing=true;
 for(const s of servers){s.close();s.closeAllConnections()}
 backend.kill();process.exitCode=code;
}
backend.on('exit',()=>stop(1));
for(const sig of ['SIGINT','SIGTERM'])process.once(sig,()=>stop(0));
const types={'.js':'application/javascript','.json':'application/json','.html':'text/html','.css':'text/css','.wasm':'application/wasm','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.webm':'video/webm','.mp4':'video/mp4','.ogg':'audio/ogg','.mp3':'audio/mpeg','.glb':'model/gltf-binary','.woff2':'font/woff2'};
for(const port of [44701,44702,44703,44704]){
 const server=createServer((req,res)=>{
   try{
     if(req.headers.host!=='127.0.0.1:'+port||req.method!=='GET')return res.writeHead(403).end();
     const path=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
     const file=resolve(root,'.'+(path==='/'?'/local.html':path));
     if(!file.startsWith(resolve(root)+sep)||!statSync(file).isFile())return res.writeHead(404).end();
     res.setHeader('content-type',types[extname(file)]||'application/octet-stream');
     res.setHeader('cache-control','no-store');
     res.setHeader('Content-Security-Policy',"connect-src 'self' ws://127.0.0.1:44700 blob: data:; frame-ancestors 'none'; object-src 'none'");
     createReadStream(file).on('error',()=>res.destroy()).pipe(res);
   }catch{res.writeHead(404).end()}
 });
 servers.push(server);server.on('error',()=>stop(1));
 server.listen(port,'127.0.0.1');await once(server,'listening');
}
console.log('Open http://127.0.0.1:44701/ and http://127.0.0.1:44702/ in separate tabs. Ports 44703 and 44704 also work. Ctrl+C to stop.');

