exec(open('patch.py').read().split("edit(c+'Faces'")[0])
edit(c+'Rivet','import {SpeechTrack',"""import {defaults,type Appearance} from '../../core/Captain'
import {SpeechTrack""")
edit(c+'Rivet','let template:',"""// A Captain's chosen facial details always take precedence over the stock sculpt.
const faceOptions=['gender','face','whiskers','coat','secondary','pattern','marking','left','right','ears','cheeks','hood','notch','scar','earring','eyewear','tuft','ornament','keepsake'] as const
export function stockFace(style?:Appearance){
 return !style || (style.species==='otter' && faceOptions.every(k=>style[k]===undefined||style[k]===defaults[k]))
}
let template:""")
edit(c+'Rivet','if(!dict||!shapes.every',"""if(![...shapes,'Blink','Half','Brow','Frown','Jaw'].every""")
edit(c+'Rivet',' voiceMotion=false',""" voiceMotion=false
 activity(t:number,reduced:boolean,active:boolean){
   this.voiceMotion=active
   this.update(false,active?(reduced?.15:.24+.12*Math.sin(t*23)+.06*Math.sin(t*41)):0)
 }""")
edit(c+'CharacterRig','import {Rivet}', 'import {Rivet,stockFace}')
edit(c+'CharacterRig',"!variant && !s.captain &&","!variant && stockFace(s.captain) &&")
edit('warcamp/VoiceChat','export class VoiceChat{',"""export class VoiceChat{
  animateRivet=false;""")
edit('warcamp/VoiceChat','      const privacy=host.querySelector',"""      const motion=document.createElement('label'),toggle=document.createElement('input');
      toggle.type='checkbox';toggle.checked=this.animateRivet;
      toggle.onchange=()=>{this.animateRivet=toggle.checked;};
      motion.append(toggle,' Animate Rivet when teammates speak (approximate)');
      host.querySelector('details')!.append(motion);
      const privacy=host.querySelector""")
edit('warcamp/FirstBattle','  private views:EntityViews;',"""  rivetVoice?:Pick<import('./VoiceChat').VoiceChat,'animateRivet'|'speaking'>;
  private views:EntityViews;""")
edit('warcamp/LiveCamp','      this.first.tick(dt,',"""      this.first.rivetVoice=this.away?.voice??this.voice;
      this.first.tick(dt,""")
edit('warcamp/FirstBattle','    this.views.update(dt,this.camera);',"""    this.views.update(dt,this.camera);
    if(this.rivetVoice?.animateRivet){
      m.soldiers.forEach((s,i)=>{
        if(s.cls!=='engineer'||s===p||s.team!==p.team||s.state!=='alive')return;
        const rig=this.views.actor(s)?.rig;
        if(rig&&'rivet' in rig){
          const id=f.players[i]?.[0];
          (rig as import('../render/creatures/CharacterRig').CharacterRig).rivet?.activity(
            m.time,this.views.reducedMotion,!!id&&!!this.rivetVoice?.speaking(id));
        }
      });
    }""")
edit('main','    game.startMatch(true)',"""    game.startMatch(true)
    const q=new URLSearchParams(location.search)
    if(q.has('r07view')){
      const style=document.createElement('style')
      style.textContent='body *:not(#game):not(:has(#game)){visibility:hidden!important} #game{visibility:visible!important}'
      document.head.append(style)
      const gr=game.gr,render=gr.render.bind(gr),cam=gr.camera
      const pos=cam.position.clone(),rot=cam.quaternion.clone(),target=pos.clone()
      gr.render=(...args)=>{
        const m=game.match,rig=m&&game.views?.actor(m.player)?.rig
        if(!rig||!m?.player.showBody)return render(...args)
        const h=rig.joints.head
        const degrees=Number((window as any).r07angle??q.get('r07view'))
        const angle=Number.isFinite(degrees)?degrees*Math.PI/180:0
        pos.copy(cam.position);rot.copy(cam.quaternion)
        try{
          cam.position.copy(h.localToWorld(target.set(.66*Math.sin(angle),.14,-.66*Math.cos(angle))))
          cam.lookAt(h.localToWorld(target.set(0,.105,0)))
          return render(...args)
        }finally{cam.position.copy(pos);cam.quaternion.copy(rot);cam.updateMatrixWorld()}
      }
    }""")
