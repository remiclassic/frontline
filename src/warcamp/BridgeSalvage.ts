import type {Game} from '../Game';
import {recoverRelic,relics,salvage,wearRelic,type RelicId} from '../core/CampDiscoveries';
import {button,grid} from './Guide';
import {MagnetRig,MAGNET_SITE} from './MagnetRig';
import {RelicGear} from './RelicArt';
import {nextContact,riverOrder,Winch} from './Winch';
import type {Walker} from './Walker';
import './salvage.css';

const locations={casing:'Left belt',anchor:'Left shoulder',fang:'Right hip',kettle:'Right shoulder'};
const marks={
  casing:'M18 7H30V12L33 17V39H15V17L18 12ZM14 39H34V43H14ZM21 18V34M15 21H33',
  anchor:'M24 14A5 5 0 1 0 24 4A5 5 0 1 0 24 14M24 14V42M13 18H35M6 26Q7 38 24 42Q41 38 42 26M5 33L6 25L14 30M43 33L42 25L34 30',
  fang:'M7 41L16 32M10 26L22 38M15 27L29 10L43 4L36 20L21 33ZM18 30L36 13M5 38L10 43',
  kettle:'M10 4H38L31 17H17ZM19 4L22 16M29 4L26 16M24 44A14 14 0 1 0 24 16A14 14 0 1 0 24 44M16 29H32L29 36H19ZM18 29Q24 18 30 29'
};
const reports=[
  'A field hospital had to cross under fire. The cook took charge of the crossing. Start beneath the south rail.',
  'A spent round. HOLD is stamped in the brass. The next contact is buried in the chain bed.',
  'The chain parted at the weld’s edge. Drag the channel where the river caught the wreckage.',
  'Black steel. Beneath it, one last signal. The cook’s medal is still down there.',
  'The cook moved a field hospital across the river. The citation names one person. The back of the medal names every stretcher crew.'
];
const record=(id:RelicId)=>relics.find(r=>r.id===id)!;

export class BridgeSalvage {
  readonly destination={...MAGNET_SITE,name:'East Bridge · Salvage winch'};
  readonly winch=new Winch();
  private rig:MagnetRig;
  private gear:RelicGear;
  private collection=salvage();
  private first=false;
  private pitch=0;
  private id:RelicId='casing';
  private practice=0;
  private peak=0;
  private result='';
  active=false;
  constructor(private g:Game,private w:Walker){
    this.rig=new MagnetRig(g,w);
    this.gear=new RelicGear(w);
    this.gear.set(this.collection.equipped);
  }
  reload(){
    this.collection=salvage();
    this.gear.set(this.collection.equipped);
  }
  near(){return this.rig.near();}
  visit(){
    this.w.teleport(MAGNET_SITE.x,MAGNET_SITE.z,MAGNET_SITE.yaw,2.15);
    this.w.pitch=-.32;
  }
  start(){
    if(this.active||!this.near())return;
    this.first=this.w.first;
    this.pitch=this.w.pitch;
    this.w.poseFirst(false);
    this.visit();
    this.w.pitch=-.41;
    this.active=true;
    this.reload();
    this.act();
  }
  stop(){
    if(!this.active)return;
    this.active=false;
    this.winch.reset();
    this.rig.cancel();
    this.w.poseFirst(this.first);
    this.w.pitch=this.pitch;
    this.w.emote('idle');
  }
  act(){
    if(!this.active)return;
    const winch=this.winch;
    if(winch.ready){
      this.id=nextContact(this.collection.owned,this.practice);
      winch.cast(this.id,this.g.settings.data.reducedMotion);
      this.rig.cast(this.id);
      this.g.audio.play('clack','sfx',.62,.61);
      this.w.emote('point');
    }else if(winch.pulling){
      winch.pull();
      if(winch.phase==='lost')this.miss();
      else if(winch.phase==='lifting'){
        this.rig.reel(true);
        this.g.audio.play('clack','sfx',.65,.48);
      }else this.g.audio.play('clack','sfx',.5,.95);
    }
  }
  private miss(){
    this.rig.reel(false);
    this.g.audio.play('thud','sfx',.5,.72);
  }
  private land(){
    this.peak=Math.max(this.peak,this.winch.score);
    if(this.collection.owned.includes(this.id)){
      this.practice++;
      this.result='Training haul · '+record(this.id).name+' · Best '+this.peak+'/100';
    }else{
      const saved=recoverRelic(this.id);
      this.reload();
      this.result=saved.message;
      if(saved.ok)this.g.audio.award();
    }
  }
  tick(dt:number,visible:boolean){
    this.rig.tick(dt,visible,this.winch.phase==='landed');
    this.gear.tick(dt,this.g.settings.data.reducedMotion);
  }
  update(dt:number,bar:HTMLElement,key:string){
    // Sight down the south rail from the side so the drum doesn't hide the cable.
    const camera=this.g.gr.camera;
    camera.position.set(112.1,6.05,-40.55);
    camera.lookAt(114.7,2.75,-36.9);
    const w=this.winch,before=w.phase,aligned=w.aligned;
    w.tick(dt);
    if(w.phase==='landed')this.rig.inspect(camera);
    if(!aligned&&w.aligned)this.g.audio.play('click','sfx',.48,1.31);
    if(w.phase!==before){
      if(w.phase==='lost')this.miss();
      if(w.phase==='landed')this.land();
    }
    if(bar.dataset.mode!=='magnet'||!bar.firstElementChild){
      bar.dataset.mode='magnet';
      bar.innerHTML='<div class="salvage-readout"><small></small><strong role="status"></strong><div class="salvage-gauge"><i></i><b></b></div><div class="salvage-intel"></div></div>'+
        button('winch','Lock')+button('salvage-log',key&&!this.g.input.padActive?'Gear · I':'Gear')+button('stop','End');
    }
    const practice=this.collection.owned.length===riverOrder.length;
    const action=w.ready?'Cast again':w.phase==='haul'?'Haul':w.phase==='lock'?'Lock':'Wait';
    const labels={ready:'Cast the magnet',cast:'Magnet sinking',lock:'Lock inside the brass band',haul:'Haul inside the brass band',
      lifting:'Winch engaged',landed:this.result,lost:'Line slipped · Recast to retry'};
    const write=(selector:string,s:string)=>{
      const el=bar.querySelector(selector)!;
      if(el.textContent!==s)el.textContent=s;
    };
    const title=w.phase==='landed'?'Precision '+w.score+'/100':practice?'Training':('Contact 0'+(this.collection.owned.length+1)+' / 04');
    write('small','East Bridge  /  '+title);
    write('strong',w.aligned?action+' now':labels[w.phase]);
    write('.salvage-intel',w.phase==='landed'&&this.collection.owned.includes(this.id)?record(this.id).description:'');
    const control=bar.querySelector<HTMLButtonElement>('[data-camp=winch]')!;
    control.disabled=!w.ready&&!w.pulling;
    control.classList.toggle('gold',w.aligned);
    write('[data-camp=winch] span',action+key);
    bar.classList.toggle('in-band',w.aligned);
    const gauge=bar.querySelector<HTMLElement>('.salvage-gauge')!;
    gauge.hidden=!w.pulling;
    if(w.pulling){
      gauge.style.setProperty('--mark',w.marker*100+'%');
      gauge.style.setProperty('--band',(w.center-w.width/2)*100+'%');
      gauge.style.setProperty('--span',w.width*100+'%');
    }
  }
  toggle(value:string){
    const item=relics.find(r=>r.id===value);
    if(!item)return '';
    const result=wearRelic(item.id);
    this.reload();
    return result.message;
  }
  journal(){
    const {owned,equipped}=this.collection;
    const n=owned.length;
    const rows=riverOrder.map((id,index)=>{
      const item=record(id),found=owned.includes(id),worn=equipped.includes(id);
      const symbol='<svg viewBox="0 0 48 48" aria-hidden="true"><path d="'+marks[id]+'"/></svg>';
      return '<div class="salvage-item '+(found?'recovered':'')+'">'+symbol+'<section><b>'+item.name+'</b><small>'+
        locations[id]+' · '+(found?item.description:'Contact 0'+(index+1))+'</small></section>'+
        (found?button('relic:'+id,worn?'Stow':'Wear'):'<span>0'+(index+1)+'</span>')+'</div>';
    }).join('');
    return '<article class="salvage-report"><small>EAST BRIDGE &nbsp; / &nbsp; '+n+' OF 4 RECOVERED</small><h3>The Kettle Medal</h3><p>'+reports[n]+'</p></article>'+
      grid(button('magnet-trip','Travel to winch','Magnet fishing · East Bridge','play',true),button('track:salvage','Mark the bridge','Approach the south rail','campaign'))+
      '<div class="salvage-kit">'+rows+'</div>';
  }
  dispose(){this.stop();this.rig.dispose();this.gear.dispose();}
}
