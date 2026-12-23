import { Vector3 } from 'three/webgpu';
import { smoothstep } from '../core/math';
import { IronColossus } from './Colossus';
import { localPoint } from './ColossusPlatforms';
import type { Match } from './Match';

/** A flanking machine in the lower pass and a second one on the high shelf.
 * They escort the airships, never enter the objective or passenger lists. */
export class ReachRival {
  readonly unit=new IronColossus(1,-628,34,94);
  readonly ankles=[new Vector3(),new Vector3()] as const;
  private sector=-1;
  private march=0;
  private fallenAt=Infinity;
  private landed=false;
  private cachedX=Infinity;
  active=false;
  get fallen(){return Number.isFinite(this.fallenAt);}
  get collapseTime(){return this.fallen?this.fallenAt:null;}
  syncCollapse(time:number|null){this.fallenAt=time??Infinity;}
  get fall(){return smoothstep(0,1.35,this.m.time-this.fallenAt);}

  constructor(private m:Match,private escort:IronColossus){}

  tick(dt:number) {
    const {escort:e,unit:u,m}=this;
    // Swap at the ridge, well outside cable range. Leave the wreck in place
    // until the column passes it, so a hit never just despawns the giant.
    const sector=e.target<3?0:e.target>=4?1:-1;
    this.active=sector>=0 && !m.colossus!.assault!.revealing;
    if(!this.active)return;
    if(sector!==this.sector){
      this.sector=sector;
      this.fallenAt=Infinity;
      this.landed=false;
      this.march=0;
      u.active=true;
      u.hp.sensor=100;
      u.pulseAt=-Infinity;
      u.state='Advancing';
    }
    if(e.active && !this.fallen)this.march+=dt;
    const f=this.fall;
    const x=(sector?500:-628)-Math.min(sector?82:22,this.march*1.65)-7*f;
    const z=sector?66:94;
    if(Math.abs(x-this.cachedX)>.06){
      this.cachedX=x;
      u.pos.set(x,m.terrain.heightAt(x,z),z);
      for(const i of [0,1] as const){
        const ankle=this.ankles[i];
        localPoint(u,ankle,14,0,i?17:-17);
        ankle.y=m.terrain.heightAt(ankle.x,ankle.z)+5;
      }
    }
    const stride=Math.sin(this.march*1.9);
    u.kneel=f;
    u.deck.copy(u.pos);
    u.deck.y+=42-22*f+Math.sin(f*Math.PI*2)*1.6;
    if(f>.92 && !this.landed){
      this.landed=true;
      m.ev.emit('explosion',{x:u.pos.x-13,y:u.pos.y+3,z:u.pos.z-9,r:15,big:true});
      m.ev.emit('explosion',{x:u.pos.x+16,y:u.pos.y+6,z:u.pos.z-11,r:9,big:false});
    }
    u.look.copy(e.deck);
    localPoint(u,u.ladder,-12,0,2);
    for(const hand of [0,1] as const){
      const side=hand?1:-1;
      localPoint(u,u.palms[hand],side*(22+7*f),15+side*stride*2-12*f,-25-9*f+stride*side*5);
    }
  }

  topple(){
    if(!this.active || this.fallen)return;
    this.fallenAt=this.m.time;
    this.unit.state='Pinned';
    this.unit.hp.sensor=0;
    this.unit.pulseAt=this.m.time;
  }
}
