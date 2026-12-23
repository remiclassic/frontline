// The official relay owns Cloudflare API credentials and access decisions.
// One peer connection per listener. Only the relay supplies track identifiers.
export type Speaker={id:string;sessionId:string;trackName:string;channel:string;volume:number;
  x?:number;y?:number;z?:number;filtered?:boolean};
type Track={mid:string;sessionId?:string;trackName?:string;errorCode?:string};
type Result={sessionDescription?:RTCSessionDescriptionInit;tracks?:Track[];errorCode?:string;stale?:boolean};
type Playback={track:MediaStreamTrack;source:MediaStreamAudioSourceNode;gain:GainNode;tail:AudioNode;audio:HTMLAudioElement;
  pan?:PannerNode;filtered:boolean};
const same=(a:Speaker,b?:Speaker)=>a.id===b?.id&&a.sessionId===b.sessionId&&a.trackName===b.trackName;
const valid=(s:Speaker)=>!!s&&typeof s.id==='string'&&typeof s.sessionId==='string'&&
  typeof s.trackName==='string'&&typeof s.channel==='string'&&Number.isFinite(s.volume)&&s.volume>=0&&s.volume<=1&&
  (s.x===undefined||[s.x,s.y,s.z].every(Number.isFinite));

export class SfuVoice{
  private pc=new RTCPeerConnection({bundlePolicy:'max-bundle',iceServers:[{urls:'stun:stun.cloudflare.com:3478'}]});
  private id=0;
  private pending=new Map<number,(r?:Result)=>void>();
  private busy=false;
  private dirty=false;
  private ended=false;
  private desired=new Map<string,Speaker>();
  private receiving=new Map<string,{mid:string;speaker:Speaker}>();
  private tracks=new Map<string,MediaStreamTrack>();
  private playing=new Map<string,Playback>();
  private expiry?:number;
  private talkTimer?:number;
  private grace?:number;
  private output?:MediaStreamAudioDestinationNode;
  private gate?:GainNode;
  private publishing=false;
  canTalk=false;
  diagnosticConnection(){return this.pc;}
  constructor(private ws:WebSocket,private ctx:AudioContext,
              private volume:(s:Speaker)=>number,private speaking:(s:Speaker)=>void,
              private status:()=>void,private failed:()=>void,private interrupted:()=>void=()=>{}){
    this.pc.ontrack=e=>{
      const mid=e.transceiver.mid;
      if(mid===null||e.track.kind!=='audio'||this.ended)return;
      const old=this.tracks.get(mid);
      if(old&&old!==e.track){old.onended=null;old.stop();}
      this.tracks.set(mid,e.track);
      this.render();
      e.track.onended=()=>{if(this.tracks.get(mid)===e.track){this.tracks.delete(mid);this.render();}};
    };
    this.pc.onconnectionstatechange=()=>{
      if(this.ended)return;
      const state=this.pc.connectionState;
      if(state==='failed'){this.failed();return;}
      if(state==='disconnected'&&this.grace===undefined){
        // Stop capture immediately. Temporary loss of Wi-Fi should not
        // destroy a usable transport or resume a previous push on return.
        this.canTalk=false;this.talk(false);this.interrupted();
        for(const id of this.playing.keys())this.detach(id);
        this.grace=window.setTimeout(()=>{if(!this.ended)this.failed();},4000);
      }else if(state==='connected'&&this.grace!==undefined){
        clearTimeout(this.grace);this.grace=undefined;
        this.canTalk=this.publishing;this.status();this.render();
      }
    };
  }
  private rpc(action:string,body:object={}){
    return new Promise<Result>((resolve,reject)=>{
      if(this.ended||this.ws.readyState!==1){reject(Error('Voice disconnected'));return;}
      const id=++this.id;
      const timeout=window.setTimeout(()=>this.pending.get(id)?.(),12000);
      this.pending.set(id,result=>{
        clearTimeout(timeout);this.pending.delete(id);
        if(!result||result.errorCode||result.tracks?.some(t=>t.errorCode))reject(Error('Voice negotiation failed'));
        else resolve(result);
      });
      this.ws.send(JSON.stringify({t:'sfu',id,action,...body}));
    });
  }
  reply(m:{id:number;result?:Result;error?:unknown}){this.pending.get(m.id)?.(m.error?undefined:m.result);}
  private async local(description:RTCSessionDescriptionInit){
    // Reuse the connected transport for subscription changes. A fresh
    // offer or ICE restart still needs candidates before sending the SDP.
    const prior=this.pc.currentLocalDescription?.sdp?.match(/^a=ice-ufrag:(.+)$/m)?.[1];
    await this.pc.setLocalDescription(description);
    const next=this.pc.localDescription?.sdp?.match(/^a=ice-ufrag:(.+)$/m)?.[1];
    if(this.pc.iceGatheringState!=='complete'&&!(this.pc.connectionState==='connected'&&prior&&prior===next)){
      await new Promise<void>(resolve=>{
        const done=()=>{clearTimeout(timer);this.pc.removeEventListener('icecandidate',candidate);this.pc.removeEventListener('icegatheringstatechange',check);resolve();};
        const check=()=>{if(this.pc.iceGatheringState==='complete')done();};
        const candidate=(e:RTCPeerConnectionIceEvent)=>{
          if(e.candidate?.type==='srflx'||e.candidate?.type==='relay')done();
        };
        const timer=setTimeout(done,3500);
        this.pc.addEventListener('icecandidate',candidate);
        this.pc.addEventListener('icegatheringstatechange',check);check();
      });
    }
    if(this.ended||!this.pc.localDescription)throw Error('Voice stopped');
    return this.pc.localDescription.toJSON();
  }
  private async accept(result:Result){
    if(result.sessionDescription?.type!=='offer')throw Error('Missing remote offer');
    await this.pc.setRemoteDescription(result.sessionDescription);
    const sessionDescription=await this.local(await this.pc.createAnswer());
    await this.rpc('answer',{sessionDescription});
  }
  private async connected(){
    if(this.pc.connectionState!=='connected')await new Promise<void>(resolve=>{
      const done=()=>{clearTimeout(timer);this.pc.removeEventListener('connectionstatechange',check);resolve();};
      const check=()=>{if(this.ended||['connected','closed','failed'].includes(this.pc.connectionState))done();};
      const timer=setTimeout(done,12000);
      this.pc.addEventListener('connectionstatechange',check);check();
    });
    if(this.ended||this.pc.connectionState!=='connected')throw Error('No voice transport');
  }
  // The destination contains silence except during an explicit push. The
  // physical microphone and local test meter are never sent to RTCPeerConnection.
  attach(gain?:GainNode){
    if(this.ended)return;
    if(!this.gate){
      this.output=this.ctx.createMediaStreamDestination();
      this.gate=this.ctx.createGain();this.gate.gain.value=0;
      this.gate.connect(this.output);
      this.output.stream.getAudioTracks()[0].enabled=false;
    }
    if(gain)gain.connect(this.gate);
    void this.update();
  }
  talk(held:boolean){
    clearInterval(this.talkTimer);
    if(this.gate&&this.output){
      const active=held&&this.canTalk&&!this.ended;
      this.gate.gain.value=active?1:0;
      this.output.stream.getAudioTracks()[0].enabled=active;
      const send=()=>{if(this.ws.readyState===1)this.ws.send(JSON.stringify({t:'sfuTalk',held:active}));};
      if(active||this.talkTimer!==undefined)send();
      this.talkTimer=active?window.setInterval(send,1000):undefined;
    }
  }
  mix(speakers:Speaker[]){
    if(this.ended)return;
    clearTimeout(this.expiry);
    this.desired.clear();
    for(const s of speakers.slice(0,4))if(valid(s)&&this.volume(s)>0)this.desired.set(s.id,s);
    // Immediately disconnect revoked playback, even during an outstanding SDP
    // exchange. Never depend on a final packet after losing the signaling link.
    this.render();
    if(this.desired.size)this.expiry=window.setTimeout(()=>this.mix([]),1500);
    void this.update();
  }
  private async update(){
    if(this.ended)return;
    if(this.busy){this.dirty=true;return;}
    this.busy=true;
    try{
      if(!this.output)return;
      if(this.output&&!this.publishing){
        this.publishing=true;
        const tx=this.pc.addTransceiver(this.output.stream.getAudioTracks()[0],{direction:'sendonly'});
        // Gather ICE in parallel with backend session allocation. No local
        // offer or enabled microphone track is sent before relay acceptance.
        const [sessionDescription]=await Promise.all([
          this.pc.createOffer().then(offer=>this.local(offer)),this.rpc('open')
        ]);
        const answer=await this.rpc('publish',{sessionDescription,tracks:[{location:'local',mid:tx.mid,trackName:'mic'}]});
        if(answer.sessionDescription?.type!=='answer')throw Error('Missing voice answer');
        await this.pc.setRemoteDescription(answer.sessionDescription);
        await this.connected();
        this.canTalk=true;this.status();
      }
      const old=[...this.receiving.values()].filter(t=>!same(t.speaker,this.desired.get(t.speaker.id)));
      if(old.length){
        for(const {speaker,mid} of old){
          this.detach(speaker.id);
          this.receiving.delete(speaker.id);
          // A forced SFU close may leave a live Chromium receiver until a later offer.
          const track=this.tracks.get(mid);
          this.tracks.delete(mid);
          if(track){track.onended=null;track.stop();}
        }
        const result=await this.rpc('close',{tracks:old.map(({mid})=>({mid}))});
        if(result.sessionDescription)await this.accept(result);
      }
      const add=[...this.desired.values()].filter(s=>!this.receiving.has(s.id));
      if(add.length){
        const result=await this.rpc('subscribe',{tracks:add.map(({sessionId,trackName})=>({location:'remote',sessionId,trackName}))});
        if(result.stale)return;
        if(result.tracks?.length!==add.length)throw Error('Missing tracks');
        for(const [i,s] of add.entries()){
          const t=result.tracks[i];
          if(typeof t.mid!=='string'||(t.sessionId&&t.sessionId!==s.sessionId)||(t.trackName&&t.trackName!==s.trackName))
            throw Error('Unexpected voice track');
          this.receiving.set(s.id,{mid:t.mid,speaker:s});
        }
        await this.accept(result);
        await this.connected();
        this.render();
      }
    }catch{if(!this.ended)this.failed();}
    finally{
      this.busy=false;
      if(this.dirty&&!this.ended){this.dirty=false;void this.update();}
    }
  }
  private detach(id:string){
    const p=this.playing.get(id);if(!p)return;
    p.gain.gain.value=0;p.source.disconnect();p.tail.disconnect();
    p.audio.pause();p.audio.srcObject=null;this.playing.delete(id);
  }
  private render(){
    if(this.grace!==undefined||this.ended)return;
    for(const id of this.playing.keys())if(!this.desired.has(id))this.detach(id);
    for(const [id,s] of this.desired){
      const sub=this.receiving.get(id),track=sub&&this.tracks.get(sub.mid);
      const volume=this.volume(s);
      if(!volume||!sub||!same(sub.speaker,s)||!track||track.readyState!=='live'){this.detach(id);continue;}
      let p=this.playing.get(id);
      if(!p||p.track!==track||p.filtered!==!!s.filtered||!!p.pan!==(s.x!==undefined)){
        this.detach(id);
        const stream=new MediaStream([track]);
        // Chromium can require a playing media element to drive remote Web Audio.
        // The muted element has no audible path around the per-speaker gain.
        const audio=new Audio();audio.muted=true;audio.srcObject=stream;void audio.play().catch(()=>{});
        const source=this.ctx.createMediaStreamSource(stream),gain=this.ctx.createGain();
        gain.gain.value=0;source.connect(gain);
        let tail:AudioNode=gain,pan:PannerNode|undefined;
        if(s.filtered||s.x===undefined){
          const filter=this.ctx.createBiquadFilter();
          filter.type=s.filtered?'lowpass':'bandpass';filter.frequency.value=s.filtered?900:1500;filter.Q.value=.45;
          tail=tail.connect(filter);
        }
        if(s.x!==undefined){
          pan=this.ctx.createPanner();
          pan.panningModel=matchMedia('(pointer: coarse)').matches?'equalpower':'HRTF';
          pan.rolloffFactor=0;
          tail=tail.connect(pan);
        }
        tail.connect(this.ctx.destination);
        p={track,source,gain,tail,audio,pan,filtered:!!s.filtered};this.playing.set(id,p);
      }
      p.gain.gain.value=volume;
      if(p.pan){p.pan.positionX.value=s.x!;p.pan.positionY.value=s.y!;p.pan.positionZ.value=s.z!;}
      this.speaking(s);
    }
  }
  close(){
    if(this.ended)return;
    clearTimeout(this.grace);this.talk(false);this.ended=true;this.canTalk=false;clearTimeout(this.expiry);
    for(const id of this.playing.keys())this.detach(id);
    for(const t of this.tracks.values()){t.onended=null;t.stop();}
    this.desired.clear();this.receiving.clear();this.tracks.clear();
    for(const done of this.pending.values())done();
    this.output?.stream.getTracks().forEach(t=>t.stop());
    this.gate?.disconnect();this.pc.close();
  }
}
