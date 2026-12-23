import {readFileSync,writeFileSync,existsSync,readdirSync,mkdirSync} from 'node:fs';
import {randomBytes,createCipheriv,createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
const id=process.argv[2];
if(!/^[a-z0-9-]{5,30}$/.test(id??''))throw Error('Supply release id');
const next=process.argv[3]==='--next';
const client=next?'tmp/continuous-client':'tmp/alpha-candidate';
const out='tmp/gated-'+id+(next?'-next':'');
mkdirSync(out,{recursive:true});
const file='tmp/private-invite-'+id;
if(!existsSync(file))writeFileSync(file,randomBytes(32).toString('hex'),{flag:'wx',mode:0o600});
const key=Buffer.from(readFileSync(file,'utf8').trim(),'hex');
const files={};
for(const [folder,dir] of [['assets',client+'/assets'],['community',next?'tmp/continuous-downloads':'tmp/alpha-downloads']]){
 for(const name of readdirSync(dir)){
   if(!/^[A-Za-z0-9_.@~-]+$/.test(name))throw Error(name);
   files[folder+'/'+name]=readFileSync(dir+'/'+name).toString('base64');
 }
}
files['play.html']=readFileSync(client+'/play.html').toString('base64');
const data=gzipSync(JSON.stringify(files),{level:6}),iv=randomBytes(12);
const cipher=createCipheriv('aes-256-gcm',key,iv);
const bytes=Buffer.concat([iv,cipher.update(data),cipher.final(),cipher.getAuthTag()]);
const tag=createHash('sha256').update(bytes).digest('hex').slice(0,16);
writeFileSync(out+'/game-'+tag+'.bin',bytes);
for(const name of ['index.html','sw.js'])writeFileSync(out+'/'+name,readFileSync('tools/alpha/'+name,'utf8').replaceAll('RELEASE_TAG',tag));
console.log(out,tag,bytes.length,Object.keys(files).length);
