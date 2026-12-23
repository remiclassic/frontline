import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
execFileSync(process.execPath,['tools/alpha/adventures.mjs'],{stdio:'inherit'});
// One writer per run. Independent tests remain read-only unless explicitly enabled.
execFileSync(process.execPath,['node_modules/vitest/vitest.mjs','run','--maxWorkers=1','tests/alphaAdventures.test.ts','tests/alphaBossRecovery.test.ts'],{stdio:'inherit',env:{...process.env,WRITE_ALPHA_EVIDENCE:'1'}});
const rows=Object.values(JSON.parse(readFileSync('docs/alpha-adventures.json','utf8')).records);
assert.ok(rows.every(r=>r.automated.includes('tests/alpha')));
console.log(rows.length+' rows carry executable scenario evidence. No browser or human status was inferred.');
