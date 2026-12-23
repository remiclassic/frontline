// Print a review candidate. No writes, network requests or deployment.
import assert from 'node:assert/strict';
const cap=Number(process.argv[2]??100);
assert.ok([16,32,64,100].includes(cap),'Expected an approved rollout tier');
// One socket per admitted player plus an optional voice socket. Allow health
// probes and a small overlap while old transports close during a reconnect.
const sockets=Math.max(64,cap+16)*2;
console.log(JSON.stringify({reviewOnly:true,maximumPlayerSessionCount:cap,
  estimatedSockets:sockets,environment:{LARGE_MATCH_CAP:String(cap),FIELD_WORKERS:'2'}},null,2));
