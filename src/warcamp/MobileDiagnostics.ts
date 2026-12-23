// Opt-in, local-only sampling. Never enumerate devices, read audio samples,
// retain addresses, or include participant IDs in a diagnostic report.
type Network=EventTarget&{type?:string;effectiveType?:string};
type Battery={level:number;charging:boolean};
type Device=Navigator&{connection?:Network;getBattery?:()=>Promise<Battery>};
type Sample={ready:boolean;held:boolean;mic?:MediaStreamTrack;audio?:AudioContext;pc?:RTCPeerConnection};
const ms=(value:number)=>Number.isFinite(value)?Math.round(value*1000)+' ms':'—';

export function mobileDiagnostics(host:HTMLElement,parent:AbortSignal,read:()=>Sample){
  if(parent.aborted)return;
  const panel=document.createElement('section');
  panel.innerHTML='<small>Local checks only. Start before joining a match. Check again after rotating, changing networks, switching audio devices or returning from another app. No audio capture or upload.</small><pre style="white-space:pre-wrap;font:12px system-ui;user-select:text"></pre><button type="button">Freeze report</button><button type="button">Clear and close</button>';
  host.append(panel);
  const report=panel.querySelector('pre')!,[freeze,close]=panel.querySelectorAll('button');
  const nav=navigator as Device,controller=new AbortController(),{signal}=controller;
  let frames=0,previous=performance.now(),start=previous,foreground=0,frameTime=previous,maxGap=0,raf=0;
  let touches=0,interruptions=0,changes=0,deviceChanges=0,rotations=0,bg=0,restores=0;
  let wasConnected=false,dropouts=0,level:number|undefined,battery:Battery|undefined;
  let lastTrack:MediaStreamTrack|undefined,busy=false;
  const frame=(now:number)=>{
    if(!document.hidden){
      frames++;maxGap=Math.max(maxGap,now-previous);
      foreground+=Math.max(0,now-previous);
    }
    previous=now;raf=requestAnimationFrame(frame);
  };
  const stop=()=>{controller.abort();cancelAnimationFrame(raf);clearInterval(timer);};
  freeze.onclick=()=>{stop();freeze.disabled=true;freeze.textContent='Report frozen';};
  close.onclick=()=>{stop();panel.remove();};
  parent.addEventListener('abort',stop,{once:true,signal});
  document.addEventListener('visibilitychange',()=>{
    previous=performance.now();
    if(document.hidden)bg++;else restores++;
  },{signal});
  document.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')touches++;},{capture:true,passive:true,signal});
  const change=()=>{changes++;};
  addEventListener('offline',change,{signal});addEventListener('online',change,{signal});
  nav.connection?.addEventListener('change',change,{signal});
  navigator.mediaDevices?.addEventListener('devicechange',()=>{deviceChanges++;},{signal});
  matchMedia('(orientation: landscape)').addEventListener('change',()=>{rotations++;},{signal});
  void nav.getBattery?.().then(b=>{if(!signal.aborted){battery=b;level=b.level;}}).catch(()=>{});
  const sample=async()=>{
    if(busy||signal.aborted)return;
    busy=true;
    try{
      const {ready,held,mic,audio,pc}=read();
      if(wasConnected&&!ready)dropouts++;
      wasConnected=ready;
      if(mic&&lastTrack!==mic){
        lastTrack=mic;
        for(const type of ['mute','ended'])mic.addEventListener(type,()=>{interruptions++;},{signal});
      }
      let received=0,lost=0,jitter=0,delay=0,count=0,rtt=NaN,relay=false;
      if(pc){
        try{
          const stats=await pc.getStats();
          if(signal.aborted)return;
          stats.forEach(s=>{
            if(s.type==='inbound-rtp'&&s.kind==='audio'){
              received+=s.packetsReceived||0;lost+=Math.max(0,s.packetsLost||0);
              jitter=Math.max(jitter,s.jitter||0);
              delay+=s.jitterBufferDelay||0;count+=s.jitterBufferEmittedCount||0;
            }
            if(s.type==='transport'&&s.selectedCandidatePairId){
              const pair=stats.get(s.selectedCandidatePairId);
              rtt=pair?.currentRoundTripTime;
              relay=stats.get(pair?.localCandidateId)?.candidateType==='relay';
            }
          });
        }catch{/* Session closed between samples. */}
      }
      if(signal.aborted)return;
      const now=performance.now(),elapsed=Math.round((now-start)/1000);
      report.textContent=[
        'Local diagnostics · '+elapsed+' s · '+(document.hidden?'background':'visible'),
        innerWidth+' × '+innerHeight+' · '+(innerWidth>innerHeight?'landscape':'portrait')+' · rotations '+rotations+' · touch presses '+touches,
        'Foreground frame callbacks '+(foreground?Math.round(frames*1000/foreground):'—')+'/s · longest gap '+Math.round(maxGap)+' ms',
        'Background / return '+bg+' / '+restores+' · last sample interval '+Math.round(now-frameTime)+' ms',
        'Network '+(navigator.onLine?nav.connection?.type??'online':'offline')+' · change events '+changes,
        'Voice '+(ready?pc?'WebRTC '+pc.connectionState:'PCM':'off / unavailable')+' · observed stops '+dropouts,
        'Mic '+(!mic?'off':mic.muted?'interrupted':held?'talking':mic.enabled?'testing':'muted')+' · interruptions '+interruptions+' · device changes '+deviceChanges,
        'Audio '+(audio?.state??'off')+' · output latency '+ms(audio?.outputLatency??NaN),
        ...(pc?['Voice path '+(relay?'TURN':'no TURN detected')+' · RTT '+ms(rtt),
          'Received / lost '+received+' / '+lost+' · jitter '+ms(received?jitter:NaN)+' · mean buffer '+ms(delay/count)]:[]),
        battery?'Battery '+Math.round(level!*100)+' → '+Math.round(battery.level*100)+'%'+(battery.charging?' charging':''):'Battery unavailable · check system settings',
        'Check device heat and headset routing manually.'
      ].join('\n');
      frameTime=now;
    }finally{busy=false;}
  };
  const timer=setInterval(()=>void sample(),2000);
  raf=requestAnimationFrame(frame);void sample();
}
