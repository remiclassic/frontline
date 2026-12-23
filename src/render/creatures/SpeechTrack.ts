export const shapes=['MBP','FV','AA','EE','OH','OO','SS','TD'] as const
type Pose=Partial<Record<typeof shapes[number],number>>
export interface Key { time:number; pose:Pose }
export type Clock=Pick<HTMLMediaElement,'paused'|'ended'|'currentTime'|'seeking'|'currentSrc'>
export class SpeechTrack {
  private active?:{audio:Clock;src:string;keys:Key[]}
  // R07 labs store cues as [seconds, name]. A cue is a peak, not an interval.
  playCues(audio:Clock,cues:readonly (readonly [number,string])[]){
    this.stop()
    this.play(audio,cues.map(([time,name])=>({
      time,pose:name==='Rest'?{}:{[name]:1}
    })))
  }
  play(audio:Clock,frames:Key[]){
    this.stop()
    let previous=-1
    const keys=frames.map(({time,pose})=>{
      if(!Number.isFinite(time)||time<0||time<=previous)throw Error('Expected increasing cue seconds')
      previous=time
      let sum=0
      for(const [name,w] of Object.entries(pose)){
        if(!shapes.some(k=>k===name)||!Number.isFinite(w)||w<0||w>1)throw Error('Invalid R07 weight')
        sum+=w
      }
      if(sum>1.000001)throw Error('Overdriven blend')
      return {time,pose:{...pose}}
    })
    this.active={audio,src:audio.currentSrc,keys}
  }
  stop(){this.active=undefined}
  sample():Pose|undefined{
    if(!this.active)return
    const {audio,src,keys}=this.active
    if(src!==audio.currentSrc){this.stop();return {}}
    const t=audio.currentTime
    if(audio.ended||audio.paused||audio.seeking||!Number.isFinite(t))return {}
    let lo=0,hi=keys.length
    while(lo<hi){
      const mid=(lo+hi)>>>1
      if(keys[mid].time<t)lo=mid+1
      else hi=mid
    }
    const i=lo===keys.length?-1:lo
    if(i<0)return {}
    const b=keys[i]
    if(t===b.time)return b.pose
    if(!i)return {}
    const a=keys[i-1],f=(t-a.time)/(b.time-a.time),p:Pose={}
    for(const k of shapes)p[k]=(1-f)*(a.pose[k]??0)+f*(b.pose[k]??0)
    return p
  }
}
