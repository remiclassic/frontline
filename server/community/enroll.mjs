// Run only on the directory operator's machine. Writes to a fresh directory.
// A community host gets host.json and its own operator.key, never central.json.
import {generateKeyPairSync,randomBytes} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createDirectory,digest} from '../live/communityDirectory.mjs';
import {endpoint,validId,check} from '../live/communityProtocol.mjs';
const [out,id,service,directory,origin,existing]=process.argv.slice(2);
check(out&&validId(id)&&new URL(origin).origin===origin&&new URL(directory).pathname==='/community-directory',
 'Usage: node server/community/enroll.mjs NEW_PATH SERVER_ID GAME_ENDPOINT DIRECTORY_URL WEB_ORIGIN [EXISTING_CENTRAL_JSON]');
const local=new URL(service).protocol==='ws:';
endpoint(service,local);
for(const raw of [origin,directory]){
 const u=new URL(raw);
 check(u.protocol==='https:'||local&&u.hostname==='127.0.0.1'&&u.protocol==='http:');
}
const dest=resolve(out);
const central=existing?JSON.parse(readFileSync(existing,'utf8')):{
 local,privateKey:generateKeyPairSync('ed25519').privateKey.export({format:'pem',type:'pkcs8'}),hosts:[]};
check(!!central.local===local&&Array.isArray(central.hosts)&&typeof central.privateKey==='string');
const registry=createDirectory(central);
for(const row of central.hosts)registry.enroll(row);
const token=randomBytes(32).toString('hex');
const fresh=JSON.parse(readFileSync(new URL('./host.example.json',import.meta.url)));
const host={...fresh,id,local,endpoint:service,directory,origins:[origin],publicKey:registry.publicKey};
const registration={id,endpoint:service,operatorHash:digest(token)};
registry.enroll(registration);
central.hosts.push(registration);
check(typeof host.publicKey==='string');
mkdirSync(dest,{mode:0o700});
for(const [file,data] of [['host.json',host],['central.json',central],['operator.key',token]])
 writeFileSync(join(dest,file),typeof data==='string'?data:JSON.stringify(data,null,2),{flag:'wx',mode:0o600});
console.log('Created isolated registration. Keep central.json private. Transfer only host.json and operator.key to the operator.');
