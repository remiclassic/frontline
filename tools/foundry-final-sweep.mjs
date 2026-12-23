import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
const dir='docs/warcamp/foundry/v3/'+(process.env.ARMOR_CHECK?'armor':'final')+'/';
const test='tests/foundryFinalSweep.test.ts';
const original=fs.readFileSync('tests/warcampFoundry.test.ts','utf8').replaceAll('\r','');
const anchor='      if(trials){\n        expect(corner)';
if(!original.includes(anchor))throw Error('Clearance assertion moved');
const log='      console.log("SWEEP",JSON.stringify({frame,trials,top,underRail,post,front,rear,side,end,corner}));\n';
fs.writeFileSync(test,original.replace(anchor,log+anchor),{flag:'wx'});
try{
 for(const [name,args] of [
  ['tests',['node_modules/vitest/vitest.mjs','run',test,'--reporter=verbose']],
  ['tsc',['node_modules/typescript/bin/tsc','--noEmit']]
 ]){
  const r=spawnSync(process.execPath,args,{encoding:'utf8'});
  fs.writeFileSync(dir+name+'.txt',r.stdout+r.stderr+'\nExit '+r.status+'\n');
  console.log(name,r.status);
  if(r.status!==0)throw Error(name+' failed');
  if(name==='tests'&&r.stdout.split('SWEEP {').length!==9)throw Error('Expected eight role sweeps');
 }
}finally{fs.unlinkSync(test)}
