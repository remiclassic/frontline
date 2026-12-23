import {execFileSync} from 'node:child_process'
for(const args of [['capture'],['capture','mobile'],['capture','gpu'],['play'],['check'],['report']]){
 const [name,...rest]=args
 console.log(name,rest)
 execFileSync(process.execPath,['tools/forest-v2/'+name+'.mjs',...rest],{stdio:'inherit'})
}
