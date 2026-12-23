// Run with playwright-core on NODE_PATH and a local Chrome installation.
// All audio comes from an oscillator. No permission requests or real microphones.
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import http from 'node:http';
import {transformWithOxc} from 'vite';
import assert from 'node:assert/strict';
import {createVoice} from '../server/live/voice.mjs';
import {createSocial} from '../server/live/social.mjs';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const release52=process.argv.includes('--release52');
function publishedClient(){
  // Local immutable staging copy. Isolate the original worklet and class so
  // the full game's networking and startup code can never execute here.
  const bundle=readFileSync('tmp/release52/assets/LiveCamp-QcuV1AdU.js','utf8');
  const start=bundle.indexOf('$t=`\nclass Capture extends AudioWorkletProcessor');
  const end=bundle.indexOf(',tn={bellwatch:',start);
  assert.ok(start>=0&&end>start&&bundle.slice(start,end).includes('en=class{send;url;'));
  return 'const '+bundle.slice(start,end)+';export {en as VoiceChat};';
}
const script=release52?publishedClient():(await transformWithOxc(readFileSync('src/warcamp/VoiceChat.ts','utf8'),'VoiceChat.ts')).code;
const room={id:'camp',phase:'camp',players:new Set()};
const sessions=new Map(['A','B'].map((id,x)=>{
  const p={owner:id,id,x,y:0,z:0,yaw:0,team:0,ws:{readyState:1},room,socialClient:true,captain:{name:id}};
  room.players.add(p);return [id,p];
}));
const social=createSocial({sessions,send:()=>{},capacity:8});
const voice=createVoice({sessions,social,send:(p,m)=>p.key=m});
const poses=setInterval(()=>{
  for(const p of sessions.values())p.poseTime=Date.now();
  if(room.field)room.field.players=[...room.field.players];
},50);
const session=(await transformWithOxc(readFileSync('src/warcamp/OfficialSession.ts','utf8'),'OfficialSession.ts')).code;
const server=http.createServer((req,res)=>{
  if(req.url==='/OfficialSession'){res.setHeader('Content-Type','text/javascript');res.end(session);return;}
  if(req.url==='/client.js'){res.setHeader('Content-Type','text/javascript');res.end(script);return;}
  res.setHeader('Content-Type','text/html');res.end('<main style="margin-left:400px"></main>');
});
server.on('upgrade',voice.upgrade);
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const host='127.0.0.1:'+server.address().port;
let browser;
const profile=process.argv.includes('--profile');
async function profileLaunch(a,b){
  const fixed=process.argv.includes('--fixed-buffer');
  if(fixed)await b.evaluate(()=>{v.timing.set=()=>v.timing;});
  console.log(fixed?'Fixed 25 ms queue':'Adaptive queue','· warmed room pose, 5 ms analyser polling');
  await a.evaluate(()=>{
    const send=v.ws.send.bind(v.ws);
    window.addEventListener('keydown',e=>{if(e.code==='F9')window.trace={down:Date.now()};},true);
    v.ws.send=data=>{
      if(window.trace&&typeof data!=='string'){
        trace.sent??=Date.now();
        if(data.some(x=>Math.abs(x-128)>8))trace.tone??=Date.now();
      }
      return send(data);
    };
  });
  await b.evaluate(()=>{
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(at,...rest){
      const samples=this.buffer.getChannelData(0);
      const first=samples.findIndex(x=>Math.abs(x)>.01);
      if(first!==-1&&window.trace&&!trace.received){
        trace.received=Date.now();
        trace.queue=Math.round(1000*(at-this.context.currentTime));
        trace.leading=Math.round(first*1000/this.buffer.sampleRate);
      }
      return start.call(this,at,...rest);
    };
  });
  const rows=[];
  for(let i=0;i<16;i++){
    await b.evaluate(()=>{window.trace={};window.firstHeard=undefined;});
    await a.keyboard.down('F9');
    await b.waitForFunction(()=>window.firstHeard&&trace.received,null,{timeout:3000});
    const {down,sent,tone}=await a.evaluate(()=>trace);
    const {received,queue,leading,heard}=await b.evaluate(()=>({...trace,heard:firstHeard}));
    await a.keyboard.up('F9');
    rows.push({capture:sent-down,silentPackets:tone-sent,relay:received-tone,queue,leading,
      render:heard-received-queue-leading,total:heard-down});
    await b.waitForTimeout(310);
  }
  for(const key of Object.keys(rows[0])){
    const values=rows.map(row=>row[key]).sort((a,b)=>a-b);
    console.log(key,'ms min/median/p95',values[0],(values[7]+values[8])/2,values[15]);
  }
  console.log('Launch times ms',rows.map(r=>r.total).join(', '));
  await a.keyboard.down('F9');
  await b.waitForTimeout(400);
  await b.evaluate(()=>{window.rms=[];});
  await b.waitForTimeout(3000);
  const samples=await b.evaluate(()=>window.rms);
  await a.keyboard.up('F9');
  console.log('Three-second continuous tone, silent polls / total',samples.filter(x=>x<.01).length,samples.length);
  assert.ok(samples.length>0&&samples.every(x=>x>.01));
  await a.evaluate(()=>v.stop());await b.evaluate(()=>v.stop());
}
try{
  browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--autoplay-policy=no-user-gesture-required']});
  const pages=[],errors=[];
  for(const p of sessions.values()){
    const page=await (await browser.newContext()).newPage();pages.push(page);
    page.on('pageerror',err=>errors.push(err.message));
    await page.exposeFunction('ticket',()=>{voice.ticket(p);return p.key;});
    await page.goto('http://'+host);
    await page.evaluate(async({id,host})=>{
      const {VoiceChat}=await import('/client.js');
      const ctx=new AudioContext(),source=ctx.createOscillator(),dest=ctx.createMediaStreamDestination();
      source.connect(dest);source.start();
      window.enumerations=0;window.inputs=[];
      navigator.mediaDevices.enumerateDevices=async()=>{
        window.enumerations++;
        return ['synthetic-a','synthetic-b'].map(deviceId=>({deviceId,kind:'audioinput',label:'Test '+deviceId}));
      };
      navigator.mediaDevices.getUserMedia=async constraints=>{
        const deviceId=constraints?.audio?.deviceId?.exact||'synthetic-a';
        inputs.push(deviceId);
        const stream=dest.stream.clone();
        stream.getAudioTracks()[0].getSettings=()=>({deviceId});
        return stream;
      };
      window.v=new VoiceChat(async()=>v.connect(await window.ticket()),'ws://'+host+'/voice');
      v.mount(document.querySelector('main'),{room:'camp',players:['A','B'].map(id=>({id,captain:{name:id}}))},id);
    },{id:p.id,host});
    if(!release52){
      const test=await page.evaluate(async()=>{
        const {VoiceChat}=await import('/client.js');
        const official=new VoiceChat(()=>{});
        const url='wss://fleet-test.us-east-1.amazongamelift.com:7401/live';
        const rejected=[url.replace('wss:','ws:'),url+'?x',url.replace('7401','8443'),
          url.replace('.com','.com.attacker.invalid'),'wss://example.com/live'];
        const original=v.url;
        return [
          rejected.every(x=>!official.officialEndpoint(x)),
          official.officialEndpoint(url),official.url===url.replace('/live','/voice'),
          official.official('owner'),
          !official.officialEndpoint('wss://retired.invalid/live'),
          official.url===url.replace('/live','/voice'),
          !v.officialEndpoint(url),!v.official('owner'),v.url===original
        ];
      });
      assert.ok(test.every(Boolean),'fleet voice endpoint isolation');
    }
    await page.locator('summary').click();
    assert.equal(p.key,undefined);
    assert.equal(await page.getByLabel('Voice privacy').inputValue(),'friends');
    assert.ok(await page.evaluate(()=>!v.ws&&!v.ctx&&!v.stream&&!v.held));
    await page.getByLabel('Voice privacy').selectOption('team');
    await page.getByText('Listen',{exact:true}).click();
    await page.waitForFunction(()=>v.ready&&!v.identifying);
    assert.ok(await page.evaluate(()=>!enumerations&&!inputs.length&&!document.querySelector('.mic-options')));
  }
  const [a,b]=pages;
  console.log('PASS: no voice request or microphone at startup, friends-only default',release52?'staged v52':'current');
  const talk=a.locator('main [aria-label="Hold to talk"]');
  assert.ok(await talk.isDisabled());
  await b.evaluate(poll=>{
    v.ws.addEventListener('message',e=>{
      if(e.data==='beat')return;
      if(e.data instanceof ArrayBuffer){window.packed=e.data.byteLength;return;}
      const packet=JSON.parse(e.data);
      if(packet.audio)window.lastAudio=e.data;
      if(packet.reset)window.revoked=true;
    });
    const analyser=v.ctx.createAnalyser(),orig=AudioNode.prototype.connect;
    AudioNode.prototype.connect=function(dest,...args){
      if(dest===v.ctx.destination)orig.call(this,analyser);
      return orig.call(this,dest,...args);
    };
    window.framesHeard=0;window.rms=[];
    const data=new Float32Array(analyser.fftSize);
    setInterval(()=>{
      analyser.getFloatTimeDomainData(data);
      if(data.some(x=>Math.abs(x)>.01)){
        window.framesHeard++;
        window.firstHeard??=Date.now();
      }
      window.rms.push(Math.sqrt(data.reduce((n,v)=>n+v*v,0)/data.length));
    },poll);
  },profile?5:20);
  await a.getByText('Enable mic',{exact:true}).click();
  await a.waitForFunction(()=>!!v.stream);
  await a.waitForTimeout(350);assert.equal(await b.evaluate(()=>framesHeard),0);
  if(profile){
    await profileLaunch(a,b);assert.deepEqual(errors,[]);
  }else{
  await a.evaluate(()=>window.addEventListener('keydown',()=>{window.pressed=Date.now();},{once:true}));
  await a.keyboard.down('F9');
  assert.equal(await talk.getAttribute('aria-pressed'),'true');
  await b.waitForFunction(()=>framesHeard>5,null,{timeout:5000});
  console.log('Local F9 to first analyser tone, ms',await b.evaluate(()=>firstHeard)-await a.evaluate(()=>pressed));
  const median=async()=>{
    await b.waitForTimeout(400);
    await b.evaluate(()=>{window.rms=[];});
    await b.waitForFunction(()=>rms.length>=20);
    return b.evaluate(()=>rms.sort((a,b)=>a-b)[Math.floor(rms.length/2)]);
  };
  const listener=sessions.get('B');
  const walk=async x=>{
    while(listener.x!==x){
      await new Promise(resolve=>setTimeout(resolve,50));
      listener.x+=Math.sign(x-listener.x)*Math.min(.38,Math.abs(x-listener.x));
    }
  };
  const near=await median();await walk(15);
  const far=await median();
  assert.ok(near>.01&&far>0&&far<near*.5,'Expected attenuation from 1 to 15 m, received '+near+' / '+far);
  const channel=async kind=>{
    await a.keyboard.up('F9');
    await a.locator('main .mix select').selectOption(kind);
    await a.keyboard.down('F9');
  };
  const audible=async label=>{
    const rms=await median();
    assert.ok(rms>.01,label+' silent');
    console.log('Received',label,rms.toFixed(3));
  };
  const silent=async label=>assert.equal(await median(),0,label+' leaked');
  await channel('whisper');await silent('whisper at 15m');
  await channel('shout');await audible('shout at 15m');
  await channel('local');
  await walk(21);
  assert.equal(await median(),0);
  listener.x=1;
  assert.equal(await median(),0,'Jumping immediately into range must not expose voice');
  await b.waitForTimeout(2300);
  assert.ok(await median()>.01);
  await channel('whisper');await audible('whisper at 1m');
  await channel('party');await silent('party in public');
  room.code='fixture';await audible('private party');
  // Feed authoritative fixture rows in the same tuple layout as field.ts.
  const row=id=>[id,0,0,0,0,0,0,0,0,'','alive',100,0,'leader',0,'kit',1];
  const second=row('B'),vehicle=Array(20).fill(1);
  vehicle[13]=0;vehicle.push(0,1);
  second[1]=65;
  room.phase='play';room.mode='front';
  room.field={players:[row('A'),second],world:{vehicles:[vehicle]}};
  await audible('party beyond shout range');
  second[4]=1;await silent('enemy party');second[4]=0;
  await channel('squad');await audible('squad');
  second[16]=2;await silent('different squad');
  await channel('command');await audible('command between leaders');
  second[13]='medic';await silent('non-leader command');
  second[1]=0;
  await channel('vehicle');await audible('vehicle crew');
  vehicle.pop();await silent('removed passenger');
  room.phase='camp';delete room.field;delete room.mode;delete room.code;
  await channel('local');await b.waitForTimeout(700);
  await audible('local after field');
  // Two real Chrome voice sockets in a roster of 100. The remaining 98 seats
  // never opt in. Concurrent 100-talker selection is tested separately.
  const quiet=Array.from({length:98},(_,i)=>({id:'quiet'+i,room}));
  for(const p of quiet)room.players.add(p);
  if(!release52){
  const lookups=await b.evaluate(async()=>{
    const players=['A','B'].map(id=>({id,captain:{name:id}}));
    let count=0;
    const socket=v.ws,send=socket.send.bind(socket);
    socket.send=data=>{if(typeof data==='string'&&JSON.parse(data).identify)count++;send(data);};
    for(let i=0;i<98;i++){
      players.push({id:'quiet'+i,captain:{name:'Quiet'}});
      v.mount(document.querySelector('main'),{room:'camp',players},'B');
    }
    await new Promise(r=>setTimeout(r,600));
    socket.send=send;
    return {count,same:v.ws===socket&&v.ready&&!v.identifying};
  });
  assert.ok(lookups.count>=1&&lookups.count<10&&lookups.same);
  console.log('Alias requests during 98 consecutive joins',lookups.count);
  }
  await audible('local in 100-seat roster');
  await channel('shout');await audible('shout in 100-seat roster');
  if(release52)assert.equal(await b.evaluate(()=>window.packed),undefined);
  else assert.ok(await b.evaluate(()=>window.packed>320&&window.packed<410));
  for(const p of quiet)room.players.delete(p);
  await channel('local');await audible('local after returning to small roster');
  listener.room={...room,id:'other',players:new Set([listener])};
  assert.equal(await median(),0);
  listener.room=room;
  await b.waitForTimeout(700);
  assert.ok(await median()>.01);
  await b.evaluate(()=>{window.revoked=false;});
  await social.command(listener,{action:'block',target:'A'});
  await b.waitForFunction(()=>window.revoked&&v.pending.size===0,null,{timeout:2000});
  await b.evaluate(()=>v.ws.onmessage({data:window.lastAudio}));
  assert.equal(await b.evaluate(()=>v.pending.size),0);
  assert.equal(await median(),0);
  const reconnect=async()=>{
    await b.evaluate(()=>v.ws.close());
    await b.waitForFunction(()=>!v.ready);
    await b.waitForFunction(()=>v.ready,null,{timeout:6000});
    await b.evaluate(()=>v.ws.onmessage({data:window.lastAudio}));
    assert.equal(await median(),0);
  };
  await reconnect();
  if(!release52)assert.equal(await b.evaluate(()=>v.aliases.has('A')),false,'blocked accounts must not expose aliases');
  await social.command(listener,{action:'unblock',target:'A'});
  assert.ok(await median()>.01);
  await a.keyboard.up('F9');
  assert.equal(await talk.getAttribute('aria-pressed'),'false');
  await b.waitForTimeout(450);
  const heard=await b.evaluate(()=>framesHeard);
  await b.waitForTimeout(350);assert.equal(await b.evaluate(()=>framesHeard),heard);
  if(!release52){
    await a.evaluate(()=>{
      window.oldInput=v.stream.getAudioTracks()[0];window.testPackets=0;
      const send=v.ws.send.bind(v.ws);
      v.ws.send=data=>{if(typeof data!=='string')window.testPackets++;send(data);};
    });
    await a.getByLabel('Microphone input').selectOption('synthetic-b');
    await a.waitForFunction(()=>inputs.length===2&&enumerations===2&&!!v.stream);
    assert.deepEqual(await a.evaluate(()=>[inputs,oldInput.readyState,JSON.stringify(localStorage).includes('synthetic-')]),
      [['synthetic-a','synthetic-b'],'ended',false]);
    await a.getByText('Test mic locally',{exact:true}).click();
    await a.waitForFunction(()=>document.querySelector('meter').value>.8,null,{timeout:3000});
    assert.ok(await talk.isDisabled());
    await a.keyboard.down('F9');
    await a.getByLabel('Input sensitivity').press('Home');
    await a.waitForFunction(()=>{const n=document.querySelector('meter').value;return n>.17&&n<.3;},null,{timeout:3000});
    await a.keyboard.up('F9');
    await a.getByText('Stop mic test',{exact:true}).click();
    assert.ok(await a.evaluate(()=>!v.stream.getAudioTracks()[0].enabled&&!v.held&&!testPackets&&v.gain.gain.value===.25));
    await a.getByLabel('Input sensitivity').evaluate(el=>{el.value='100';el.dispatchEvent(new Event('input'));});
    await a.getByText('Test mic locally',{exact:true}).click();
    await a.evaluate(()=>window.dispatchEvent(new Event('blur')));
    assert.ok(await a.evaluate(()=>!v.testing&&!v.stream.getAudioTracks()[0].enabled&&!testPackets));
    assert.equal(await b.evaluate(()=>framesHeard),heard);
    const gate=await a.evaluate(()=>{
      v.identifying=true;v.settings();v.press();
      return [v.status,v.held,v.stream.getAudioTracks()[0].enabled];
    });
    assert.deepEqual(gate,['Checking voice mutes…',false,false]);
    await a.waitForFunction(()=>!v.identifying);
    console.log('PASS: post-consent inputs, gain, isolated meter, F9 lockout, blur and alias gate');
  }
  await b.evaluate(()=>{
    navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('Denied','NotAllowedError');};
  });
  await b.getByText('Enable mic',{exact:true}).click();
  await b.waitForFunction(()=>!v.stream&&v.status.includes('unavailable'));
  await a.keyboard.down('F9');
  await a.evaluate(()=>{window.oldTrack=v.stream.getAudioTracks()[0];v.ws.close();});
  await a.waitForFunction(()=>!v.ready);
  assert.ok(await a.evaluate(()=>!v.held&&!v.stream&&oldTrack.readyState==='ended'));
  await a.keyboard.up('F9');
  await a.waitForFunction(()=>v.ready&&!v.held,null,{timeout:6000});
  assert.ok(await a.evaluate(()=>!v.stream));
  assert.ok(await talk.isDisabled());
  await a.getByText('Enable mic',{exact:true}).click();
  await a.waitForFunction(()=>!!v.stream);
  await talk.focus();await a.keyboard.down('Space');
  assert.equal(await talk.getAttribute('aria-pressed'),'true');
  await a.evaluate(()=>{const track=v.stream.getAudioTracks()[0];track.stop();track.dispatchEvent(new Event('ended'));});
  assert.ok(await a.evaluate(()=>!v.held&&!v.stream&&v.status.includes('disconnected')));
  await a.keyboard.up('Space');
  await a.getByText('Enable mic',{exact:true}).click();
  await a.waitForFunction(()=>!!v.stream);
  const before=await b.evaluate(()=>framesHeard);
  await a.keyboard.down('F9');
  await b.waitForFunction(n=>framesHeard>n+4,before,{timeout:5000});
  await b.getByText('Mute A',{exact:true}).click();
  await b.waitForTimeout(300);
  const afterMute=await b.evaluate(()=>framesHeard);
  await b.waitForTimeout(300);assert.equal(await b.evaluate(()=>framesHeard),afterMute);
  await reconnect();
  assert.equal(await b.evaluate(()=>v.levels.get('A')),0);
  if(!release52){
  // Reload with new live IDs and the same account pair. Start transmitting
  // before the listener connects. No frame should reach the muted listener.
  await a.keyboard.up('F9');
  await b.evaluate(()=>v.stop());
  await b.reload();
  sessions.get('A').id='A2';listener.id='B2';
  await a.evaluate(()=>v.mount(document.querySelector('main'),{room:'camp',players:['A2','B2'].map(id=>({id,captain:{name:'Same name'}}))},'A2'));
  assert.ok(await a.evaluate(()=>!v.ready&&!v.stream&&!v.ws&&!document.querySelector('.mic-options')));
  await a.locator('summary').click();
  await a.getByLabel('Voice privacy').selectOption('team');
  await a.getByText('Enable mic',{exact:true}).click();
  await a.waitForFunction(()=>v.ready&&!v.identifying&&v.stream);
  await a.keyboard.down('F9');
  assert.ok(await a.evaluate(()=>v.held));
  await b.waitForTimeout(1100);
  await b.evaluate(async host=>{
    const {VoiceChat}=await import('/client.js');
    window.v=new VoiceChat(async()=>{
      v.connect(await window.ticket());
      v.ws.addEventListener('message',e=>{
        if(e.data instanceof ArrayBuffer||typeof e.data==='string'&&e.data.includes('"audio"'))window.audioCount++;
      });
    },'ws://'+host+'/voice');
    window.audioCount=0;
    v.mount(document.querySelector('main'),{room:'camp',players:['A2','B2'].map(id=>({id,captain:{name:'Same name'}}))},'B2');
  },host);
  await b.locator('summary').click();
  await b.getByLabel('Voice privacy').selectOption('team');
  await b.getByText('Listen',{exact:true}).click();
  await b.waitForFunction(()=>v.ready&&!v.identifying);
  await b.waitForTimeout(500);
  assert.deepEqual(await b.evaluate(()=>[v.levels.get('A2'),window.audioCount]),[0,0]);
  await b.locator('[data-id="A2"]').press('End');
  await b.waitForFunction(()=>window.audioCount>=3);
  assert.equal(await b.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('frontline.voice.mute.')).length),0);
  console.log('PASS: browser reload, new seats, persistent mute before first audio and explicit unmute');
  }
  await a.keyboard.up('F9');
  await a.getByText('Release mic',{exact:true}).click();
  await a.evaluate(()=>{
    const capture=navigator.mediaDevices.getUserMedia;
    navigator.mediaDevices.getUserMedia=async()=>{
      window.late=await capture();
      return new Promise(resolve=>{window.grant=()=>resolve(late);});
    };
  });
  await a.getByText('Enable mic',{exact:true}).click();
  await a.waitForFunction(()=>!!window.grant);
  await a.evaluate(()=>v.ws.close());
  await a.waitForFunction(()=>!v.ready);
  await a.evaluate(()=>window.grant());
  await a.waitForFunction(()=>late.getAudioTracks()[0].readyState==='ended');
  assert.ok(await a.evaluate(()=>!v.held&&!v.stream));
  await a.evaluate(()=>v.stop());await b.evaluate(()=>v.stop());
  const compat=await b.evaluate(async()=>{
    const {VoiceChat}=await import('/client.js');
    const sent=[],heard=[];
    const chat=new VoiceChat(m=>sent.push(m));
    chat.officialEndpoint?.('wss://qa.us-east-1.amazongamelift.com:7400/live');
    chat.mount(document.querySelector('main'),{room:'camp',players:[]},'B');
    const before=sent.length;
    const original=window.WebSocket;
    window.WebSocket=class{readyState=1;send(){}close(){this.readyState=3;}};
    try{
      chat.play=packet=>heard.push(packet.test);
      chat.enable();
      chat.connect({t:'voice',key:'old'});
      const frame=data=>chat.ws.onmessage({data:typeof data==='string'?data:JSON.stringify(data)});
      frame('ready');
      if(chat.aliases&&!document.querySelector('.mute-info').textContent.includes('temporary'))throw Error('Missing legacy mute warning');
      frame({test:'stale revision',rev:chat.rev-1});
      frame({test:'legacy',rev:chat.rev});
      frame({test:'sequenced',rev:chat.rev,seq:1});
      frame({test:'downgrade',rev:chat.rev});
      chat.disable();chat.enable();chat.connect({t:'voice',key:'new',wire:2});frame('ready');
      frame({test:'missing sequence',rev:chat.rev});
      frame({test:'current',rev:chat.rev,seq:1});
      frame({test:'duplicate',rev:chat.rev,seq:1});
      frame({test:'unsafe relay'});
      const off=!chat.ctx&&!chat.ready;
      sent.length=0;chat.enable();chat.request();chat.request();chat.request();
      const bounded=sent.length===3&&!chat.ctx;
      const nativeTimeout=window.setTimeout;
      let watchdog;
      try{
        window.setTimeout=(fn,delay,...args)=>{
          if(delay===16000){watchdog=fn;return 0;}
          return nativeTimeout(fn,delay,...args);
        };
        chat.enable();chat.connect({t:'voice',key:'beat',wire:2,heartbeat:true});
        frame('ready');frame('beat');
        const track=chat.ctx.createMediaStreamDestination().stream.getAudioTracks()[0];
        chat.stream=new MediaStream([track]);
        watchdog();
        return {before,heard,off,bounded,stalled:!chat.ready&&!chat.stream&&track.readyState==='ended'};
      }finally{window.setTimeout=nativeTimeout;}
    }finally{chat.stop();window.WebSocket=original;}
  });
  assert.deepEqual(compat,{before:0,heard:['legacy','sequenced','current'],off:true,bounded:true,stalled:true});
  if(!release52){
    const result=await b.evaluate(async()=>{
      const {VoiceChat}=await import('/client.js'),chat=new VoiceChat(()=>{});
      const mount=me=>chat.mount(document.querySelector('main'),{room:'camp',players:[{id:'speaker',captain:{name:'Speaker'}}]},me);
      mount('one');chat.restore([['speaker','first']]);chat.level('speaker',0);chat.stop();
      mount('two');chat.restore([['speaker','second']]);
      const fresh=!chat.levels.has('speaker')&&!localStorage.getItem('frontline.voice.mute.second');
      chat.stop();mount('one-new-seat');chat.restore([['speaker','first']]);
      const restored=chat.levels.get('speaker')===0;
      chat.stop();return {fresh,restored};
    });
    assert.deepEqual(result,{fresh:true,restored:true});
    console.log('PASS: listener account isolation and mute restored to same account on new seat');
  }
  assert.deepEqual(errors,[]);
  console.log('PASS: legacy revision relay, sequence downgrade rejection, unsupported relay fails closed, bounded retry');
  console.log('PASS: two Chrome clients, synthetic PTT, rolloff, isolation, denial, unplug, delayed packets, mute/block during reconnect',{near,far});
  }
}finally{clearInterval(poses);await browser?.close();voice.dispose();social.dispose();server.close();}


