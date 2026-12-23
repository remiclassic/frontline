from pathlib import Path
def edit(f,a,b):
 p=Path('src/'+f+'.ts');s=p.read_text('utf8');assert a in s,a;p.write_text(s.replace(a,b,1),'utf8')
c='render/creatures/'
edit(c+'Rivet',' readonly speech=',""" readonly ready:Promise<void>
 readonly speech=""")
edit(c+'Rivet','   load().then(base=>{','   this.ready=load().then(base=>{')
edit('render/Views','  prepareCloseActor() {',"""  async prepareRivet(){
    this.prepareCloseActor()
    const rig=this.actor(this.m.player)?.rig
    if(!(rig instanceof CharacterRig)||!rig.rivet)return
    let timer:number|undefined
    try{
      await Promise.race([rig.rivet.ready,new Promise<void>(resolve=>{timer=window.setTimeout(resolve,4500)})])
    }finally{clearTimeout(timer)}
  }
  prepareCloseActor() {""")
edit('Game',"      const parallel = staged && !new URLSearchParams(location.search).has('nowarm');","""      const params=new URLSearchParams(location.search)
      const warmEngineer=this.choice.cls==='engineer' && !(import.meta.env.DEV && params.has('r07native'))
      const parallel = (staged||warmEngineer) && !params.has('nowarm');""")
edit('Game','          await this.gr.prewarm(true);',"""          if(warmEngineer)await this.views?.prepareRivet();
          await this.gr.prewarm(true);""")
