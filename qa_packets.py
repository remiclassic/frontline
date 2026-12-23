from compare import *
import base64
root=Path('../RivetHumanQA')
with sync_playwright() as pw:
 b=launch(pw)
 p=open_game(b,'new','gl','&r07view=0')
 p.mouse.click(230,270)
 print(p.evaluate("""async ([wav,cues])=>{
 const {VoiceChat}=await import('/src/warcamp/VoiceChat.ts')
 const r=rig().rivet,track=r.speech,mesh=r.parts.find(x=>'AA' in x.morphTargetDictionary)
 const values=()=>Object.fromEntries(['MBP','FV','AA','EE','OH','OO','SS','TD','Jaw'].map(k=>[k,mesh.morphTargetInfluences[mesh.morphTargetDictionary[k]]]))
 const max=()=>Math.max(...Object.values(values()))
 const settle=async()=>{await frame();await frame()}
 const bytes=Uint8Array.from(atob(wav),c=>c.charCodeAt(0))
 const audio=new Audio(URL.createObjectURL(new Blob([bytes],{type:'audio/wav'})))
 audio.muted=true
 await new Promise((ok,no)=>{audio.onloadedmetadata=ok;audio.onerror=no})
 window.spoken=audio
 track.playCues(audio,cues)
 await audio.play()
 const log=[]
 let pause,seek,replay,interruption,ended,err=0
 const orig=r.update.bind(r)
 r.update=(...args)=>{
   const t=audio.currentTime
   orig(...args)
   if(!audio.paused&&!audio.seeking&&!audio.ended){
      const v=values(),i=cues.findIndex(x=>x[0]>=t)
      const target={}
      if(i>0){
        const [s,a]=cues[i-1],[e,b]=cues[i],f=(t-s)/(e-s)
        target[a]=1-f;target[b]=(target[b]||0)+f
      }
      for(const k in v)err=Math.max(err,Math.abs(v[k]-(target[k]||0)))
      log.push([t,v])
   }
 }
 while(!audio.ended&&audio.currentTime<1.2)await frame()
 audio.pause();await settle();pause=max()
 audio.currentTime=3.15;await audio.play();await settle();seek=[audio.currentTime,values()]
 while(!audio.ended)await frame()
 await settle();ended=max()
 audio.currentTime=0;await audio.play();while(audio.currentTime<.6)await frame()
 replay=[audio.currentTime,values()]
 r.update=orig;track.stop();await settle();interruption=max();audio.pause()
 URL.revokeObjectURL(audio.src)
 window.trace=log
 const ctx=new AudioContext({sinkId:{type:'none'}})
 await ctx.resume()
 const data=await ctx.decodeAudioData(bytes.buffer)
 const pcm=data.getChannelData(0)
 const chat=new VoiceChat(()=>{throw Error('unexpected outbound')},'ws://127.0.0.1:1')
 Object.assign(chat,{ctx,ready:true,room:'test',rev:1,names:new Map([['qa','QA']])})
 const packet=source=>chat.play({room:'test',rev:1,id:'qa',channel:'team',volume:.8,audio:source})
 const samples=new Uint8Array(320).fill(128)
 packet(samples)
 const off=chat.rivetLevel('qa')
 chat.animateRivet=true
 let count=0,active=0,silent=0,peak=0
 const rows=[]
 const start=ctx.currentTime
 const play=()=>{
    const t=ctx.currentTime-start
    const q=Math.floor(t/.04)
    if(q===count-1)return
    count=q+1
    for(let j=0;j<320;j++){
      const x=pcm[Math.floor((q*320+j)*data.sampleRate/8000)]||0
      samples[j]=128+Math.round(127*Math.sign(x)*Math.log1p(255*Math.abs(x))/Math.log(256))
    }
    packet(samples)
 }
 const timer=setInterval(play,8)
 const render=gr.render.bind(gr)
 gr.render=(...args)=>{
   const level=chat.rivetLevel('qa')
   r.update(false,.55*level)
   const jaw=values().Jaw
   rows.push([ctx.currentTime-start,level,jaw])
   if(jaw>.001)active++;else silent++
   peak=Math.max(peak,jaw)
   return render(...args)
 }
 while(ctx.currentTime-start<data.duration+.7)await frame()
 clearInterval(timer);await settle();const rest=max()
 chat.animateRivet=false;await settle();const disabled=max()

 chat.animateRivet=true
 samples.fill(207);packet(samples)
 if(!chat.mouth.get('qa')?.length)throw Error('no queued activity')
 chat.level('qa',0)
 await settle()
 const muted=[max(),chat.rivetLevel('qa'),chat.mouth.size,chat.pending.size]
 chat.play({room:'test',rev:chat.rev,id:'qa',channel:'team',volume:.8,audio:samples})
 if(chat.mouth.size||chat.pending.size||muted.some(Boolean))throw Error('muted activity')
 chat.level('qa',1)
 chat.play({room:'test',rev:chat.rev,id:'qa',channel:'team',volume:.8,audio:samples})
 if(!chat.mouth.size||chat.rivetLevel('unknown'))throw Error('isolation')
 chat.disable()
 await settle()
 const disconnected=[max(),chat.rivetLevel('qa'),chat.pending.size,chat.mouth.size]
 if(disconnected.some(Boolean)||!active||!silent||rest||disabled||off||err>.001||pause||interruption||ended)throw Error('neutral failure')
 gr.render=render
 
 window.voiceRows=rows
 return {muted,disconnected,pause,seek,replay,interruption,ended,err,frames:log.length,active,silent,peak,rest,disabled,off,count,duration:data.duration}
 }""",[base64.b64encode((root/'speech.wav').read_bytes()).decode(),json.loads((root/'cues.json').read_text())]))
 Path('head-qa/speaker-data.json').write_text(json.dumps(p.evaluate('()=>({clock:trace,voice:voiceRows})')))
 b.close()
