import {livingEnabled} from '../living/Traits';
import type {LivingCamp} from '../living/LivingCamp';
import {Moonmuck} from './Moonmuck';
import * as T from 'three/webgpu';
import type {Game} from '../Game';
import {discover,quartermaster} from '../core/CampDiscoveries';
import {brassKey} from '../render/Keepsakes';
import {sharedMat} from '../world/Geo';
import {CampProps,DIG_SITE,POT_SITE} from './CampProps';
import {CampCompanions} from './CampCompanions';
import {MoonDiscovery} from './MoonDiscovery';
import {BridgeSalvage} from './BridgeSalvage';
import {ArsenalDiscovery} from './ArsenalDiscovery';
import {tableSpot,type CraftStation} from './CraftTables';
import {gatherSite} from './GatherSites';
import {button,grid} from './Guide';
import type {Walker} from './Walker';

const prompts={
  pickup:'Pick up cracked pot',throw:'Throw pot',key:'Take brass key',
  dig:'Dig up the supply box',repair:'Repair the Little Quartermaster',
  read:'Read Clover’s notes',follow:'Follow the moon moth',meet:'Hold still for the moon moth',recall:'Call the moon moth'
};

export class CampFinds {
  readonly moon:MoonDiscovery;
  readonly salvage:BridgeSalvage;
  readonly arsenal:ArsenalDiscovery;
  readonly muck:Moonmuck;
  selection:'muck'|'find'|'moon'|'salvage'|'arsenal'='find';
  living?:LivingCamp;
  private disposed=false;
  private state=quartermaster();
  private props:CampProps;
  private companions:CampCompanions;
  private key?:T.Mesh;
  private elapsed=0;
  constructor(private game:Game,private walker:Walker){
    if(livingEnabled())void import('../living/LivingCamp').then(({LivingCamp})=>{
      if(!this.disposed)this.living=new LivingCamp(game,walker);
    });
    this.muck=new Moonmuck(game,walker);
    this.props=new CampProps(game,walker);
    this.companions=new CampCompanions(game,walker);
    this.moon=new MoonDiscovery(game,walker);
    this.salvage=new BridgeSalvage(game,walker);
    this.arsenal=new ArsenalDiscovery(game,walker);
  }
  reload(){
    this.muck.reload();
    this.moon.reload();
    this.salvage.reload();
    this.arsenal.reload();
    const next=quartermaster();
    if(next.cosmetic!==this.state.cosmetic)this.walker.clearHands();
    this.state=next;
  }
  get destination(){
    const q=this.state;
    const drop=this.props.keyPosition;
    if(q.stage==='hidden'&&drop)return {x:drop.x,z:drop.z,name:'Brass key'};
    if(q.stage==='hidden')return {...POT_SITE,name:'Copper Acorn · Cracked pot'};
    if(q.stage==='key')return {...DIG_SITE,name:'Mill Grove · Marked tree'};
    if(q.stage==='dug')return q.parts?{...tableSpot('smith'),name:'Armory · Smith’s bench'}:gatherSite('scrap1');
  }
  private action(bench?:CraftStation){
    return this.props.action()??this.moon.action()??(bench==='smith'&&this.state.stage==='dug'&&this.state.parts?'repair':undefined);
  }
  prompt(bench?:CraftStation){
    if(this.living?.carrying)return this.living.prompt();
    const a=this.action(bench);
    return a?prompts[a]:this.muck.prompt()||this.living?.prompt();
  }
  use(bench?:CraftStation){
    if(this.living?.carrying)return {ok:true,message:this.living.use(),track:false};
    const a=this.action(bench);
    if(!a){
      const result=this.muck.use();
      if(result?.ok){this.selection='muck';return {...result,openMuck:true};}
      if(!result&&this.living?.prompt()){
        const message=this.living.use();
        if(this.state.stage==='dug'&&!this.state.parts)this.state=quartermaster();
        return {ok:true,message,track:false};
      }
      return result;
    }
    if(a==='read'||a==='follow'||a==='meet'||a==='recall'){
      this.selection='moon';
      if(a==='read')return {openBook:true as const};
      const result=this.moon.use(a);
      this.arsenal.reload();
      return result;
    }
    this.selection='find';
    if(a!=='repair')this.props.interact();
    if(a==='pickup'||a==='throw'){
      this.game.audio.play('thud','sfx',.32,a==='pickup'?1.3:.78);
      return {ok:true,message:a==='pickup'?'Something rattles inside.':'Listen for the brass key.',track:a==='throw'};
    }
    const result=discover(a);
    this.reload();
    if(result.ok){
      this.game.audio.award();
      if(a==='dig'||a==='key')this.living?.discover(a==='dig'?12:10);
    }
    return {...result,track:result.ok};
  }
  toggle(slot:string){
    if(slot==='moth'){
      const message=this.moon.toggle();
      this.arsenal.reload();
      return message;
    }
    if(slot!=='companion'&&slot!=='cosmetic')return '';
    const result=discover(slot);
    this.reload();
    return result.message;
  }
  journal(){
    this.reload();
    const tabs='<nav class="wc-find-tabs" aria-label="Field notes">'+
      '<button data-camp="notes:find" aria-pressed="'+(this.selection==='find')+'">The Little Quartermaster</button>'+
      '<button data-camp="notes:moon" aria-pressed="'+(this.selection==='moon')+'">The Fortieth Moon</button>'+
      '<button data-camp="notes:salvage" aria-pressed="'+(this.selection==='salvage')+'">The Kettle Medal</button>'+
      '<button data-camp="notes:arsenal" aria-pressed="'+(this.selection==='arsenal')+'">The Black Arsenal</button>'+
      '<button data-camp="notes:muck" aria-pressed="'+(this.selection==='muck')+'">Moonmuck</button></nav>';
    if(this.selection==='muck')return tabs+this.muck.journal();
    if(this.selection==='arsenal')return tabs+this.arsenal.journal();
    if(this.selection==='salvage')return tabs+this.salvage.journal();
    if(this.selection==='moon')return tabs+this.moon.journal();
    const q=this.state,done=q.stage==='repaired',target=this.destination;
    const story=q.stage==='hidden'?'Pip heard a rattle while sweeping the tavern steps.':
      q.stage==='key'?'A little brass key. Someone scratched a tree into its bow.':
      !done?'A clockwork mouse in a quartermaster’s cap lay curled in the supply box. Its spring has snapped.':
      'His first act on returning to duty was to count the buttons on my coat. His second was a salute.';
    return tabs+'<article class="wc-find"><small>FIELD NOTES &nbsp; / &nbsp; 01</small><h3>The Little Quartermaster</h3><p>'+story+'</p><strong>'+
      (done&&!q.companion?'Off duty at home.':q.hint)+'</strong></article>'+
      (target?button('track:find','Track discovery',target.name,'campaign',true):'')+
      grid(...[
        q.stage!=='hidden'?button('find:cosmetic',q.cosmetic?'Put away brass key':'Wear brass key',livingEnabled()?'Camp belt · Firearms · Mech cockpit':'Camp belt · First-person firearms','custom'):'',
        done?button('find:companion',q.companion?'Send home':'Call to duty','Little Quartermaster · Camp companion','custom'):''
      ].filter(Boolean));
  }
  tick(dt:number,outside:boolean,follow:boolean){
    const q=this.state;
    this.muck.root.visible=outside;
    this.muck.cellar.tick(this.muck.encounter?0:dt);
    this.living?.tick(dt,outside&&follow);
    this.props.tick(dt,q.stage==='hidden'?'pot':q.stage==='key'?'dig':'done',outside);
    this.companions.tick(dt,outside&&follow&&q.companion);
    this.moon.tick(dt,outside);
    this.salvage.tick(dt,outside);
    this.arsenal.tick(dt,outside);
    if(!q.cosmetic){this.key?.removeFromParent();return;}
    if(!this.key){
      this.key=new T.Mesh(brassKey(),sharedMat);
      this.key.name='Quartermaster’s key';
      this.key.position.set(.215,.049,.175);
      this.key.scale.setScalar(1.48);
    }
    const socket=this.walker.actor.beltSocket;
    if(this.key.parent!==socket)socket.add(this.key);
    this.elapsed+=dt;
    this.key.rotation.set(-.18,.62,this.game.settings.data.reducedMotion?0:.1*Math.sin(this.elapsed*4));
  }
  dispose(){
    this.disposed=true;this.living?.dispose();
    this.arsenal.dispose();
    this.salvage.dispose();
    this.moon.dispose();
    this.key?.removeFromParent();
    this.key?.geometry.dispose();
    this.muck.dispose();
    this.props.dispose();
    this.companions.dispose();
  }
}
