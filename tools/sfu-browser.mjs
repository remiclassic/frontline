// Optional staging smoke, never included in the game or automatic tests.
// Cloudflare handles synthetic WebRTC tones. Both game sessions are local.
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import http from 'node:http';
import {transformWithOxc} from 'vite';
import {createVoice} from '../server/live/voice.mjs';
import {realtime} from '../server/live/cloudflare.mjs';
import {loopbackRelay} from './sfu-loopback.mjs';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const mode=process.argv[2]??'smoke';
assert.ok(['silent','legacy','sfu','smoke','local','local-smoke'].includes(mode));
const local=mode.startsWith('local'),cloud=local||mode==='smoke'||mode==='sfu';
const seconds=Number(process.argv[3]??12);
assert.ok(Number.isInteger(seconds)&&seconds>=3&&seconds<=(cloud&&!local?30:3600));
const setup=[];
const scripts=new Map();
for(const key of ['VoiceChat','SfuVoice','OfficialSession','MobileDiagnostics']){
  const path='src/warcamp/'+key+'.ts';
  scripts.set('/'+key,(await transformWithOxc(readFileSync(path,'utf8'),path)).code);
}
const room={id:'camp',phase:'camp',players:new Set()};
const sessions=new Map(['A','B'].map((id,x)=>{
  const p={owner:'local-sfu-'+id,id,x,y:0,z:0,yaw:0,team:0,ws:{readyState:1},room};
  room.players.add(p);return [p.owner,p];
}));
let blocked=false;
const social={friends:()=>true,communicate:()=>!blocked};
const rtc=local?loopbackRelay():cloud&&realtime({...process.env,CF_STAGE_OWNERS:[...sessions.keys()].join(','),CF_STAGE_GRANTS:'8',
  CF_SFU:'1',CF_USAGE_FILE:'tmp/sfu-smoke.json'},async(url,opts)=>{
  const response=await fetch(url,opts);
  const data=await response.clone().json().catch(()=>null);
  console.log('Provider',url.endsWith('/new')?'new':url.endsWith('/close')?'close':'answer',response.status,
    data?.errorCode?'error':'',data?.tracks?.filter(t=>t.errorCode).length??0);
  return response;
});
const voice=createVoice({sessions,social,rtc:rtc||undefined,send:(p,m)=>p.key=m});
const poses=setInterval(()=>{for(const p of sessions.values())p.poseTime=Date.now();},50);
const server=http.createServer((req,res)=>{
  if(scripts.has(req.url)){res.setHeader('Content-Type','text/javascript');res.end(scripts.get(req.url));return;}
  res.setHeader('Content-Type','text/html');res.end('<main style="margin-left:360px"></main>');
});
const sockets=new Set();
server.on('upgrade',(req,socket,head)=>{sockets.add(socket);voice.upgrade(req,socket,head);});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const host='127.0.0.1:'+server.address().port;
let browser,stage='startup';
const stop=setTimeout(()=>{voice.dispose();console.error('SFU smoke deadline');process.exit(2);},cloud&&!local?110000:110000+seconds*1000);
const pages=[];
// Each condition starts a fresh Node process and browser. Sample the sustained
// interval after negotiation. Socket totals are for both loopback connections.
async function benchmark(startup){
  const browserCdp=await browser.newBrowserCDPSession();
  const contexts=await Promise.all(pages.map(p=>p.context().newCDPSession(p)));
  for(const c of contexts)await c.send('Performance.enable');
  async function sample(){
    const cpu=(await browserCdp.send('SystemInfo.getProcessInfo')).processInfo;
    const sum=key=>[...sockets].reduce((n,s)=>n+s[key],0);
    let heap=0;
    for(const c of contexts){
      const {metrics}=await c.send('Performance.getMetrics');
      heap+=metrics.find(m=>m.name==='JSHeapUsedSize').value;
    }
    const media=await Promise.all(pages.map(page=>page.evaluate(async()=>{
      const stats=v.sfu?[...await v.sfu.pc.getStats()].map(([,s])=>s):[];
      const t=stats.find(s=>s.type==='transport');
      const r=stats.filter(s=>s.type==='inbound-rtp'&&s.packetsReceived);
      return {tx:t?.bytesSent??0,rx:t?.bytesReceived??0,
        inbound:r.map(s=>({packets:s.packetsReceived,lost:s.packetsLost,jitterMs:Math.round(s.jitter*1000),
          bufferMs:Math.round(s.jitterBufferDelay*1000/s.jitterBufferEmittedCount)}))};
    })));
    return {at:performance.now(),usage:process.cpuUsage(),rss:process.memoryUsage().rss,
      cpu:new Map(cpu.map(p=>[p.id,p.cpuTime])),heap,inbound:sum('bytesRead'),outbound:sum('bytesWritten'),media};
  }
  await pages[0].waitForTimeout(1000);
  const first=await sample();
  const repeats=[];
  for(let remaining=seconds;remaining>0;remaining-=35){
    await pages[0].waitForTimeout(Math.min(35,remaining)*1000);
    if(mode!=='silent'&&remaining>35){
      assert.ok(await pages[1].evaluate(()=>v.ready&&rms()>.01));
      await pages[0].keyboard.up('F9');
      await pages[1].waitForFunction(()=>rms()<.001);
      await pages[0].waitForTimeout(500);
      const stamp=Date.now();
      await pages[0].keyboard.down('F9');
      await pages[1].waitForFunction(()=>rms()>.015);
      repeats.push(Date.now()-stamp);
    }
  }
  const last=await sample(),ms=last.at-first.at;
  const cpuMs=['system','user'].reduce((sum,k)=>sum+(last.usage[k]-first.usage[k])/1000,0);
  const clientMs=[...last.cpu].reduce((sum,[pid,time])=>sum+1000*(time-(first.cpu.get(pid)??time)),0);
  const diff=key=>last.media.reduce((n,s,i)=>n+s[key]-first.media[i][key],0);
  const mib=n=>+(n/1048576).toFixed(2);
  if(mode!=='silent'){
    assert.equal(await pages[0].evaluate(()=>v.held&&v.ready),true);
    assert.equal(await pages[1].evaluate(()=>v.ready&&rms()>.01),true);
    await pages[0].keyboard.up('F9');
  }else assert.equal(sockets.size,0);
  console.log(JSON.stringify({mode,ms:Math.round(ms),setup,startupMs:startup,warmPushMs:repeats,
    inbound:last.media.flatMap(s=>s.inbound),nodeCpuMs:Math.round(cpuMs),
    browserCpuMs:Math.round(clientMs),nodeRssMiB:[mib(first.rss),mib(last.rss)],
    pageJsHeapMiB:[mib(first.heap),mib(last.heap)],wsIn:last.inbound-first.inbound,wsOut:last.outbound-first.outbound,
    webrtcTx:diff('tx'),webrtcRx:diff('rx')}));
}
try{
  const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!k.startsWith('CF_')));
  browser=await chromium.launch({channel:'chrome',headless:true,env,args:['--mute-audio','--autoplay-policy=no-user-gesture-required']});
  if(local)await rtc.start(browser);
  for(const p of sessions.values()){
    const mobile=local&&mode.endsWith('smoke')&&p.id==='B';
    const page=await browser.newPage(mobile?{isMobile:true,hasTouch:true,viewport:{width:390,height:844}}:{});
    pages.push(page);page.setDefaultTimeout(17000);
    await page.exposeFunction('ticket',()=>{voice.ticket(p);assert.equal(!!p.key?.sfu,cloud);return p.key;});
    await page.goto('http://'+host);
    if(local)await page.evaluate(()=>{
      window.RTCPeerConnection=class extends RTCPeerConnection{
        constructor(config){super({...config,iceServers:[]});}
      };
    });
    await page.evaluate(async({id,host})=>{
      const {VoiceChat}=await import('/VoiceChat');
      window.captures=0;
      navigator.mediaDevices.getUserMedia=async()=>{
        window.captures++;
        const ctx=v.ctx,gen=ctx.createOscillator(),gain=ctx.createGain(),out=ctx.createMediaStreamDestination();
        gen.frequency.value=440;gain.gain.value=.25;gen.connect(gain).connect(out);gen.start();
        return out.stream;
      };
      navigator.mediaDevices.enumerateDevices=async()=>[];
      window.v=new VoiceChat(async()=>v.connect(await window.ticket()),'ws://'+host+'/voice');
      v.mount(document.querySelector('main'),{room:'camp',players:['A','B'].map(id=>({id,captain:{name:id}}))},id);
      const connect=AudioNode.prototype.connect;
      AudioNode.prototype.connect=function(destination,...args){
        if(destination===this.context.destination){
          window.meter??=this.context.createAnalyser();
          connect.call(this,window.meter);
        }
        return connect.call(this,destination,...args);
      };
      window.rms=()=>{
        if(!window.meter)return 0;
        const samples=new Float32Array(meter.fftSize);
        meter.getFloatTimeDomainData(samples);
        return Math.sqrt(samples.reduce((a,s)=>a+s*s,0)/samples.length);
      };
    },{id:p.id,host});
    stage='publish '+p.id;
    await page.locator('summary').click();
    if(mobile){
      await page.getByText('Device diagnostics',{exact:true}).tap();
      await page.locator('pre').waitFor();
      await page.setViewportSize({width:844,height:390});
      await page.waitForFunction(()=>document.querySelector('pre')?.textContent.includes('landscape'));
      assert.equal(await page.evaluate(()=>window.captures),0);
      console.log('PASS emulated mobile diagnostics, rotation, touch, no capture');
    }
    if(mode==='silent')continue;
    const cold=Date.now();
    await page.getByText('Listen',{exact:true}).click();
    await page.waitForFunction(cloud=>cloud?v.sfu?.canTalk:v.ready&&!v.identifying,cloud);
    assert.equal(await page.evaluate(()=>window.captures),0);
    setup.push(Date.now()-cold);
  }
  const [a,b]=pages;
  if(mode==='silent')await benchmark(0);
  else{
  console.log('PASS two Chrome sessions without physical capture');
  stage='PTT';
  await a.getByText('Enable mic',{exact:true}).click();
  await a.waitForFunction(()=>!!v.stream);
  assert.equal(await b.evaluate(()=>rms()),0);
  const start=Date.now();
  await a.keyboard.down('F9');
  await b.waitForFunction(()=>rms()>.015);
  console.log('PASS synthetic tone arrived in',Date.now()-start,'ms');
  if(!mode.endsWith('smoke'))await benchmark(Date.now()-start);
  else{
  await b.waitForTimeout(3300);
  assert.ok(await b.evaluate(()=>rms()>.015));
  if(local){
    await b.waitForFunction(()=>/Received \/ lost [1-9]/.test(document.querySelector('pre').textContent));
    await b.getByText('Freeze report',{exact:true}).tap();
    await b.getByText('Clear and close',{exact:true}).tap();
    assert.equal(await b.locator('pre').count(),0);
    assert.ok(await b.getByText('Device diagnostics',{exact:true}).isEnabled());
  }
  stage='privacy';
  blocked=true;await b.waitForFunction(()=>v.sfu&&v.sfu.playing.size===0&&rms()===0);
  assert.equal(await b.evaluate(()=>rms()),0);
  await a.keyboard.up('F9');blocked=false;
  await b.waitForTimeout(700);
  await a.keyboard.down('F9');await b.waitForFunction(()=>rms()>.015);
  await b.evaluate(()=>v.quickMute.click());
  await b.waitForTimeout(750);
  assert.ok(await b.evaluate(()=>v.ready&&v.sfu?.playing.size===0&&rms()===0));
  await a.keyboard.up('F9');
  assert.ok(await a.evaluate(()=>!v.stream.getAudioTracks()[0].enabled&&!v.sfu.output.stream.getAudioTracks()[0].enabled));
  if(local){
    await a.keyboard.down('F9');
    assert.ok(await a.evaluate(()=>{
      const track=v.stream.getAudioTracks()[0];
      if(!v.held||!track.enabled)return false;
      track.dispatchEvent(new Event('mute'));
      track.dispatchEvent(new Event('unmute'));
      return !track.enabled&&!v.held&&!v.sfu.output.stream.getAudioTracks()[0].enabled;
    }));
    await a.keyboard.up('F9');
    console.log('PASS interrupted input stays muted');
  }
  console.log('PASS talk refresh, block revocation, resubscribe, quick mute and release');
  }
  }
}catch{
  console.error('SFU smoke failed at',stage);
  for(const page of pages)console.log(await page.evaluate(()=>({ready:v?.ready,connected:v?.sfu?.pc.connectionState,
    capture:window.captures,playing:v?.sfu?.playing.size,held:v?.held,identified:!v?.identifying})).catch(()=>null));
  process.exitCode=1;
}finally{
  await browser?.close();clearInterval(poses);voice.dispose();server.close();clearTimeout(stop);
}
