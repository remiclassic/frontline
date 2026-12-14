import * as T from 'three/webgpu';
import type { Game } from '../Game';
import type { Animal } from '../sim/Valley';
import type { Match } from '../sim/Match';
import type { HuntReport } from '../core/Hunts';

const mint=0x73ffed, gold=0xffcf62;
const count=48;
const ice=new T.Color(mint);

/** The lure mark sits on the playable ground, on the approach side of
 * the chosen boulder. Sample every edge so it also works on a slope. */
export class ThornbackSignals {
  readonly report:NonNullable<HuntReport['valley']>={boars:0,leaders:0,caves:0,stuns:0,allyHits:0};
  private ring=new T.Mesh(new T.RingGeometry(1.44,1.64,count),
    new T.MeshBasicMaterial({color:ice,side:T.DoubleSide,transparent:true,depthWrite:false}));
  private nextStep=0;
  private landed=false;

  constructor(private g:Game,private m:Match){
    const b=m.hunt!,p=b.pos;
    this.ring.name='Thornback lure';
    this.ring.visible=false;
    this.ring.frustumCulled=false;
    g.gr.scene.add(this.ring);
    let nextDeflect=0,nextCry=0,nextHurt=0;
    const near=(q:T.Vector3,r:number)=>q.distanceToSquared(m.player.pos)<r*r;
    const fx=g.effects,sound=g.audio;
    m.ev.on('hit',e=>{
      if(e.beast===b&&!e.attacker.isPlayer)this.report.allyHits++;
    });
    m.ev.on('pineFall',q=>{
      if(near(q,100))sound.smash(q.x,q.y+1,q.z,false);
    });
    m.ev.on('herdWindup',(a:Animal)=>{
      if(!near(a.pos,55))return;
      if(a.cave){
        sound.play('thud','sfx',.85,.48,a.pos.x,a.pos.y,a.pos.z,16,58);
        fx.debris(a.pos.x,a.pos.y+.5,a.pos.z,0xba986e,6);
      }else if(a.leader||m.time>=nextCry){
        sound.boar(a.pos,a.leader,'attack');
        nextCry=m.time+.32;
      }
    });
    m.ev.on('herdEmerge',(a:Animal)=>{
      const q=a.pos;
      if(!near(q,55))return;
      sound.play('cloth','sfx',.48,.46,q.x,q.y,q.z,11,50);
      fx.debris(q.x,q.y+.18,q.z,0xaa8551,8);
    });
    m.ev.on('herdImpact',({animal,target})=>{
      const q=target.pos;
      if(!near(q,38))return;
      sound.play('thud','sfx',animal.leader?.9:.58,animal.leader?.68:1.04,q.x,q.y+.8,q.z,10,40);
      fx.debris(q.x,q.y+.22,q.z,0xb48856,animal.leader?9:5);
    });
    m.ev.on('herdHit',(a:Animal)=>{
      if(!near(a.pos,40)||m.time<nextHurt)return;
      nextHurt=m.time+.32;
      if(!a.cave)sound.boar(a.pos,a.leader,'hurt');
      else sound.play('clack','sfx',.68,.68,a.pos.x,a.pos.y+1,a.pos.z,12,55);
    });
    m.ev.on('herdDown',(a:Animal)=>{
      const q=a.pos;
      if(a.cave){
        this.report.caves++;
        m.notice('Cave sealed · Supplies at the entrance');
        fx.debris(q.x,q.y+2,q.z,0x807b6c,22,.27);
        sound.smash(q.x,q.y,q.z,false);
        sound.play('thud','sfx',1,.47,q.x,q.y,q.z,16,72,.26);
        sound.award();
        return;
      }
      if(a.leader)this.report.leaders++;
      else this.report.boars++;
      if(!near(q,60))return;
      sound.boar(q,a.leader,'fall');
      sound.play('thud','sfx',a.leader?.94:.57,a.leader?.62:1.24,q.x,q.y,q.z,10,55,a.leader?.58:.39);
      if(a.leader)fx.accent('star',q.x,q.y+3.5,q.z,1.2,gold);
    });
    m.ev.on('herdCall',()=>sound.beast('thornback',p,false));
    m.ev.on('beastBlock',()=>{
      if(m.time<nextDeflect)return;
      nextDeflect=m.time+.24;
      const q=m.player.pos.clone().sub(p).setY(0).normalize().multiplyScalar(2.6).add(p);
      fx.accent('ring',q.x,p.y+3,q.z,.86,gold);
      sound.play('bronze','sfx',.44,1.84,p.x,p.y+2,p.z,28,95);
    });
    m.ev.on('beastState',()=>{
      if(b.state!=='stagger'||!b.engaged)return;
      this.report.stuns++;
      if(!near(p,95))return;
      const mud=b.valley!.trapped;
      const x=p.x-2.6*Math.sin(b.yaw),z=p.z-2.6*Math.cos(b.yaw);
      fx.debris(x,p.y+(mud?.25:2.4),z,mud?0x80754b:mint,26,.24);
      fx.accent('ring',p.x,p.y+.24,p.z,5.2,mint,0,1,0);
      fx.accent('star',x,p.y+3.6,z,1.9,0xe1fffa);
      sound.smash(x,p.y+2,z,false);
      sound.play('bronze','sfx',.5,1.12,x,p.y+2,z,24,85,.06);
      sound.play('bronze','sfx',.44,1.68,x,p.y+2,z,24,85,.21);
      if(g.pc)g.pc.shake=Math.max(g.pc.shake,.55*Math.max(0,1-p.distanceTo(m.player.pos)/55));
    });
  }

  update(){
    const {g,m}=this,b=m.hunt!,plan=b.guide!,p=b.pos;
    plan.update();
    this.ring.visible=plan.showSpot;
    if(plan.showSpot){
      const {x,z}=plan.spot,attr=this.ring.geometry.attributes.position;
      for(let i=0;i<attr.count;i++){
        const angle=i%(count+1)*Math.PI*2/count,r=i<=count?1.44:1.64;
        const u=x+Math.cos(angle)*r,w=z+Math.sin(angle)*r;
        attr.setXYZ(i,u,m.terrain.heightAt(u,w)+.13,w);
      }
      attr.needsUpdate=true;
      this.ring.material.opacity=g.settings.data.reducedMotion?.92:.83+.16*Math.sin(m.time*6);
    }
    if(m.over||p.distanceToSquared(m.player.pos)>70**2)return;
    const fallen=b.state==='fallen'&&!this.landed&&b.progress>.56;
    if(fallen)this.landed=true;
    if(fallen||b.state==='attack'&&m.time>=this.nextStep){
      this.nextStep=m.time+.18;
      g.audio.play('thud','sfx',fallen?1.2:.69,fallen?.39:.68,p.x,p.y,p.z,13,66);
      g.effects.debris(p.x,p.y+.22,p.z,0xb08452,fallen?19:4,.16);
    }
  }
  dispose(){
    this.ring.removeFromParent();
    this.ring.geometry.dispose();
    this.ring.material.dispose();
  }
}
