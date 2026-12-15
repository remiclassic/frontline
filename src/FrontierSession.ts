import type { Game } from './Game';
import { newRunId, settleFrontier } from './core/FrontierSave';
import { reliefTarget, settleRelief } from './core/FrontierCommission';
import type { Match } from './sim/Match';
import type { WildBeast, WildCue } from './sim/WildDirector';
import { WildView } from './render/WildView';
import { trailFor, trailStep, recordTrail } from './core/TideAtlas';
import { TrailEncounter } from './sim/TrailEncounter';
import { TrailView } from './render/TrailView';

/** One receipt per deployment. A successful handoff survives a quit, a
 * restart or an eventual defeat, without persisting anything still afield. */
export class FrontierSession {
  readonly view:WildView;
  private trail?:TrailView;
  private readonly id=newRunId();
  private sealed=false;
  saved=true;
  campaign?:string;
  constructor(private game:Game,private match:Match){
    const {audio,ui,access,effects}=game;
    this.view=new WildView(game,match);
    const f=match.frontier!,t=trailFor(f.order.map);
    if(t&&!f.order.commission&&!game.storyField&&!game.testing&&!game.spectate){
      const step=trailStep(t);
      if(step<t.steps.length){
        f.trail=new TrailEncounter(f,t,step,n=>recordTrail(t,n),(title,body)=>ui.toast(title,body,'f'));
        this.trail=new TrailView(game,f.trail);
      }
    }
    match.ev.on('wildBank',({s}:{s:Match['player']})=>{
      this.save(false);
      if(s.isPlayer)game.actionEffects?.reward(s.pos.x,s.pos.y,s.pos.z,0xa8efc2,1.4,game.settings.data.reducedMotion);
      if(f.order.commission&&s.isPlayer)ui.note(f.personal>=reliefTarget?
        'Relief cargo secured · Extract to resupply the settlement':'Relief · '+(reliefTarget-f.personal)+' more value needed');
    });
    match.ev.on('matchEnd',()=>{
      if(game.storyField)return;
      this.save(true);
      this.campaign??=settleRelief(f.order,f.personal,f.extracted);
    });
    match.ev.on('wildPickup',({pos,good}:{pos:Match['player']['pos'];good:string})=>{
      audio.pack();
      const heart=good==='heart';
      game.actionEffects?.reward(pos.x,pos.y,pos.z,heart?0xffd480:0xc2e4fa,heart?1.85:.82,game.settings.data.reducedMotion);
    });
    match.ev.on('wildBulletin',({title,body}:{title:string,body:string})=>{
      ui.toast(title,body,'f');
      audio.frontierCall(title==='Final extraction'?'final':'signal');
    });
    match.ev.on('wildCount',()=>audio.frontierCall('tick'));
    match.ev.on('wildCue',({cue,beast:b}:{cue:WildCue,beast:WildBeast})=>{
      const p=b.pos,d=p.distanceTo(match.player.pos);
      if(cue==='strike'||cue==='break'){
        if(d>100)return;
        if(d<65)effects.debris(p.x,p.y+.25,p.z,cue==='break'?0xf8bf62:0x957456,b.heavy?12:4);
        audio.play('thud','sfx',b.heavy?1.3:.55,b.heavy?.48:1.1,p.x,p.y,p.z,14,100);
        if(b.heavy&&d<35&&game.pc&&!game.settings.data.reducedMotion)
          game.pc.shake=Math.max(game.pc.shake,.53*(1-d/35));
        if(cue==='break')access.caption('wildBreak',b.name+' · armour cracked',p.x,p.z);
        return;
      }
      if(d>190)return;
      const swarm=cue==='swarm';
      if(!swarm&&(b.id==='thornback'||b.id==='stonemaw'||b.id==='frostfang'))audio.beast(b.id,p,cue==='fall');
      else audio.chitter(p,swarm,b.heavy||b.id==='ironclaw',cue==='fall');
      if(d<(b.heavy?150:52))access.caption(swarm?'wildPack':'wildCall',
        swarm?'A swarm is closing in':b.name+(cue==='fall'?' fell':' calls'),p.x,p.z);
    });
  }
  save(final:boolean){
    if(this.sealed||this.game.storyField)return;
    const f=this.match.frontier!;
    if(!this.match.player.spawnCount&&!f.scores.some(Boolean))return;
    const ok=settleFrontier({id:this.id,team:this.match.player.team,banks:f.banks,xp:f.xp,
      map:f.order.map,seen:[...f.seen],kills:f.kills,final});
    if(!ok&&this.saved)this.game.ui.note('Cargo save failed · Check local storage');
    this.sealed=ok&&final;
    this.saved=ok;
  }
  update(dt:number){
    this.view.update(dt);
    this.trail?.update(dt);
  }
  dispose(){
    this.trail?.dispose();
    this.save(true);
    this.view.dispose();
  }
}
