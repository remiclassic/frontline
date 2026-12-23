exec(open('warm.py').read().split("edit(c+'Rivet'")[0])
edit(c+'RivetLook','accents[style.pigment]',"({...accents,chocolate:0x693725})[style.pigment]")
edit(c+'SpeechTrack','  play(audio:Clock,frames:Key[]){',"""  // R07 labs store cues as [seconds, name]. A cue is a peak, not an interval.
  playCues(audio:Clock,cues:readonly (readonly [number,string])[]){
    this.stop()
    this.play(audio,cues.map(([time,name])=>({
      time,pose:name==='Rest'?{}:{[name]:1}
    })))
  }
  play(audio:Clock,frames:Key[]){""")
edit(c+'SpeechTrack','    const i=keys.findIndex(k=>k.time>=t)','''    let lo=0,hi=keys.length
    while(lo<hi){
      const mid=(lo+hi)>>>1
      if(keys[mid].time<t)lo=mid+1
      else hi=mid
    }
    const i=lo===keys.length?-1:lo''')
edit(c+'Rivet','   this.look.dispose()',"""   this.look.dispose()""")
