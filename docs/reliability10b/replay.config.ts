import {execFileSync} from 'node:child_process';
import {defineConfig} from 'vitest/config';
import base from '../../tools/vitest.balance.config.ts';

// Replay a prior AI.ts against the current commander without swapping source
// files or changing checkouts. The normal test configuration is unaffected.
const revision=process.env.REPLAY_AI;
if(!revision || !/^[0-9a-f]{7,40}$/.test(revision))throw new Error('Set REPLAY_AI to an AI revision.');
const source=execFileSync('git',['show',revision+':src/sim/AI.ts'],{encoding:'utf8'});
export default defineConfig({
  ...base,plugins:[{name:'compare-ai',enforce:'pre',load(id){
    if(id.endsWith('/src/sim/AI.ts'))return source;
  }}]
});
