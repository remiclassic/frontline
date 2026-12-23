// Synthetic relay for offline browser testing only. A separate Chromium page
// receives, then forwards audio. It does not simulate Cloudflare WAN latency.
export function loopbackRelay(){
  let relay;
  return {
    canVoice:()=>true, usage:{refresh:()=>({level:0}),sample:()=>({}),flush(){}},
    async start(browser){relay=await browser.newPage();},
    async call(id,action,body){
      return relay.evaluate(async({id,action,body})=>{
        const sessions=window.sessions??=new Map();
        if(!id){
          const sessionId='local-'+sessions.size;
          const pc=new RTCPeerConnection({bundlePolicy:'max-bundle',iceServers:[]});
          sessions.set(sessionId,pc);
          return {sessionId};
        }
        const pc=sessions.get(id);
        if(action==='tracks/close'){
          for(const {mid} of body.tracks){
            const t=pc.getTransceivers().find(t=>t.mid===mid);
            if(t?.sender.track)await t.sender.replaceTrack(null);
          }
          return {tracks:body.tracks};
        }
        if(body.sessionDescription){
          await pc.setRemoteDescription(body.sessionDescription);
          if(action==='renegotiate')return {};
        }
        let tx;
        if(!body.sessionDescription){
          const ctx=window.context??=new AudioContext();
          await ctx.resume();
          tx=body.tracks.map(({sessionId})=>{
            const owner=sessions.get(sessionId);
            if(!owner.output){
              const stream=new MediaStream([owner.getReceivers()[0].track]);
              owner.audio=new Audio();owner.audio.muted=true;owner.audio.srcObject=stream;
              void owner.audio.play();
              owner.input=ctx.createMediaStreamSource(stream);
              owner.output=ctx.createMediaStreamDestination();
              owner.input.connect(owner.output);
            }
            return pc.addTransceiver(owner.output.stream.getAudioTracks()[0],{direction:'sendonly'});
          });
        }
        await pc.setLocalDescription();
        const end=performance.now()+4000;
        while(pc.iceGatheringState!=='complete'&&performance.now()<end)await new Promise(r=>setTimeout(r,10));
        return {sessionDescription:pc.localDescription.toJSON(),requiresImmediateRenegotiation:!!tx,
          tracks:body.tracks.map((t,i)=>({...t,mid:tx?.[i].mid??t.mid}))};
      },{id,action,body});
    }
  };
}
