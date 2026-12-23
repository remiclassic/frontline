import type {Game} from '../Game';
import type {Walker} from './Walker';
import {arsenal,changeArsenal} from '../core/CampDiscoveries';
import {arsenalGear,arsenalIds,pressSeal,seals,unlockOrder,type ArsenalId} from '../core/BlackArsenal';
import {ArsenalVault,VAULT_SITE,VAULT_RACKS} from './ArsenalVault';
import {BlackGear} from './BlackGear';
import {ArsenalRaven} from './ArsenalRaven';
import {button,grid} from './Guide';
import './blackArsenal.css';

const etchings={
  Anvil:'M3 15H60L56 25H44L39 31V40L48 47V52H16V47L25 40V31L20 25H12ZM24 21H56',
  Chain:'M23 19L31 11Q43 -1 55 10Q65 20 53 32L44 41M41 45L33 53Q21 65 9 54Q-1 44 11 32L20 23M21 43L43 21',
  Raven:'M31 23L9 8L2 7L8 25L17 35L10 33L21 44L29 43L22 56L33 52L43 57L37 41L45 36L58 18L62 6L39 22L39 15L34 11L28 13L23 18L30 17Z',
  Blade:'M24 39L26 12L32 3L38 12L40 39ZM15 37L25 41H39L49 37M32 42V58M26 56H38'
};
const badge=(key:keyof typeof etchings)=>'<svg viewBox="0 0 64 64" aria-hidden="true"><path d="'+etchings[key]+'"/></svg>';
const slots={raven:'moon moth',pauldron:'Kettle Medal',sabre:'Last Round'} as Partial<Record<ArsenalId,string>>;

export class ArsenalDiscovery {
  readonly vault:ArsenalVault;
  private gear:BlackGear;
  private bird?:ArsenalRaven;
  private state=arsenal();
  private sequence:string[]=[];
  private flight=0;
  constructor(private game:Game,private walker:Walker){
    this.gear=new BlackGear(walker);
    this.vault=new ArsenalVault(game,walker);
    this.reload();
  }
  reload(){
    this.state=arsenal();
    this.gear.set(this.state.equipped);
    if(!this.state.equipped.includes('raven')){
      this.bird?.dispose();
      this.bird=undefined;
      this.flight=0;
    }
  }
  get destination(){
    if(!this.vault.inside)return {...VAULT_SITE,name:this.state.open?'Breaker’s Yard · Black Arsenal':'Breaker’s Yard · Sealed hatch'};
    const next=arsenalIds.find(id=>!this.state.owned.includes(id));
    return {...VAULT_RACKS[next??'exit'],name:next?arsenalGear[next].name:'Return to Warcamp'};
  }
  travel(){this.walker.teleport(VAULT_SITE.x,VAULT_SITE.z,VAULT_SITE.yaw);}
  get prompt(){
    if(!this.vault.inside)return this.vault.near()?(this.state.open?'Enter the Black Arsenal':'Inspect the iron seal'):undefined;
    const id=this.vault.action();
    if(!id)return;
    if(id==='exit')return 'Return to Warcamp';
    if(this.state.owned.includes(id))return (this.state.equipped.includes(id)?'Stow ':'Equip ')+arsenalGear[id].name;
    if(id==='raven')return this.state.owned.length===5?'Activate Rook':'Inspect raven · '+this.state.owned.length+'/5';
    return 'Recover '+arsenalGear[id].name;
  }
  use(){
    if(!this.vault.inside){
      if(!this.vault.near())return;
      if(!this.state.open){this.sequence=[];return 'seal';}
      this.vault.enter();
      return 'Black Arsenal · Search the racks. The workbench holds the last record.';
    }
    const id=this.vault.action();
    if(!id)return;
    if(id==='exit'){this.vault.leave();return 'Breaker’s Yard';}
    if(this.state.owned.includes(id))return this.wear(id);
    const result=changeArsenal('claim',id);
    if(result.ok){
      this.game.audio.play('clack','sfx',.7,.66);
      if(id==='raven'){this.game.audio.award();this.flight=3.6;}
    }
    this.reload();
    return result.message;
  }
  wear(id:string){
    const result=changeArsenal('wear',id);
    this.reload();
    if(id==='raven'&&this.state.equipped.includes('raven'))this.flight=3.6;
    return result.message;
  }
  scout(){
    if(!this.state.equipped.includes('raven'))return false;
    this.flight=3.6;
    this.game.audio.play('clack','sfx',.45,1.7);
    return true;
  }
  press(seal:string){
    if(!this.vault.near()||this.vault.inside||this.state.open)return;
    this.sequence=pressSeal(this.sequence,seal);
    this.game.audio.play(this.sequence.length?'clack':'thud','sfx',.55,.72+this.sequence.length*.16);
    if(!this.sequence.length)return 'Wrong strike. The tumblers reset.';
    if(this.sequence.length===unlockOrder.length){
      const result=changeArsenal('open',this.sequence.join('/'));
      this.sequence=[];
      this.reload();
      if(result.ok)this.game.audio.award();
      return result.message;
    }
  }
  get unlocked(){return this.state.open;}
  seal(){
    const keys=seals.map(s=>'<button data-camp="strike:'+s+'" aria-pressed="'+this.sequence.includes(s)+'">'+badge(s)+'<span>'+s+'</span></button>').join('');
    return '<article class="ba-file"><small>BREAKER’S YARD &nbsp; / &nbsp; HATCH 04</small><h3>Strike the four seals</h3>'+
      '<p>“On the anvil they forged a blade. It broke the chain. The raven flew free.”</p></article>'+
      '<div class="ba-keys">'+keys+'</div><div class="ba-progress" aria-live="polite">'+seals.map((_,i)=>'<span>'+(this.sequence[i]??'—')+'</span>').join('')+'</div>';
  }
  journal(){
    const {owned,equipped,open}=this.state,ready=owned.includes('raven');
    const intel=!open?'A salvage crew found a hatch beneath Breaker’s Yard. Four iron seals hold it shut.':
      !ready?'The company was erased from the rolls. Recover the five pieces of kit, then bring their records to the raven workbench.':
      'Rook carried the last roll call out of the vault. Every name survived.';
    const actions=this.vault.inside?button('close','Resume search','Follow the marker to the next rack','campaign')+button('vault-exit','Leave vault','Return to Breaker’s Yard'):
      button('vault-trip','Travel to hatch','Breaker’s Yard · East gate','play',true)+button('track:arsenal','Mark hatch','Follow the compass','campaign');
    const gear=arsenalIds.map(id=>{
      const item=arsenalGear[id],found=owned.includes(id),worn=equipped.includes(id);
      const detail=found?item.note:id==='raven'?'Restore five records at the racks.':'Recover in the vault.';
      return '<div class="ba-row"><div><b>'+item.name+'</b><small>'+item.slot+' · '+detail+'</small></div>'+
        (found?button('blackwear:'+id,worn?'Stow':'Equip',!worn&&slots[id]?'Replaces '+slots[id]:''):'<span>LOCKED</span>')+'</div>';
    }).join('');
    return '<article class="ba-file">'+badge('Raven')+'<small>RECOVERY LOG &nbsp; / &nbsp; '+owned.length+' OF 6</small><h3>The Black Arsenal</h3><p>'+intel+'</p></article>'+
      '<div class="wc-grid">'+actions+'</div>'+
      (equipped.includes('raven')&&!this.vault.inside?grid(button('rook-scout','Send Rook','Scout for unfinished discoveries','campaign')):'')+gear;
  }
  tick(dt:number,outside:boolean){
    this.vault.tick(dt,outside||this.vault.inside);
    const reduced=this.game.settings.data.reducedMotion;
    this.gear.tick(dt,reduced);
    if(!this.state.equipped.includes('raven'))return;
    const shoulder=this.walker.actor.leftShoulder;
    if(!shoulder.parent)return;
    const bird=this.bird??=new ArsenalRaven();
    const root=bird.root;
    if(root.parent!==shoulder.parent)shoulder.parent.add(root);
    this.flight=reduced?0:Math.max(0,this.flight-dt);
    const t=1-this.flight/3.6,arc=Math.sin(t*Math.PI),angle=t*Math.PI*2;
    const radius=this.vault.inside?.72:1.6;
    root.position.copy(shoulder.position);
    root.position.x-=.107+arc*(.68+radius*Math.cos(angle));
    root.position.y+=.12+arc*(this.vault.inside?.86:1.45);
    root.position.z+=.04-arc*(.74+radius*Math.sin(angle));
    root.rotation.set(-arc*.18,.55-angle,arc*.27,'YXZ');
    bird.tick(dt,this.flight>0&&t<.94,reduced);
  }
  dispose(){
    this.bird?.dispose();
    this.gear.dispose();
    this.vault.dispose();
  }
}
