import { BoxGeometry, Color, CylinderGeometry, Group, InstancedMesh, MeshBasicMaterial, Object3D, OctahedronGeometry } from 'three/webgpu';
import type { Game } from '../Game';
import { keyName } from '../core/Bindings';
import { MAKERS, NAMED, RARITIES } from '../loot/Catalog';
import { art } from '../ui/LockerArt';
import { DROP_LIMIT, FieldDrops, type Drop } from '../loot/FieldDrops';
import { applySupply, checkSupply } from '../loot/Effects';
import { transact, withLockerLock } from '../loot/Store';
import type { Item, Profile, Supply } from '../loot/Types';
import type { Match } from '../sim/Match';
import './lootView.css';

const colors=RARITIES.map(t=>new Color(t.color));
const leather=new Color(0x51382b), iron=new Color(0x25333d), brass=new Color(0xd4a158);
const supplyTypes:Supply[]=['medical','ammo','repair'];

/** Three shared instance buffers, regardless of how many cases are in sight. */
export class LootView {
  readonly field:FieldDrops;
  private group=new Group();
  private metal=new MeshBasicMaterial();
  private light=new MeshBasicMaterial({transparent:true,opacity:.52,depthWrite:false});
  private cases=new InstancedMesh(new BoxGeometry(),this.metal,DROP_LIMIT*8);
  private beams=new InstancedMesh(new CylinderGeometry(.012,.043,1,6),this.light,DROP_LIMIT);
  private gems=new InstancedMesh(new OctahedronGeometry(.105),this.metal,DROP_LIMIT);
  private object=new Object3D();
  private current?:Drop;
  private prompt=document.createElement('button');
  private notices=document.createElement('div');
  private discovery=document.createElement('aside');
  private revealUntil=0;
  private revealTier=0;
  reportItem?:Item;
  collectionComplete=false;
  private nextCheck=0;
  private retry=0;
  constructor(private g:Game,private m:Match,private profile:Profile,campaign:boolean){
    this.group.name='Recovered gear';
    for(const mesh of [this.cases,this.gems,this.beams]){
      mesh.count=0;
      mesh.frustumCulled=false;
      // Allocate instance colors before WebGPU creates the pipeline.
      mesh.setColorAt(0,brass);
      this.group.add(mesh);
    }
    g.gr.scene.add(this.group);
    const b=this.prompt;
    b.className='loot-pickup';
    b.hidden=true;b.type='button';
    b.addEventListener('pointerdown',e=>e.stopPropagation());
    b.addEventListener('click',()=>this.take());
    this.discovery.className='loot-find';
    this.discovery.setAttribute('role','status');
    this.discovery.hidden=true;
    this.notices.className='loot-notices';
    this.notices.append(b,this.discovery);
    document.body.append(this.notices);
    this.field=new FieldDrops(m,profile,(result,pos)=>{
      if(g.match!==m||!this.prompt.isConnected)return;
      const prize=result.prize;
      if(!prize){g.ui.note(result.message);this.retry=m.time+3;return;}
      const old=this.profile.collection;
      this.profile=result.profile;
      const {item,message}=prize;
      const rarity=item?.rarity??0;
      const complete=Object.keys(NAMED).every(k=>this.profile.collection.includes(k))&&
        Object.keys(NAMED).some(k=>!old.includes(k));
      this.collectionComplete||=complete;
      if(m.over&&item){
        // The bonus can be more valuable than the ordinary match reward.
        const last=this.profile.items.at(-1);
        this.reportItem=last&&last.id!==item.id&&prize.summary.includes(last.name)?last:item;
      }
      if(pos)g.actionEffects?.reward(pos.x,pos.y+.3,pos.z,colors[rarity].getHex(),rarity>=4?1.6:.76,g.settings.data.reducedMotion);
      if(!m.over){
        if(item&&(rarity>=4||!old.includes(item.named??item.kind+'-'+item.baseId)))
          this.reveal(item,complete,prize.xp,message);
        else g.ui.note(message+' · +'+prize.xp+' XP');
      }
      const pitch=item?MAKERS[item.maker].chime:196;
      g.audio.play('bronze','ui',.16,.75+rarity*.14);
      if(rarity>0)g.audio.play('bronze','ui',.13,pitch/260,undefined,undefined,undefined,18,320,.1);
      if(rarity>=4)g.audio.play('bronze','ui',.18,1.5+rarity*.12,undefined,undefined,undefined,18,320,.22);
    },campaign,undefined,task=>void withLockerLock(task));
  }
  private reveal(item:Item,complete:boolean,xp:number,message:string){
    const el=this.discovery,tier=RARITIES[item.rarity];
    if(this.m.time<this.revealUntil&&this.revealTier>item.rarity&&!complete)return;
    this.revealTier=item.rarity;
    this.revealUntil=this.m.time+(item.rarity>=4?4:2.3);
    const icon=document.createElement('span'),label=document.createElement('small'),name=document.createElement('b');
    icon.innerHTML=art(item);
    label.textContent=complete?'Signatures complete · +3 star alloy':tier.icon+' '+tier.name+' · '+item.score+' GS · +'+xp+' XP';
    name.textContent=message.slice(tier.icon.length).trim();
    el.replaceChildren(icon,label,name);
    el.style.setProperty('--tier',tier.color);
    el.hidden=false;
    if(!this.g.settings.data.reducedMotion&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      el.getAnimations().forEach(a=>a.cancel());
      el.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],{duration:200});
      if(item.rarity>=4)icon.animate([{filter:'brightness(2)',transform:'scale(.8)'},{filter:'brightness(1)',transform:'scale(1)'}],{duration:440});
    }
  }
  get supplies(){return this.profile.supplies;}
  use(kind:Supply){
    if(!supplyTypes.includes(kind))return 'Unknown supply';
    const why=checkSupply(this.m,kind);
    if(why)return why;
    const result=transact({type:'use',supply:kind},this.profile.revision);
    this.profile=result.profile;
    if(result.ok&&applySupply(this.m,kind))this.g.audio.resupply();
    return result.message;
  }
  take(){
    if(!this.current||this.prompt.hidden)return false;
    const ok=this.field.take(this.current);
    if(ok){this.current=undefined;this.prompt.hidden=true;this.nextCheck=0;}
    return ok;
  }
  private place(mesh:InstancedMesh,color:Color,x:number,y:number,z:number,w:number,h:number,d:number,spin=0){
    const obj=this.object,i=mesh.count++;
    obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.y=spin;obj.updateMatrix();
    mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,color);
  }
  update(){
    const {g,m}=this;
    const active=g.state==='playing'&&!m.over&&!g.cinema&&!g.photo&&!m.drop?.active&&m.player.state==='alive';
    this.group.visible=active;
    const show=active&&!g.ui.modalOpen&&!g.ui.mapOpen&&!g.ui.radialOpen&&!g.ui.scoreOpen;
    const hidden=!show||m.time>=this.revealUntil;
    if(this.discovery.hidden!==hidden)this.discovery.hidden=hidden;
    if(!show){this.prompt.hidden=true;this.current=undefined;}
    if(!active||m.time<this.nextCheck)return;
    const still=g.settings.data.reducedMotion;
    this.nextCheck=m.time+.08;
    if(show){
      const list=this.field.nearby();
      const d=this.current=list[0];
      this.prompt.hidden=!d;
      if(d){
        const tier=RARITIES[d.rarity];
        const key=g.touch?'Tap':g.input.padActive?'Y':keyName(g.settings.data.binds.Semicolon??'Semicolon');
        this.prompt.style.setProperty('--loot',tier.color);
        const text=(g.touch?'Collect':'['+key+'] Collect')+'  ·  '+tier.icon+' '+tier.name+'   '+d.label+
          (list.length>1?'  ·  +'+(list.length-1)+' nearby':'');
        if(this.prompt.textContent!==text)this.prompt.textContent=text;
        if(this.profile.autoCollect&&d.award.materialsOnly&&m.time>=this.retry)this.take();
      }
    }
    this.cases.count=this.gems.count=this.beams.count=0;
    for(const drop of this.field.drops){
      const {x,y,z,rarity}=drop;
      if((m.player.pos.x-x)**2+(m.player.pos.z-z)**2>(g.touch?60:100)**2)continue;
      const color=colors[rarity],h=1.55+rarity*.28;
      const boss=drop.award.source==='boss';
      this.place(this.cases,boss?brass:leather,x,y+.16,z,boss?.83:.63,.28,.42);
      this.place(this.cases,iron,x,y+.31,z,.67,.09,.45);
      for(const s of [-1,1]){
        this.place(this.cases,brass,x+s*.215,y+.2,z,.041,.346,.46);
        this.place(this.cases,color,x,y+.26,z+s*.23,.124,.123,.028);
      }
      this.place(this.cases,color,x,y+.371,z,.63,.03,.045);
      this.place(this.beams,color,x,y+.375+h/2,z,1,h,1);
      this.place(this.gems,color,x,y+.85+(still?0:.09*Math.sin(m.time*3)),z,1,1.48,1,still?0:m.time*1.8);
    }
    for(const mesh of [this.cases,this.gems,this.beams]){
      mesh.visible=mesh.count>0;
      mesh.instanceMatrix.needsUpdate=true;
      mesh.instanceColor!.needsUpdate=true;
    }
  }
  dispose(){
    this.notices.remove();
    this.group.removeFromParent();
    for(const mesh of [this.cases,this.gems,this.beams]){mesh.geometry.dispose();mesh.dispose();}
    this.metal.dispose();this.light.dispose();
  }
}
