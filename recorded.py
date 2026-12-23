exec(open('warm.py').read().split("edit(c+'Rivet'")[0])
edit(c+'Rivet',"const faceOptions=['silk','gender'","const faceOptions=['gender'")
edit('ui/QuayFilm','type Stage<S extends string,V extends string>={rivetNarration?:boolean,',"""import type {SpeechTrack} from '../render/creatures/SpeechTrack'
type Stage<S extends string,V extends string>={rivetSpeech?:(speaker:string)=>SpeechTrack|undefined,rivetNarration?:boolean,""")
edit('render/QuayStage','  rivetNarration?:boolean;',"""  rivetSpeech(speaker:string){
    const actor=speaker==='Captain'?this.captain:speaker==='Rivet'?this.rivet:undefined
    return actor?.rig.rivet?.speech
  }
  rivetNarration?:boolean;""")
edit('render/BlackwakeStage','  rivetNarration?:boolean;',"""  rivetSpeech(speaker:string){
    const actor=speaker==='Captain'?this.hero:speaker==='Rivet'?this.ally:undefined
    return actor?.rig.rivet?.speech
  }
  rivetNarration?:boolean;""")
edit('ui/QuayFilm','  private silence() {',"""  private recording?:{media:HTMLAudioElement,track:SpeechTrack,listeners:AbortController}
  // An authored take is scoped to the exact current line. Loading and choosing the
  // recording is the caller's responsibility. Never infer phonemes from a caption.
  async playRecording(line:string,media:HTMLAudioElement,cues:readonly (readonly [number,string])[]){
    const [,,role,text]=this.beat
    const track=this.stage?.rivetSpeech?.(role)
    if(this.ended||!track||line!==text||media.readyState<1||!media.currentSrc)return false
    this.silence()
    track.playCues(media,cues)
    const listeners=new AbortController(), take=this.recording={media,track,listeners}
    const end=()=>{
      if(this.recording!==take)return
      this.silence()
      if(this.stage)this.stage.rivetNarration=false
    }
    for(const event of ['ended','error','emptied','abort'])media.addEventListener(event,end,{signal:listeners.signal})
    media.currentTime=0
    media.loop=false
    media.volume=this.g.settings.data.master*this.g.settings.data.radio
    try{await media.play();return this.recording===take}
    catch{end();return false}
  }
  private silence() {
    if(this.recording){
      const {listeners,track,media}=this.recording
      this.recording=undefined
      listeners.abort()
      media.pause()
      track.stop()
    }""")
edit('ui/QuayFilm','if(this.auto&&!this.speaking&&this.age>=seconds)','if(this.auto&&!this.speaking&&!this.recording&&this.age>=seconds)')
