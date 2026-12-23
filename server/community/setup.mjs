// Validate the downloaded registration locally. Never print or pass the key on the command line.
import {readFileSync,statSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createInterface} from 'node:readline/promises';
const host=fileURLToPath(new URL('./community/host.mjs',import.meta.url));
async function main(){
 if(Number(process.versions.node.split('.')[0])<24)throw Error('Install Node.js 24 or later, then try again.');
 // Detect incomplete extracts and stale files before asking for credentials.
 // The separate download checksum remains the trust anchor.
 try{
   const root=dirname(fileURLToPath(import.meta.url));
   const files=readFileSync(resolve(root,'SHA256SUMS'),'utf8').trim().split(/\r?\n/);
   const seen=new Set();
   for(const line of files){
     const [,hash,path]=/^([0-9a-f]{64})  ([a-zA-Z0-9_ .@/-]+)$/.exec(line)??[];
     if(!path||path.split('/').some(s=>!s||s==='.'||s==='..')||seen.has(path))throw Error();
     if(createHash('sha256').update(readFileSync(resolve(root,path))).digest('hex')!==hash)throw Error();
     seen.add(path);
   }
   for(const required of ['community/host.mjs','live/generated/field.mjs','setup.mjs'])if(!seen.has(required))throw Error();
 }catch{throw Error('Package check failed. Extract a fresh download into an empty folder. Keep your registration files separate.')}
 if(process.argv[2]==='--verify'){console.log('Package files match the included checksums.');return}
 let folder=process.argv[2];
 if(!folder){
   console.log('In Warcamp, open Server Browser and choose Host Dedicated Server. Verify your domain and save host.json and operator.key together in a private folder.');
   const ask=createInterface({input:process.stdin,output:process.stdout});
   try{folder=(await ask.question('Registration folder (not the key itself): ')).trim().replace(/^"|"$/g,'');}finally{ask.close()}
 }
 if(!folder)throw Error('Choose the folder containing both downloaded files.');
 const config=resolve(folder,'host.json'),key=resolve(folder,'operator.key');
 let data;
 try{data=JSON.parse(readFileSync(config,'utf8').replace(/^\uFEFF/,''));}
 catch{throw Error('Could not read host.json. Download the original settings file again.')}
 try{
   if(statSync(key).size>128||!/^[0-9a-f]{64}$/.test(readFileSync(key,'utf8').trim()))throw Error();
 }catch{throw Error('Missing or invalid operator.key. Renew your registration and use both new files together.')}
 if(data?.local||data?.directory!=='https://camp.frontlineascendant.com/community-directory')throw Error('Use registration files downloaded from the official Warcamp.');
 const check=spawnSync(process.execPath,[host,'--check',config],{stdio:'ignore',timeout:20000});
 if(check.status!==0)throw Error('Settings check failed. Restore the downloaded host.json and extract the full server package.');
 console.log('Local files passed. Your public address needs HTTPS and WebSocket forwarding to port '+Number(data.port)+'. Directory access is checked at startup.');
 if(process.argv.includes('--check'))return;
 process.env.COMMUNITY_OPERATOR_KEY_FILE=key;
 process.argv=[process.execPath,host,config];
 await import('./community/host.mjs');
}
main().catch(error=>{console.error(error.message?.startsWith('Missing')||/^(Package check failed|Use registration|Install Node|Choose the|Could not read|Settings check)/.test(error.message)?error.message:'Server could not start. Check the port, domain and registration expiry.');process.exitCode=1});
