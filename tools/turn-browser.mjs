import {createRequire} from 'node:module';
import {realtime} from '../server/live/cloudflare.mjs';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const config={...process.env,CF_STAGE_OWNERS:'a,b',CF_STAGE_GRANTS:'2',CF_USAGE_FILE:'tmp/turn-browser.json'};
let revoked=0;
const rtc=realtime(config,async(url,options)=>{
 const r=await fetch(url,options);
 if(url.endsWith('/revoke')&&r.status===204)revoked++;
 return r;
});
const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!k.startsWith('CF_')));
const browser=await chromium.launch({channel:'chrome',headless:true,env});
try{
 const pages=await Promise.all(['a','b'].map(async owner=>{
   const servers=await rtc.turn({owner,ws:true},{heavy:false,relayOnly:true});
   assert.ok(servers?.length);
   const page=await browser.newPage();
   await page.evaluate(iceServers=>{
     const pc=window.pc=new RTCPeerConnection({iceServers,iceTransportPolicy:'relay'});
     window.ready=async d=>{
       await pc.setLocalDescription(d);
       if(pc.iceGatheringState!=='complete')await new Promise(resolve=>{
         pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete')resolve()};
         setTimeout(resolve,8000);
       });
       return pc.localDescription.toJSON();
     };
     pc.ondatachannel=e=>{e.channel.onmessage=m=>e.channel.send('ack'+m.data)};
   },servers);return page;
 }));
 const [a,b]=pages;
 const offer=await a.evaluate(()=>{const c=pc.createDataChannel('test');c.onopen=()=>c.send('123');c.onmessage=e=>window.received=e.data;return pc.createOffer().then(ready)});
 const answer=await b.evaluate(async d=>{await pc.setRemoteDescription(d);return ready(await pc.createAnswer())},offer);
 for(const d of [offer,answer]){
   const lines=d.sdp.split('\n').filter(l=>l.startsWith('a=candidate:'));
   assert.ok(lines.length&&lines.every(l=>l.includes(' typ relay ')));
 }
 await a.evaluate(d=>pc.setRemoteDescription(d),answer);
 await a.waitForFunction(()=>window.received==='ack123',null,{timeout:12000});
 for(const page of pages){
   const pair=await page.evaluate(async()=>{
     const stats=await pc.getStats();
     const id=[...stats.values()].find(r=>r.type==='transport').selectedCandidatePairId;
     return stats.get(stats.get(id).localCandidateId).candidateType;
   });
   assert.equal(pair,'relay');
 }
 console.log('PASS two Chrome contexts, only relay candidates, TURN data channel echo confirmed');
}finally{
 await browser.close();
 config.CF_EMERGENCY='1';await rtc.enforce();
 assert.equal(revoked,2);
 console.log('PASS provider confirmed both short-lived credential revocations');
}

