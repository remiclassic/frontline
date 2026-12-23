import {it,expect} from 'vitest'
import {SpeechTrack,shapes} from '../src/render/creatures/SpeechTrack'
const audio=()=>({currentTime:0,paused:false,ended:false,seeking:false,currentSrc:'fixture'})
it('follows clock through seek, pause, replay, source change and stop',()=>{
 const a=audio(),track=new SpeechTrack()
 track.play(a,shapes.map((key,time)=>({time,pose:{[key]:1}})))
 shapes.forEach((k,i)=>{a.currentTime=i;expect(track.sample()).toEqual({[k]:1})})
 a.currentTime=.25
 expect(track.sample()).toMatchObject({MBP:.75,FV:.25})
 for(const k of ['paused','seeking','ended'] as const){
   a[k]=true;expect(track.sample()).toEqual({});a[k]=false
 }
 a.currentTime=0;expect(track.sample()).toEqual({MBP:1})
 a.currentSrc='other';expect(track.sample()).toEqual({})
 track.stop();expect(track.sample()).toBeUndefined()
})
it('rejects invalid timing and weights',()=>{
 for(const pose of [{AA:NaN},{OH:1,EE:.5},{OO:-1}])expect(()=>new SpeechTrack().play(audio(),[{time:0,pose}])).toThrow()
 expect(()=>new SpeechTrack().play(audio(),[{time:1,pose:{}},{time:1,pose:{}}])).toThrow()
})
