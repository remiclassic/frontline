import type {SfuVoice,Speaker} from './SfuVoice';
import {socialURL} from './SocialEndpoint';
import {validFleetURL} from './OfficialSession';
export type VoiceTicket={t:'voice';key:string;wire?:number;heartbeat?:boolean;aliases?:boolean;sfu?:boolean};
const decoder=new TextDecoder();
function unpack(data:ArrayBuffer){
  if(data.byteLength<=320||data.byteLength>1024)throw Error('Unexpected audio length');
  const [id,room,rev,seq,channel,v,x,y,z,f]=JSON.parse(decoder.decode(new Uint8Array(data,320)));
  return {id,room,rev,seq,channel,volume:v/1000,x:x===undefined?undefined:x/1000,y:y/1000,z:z/1000,
    filtered:!!f,audio:new Uint8Array(data,0,320)};
}
type Roster={room:string;players:{id:string;captain:{name:string}}[]};
type VoicePatch={nearby?:number;radio?:number;mute?:string[];unmute?:string};
type VoiceProfile={nearby:number;radio:number;muted:string[]};
type Sync={owner:string;pending:Promise<void>;profile?:VoiceProfile;status:HTMLElement};
// Average device samples before reducing to 8 kHz and companding to 8 bits.
// The worklet discards partial frames on release, including channel changes.
const processor=`
class Capture extends AudioWorkletProcessor{
  constructor(){
    super();this.frame=new Uint8Array(320);
    this.port.onmessage=e=>{this.token=e.data;this.n=this.count=this.phase=this.sum=0;};
  }
  process(inputs){
    const input=inputs[0][0];
    if(input&&this.token)for(const sample of input){
      this.sum+=sample;this.count++;this.phase+=8000;
      if(this.phase>=sampleRate){
        const x=Math.min(1,Math.max(-1,this.sum/this.count));
        this.frame[this.n++]=128+Math.round(127*Math.sign(x)*Math.log1p(255*Math.abs(x))/Math.log(256));
        this.count=this.sum=0;this.phase-=sampleRate;
        if(this.n===320){this.port.postMessage({token:this.token,frame:this.frame,at:currentTime});this.n=0;}
      }
    }
    return true;
  }
}
registerProcessor('capture',Capture);`;
export class VoiceChat{
  animateRivet=false;
  private readonly mouth=new Map<string,{start:number,end:number,level:number}[]>();
  rivetLevel(id:string){
    const ctx=this.ctx
    if(!this.animateRivet||!ctx||ctx.state!=='running'||!this.ready||document.hidden)return 0
    if(this.sfu)return this.speaking(id)?.55:0
    const queue=this.mouth.get(id)
    if(!queue)return 0
    while(queue.length&&queue[0].end<=ctx.currentTime)queue.shift()
    return queue.length&&queue[0].start<=ctx.currentTime?queue[0].level:0
  }
  private url:string;
  private readonly mutePrefix:string;
  private readonly central:boolean;
  constructor(private send:(m:object)=>void,url?:string){
    this.central=url===undefined;
    this.url=url??'';
    // A community can choose its own alias values. Keep an explicit endpoint
    // isolated even if it points at a hostname matching the official relay.
    this.mutePrefix='frontline.voice.mute.'+(this.central?'':'server.'+encodeURIComponent(this.url)+'.');
  }
  private host?:HTMLElement;
  private hud=document.createElement('div');
  private names=new Map<string,string>();
  private levels=new Map<string,number>();
  private aliases=new Map<string,string>();
  private listener='';
  private identifying=false;
  private supportsAliases=false;
  private nextLookup=0;
  private lookup?:number;
  private sync?:Sync;
  private muteBeforeAlias=new Set<string>();
  officialEndpoint(gameUrl:string){
    if(!this.central||(!validFleetURL(gameUrl)&&gameUrl!==socialURL()))return false;
    const next=new URL('/voice',gameUrl).href;
    if(next!==this.url){this.disable();this.url=next;}
    return true;
  }
  private official(owner?:string){
    return !!owner&&this.central&&this.url.endsWith('/voice')&&(validFleetURL(new URL('/live',this.url).href)||new URL('/live',this.url).href===socialURL());
  }
  private updateMix(){
    const sliders=this.host?.querySelectorAll<HTMLInputElement>('.people input:not([data-id])');
    if(sliders?.length===2){sliders[0].value=String(this.local*100);sliders[1].value=String(this.radio*100);}
  }
  private preferences(sync:Sync,patch:VoicePatch){
    const run=async()=>{
      if(this.sync!==sync||!this.official(sync.owner))return;
      const {cloud}=await import('../core/Cloud');
      if(this.sync!==sync||!this.official(sync.owner))return;
      // The SQL function also compares the owner to auth.uid(). A late account
      // switch must never redirect a queued write to a different account.
      const {data,error}=await cloud.rpc('voice_preferences',{p_owner:sync.owner,p_patch:patch});
      if(this.sync!==sync)return;
      if(error||!Array.isArray(data?.muted)||!Number.isInteger(data.nearby)||!Number.isInteger(data.radio))throw Error();
      sync.profile=data;
      this.local=data.nearby/100;this.radio=data.radio/100;this.updateMix();
      for(const alias of patch.mute??[]){
        try{localStorage.removeItem(this.mutePrefix+alias);}catch{this.storageWarning();}
      }
      sync.status.textContent='Account mix and mutes synced. Mic and privacy stay local.';
    };
    sync.pending=sync.pending.then(run).catch(()=>{
      if(this.sync!==sync)return;
      sync.profile=undefined;
      this.disable();
      sync.status.textContent='Sync unavailable. Voice off to protect mutes. Retry Listen or turn off sync.';
    });
    return sync.pending;
  }
  private syncControl(host:HTMLElement,owner:string){
    const label=document.createElement('label'),box=document.createElement('input'),status=document.createElement('small');
    const key='frontline.voice.sync.'+owner;
    box.type='checkbox';label.append(box,' Sync account mix and mutes on this browser');
    status.textContent='Shares nearby and radio volume and mutes of players you meet. No microphone or device data.';
    host.querySelector('.mute-info')!.after(label,status);
    const start=()=>{
      const sync=this.sync={owner,status,pending:Promise.resolve()};
      status.textContent='Checking account mix and mutes…';
      void this.preferences(sync,{});
    };
    try{box.checked=localStorage.getItem(key)==='1';}catch{this.storageWarning();}
    if(box.checked)start();
    box.onchange=()=>{
      // Re-negotiate from a silent socket on every privacy mode change.
      this.disable();
      try{
        if(box.checked){localStorage.setItem(key,'1');start();}
        else{
          for(const alias of this.sync?.profile?.muted??[])localStorage.setItem(this.mutePrefix+alias,'1');
          localStorage.removeItem(key);this.sync=undefined;
          status.textContent='Sync off here. Saved account preferences remain on other devices.';
        }
      }catch{box.checked=!!this.sync;this.storageWarning();}
    };
  }
  private level(id:string,value:number){
    this.levels.set(id,value);
    const alias=this.aliases.get(id);
    if(!alias&&value===0)this.muteBeforeAlias.add(id);
    else this.muteBeforeAlias.delete(id);
    if(alias)try{
      const key=this.mutePrefix+alias;
      if(value===0)localStorage.setItem(key,'1');
      else localStorage.removeItem(key);
    }catch{this.storageWarning();}
    if(alias&&this.sync)void this.preferences(this.sync,value===0?{mute:[alias]}:{unmute:alias});
    this.settings();
  }
  private storageWarning(){
    const message=this.host?.querySelector('.mute-info');
    if(message)message.textContent='Mute storage unavailable. Use Company → Block for account protection.';
  }
  private async restore(rows:[string,string][]){
    if(rows.length>100||rows.some(pair=>!Array.isArray(pair)||pair.length!==2||
      typeof pair[0]!=='string'||typeof pair[1]!=='string'||(!this.central&&!/^[A-Za-z0-9_-]{22}$/.test(pair[1])))){
      this.disable();this.set('Invalid voice mute identifiers');return;
    }
    const sync=this.sync,rev=this.rev;
    if(sync){
      // Keep the relay and microphone gated until this listener's aliases
      // are checked. Merge only local mutes for aliases in the current roster.
      const upload:string[]=[];
      for(const [id,alias] of rows)if(this.names.has(id)){
        if(this.muteBeforeAlias.has(id)){upload.push(alias);continue;}
        try{if(localStorage.getItem(this.mutePrefix+alias)==='1')upload.push(alias);}
        catch{this.storageWarning();}
      }
      if(upload.length||!sync.profile)await this.preferences(sync,upload.length?{mute:upload}:{});
      else await sync.pending;
      if(this.sync!==sync||this.rev!==rev||!this.ready||!sync.profile)return;
    }
    this.aliases=new Map(rows.filter(([id])=>this.names.has(id)));
    for(const [id,alias] of this.aliases){
      this.muteBeforeAlias.delete(id);
      if(sync?.profile){
        if(sync.profile.muted.includes(alias))this.levels.set(id,0);
        else if(this.levels.get(id)===0)this.levels.delete(id);
        continue;
      }
      try{
        const key=this.mutePrefix+alias;
        if(localStorage.getItem(key)==='1')this.levels.set(id,0);
        else if(this.levels.get(id)===0)localStorage.setItem(key,'1');
      }catch{this.storageWarning();}
    }
    if(this.host)for(const slider of this.host.querySelectorAll<HTMLInputElement>('.people input[data-id]')){
      slider.value=String(100*(this.levels.get(slider.dataset.id!)??1));
    }
    this.identifying=false;this.nextLookup=0;this.settings();
  }
  private room='';
  private ctx?:AudioContext;
  private node?:AudioWorkletNode;
  private stream?:MediaStream;
  private source?:MediaStreamAudioSourceNode;
  private gain?:GainNode;
  private sensitivity=100;
  private refreshInputs?:()=>Promise<void>;
  private micPanel?:HTMLElement;
  private testing?:()=>void;
  private micButton?:HTMLButtonElement;
  private talkButtons:HTMLButtonElement[]=[];
  private awaitingMic?:(ok:boolean)=>void;
  private captureRequest=0;
  private ws?:WebSocket;
  private retry?:number;
  private watchdog?:number;
  private attempts=0;
  private abort?:AbortController;
  private token=0;
  private rev=0;
  private lastSeq=0;
  private holdLimit?:number;
  private quickMute=document.createElement('button');
  private recent='';
  private held=false;
  private ready=false;
  private sfu?:SfuVoice;
  private next=new Map<string,number>();
  private timing=new Map<string,{last:number;stable:number}>();
  private pending=new Map<AudioBufferSourceNode,string>();
  private talking=new Map<string,number>();
  private local=0.8;
  private radio=0.8;
  private status='';
  private lastRecovery=-Infinity;
  private channel='local';
  private scope='friends';
  private set(text:string){
    if(this.testing)text='Local mic test · talk disabled';
    else if(this.ready&&this.identifying)text='Checking voice mutes…';
    else if(this.sfu&&this.stream&&!this.sfu.canTalk)text='Connecting voice transport…';
    this.status=text;
    for(const button of this.talkButtons){
      const enabled=!!this.stream&&this.ready&&!this.testing&&!this.identifying&&(!this.sfu||this.sfu.canTalk);
      if(button.disabled===enabled)button.disabled=!enabled;
      if(button.getAttribute('aria-pressed')!==String(this.held))button.setAttribute('aria-pressed',String(this.held));
      button.title=this.testing?'Stop the local mic test first':this.identifying?'Checking voice mutes':enabled?'Hold F9 or hold this button to talk':'Enable mic in the live menu first';
    }
    for(const root of [this.host,this.hud])if(root){
      const s=root.querySelector('output');
      if(s&&s.textContent!==text)s.textContent=text;
    }
  }
  private release=()=>{
    clearTimeout(this.holdLimit);
    this.held=false;this.token++;
    this.sfu?.talk(false);
    this.node?.port.postMessage(0);
    for(const track of this.stream?.getTracks()??[])track.enabled=false;
    this.testing?.();this.testing=undefined;
    if(this.ready)this.set(this.stream?'Mic muted · hold F9':'Listening');
  };
  private press=()=>{
    if(this.testing||this.identifying||this.sfu&&!this.sfu.canTalk||!this.stream||!this.ready||this.ws?.readyState!==1||this.held||document.hidden)return;
    if(this.stream.getAudioTracks()[0]?.readyState!=='live'){this.dropMic();this.set('Mic disconnected · enable a new mic');return;}
    if(this.stream.getAudioTracks()[0].muted){this.set('Mic interrupted · check audio input');return;}
    void this.ctx?.resume();
    this.held=true;
    this.set('● Talking · '+this.channel+' · '+(this.scope==='team'?'Warcamp / allies':this.scope+' only'));
    this.holdLimit=window.setTimeout(()=>{
      this.release();this.set('Mic muted after 60 s · hold again to speak');
    },60000);
    for(const t of this.stream.getTracks())t.enabled=true;
    if(this.sfu)this.sfu.talk(true);
    else this.node?.port.postMessage(++this.token);
  };
  private settings(){
    clearTimeout(this.lookup);
    this.rev++;
    this.release();
    this.sfu?.mix([]);
    this.quickMute.hidden=true;
    for(const node of this.pending.keys())node.stop();
    this.pending.clear();this.next.clear();this.timing.clear();this.talking.clear();this.mouth.clear();
    if(this.ready&&this.ws?.readyState===1){
      if(this.identifying){
        const ws=this.ws;
        const request=()=>{
          if(ws!==this.ws||ws.readyState!==1||!this.ready||!this.identifying)return;
          this.nextLookup=performance.now()+250;
          ws.send(JSON.stringify({identify:true,rev:this.rev,room:this.room,seats:[...this.names.keys()]}));
        };
        // A full lobby can arrive in dozens of roster messages in one turn.
        // Coalesce them while the relay is already holding both directions.
        const delay=this.nextLookup-performance.now();
        if(delay>0)this.lookup=window.setTimeout(request,delay);
        else request();
        return;
      }
      this.ws.send(JSON.stringify({wire:2,heartbeat:true,packed:true,sfu:!!this.sfu,rev:this.rev,scope:this.scope,channel:this.channel,room:this.room,
        muted:[...this.names.keys()].filter(id=>this.levels.get(id)===0)}));
      if(!this.testing)this.sfu?.attach(this.gain);
    }
  }
  private enable(){
    if(this.ctx)return;
    try{this.ctx=new AudioContext({latencyHint:'interactive'});void this.ctx.resume();}
    catch{this.set('Audio unavailable');return;}
    this.hud.hidden=false;
    this.attempts=0;
    this.set('Connecting voice…');this.request();
  }
  private request=()=>{
    if(!this.ctx)return;
    if(++this.attempts>3){this.disable();this.set('Voice service unavailable · try Listen again later');return;}
    this.send({t:'voice'});
    clearTimeout(this.retry);this.retry=window.setTimeout(this.request,6000);
  };
  connect(m:VoiceTicket){
    if(!this.ctx||this.ready||!this.url)return;
    if(this.sync&&!m.aliases){this.disable();this.set('Voice relay cannot check account mutes');return;}
    if(this.sync)this.sync.profile=undefined;
    this.ws?.close();
    const ws=this.ws=new WebSocket(this.url);
    ws.binaryType='arraybuffer';
    this.supportsAliases=this.identifying=m.aliases===true;
    const info=this.host?.querySelector('.mute-info');
    if(info)info.textContent=(this.sync?'Account mutes enabled. ':m.aliases?'Mutes saved in this browser. ':'This server only supports temporary mutes. ')+
      'For all devices, use Company → Block.';
    const lost=()=>{
      if(this.ws!==ws)return;
      this.sfu?.close();this.sfu=undefined;
      this.talking.clear();this.mouth.clear();this.ws=undefined;
      clearTimeout(this.watchdog);
      this.ready=false;this.dropMic();this.settings();this.set('Voice reconnecting · mic off');
      clearTimeout(this.retry);this.retry=window.setTimeout(this.request,2200);
    };
    const beat=()=>{
      if(!m.heartbeat)return;
      clearTimeout(this.watchdog);
      this.watchdog=window.setTimeout(()=>{lost();ws.close();},16000);
    };
    ws.onopen=()=>ws.send(m.key);
    ws.onmessage=async e=>{
      if(this.ws!==ws)return;
      if(e.data==='beat'&&this.ready){beat();return;}
      if(e.data==='ready'){
        if(this.ready)return;
        if(m.sfu){
          if(!this.central&&!(location.hostname==='127.0.0.1'&&this.url.startsWith('ws://127.0.0.1:'))){
            this.disable();this.set('Unsupported voice transport');return;
          }
          try{
            const {SfuVoice}=await import('./SfuVoice');
            if(this.ws!==ws||!this.ctx)return;
            this.sfu=new SfuVoice(ws,this.ctx,s=>this.sfuVolume(s),s=>this.indicate(s.id,s.channel),
              ()=>this.set(this.stream?'Mic muted · hold F9':'Listening'),
              ()=>{
                if(this.ws!==ws)return;
                if(performance.now()-this.lastRecovery<30000){
                  this.disable();this.set('Voice unavailable · choose Listen to retry');return;
                }
                this.lastRecovery=performance.now();
                lost();ws.close();
              },()=>{if(this.ws===ws)this.release();});
          }catch{if(this.ws===ws){this.disable();this.set('WebRTC unavailable · mic off');}return;}
        }
        beat();
        clearTimeout(this.retry);this.ready=true;this.attempts=0;this.lastSeq=0;this.settings();this.awaitingMic?.(true);return;
      }
      try{
        const packet=e.data instanceof ArrayBuffer?unpack(e.data):JSON.parse(e.data);
        if(!this.ready)return;
        if(packet.t==='sfuStop'){this.disable();this.set('Voice stopped by server · mic off');return;}
        if(packet.t==='sfu'){this.sfu?.reply(packet);return;}
        if(packet.t==='sfuMix'){
          if(this.sfu&&!this.identifying&&packet.rev===this.rev&&packet.room===this.room&&Array.isArray(packet.speakers))
            this.sfu.mix(packet.speakers);
          return;
        }
        if(packet.rev===undefined){this.disable();this.set('Voice server needs an update · mic off');return;}
        if(packet.rev!==this.rev)return;
        // First-generation relays echo listener revisions but have no sequence
        // numbers. Never downgrade after negotiating or seeing sequenced audio.
        if(m.wire===undefined&&this.lastSeq===0&&packet.seq===undefined&&!packet.reset){
          this.play(packet);return;
        }
        if(!Number.isSafeInteger(packet.seq)||packet.seq<=this.lastSeq)return;
        this.lastSeq=packet.seq;
        if(packet.identify&&this.supportsAliases&&!this.identifying){this.identifying=true;this.settings();return;}
        if(this.identifying){
          if(packet.room===this.room&&Array.isArray(packet.aliases))this.restore(packet.aliases);
          return;
        }
        if(packet.reset){
          for(const [node,id] of this.pending)if(id===packet.reset){node.stop();this.pending.delete(node);}
          this.next.delete(packet.reset);this.timing.delete(packet.reset);this.talking.delete(packet.reset);this.mouth.delete(packet.reset);
          if(this.recent===packet.reset)this.quickMute.hidden=true;
          if(!this.held)this.set(this.stream?'Mic muted · hold F9':'Listening');
          return;
        }
        if(!this.sfu)this.play(packet);
      }catch{this.set('Audio interrupted');}
    };
    ws.onclose=lost;
  }
  private dropMic(){
    this.captureRequest++;
    this.awaitingMic?.(false);
    this.release();
    this.source?.disconnect();this.source=undefined;
    this.gain?.disconnect();this.gain=undefined;
    this.refreshInputs=undefined;this.micPanel?.remove();this.micPanel=undefined;
    for(const track of this.stream?.getTracks()??[]){track.onended=track.onmute=null;track.stop();}
    this.stream=undefined;
    if(this.micButton)this.micButton.textContent='Enable mic';
  }
  private micOptions(track:MediaStreamTrack,gain:GainNode){
    const panel=this.micPanel=document.createElement('div');
    panel.className='mic-options';
    panel.innerHTML='<label>Microphone<select aria-label="Microphone input" disabled></select></label><label>Input sensitivity <span></span><input type="range" min="25" max="200" step="5" aria-label="Input sensitivity"></label><button type="button">Test mic locally</button><meter min="0" max="1" high="0.95" optimum="0.5" aria-label="Local mic level"></meter><small>8 seconds. Only you see the level. No audio sent.</small>';
    this.host!.querySelector('.mix')!.after(panel);
    const devices=panel.querySelector('select')!,slider=panel.querySelector('input')!,test=panel.querySelector('button')!;
    const meter=panel.querySelector('meter')!;
    slider.value=String(this.sensitivity);
    const update=()=>{
      this.sensitivity=Number(slider.value);
      gain.gain.value=this.sensitivity/100;
      panel.querySelector('span')!.textContent=this.sensitivity+'%';
      slider.setAttribute('aria-valuetext',this.sensitivity+' percent');
    };
    slider.oninput=update;update();
    devices.add(new Option('Current microphone',''));
    // Only inspect inputs after an explicit grant. Device IDs live no longer
    // than this panel. A late result must not revive a released microphone.
    const refresh=async()=>{
      try{
        const list=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audioinput'&&d.deviceId);
        if(panel!==this.micPanel||!list.length)return;
        const active=track.getSettings().deviceId;
        devices.replaceChildren();
        if(!list.some(d=>d.deviceId===active))devices.add(new Option('Current microphone',''));
        list.forEach((d,i)=>devices.add(new Option(d.label||'Microphone '+(i+1),d.deviceId,false,d.deviceId===active)));
        devices.disabled=devices.options.length<2;
      }catch{/* Some browsers expose only the currently granted input. */}
    };
    this.refreshInputs=refresh;void refresh();
    devices.onchange=async()=>{
      if(!devices.value||this.micPanel!==panel)return;
      const button=this.micButton!;
      button.disabled=true;this.dropMic();
      await this.mic(devices.value);
      button.textContent=this.stream?'Release mic':'Enable mic';button.disabled=false;
    };
    test.onclick=()=>{
      if(this.testing){this.release();return;}
      if(document.hidden||!this.ready||this.micPanel!==panel||!this.ctx||(!this.node&&!this.sfu)||track.readyState!=='live')return;
      this.release();
      const analyser=this.ctx.createAnalyser(),node=this.node;
      analyser.fftSize=1024;
      // Isolate the meter physically from the encoder as well as gating PTT.
      gain.disconnect();gain.connect(analyser);
      const samples=new Float32Array(analyser.fftSize),until=performance.now()+8000;
      const timer=window.setInterval(()=>{
        if(performance.now()>=until||!panel.getClientRects().length){this.release();return;}
        analyser.getFloatTimeDomainData(samples);
        let peak=0;
        for(const x of samples)peak=Math.max(peak,Math.abs(x));
        meter.value=Math.min(1,peak);
      },80);
      this.testing=()=>{
        clearInterval(timer);meter.value=0;
        gain.disconnect();if(node)gain.connect(node);this.sfu?.attach(gain);test.textContent='Test mic locally';
      };
      this.set('Local mic test · talk disabled');
      test.textContent='Stop mic test';track.enabled=true;void this.ctx.resume();
    };
  }
  private async mic(deviceId?:string){
    if(this.stream){this.dropMic();this.set('Listening');return;}
    this.enable();
    const ctx=this.ctx;if(!ctx)return;
    const request=++this.captureRequest;
    // Resolve the voice module alongside socket admission without requesting
    // a microphone or creating a second connection.
    void import('./SfuVoice').catch(()=>{});
    if(!this.ready){
      const ok=await new Promise<boolean>(resolve=>{
        const timer=window.setTimeout(()=>{if(this.captureRequest===request)this.awaitingMic?.(false);},10000);
        this.awaitingMic=ok=>{clearTimeout(timer);this.awaitingMic=undefined;resolve(ok);};
      });
      if(!ok){if(this.ctx===ctx)this.set('Voice unavailable · mic off. Try enabling again.');return;}
    }
    const valid=()=>this.ctx===ctx&&request===this.captureRequest&&this.ready&&this.ws?.readyState===1&&!document.hidden;
    if(!valid())return;
    let stream:MediaStream|undefined;
    try{
      if(!this.node&&!this.sfu){
        const url=URL.createObjectURL(new Blob([processor],{type:'text/javascript'}));
        try{await ctx.audioWorklet.addModule(url);}finally{URL.revokeObjectURL(url);}
        if(!valid())return;
        this.node=new AudioWorkletNode(ctx,'capture');
        this.node.connect(ctx.destination);
        this.node.port.onmessage=e=>{
          if(!this.sfu&&this.held&&this.ready&&this.token===e.data.token&&ctx.currentTime-e.data.at<.12&&this.ws?.readyState===1&&this.ws.bufferedAmount<1280)
            this.ws.send(e.data.frame);
        };
      }
      this.set('Waiting for microphone permission');
      stream=await navigator.mediaDevices.getUserMedia({audio:{deviceId:deviceId?{exact:deviceId}:undefined,echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1}});
      if(!valid()){stream.getTracks().forEach(t=>t.stop());return;}
      const track=stream.getAudioTracks()[0];
      if(track?.readyState!=='live')throw new DOMException('Disconnected','NotFoundError');
      track.enabled=false;
      this.source=ctx.createMediaStreamSource(stream);this.gain=ctx.createGain();
      this.source.connect(this.gain);
      if(this.node&&!this.sfu)this.gain.connect(this.node);
      this.stream=stream;this.release();
      if(!this.identifying)this.sfu?.attach(this.gain);
      this.micOptions(track,this.gain);
      // A call or a headset switch can silence a track without ending it.
      // Resuming capture must require a new push, even if the OS unmutes it.
      track.onmute=()=>{
        if(this.stream===stream){this.release();this.set('Mic interrupted · hold again when ready');}
      };
      track.onended=()=>{
        if(this.stream===stream){this.dropMic();this.set('Mic disconnected · enable a new mic');}
      };
    }catch(err){
      stream?.getTracks().forEach(t=>t.stop());
      if(valid())this.set(err instanceof DOMException&&err.name==='NotFoundError'?'No microphone found · reconnect the device':
        err instanceof DOMException&&err.name==='NotAllowedError'?'Open site settings, allow the microphone, then choose Enable mic':
        err instanceof DOMException&&err.name==='NotReadableError'?'Close other apps using your mic, then try again':
        'Mic unavailable · check the device and try again');
    }
  }
  private play(m:{room:string;rev:number;id:string;channel:string;volume:number;audio:string|Uint8Array;x?:number;y:number;z:number;filtered?:boolean}){
    const ctx=this.ctx,level=this.levels.get(m.id)??1;
    if(!ctx||!this.ready||m.rev!==this.rev||m.room!==this.room||!level||!this.names.has(m.id)||document.hidden||ctx.state!=='running')return;
    const time=ctx.currentTime;
    const prior=this.next.get(m.id);
    // Start conservatively. Reduce the queue on subsequent talk bursts only
    // after observing stable packet intervals. Never shift queued speech.
    const timing=this.timing.get(m.id)??{last:-10,stable:0};
    const interval=time-timing.last;
    if(interval<.1){
      timing.stable=Math.abs(interval-.04)<.009?Math.min(12,timing.stable+1):0;
    }else if(interval>2)timing.stable=0;
    timing.last=time;this.timing.set(m.id,timing);
    const start=prior!==undefined&&prior>=time+.004?prior:time+(timing.stable>=6?.015:.025);
    if(start>time+.12)return;
    const data=typeof m.audio==='string'?atob(m.audio):m.audio,buffer=ctx.createBuffer(1,320,8000),samples=buffer.getChannelData(0);
    for(let i=0;i<320;i++){
      const v=((typeof data==='string'?data.charCodeAt(i):data[i])-128)/127;
      samples[i]=Math.sign(v)*(256**Math.abs(v)-1)/255;
    }
    const node=ctx.createBufferSource(),gain=ctx.createGain();
    node.buffer=buffer;node.connect(gain);
    gain.gain.value=m.volume*level*(m.x===undefined?this.radio:this.local)*(m.filtered?.42:1);
    let out:AudioNode=gain;
    if(m.filtered||m.x===undefined){
      const filter=ctx.createBiquadFilter();
      filter.type=m.filtered?'lowpass':'bandpass';filter.frequency.value=m.filtered?900:1500;filter.Q.value=.45;
      out=out.connect(filter);
    }
    if(m.x!==undefined){
      const pan=ctx.createPanner();pan.panningModel='HRTF';pan.rolloffFactor=0;
      pan.positionX.value=m.x;pan.positionY.value=m.y;pan.positionZ.value=m.z;
      out=out.connect(pan);
    }
    out.connect(ctx.destination);
    this.pending.set(node,m.id);node.onended=()=>this.pending.delete(node);
    node.start(start);this.next.set(m.id,start+.04);
    // Silence packets keep the playout buffer fed but do not represent speech.
    let energy=0
    for(const v of samples)energy+=v*v
    if(this.animateRivet){
      const queue=this.mouth.get(m.id)??[]
      const rms=Math.sqrt(energy/samples.length)
      queue.push({start,end:start+.04,level:gain.gain.value>0?Math.min(1,Math.max(0,rms-.005)*10):0})
      this.mouth.set(m.id,queue.slice(-6))
    }
    this.indicate(m.id,m.channel);
  }
  private sfuVolume(s:Speaker){
    if(!this.ctx||!this.ready||this.identifying||document.hidden||this.ctx.state!=='running'||!this.names.has(s.id))return 0;
    return s.volume*(this.levels.get(s.id)??1)*(s.x===undefined?this.radio:this.local)*(s.filtered?.42:1);
  }
  private indicate(id:string,channel:string){
    const time=this.ctx!.currentTime;
    this.talking.set(id,time+.28);
    if(this.quickMute.hidden){
      this.recent=id;
      this.quickMute.textContent='Mute '+this.names.get(id);
      this.quickMute.hidden=false;
    }
    if(!this.held)this.set(channel+' · '+[...this.talking].filter(([,t])=>t>time).map(([id])=>this.names.get(id)).join(', '));
  }
  private disable(){
    this.sfu?.close();this.sfu=undefined;
    clearTimeout(this.lookup);this.nextLookup=0;
    this.ready=false;this.dropMic();clearTimeout(this.retry);clearTimeout(this.watchdog);
    this.ws?.close();this.ws=undefined;
    this.node?.disconnect();this.node=undefined;
    void this.ctx?.close();this.ctx=undefined;this.hud.hidden=true;
    this.pending.clear();this.next.clear();this.timing.clear();this.talking.clear();this.mouth.clear();this.set('Voice off');
  }
  speaking(id:string){return !!this.ctx&&this.ctx.state==='running'&&(this.talking.get(id)??0)>this.ctx.currentTime;}
  micState(){
    const track=this.stream?.getAudioTracks()[0];
    return !track?'off':track.readyState!=='live'?'disconnected':track.muted?'interrupted':'ready';
  }
  stop(){
    this.sync=undefined;
    this.muteBeforeAlias.clear();
    this.disable();this.abort?.abort();this.hud.remove();this.host?.replaceChildren();this.host=undefined;
    this.scope='friends';this.channel='local';
    this.talkButtons=[];
    this.names.clear();
    this.aliases.clear();this.identifying=this.supportsAliases=false;
    for(const [id,level] of this.levels)if(level!==0)this.levels.delete(id);
    while(this.levels.size>128)this.levels.delete(this.levels.keys().next().value!);
  }
  mount(host:HTMLElement,r:Roster,me:string,owner?:string){
    if(this.listener!==me){
      if(this.host)this.stop();
      this.listener=me;this.levels.clear();this.sensitivity=100;this.local=this.radio=.8;
    }
    if(!this.host){
      this.host=host;
      host.innerHTML='<details><summary style="cursor:pointer;color:#f4cf83">Voice · push to talk</summary><small>Off by default. Listen without a mic or enable your mic and hold F9 or Talk. Audio uses Cloudflare or the connected server. No recording by the game.</small><div><select aria-label="Voice privacy"><option value="friends">Friends only</option><option value="party">Private party only</option><option value="team">Warcamp / allies</option></select></div><button type="button">Listen</button><button type="button">Enable mic</button><button type="button">Voice off</button><div class="mix"></div><div class="people"></div></details>';
      this.hud.hidden=true;this.hud.style.cssText='position:fixed;top:10%;left:8px;z-index:9999;color:#ffda97;background:#16191de8;border-radius:7px;padding:5px;font:13px system-ui;max-width:46vw';
      const info=document.createElement('small');
      info.className='mute-info';
      info.textContent='Connect to check mute storage. For all devices, use Company → Block.';
      host.querySelector('.people')!.before(info);
      if(owner&&this.official(owner))this.syncControl(host,owner);
      document.body.append(this.hud);
      const motion=document.createElement('label'),toggle=document.createElement('input');
      toggle.type='checkbox';toggle.checked=this.animateRivet;
      toggle.onchange=()=>{this.animateRivet=toggle.checked;this.mouth.clear();};
      motion.append(toggle,' Animate Rivet when teammates speak (approximate)');
      host.querySelector('details')!.append(motion);
      const privacy=host.querySelector('select')!;
      privacy.value=this.scope;privacy.onchange=()=>{this.scope=privacy.value;this.settings();};
      const [listen,mic,off]=host.querySelectorAll('button');
      this.micButton=mic;
      listen.onclick=()=>this.enable();
      mic.onclick=async()=>{mic.disabled=true;await this.mic();mic.textContent=this.stream?'Release mic':'Enable mic';mic.disabled=false;};
      off.onclick=()=>{this.disable();mic.textContent='Enable mic';};
      for(const root of [host.querySelector('.mix')!,this.hud]){
        root.innerHTML='<select aria-label="Voice channel"><option value="local">Local 20 m</option><option value="whisper">Whisper 3 m</option><option value="shout">Shout 50 m</option><option value="party">Party</option><option value="squad">Squad</option><option value="command">Command</option><option value="vehicle">Intercom</option></select><button type="button" style="touch-action:none;user-select:none;min-height:44px">Talk</button><output style="display:block"></output>';
        const channel=root.querySelector('select')!,talk=root.querySelector('button')!;
        this.talkButtons.push(talk);
        talk.setAttribute('aria-label','Hold to talk');
        talk.setAttribute('aria-keyshortcuts','F9');
        talk.style.minWidth='44px';
        talk.style.touchAction='none';
        root.querySelector('output')!.setAttribute('aria-live',root===this.hud?'off':'polite');
        channel.value=this.channel;
        channel.onchange=()=>{this.channel=channel.value;this.settings();host.querySelector('.mix select')!.setAttribute('title',this.channel);
          for(const select of [host.querySelector<HTMLSelectElement>('.mix select')!,this.hud.querySelector('select')!])select.value=this.channel;};
        talk.onpointerdown=e=>{e.preventDefault();talk.setPointerCapture(e.pointerId);this.press();};
        talk.onpointerup=talk.onpointercancel=talk.onlostpointercapture=this.release;
        talk.onkeydown=e=>{if(e.code==='Enter'||e.code==='Space'){e.preventDefault();if(!e.repeat)this.press();}};
        talk.onkeyup=e=>{if(e.code==='Enter'||e.code==='Space'){e.preventDefault();this.release();}};
        talk.onblur=()=>{if(this.held)this.release();};
      }
      const stop=document.createElement('button');stop.textContent='Off';stop.setAttribute('aria-label','Turn off voice chat');stop.onclick=()=>off.click();
      this.quickMute.hidden=true;
      this.quickMute.onclick=()=>{
        this.level(this.recent,0);
        for(const slider of host.querySelectorAll<HTMLInputElement>('.people input'))if(slider.dataset.id===this.recent)slider.value='0';
      };
      this.hud.append(stop,this.quickMute);
      this.set('Voice off');
      const signal=(this.abort=new AbortController()).signal;
      navigator.mediaDevices?.addEventListener?.('devicechange',async()=>{
        const track=this.stream?.getAudioTracks()[0];
        if(!track)return;
        const current=track.getSettings().deviceId;
        const list=await navigator.mediaDevices.enumerateDevices().catch(()=>null);
        if(signal.aborted||!list||this.stream?.getAudioTracks()[0]!==track)return;
        if(track.readyState!=='live'||current&&list.some(d=>d.kind==='audioinput'&&d.deviceId)&&
           !list.some(d=>d.kind==='audioinput'&&d.deviceId===current)){
          this.release();this.dropMic();mic.textContent='Enable mic';
          this.set('Headset changed · enable your microphone again');
        }else void this.refreshInputs?.();
      },{signal});
      const diagnostics=document.createElement('button');
      diagnostics.type='button';diagnostics.textContent='Device diagnostics';
      host.querySelector('details')!.append(diagnostics);
      diagnostics.onclick=async()=>{
        diagnostics.disabled=true;
        try{
          const {mobileDiagnostics}=await import('./MobileDiagnostics');
          if(signal.aborted)return;
          const box=document.createElement('div');
          diagnostics.after(box);
          mobileDiagnostics(box,signal,()=>({ready:this.ready,held:this.held,mic:this.stream?.getAudioTracks()[0],
            audio:this.ctx,pc:this.sfu?.diagnosticConnection()}));
          box.querySelector('button:last-child')?.addEventListener('click',()=>{box.remove();diagnostics.disabled=false;});
        }catch{diagnostics.disabled=false;diagnostics.textContent='Retry device diagnostics';}
      };
      window.addEventListener('blur',this.release,{signal});
      window.addEventListener('offline',()=>{this.release();this.sfu?.mix([]);},{signal});
      window.addEventListener('pagehide',()=>this.disable(),{signal});
      document.addEventListener('visibilitychange',()=>{this.release();if(document.hidden)this.sfu?.mix([]);else void this.ctx?.resume();},{signal});
      window.addEventListener('keydown',e=>{if(e.code==='F9'&&!e.repeat&&!e.ctrlKey&&!e.altKey&&this.stream){e.preventDefault();this.press();}},{signal});
      window.addEventListener('keyup',e=>{if(e.code==='F9'&&this.held)this.release();},{signal});
      const timer=setInterval(()=>{
        if(this.ctx&&(this.talking.get(this.recent)??0)+1<this.ctx.currentTime)this.quickMute.hidden=true;
        if(this.ctx&&!this.held&&this.ready&&this.status.includes(' · ')&&this.talking.size&&
          [...this.talking.values()].every(t=>t<this.ctx!.currentTime)){this.talking.clear();this.mouth.clear();this.set(this.stream?'Mic muted · hold F9':'Listening');}
      },300);
      signal.addEventListener('abort',()=>clearInterval(timer));
    }
    const names=new Map(r.players.filter(q=>q.id!==me).map(q=>[q.id,q.captain.name]));
    if(r.room===this.room&&JSON.stringify([...names])===JSON.stringify([...this.names]))return;
    this.names=names;this.room=r.room;this.identifying=this.supportsAliases;this.settings();
    const people=host.querySelector('.people')!;people.replaceChildren();
    const slider=(name:string,value:number,change:(n:number)=>void)=>{
      const label=document.createElement('label'),input=document.createElement('input');
      label.textContent=name;label.style.display='block';
      input.type='range';input.min='0';input.max='100';input.value=String(value*100);
      input.onchange=()=>change(Number(input.value)/100);label.append(input);people.append(label);
    };
    slider('Nearby',this.local,n=>{this.local=n;if(this.sync)void this.preferences(this.sync,{nearby:Math.round(n*100)});});
    slider('Radio',this.radio,n=>{this.radio=n;if(this.sync)void this.preferences(this.sync,{radio:Math.round(n*100)});});
    for(const [id,name] of names){
      slider(name+' · 0 to mute',this.levels.get(id)??1,n=>this.level(id,n));
      people.lastElementChild!.querySelector('input')!.dataset.id=id;
    }
  }
}

