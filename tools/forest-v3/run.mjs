import {execFileSync} from 'node:child_process'
for(const args of [['desktop','V3'],['desktop','V3','A'],['desktop','V3','B'],['desktop','V2'],['gpu','V2'],['gpu','V3'],['mobile','V2'],['mobile','V3']]){
 console.log(args)
 execFileSync(process.execPath,['tools/forest-v3/capture.mjs',...args],{stdio:'inherit'})
}
