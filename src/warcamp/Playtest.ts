import { gameDialog } from '../ui/ScreenExit';
type Source='browser'|'community'|'official';
type Sample={event:'start'|'finish';host:Source;map?:string;mode:string;character?:string;weapon?:string};
export class Playtest {
 private pending?:HTMLOutputElement;
 acknowledge(accepted:boolean){
   if(this.pending)this.pending.textContent=accepted?'Feedback received. Thank you.':'Feedback unavailable. Wait a moment and retry in Warcamp.';
   this.pending=undefined;
 }
 private started=0;
 private elapsed=0;
 private count=0;
 private fps=0;
 private ms=0;
 private failures=0;
 private consent=false;
 private queue:Sample[]=[];
 private current?:Source;
 private sampled=false;
 private transmit?:(m:object)=>boolean;
 begin(){this.started=performance.now();this.sampled=false;this.ms=0;}
 welcome(){this.ms=Math.round(performance.now()-this.started);this.flush();}
 failed(){this.failures++;}
 tick(dt:number){
   if(document.hidden||dt<=0)return;
   this.elapsed+=dt;this.count++;
   if(this.elapsed>=2){
     this.fps=Math.min(300,Math.round(this.count/this.elapsed));this.elapsed=this.count=0;
     if(!this.sampled)this.flush();
   }
 }
 phase(event:'start'|'finish',host:Source,map:string|undefined,mode:string,character?:string,weapon?:string){
   if(!this.consent)return;
   if(event==='finish'&&host!==this.current)return;
   this.current=event==='start'?host:undefined;
   if(this.queue.length<12)this.queue.push({event,host,map,mode,character,weapon});
   this.flush();
 }
 private flush(){
   if(!this.consent||!this.transmit)return;
   while(this.queue.length&&this.transmit(this.queue[0]))this.queue.shift();
   if(!this.sampled&&this.ms&&this.fps)this.sampled=this.transmit({event:'performance',fps:this.fps,ms:this.ms});
 }
 mount(panel:HTMLElement,send:(m:object)=>boolean,mic:()=>string){
   this.transmit=send;
   const box=document.createElement('details');
   box.innerHTML=`<summary>Playtest · Help, diagnostics &amp; feedback</summary>
   <p>Choose a Captain and enter Warcamp. Mint names mark other players. Open Voice, enable your microphone and hold Talk or F9. Join a party to use its radio.</p>
   <p>For official adventures, create a party and share its code. Eligible official missions save progress. For practice, open the server browser, create a game and copy the invite link, or join a community server. Practice never grants permanent XP or loot. Leave the game to return to Warcamp.</p>
   <p>Hosts count connections and visits. Optional samples share only join time, frame rate, map, mode, character species, class, guide completion, hosting type and round starts or finishes for this session.</p>
   <label><input type="checkbox"> Share playtest samples</label>
   <p><select aria-label="Feedback category"><option value="good">Played smoothly</option><option value="confusing">Confusing menus</option><option value="lag">Lag or low frame rate</option><option value="mic">Voice issue</option><option value="stuck">Cannot continue</option><option value="visual">Visual glitch</option><option value="lostProgress">Missing progress</option><option value="crash">Game crashed</option><option value="other">Other problem</option></select>
   <button type="button">Send category only</button></p>
   <output role="status"></output><p></p><button type="button">Refresh diagnostics</button> <button type="button">Export diagnostics</button><p><button type="button" data-guide>Finish quick guide</button></p>`;
   const guide=box.querySelector<HTMLButtonElement>('[data-guide]')!;
   guide.onclick=()=>{if(this.consent)send({event:'tutorial'});guide.textContent='Guide complete';guide.disabled=true;};
   const [submit,refresh,save]=box.querySelectorAll('button');
   for(const button of [submit,refresh,save])button.style.minHeight='44px';
   box.querySelector('input')!.onchange=e=>{
     this.consent=(e.target as HTMLInputElement).checked;
     if(!this.consent){this.queue=[];this.current=undefined;}else this.flush();
   };
   const report=()=>({format:1,connectionMs:this.ms,estimatedFps:this.fps,failedJoins:this.failures,
     microphone:mic(),touch:navigator.maxTouchPoints>0,webRTC:typeof RTCPeerConnection!=='undefined',online:navigator.onLine});
   const update=()=>{const r=report();box.querySelector('output + p')!.textContent=
     (r.online?'Online':'Offline')+' · '+(r.connectionMs?r.connectionMs+' ms to join':'Waiting for connection')+' · '+(r.estimatedFps?r.estimatedFps+' FPS':'Sampling frames')+' · Mic '+r.microphone+' · '+r.failedJoins+' failed joins';};
   box.ontoggle=update;refresh.onclick=update;
   submit.onclick=()=>{
     const sent=send({issue:box.querySelector('select')!.value});
     const output=box.querySelector('output')!;
     output.textContent=sent?'Sending feedback…':'Return to online Warcamp to send feedback.';
     if(sent){
       this.pending=output;
       window.setTimeout(()=>{if(this.pending===output)this.acknowledge(false);},6000);
     }
     if(sent){submit.disabled=true;window.setTimeout(()=>submit.disabled=false,15500);}
   };
   save.onclick=()=>{
     const a=document.createElement('a');a.download='frontline-diagnostics.json';
     a.href=URL.createObjectURL(new Blob([JSON.stringify(report(),null,2)],{type:'application/json'}));
     a.click();window.setTimeout(()=>URL.revokeObjectURL(a.href),30000);
   };
   panel.append(box);
   if(new URLSearchParams(location.search).get('mobile')==='1')phoneLab(panel,send,()=>this.ms);
 }
}
function phoneLab(panel:HTMLElement,send:(m:object)=>boolean,join:()=>number){
 const button=document.createElement('button'),dialog=gameDialog('mobile-playtest', true);
 button.textContent='Device test';button.style.cssText='position:fixed;right:8px;bottom:8px;z-index:9999;min-height:44px;background:#133a39;color:white;border:1px solid #87dcc5;border-radius:12px';
 dialog.style.cssText='max-width:min(420px,85vw);max-height:75dvh;overflow:auto;background:#10272c;color:#fff;border:1px solid #90ddc8;border-radius:14px;font:16px/1.5 system-ui';
 dialog.setAttribute('aria-label','Mobile playtest');
 dialog.innerHTML=`<strong>Mobile playtest</strong> <button>Back to game</button>
 <div style="white-space:pre-line;margin:12px 0"></div>
 <button>Tap for response time</button> <button>Fullscreen</button>
 <p>Rotate your screen, switch apps and return. Compare frame rates after extended play. Slowdowns can have many causes. Temperature is unavailable.</p>
 <button>Play test tone</button> <button>Check microphone</button>
 <meter min="0" max="1" value="0" aria-label="Microphone level"></meter>
 <p>Test before and after switching headsets. The browser may hide the active Bluetooth route. Input stays local and stops after five seconds.</p>
 <button>Export locally</button> <button>Share results once</button>
 <p>Only timing, touch support, graphics backend, frame-rate decline and interruption counts are shared. No audio or device names.</p><output role="status"></output>`;
 const [close,tap,full,tone,input,save,share]=dialog.querySelectorAll('button');
 for(const b of dialog.querySelectorAll('button'))b.style.cssText='min-height:44px;padding:8px;margin:3px;background:#22504e;color:white;border-radius:8px;border:1px solid #88cabb';
 document.body.append(button,dialog);
 const link=document.createElement('button');link.textContent='Open device test';link.style.minHeight='44px';panel.prepend(link);
 const status=dialog.querySelector('output')!,meter=dialog.querySelector('meter')!;
 let fps=0,frameMs=0,touchMs=0,backgrounds=0,interruptions=0,changes=0,base=0,start=performance.now(),count=0,serial=0;
 const abort=new AbortController(),opts={signal:abort.signal};
 const data=()=>{
   const backend=(window as Window&{__game?:{gr?:{backend?:string}}}).__game?.gr?.backend;
   const rttMs=Number(panel.querySelector('.lc-network')?.textContent?.match(/(\d+) ms/)?.[1]??0);
   return {event:'mobile',fps,ms:Math.min(120000,join()),frameMs,touchMs,rttMs:Math.min(120000,rttMs),backgrounds,interruptions,decline:Math.max(0,base-fps),touch:navigator.maxTouchPoints>0,renderer:backend==='WebGPU'?'webgpu':backend==='WebGL 2'?'webgl':'unknown'};
 };
 function resetWindow(){
   fps=frameMs=count=0;start=performance.now();
 }
 function draw(){
   const r=data();
   dialog.querySelector('div')!.textContent=[
     (innerWidth>innerHeight?'Landscape':'Portrait')+' · '+innerWidth+' × '+innerHeight+' · '+r.renderer,
     (r.touch?'Touch':'Pointer')+' · '+(document.fullscreenElement?'Fullscreen':'Windowed')+' · '+(navigator.onLine?'Online':'Offline'),
     fps?fps+' FPS · '+frameMs+' ms/frame · '+r.decline+' FPS below baseline':'Sampling frames…',
     (r.rttMs?r.rttMs+' ms server ping':'Waiting for camp ping')+' · '+(touchMs?touchMs+' ms input to next frame':'Tap to measure'),
     backgrounds+' background events · '+interruptions+' offline events · '+changes+' audio device changes'
   ].join('\n');
 }
 let stream:MediaStream|undefined,ctx:AudioContext|undefined;
 function stop(){
   serial++;stream?.getTracks().forEach(t=>t.stop());stream=undefined;
   if(ctx)void ctx.close().catch(()=>{});ctx=undefined;meter.value=0;input.disabled=false;
 }
 button.onclick=link.onclick=()=>{dialog.showModal();resetWindow();draw()};
 close.onclick=()=>dialog.close();dialog.onclose=stop;
 tap.onclick=()=>{const t=performance.now();requestAnimationFrame(()=>{touchMs=Math.min(120000,Math.ceil(performance.now()-t));draw()})};
 full.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();draw()}catch{status.textContent='Fullscreen unavailable in this browser.'}};
 tone.onclick=()=>{try{
   stop();const ac=ctx=new AudioContext(),osc=ac.createOscillator(),gain=ac.createGain();
   gain.gain.value=.04;osc.connect(gain).connect(ac.destination);osc.onended=()=>{if(ac===ctx)stop()};osc.start();osc.stop(ac.currentTime+.4);
 }catch{stop();status.textContent='Speaker test unavailable.'}};
 input.onclick=async()=>{
   stop();input.disabled=true;const id=serial;
   try{
     const ac=ctx=new AudioContext(),audio=await navigator.mediaDevices.getUserMedia({audio:true});
     if(id!==serial){audio.getTracks().forEach(t=>t.stop());return}
     stream=audio;const analyser=ac.createAnalyser();ac.createMediaStreamSource(audio).connect(analyser);
     const values=new Float32Array(analyser.fftSize);status.textContent='Speak now. Watch the level meter.';
     const level=()=>{if(serial!==id)return;analyser.getFloatTimeDomainData(values);meter.value=Math.min(1,Math.sqrt(values.reduce((sum,v)=>sum+v*v,0)/values.length)*8);requestAnimationFrame(level)};
     level();setTimeout(()=>{if(serial===id){stop();status.textContent='Microphone stopped.'}},5000);
   }catch{if(id===serial){stop();status.textContent='Check microphone access in site settings and retry.'}}
 };
 save.onclick=()=>{const a=document.createElement('a');a.download='frontline-mobile.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(data())],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)};
 share.onclick=()=>{if(!fps){status.textContent='Wait for the first sample.';return}
   const sent=send(data());share.disabled=sent;status.textContent=sent?'Report sent.':'Join online Warcamp to share.'};
 document.addEventListener('visibilitychange',()=>{if(document.hidden){backgrounds++;stop()}resetWindow()},opts);
 window.addEventListener('offline',()=>interruptions++,opts);
 navigator.mediaDevices?.addEventListener?.('devicechange',()=>changes++,opts);
 function sample(now:number){
   if(!panel.isConnected){abort.abort();stop();button.remove();dialog.remove();return}
   if(!document.hidden&&now>start&&++count&&now-start>=2000){
     fps=Math.max(1,Math.min(300,Math.round(count*1000/(now-start))));frameMs=Math.min(120000,Math.round((now-start)/count));base||=fps;
     count=0;start=now;if(dialog.open)draw();
   }
   requestAnimationFrame(sample);
 }
 requestAnimationFrame(sample);
}

