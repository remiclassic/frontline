// Build after the simulation bundle. Never copy a whole server source tree.
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
const out=resolve(process.argv[2]??'tmp/frontline-community');
mkdirSync(out);
const wsVersion=JSON.parse(readFileSync('server/live/package-lock.json')).packages['node_modules/ws'].version;
if(JSON.parse(readFileSync('server/live/node_modules/ws/package.json')).version!==wsVersion)throw Error('Install the locked ws dependency first');
const files=['community/host.mjs','community/moderation.mjs','community/README.md','community/Dockerfile','community/host.example.json',
 ...['communityProtocol.mjs','authority.mjs','rules.mjs','broadcast.mjs','delta.mjs',
   'squad.mjs','voice.mjs','generated/field.mjs','generated/choices.json'].map(x=>'live/'+x),
 ...['index.js','wrapper.mjs','LICENSE','package.json',...'buffer-util constants event-target extension limiter permessage-deflate receiver sender stream subprotocol validation websocket-server websocket'.split(' ').map(name=>'lib/'+name+'.js')].map(x=>'live/node_modules/ws/'+x)];
const release=new Map([
 ['setup.mjs',readFileSync('server/community/setup.mjs')],
 ['Play Server.cmd','@echo off\r\ncd /d "%~dp0"\r\nnode setup.mjs\r\npause\r\n'],
 ['live/package.json',JSON.stringify({name:'frontline-community',private:true,type:'module',dependencies:{ws:wsVersion}})],
 ['live/campaign.mjs','export function conclude(room,frame){room.winner=frame.winner;room.reason=frame.reason;}'],
 ['live/sfu.mjs',"export function createSFU(){throw Error('Only local voice relay is included')}"],
 ['README.md',readFileSync('server/community/README.md','utf8').split('## Directory administrator')[0]],
 ['start.cmd','@echo off\r\ncd /d "%~dp0"\r\nset "COMMUNITY_OPERATOR_KEY_FILE=%~1\\operator.key"\r\nnode community\\host.mjs "%~1\\host.json"\r\n'],
 ['start.sh','#!/bin/sh\nset -eu\nconfig=$(cd "${1:?Supply configuration directory}" && pwd)\ncd "$(dirname "$0")"\nexport COMMUNITY_OPERATOR_KEY_FILE="$config/operator.key"\nexec node community/host.mjs "$config/host.json"\n'],
 ['.dockerignore','**\n!community/\ncommunity/*\n!community/host.mjs\n!community/moderation.mjs\n!live/\n!live/**\n**/*.key\n**/*.env\n**/central.json\n**/host.json\n']
]);
mkdirSync(join(out,'live/node_modules/ws/lib'),{recursive:true});
mkdirSync(join(out,'live/generated'),{recursive:true});
mkdirSync(join(out,'community'));
const sums=[];
for(const file of [...files.filter(f=>f!=='community/README.md'),...release.keys()]){
 const target=join(out,file);
 writeFileSync(target,release.get(file)??readFileSync(join('server',file)),{flag:'wx',mode:file==='start.sh'?0o755:0o644});
 const bytes=readFileSync(target);
 if(/sb_secret_|supabase\.co|eyJ[a-zA-Z0-9_-]{30,}\.eyJ|BEGIN PRIVATE KEY|COMMUNITY_CONFIG|api\.cloudflare\.com|\.amazonaws\.com/.test(bytes.toString()))throw Error('Unexpected service reference in '+file);
 sums.push(createHash('sha256').update(bytes).digest('hex')+'  '+file);
}
writeFileSync(join(out,'SHA256SUMS'),sums.join('\n')+'\n');
console.log('Standalone host at '+out);
