// Pin the two work-in-progress buildings to their earlier implementations
// for both cameras. Only the in-memory Vite module is affected.
import {createServer} from 'vite'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const old=execFileSync('git',['show','59971727a1b018f9fe550d34192cc7f9d6219a40:src/warcamp/Settlement.ts'],{encoding:'utf8'})
const garage=old.slice(old.indexOf('const garage=frame(38'),old.indexOf('w.paths.push([38,13,7,5]);')+('w.paths.push([38,13,7,5]);').length)
if(!garage.endsWith(';'))throw Error(garage.slice(-50))
const snapshot=readFileSync('src/warcamp/Settlement.ts','utf8')
 .replace(/^import .*from '.\/(MotorGarage|Infirmary)';/gm,'')
 .replace(/if\(!w.miniature\) infirmary\(w,sign\);\s*else /,'')
 .replace('motorGarage(w,sign);',garage)
const server=await createServer({configFile:'tools/crown-vite.mjs',server:{watch:null,host:'127.0.0.1',port:5794,strictPort:true},plugins:[{name:'oak-night-snapshot',enforce:'pre',load(id){if(id.endsWith('/src/warcamp/Settlement.ts'))return snapshot}}]})
await server.listen()
