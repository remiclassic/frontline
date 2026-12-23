exec(open('patch.py').read().split("edit(c+'Faces'")[0])
edit(c+'CharacterRig','suspendGear=true) {','suspendGear=true, allowRivet=true) {')
edit(c+'CharacterRig',"if(character==='otter' && s.cls","if(allowRivet && character==='otter' && s.cls")
edit('warcamp/CampActor',"faction:FactionId='nwc') {","faction:FactionId='nwc', allowRivet=hero||s.name==='Rivet') {")
edit('warcamp/CampActor','model?.kit,false);','model?.kit,false,allowRivet);')
edit('warcamp/CampActor',"remote?:import('../core/Captain').Captain) {","remote?:import('../core/Captain').Captain, allowRivet=hero) {")
edit('warcamp/CampActor','new CampRig(s,look,hero,false,model);','new CampRig(s,look,hero,false,model,undefined,allowRivet);')
edit('warcamp/Residents',"i+11,cls,null,false,model);","i+11,cls,null,false,model,undefined,person.name==='Rivet');")
edit('warcamp/Residents',"old.soldier.id,c.cls,outfit);","old.soldier.id,c.cls,outfit,false,undefined,undefined,q.person.name==='Rivet');")
edit('render/HonorActors','model,TEAMS[s.team].faction);','model,TEAMS[s.team].faction,!!m);')
# The screen owns the utterance and can cancel it between callbacks. No text or audio leaves this path.
edit('ui/QuayFilm','type Stage<S extends string,V extends string>={render:', 'type Stage<S extends string,V extends string>={rivetNarration?:boolean,render:')
edit('ui/QuayFilm','  private silence() {','  private silence() {\n    if(this.stage)this.stage.rivetNarration=undefined;')
edit('ui/QuayFilm','    u.onend=u.onerror=()=>{if(this.speaking===u)this.speaking=undefined};',"""    const motion=(active:boolean)=>{
      if(this.speaking===u&&this.stage)this.stage.rivetNarration=active;
    };
    motion(false);
    u.onstart=u.onresume=()=>motion(true);
    u.onpause=()=>motion(false);
    u.onend=u.onerror=()=>{motion(false);if(this.speaking===u)this.speaking=undefined};""")
edit('render/QuayStage','  private rivet?:Actor;', '  rivetNarration?:boolean;\n  private rivet?:Actor;')
edit('render/QuayStage','  }\n  private reach(a:Actor',"""    if(r.rivet&&this.rivetNarration!==undefined)r.rivet.activity(t,this.reduced,talk&&this.rivetNarration);
  }
  private reach(a:Actor""")
edit('render/BlackwakeStage','  private pose(a:Actor','  rivetNarration?:boolean;\n  private pose(a:Actor')
edit('render/BlackwakeStage','this.reduced,false,ground,2.2*this.phase);',"""this.reduced,false,ground,2.2*this.phase);
    if(r.rivet&&this.rivetNarration!==undefined)r.rivet.activity(t,this.reduced,voice===b.name&&this.rivetNarration);""")
# Camp social poses use their authored jaw. Activity is overlaid only for the enabled speaker.
edit('warcamp/CampActor','this.rivet?.update(sleeping,Math.max(pose.jaw,this.rivet.voiceMotion?jaw:0))','this.rivet?.update(sleeping,pose.jaw)')
edit(c+'Rivet',' voiceMotion=false\n','')
edit(c+'Rivet','   this.voiceMotion=active\n','')
edit(c+'Rivet','   }).catch(e=>console.warn(\'Using native Rivet\',e))',"""   }).catch(e=>{
     this.dispose()
     console.warn('Using native Rivet',e)
   })""")
edit(c+'Rivet','   this.disposed=true','   if(this.disposed)return\n   this.disposed=true')
edit(c+'Rivet','   if(!this.model||!this.near)return','   if(!this.model||!this.near||this.disposed)return')
edit(c+'Rivet','   const group=new T.Group()',"""   model.traverse(n=>{if((n as T.Mesh).isMesh)n.castShadow=head.castShadow})
     const group=new T.Group()""")
edit(c+'Rivet',"for(const k of hat==='standard'?[hat]:['lower',hat])group.add(new T.Mesh(gear(k),head.material))","""for(const k of hat==='standard'?[hat]:['lower',hat]){
       const piece=new T.Mesh(gear(k),head.material)
       piece.castShadow=head.castShadow
       group.add(piece)
     }""")
