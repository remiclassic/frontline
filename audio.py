exec(open('warm.py').read().split("edit(c+'Rivet'")[0])
edit('warcamp/VoiceChat','  animateRivet=false;',"""  animateRivet=false;
  private readonly mouth=new Map<string,{start:number,end:number,level:number}[]>();
  rivetLevel(id:string){
    const ctx=this.ctx
    if(!this.animateRivet||!ctx||ctx.state!=='running'||!this.ready||document.hidden)return 0
    if(this.sfu)return this.speaking(id)?.55:0
    const queue=this.mouth.get(id)
    if(!queue)return 0
    while(queue.length&&queue[0].end<=ctx.currentTime)queue.shift()
    return queue.length&&queue[0].start<=ctx.currentTime?queue[0].level:0
  }""")
edit('warcamp/VoiceChat','    if(energy/samples.length>0.000025)this.indicate(m.id,m.channel);',"""    if(this.animateRivet){
      const queue=this.mouth.get(m.id)??[]
      const rms=Math.sqrt(energy/samples.length)
      queue.push({start,end:start+.04,level:gain.gain.value>0?Math.min(1,Math.max(0,rms-.005)*10):0})
      this.mouth.set(m.id,queue.slice(-6))
    }
    this.indicate(m.id,m.channel);""")
p=Path('src/warcamp/VoiceChat.ts')
p.write_text(p.read_text('utf8').replace('this.talking.clear();','this.talking.clear();this.mouth.clear();').replace('this.talking.delete(packet.reset);','this.talking.delete(packet.reset);this.mouth.delete(packet.reset);').replace('this.animateRivet=toggle.checked;','this.animateRivet=toggle.checked;this.mouth.clear();'),'utf8')
edit('warcamp/FirstBattle',"'animateRivet'|'speaking'","'animateRivet'|'rivetLevel'")
edit('warcamp/FirstBattle',"""?.activity(
            m.time,this.views.reducedMotion,!!id&&!!this.rivetVoice?.speaking(id));""","""?.update(false,
            (this.views.reducedMotion?.15:.55)*(id?this.rivetVoice?.rivetLevel(id)??0:0));""")
