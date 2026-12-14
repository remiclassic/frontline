import type { Match } from './Match';
import type { Soldier } from './Soldier';
import type { Door, Section, Shell } from '../world/Dynamic';
import { roomPoint, type Room } from '../world/Indoor';

const boardHP=90, maxHP=3*boardHP;
const reach=2.55;

export interface FortSite {
  room:Room; rear:boolean;
  x:number; y:number; z:number; yaw:number; width:number; height:number;
  sin:number; cos:number;
  hp:number; builtAt:number; struckAt:number;
}

export function plankCount(site:FortSite){return Math.ceil(site.hp/boardHP);}

/**
 * The city's navigable rooms already have a portal graph. Keep those routes
 * intact so infected reach a defended doorway and attack it instead of
 * giving up on the room. Only infected collide with the retracting rails.
 */
export class NightForts {
  readonly sites:FortSite[]=[];
  planks=6;
  private readyAt=0;
  private doors:{door:Door;open:boolean;swing:number}[]=[];
  private yards:{wall:Section;stage:number}[]=[];
  private active=new Set<FortSite>();
  private contact=new Map<Soldier,{site:FortSite;side:number}>();
  private attacks=new Map<Soldier,FortSite>();

  constructor(private m:Match){
    const {dyn,col,nav}=m;
    for(const room of dyn.indoor.rooms){
      const door=room.door;
      if(!door || room.gallery || door.broken)continue;
      this.doors.push({door,open:door.open,swing:door.swing});
      dyn.setDoor(col,door,true);
      door.broken=true;
      this.add(room,false,door,door.w,door.h);
      const wall=room.rear;
      if(!wall)continue;
      // A second breach is useful only when it leads onto a real street.
      // Courtyards blocked by scenery keep their original wall.
      const yard=roomPoint(room,0,room.d/2+1.75);
      if(nav.isBlocked(yard.x,yard.z) || col.resolveCircle(yard,.56,room.y,1.8,0) ||
          Math.abs(m.terrain.heightAt(yard.x,yard.z)-room.y)>1)continue;
      this.yards.push({wall,stage:wall.stage});
      dyn.setStage(col,wall,3);
      this.add(room,true,wall,wall.w,wall.h);
    }
    m.ev.on('nightBreak',()=>{this.planks=Math.min(10,this.planks+4);});
    m.ev.on('shell',(shell:Shell)=>{
      if(!shell.room?.demolished) return;
      // The renderer holds this same list. Remove both entrances together
      // so no barricades or interaction prompts survive in open rubble.
      for(let i=this.sites.length-1;i>=0;i--){
        const site=this.sites[i];
        if(site.room!==shell.room) continue;
        this.sites.splice(i,1);
        this.active.delete(site);
        for(const [s,target] of this.attacks) if(target===site) this.cancel(s);
      }
    });
  }

  private add(room:Room,rear:boolean,p:{x:number;y:number;z:number},width:number,height:number){
    const yaw=room.yaw+(rear?Math.PI:0);
    this.sites.push({room,rear,x:p.x,y:p.y,z:p.z,yaw,width,height,sin:Math.sin(yaw),cos:Math.cos(yaw),
      hp:0,builtAt:-99,struckAt:-99});
  }

  /** The HUD and the actual interaction share the same reach and facing test. */
  action(s:Soldier,yaw:number){
    if(s!==this.m.player || s.state!=='alive' || this.m.over || s.vehicle || s.dragging || s.swimming)return;
    const p=s.pos, dx=-Math.sin(yaw), dz=-Math.cos(yaw);
    for(const site of this.sites){
      const x=site.x-p.x, z=site.z-p.z;
      if(Math.abs(site.y-p.y)>1.35 || Math.abs(x)>reach || Math.abs(z)>reach)continue;
      const d2=x*x+z*z;
      if(d2>reach*reach || (d2>.45 && x*dx+z*dz<Math.sqrt(d2)*.32))continue;
      if(this.m.reachableSupply(s,site.x,site.y,site.z,reach)===Infinity)continue;
      const n=plankCount(site);
      const verb=site.hp===0?'Board up':site.hp<n*boardHP?'Repair':'Reinforce';
      const prompt=n===3?'Barricade · '+Math.ceil(100*site.hp/maxHP)+'% · 3/3':
        !this.planks?'Out of planks · '+n+'/3':
        '[E] '+verb+' · '+n+'/3 · '+this.planks+(this.planks===1?' plank':' planks');
      return {site,prompt,x:site.x,y:site.y+1.1,z:site.z};
    }
  }

  build(site:FortSite){
    const m=this.m;
    if(!this.planks || m.time<this.readyAt || plankCount(site)>=3 ||
      this.action(m.player,m.player.yaw)?.site!==site)return false;
    this.readyAt=m.time+.32;
    this.planks--;
    site.hp+=boardHP;
    site.builtAt=m.time;
    this.active.add(site);
    m.ev.emit('nightBoard',site);
    return true;
  }

  marker(){
    const m=this.m,n=m.zombies;
    if(!n || m.over || !this.planks || m.player.state!=='alive')return;
    const p=m.player.pos, room=m.dyn.indoor.at(p.x,p.z,p.y);
    if(!room && n.phase!=='ready' && n.phase!=='break')return;
    let site:FortSite|undefined,dist=48;
    for(const q of this.sites){
      if(plankCount(q)>=3 || (room && q.room!==room))continue;
      const d=Math.hypot(q.x-p.x,q.z-p.z);
      if(d<dist){site=q;dist=d;}
    }
    if(!site || dist<reach || dist<6 && n.phase==='wave')return;
    return {x:site.x,y:site.y+site.height+.78,z:site.z,label:site.hp?'Reinforce':'Board up'};
  }

  /** Stop the wind-up when a target changes sides or a teammate breaches. */
  private cancel(s:Soldier){
    if(this.attacks.delete(s))s.windup=0;
  }

  /** A sweep at an exposed ally can't hit a second survivor behind the boards. */
  screens(s:Soldier,ally:Soldier){
    for(const {x,y,z,sin,cos,width} of this.active){
      if(Math.abs(s.pos.y-y)>1.3)continue;
      const dx=s.pos.x-x,dz=s.pos.z-z,ax=ally.pos.x-x,az=ally.pos.z-z;
      const v=dx*sin+dz*cos,w=ax*sin+az*cos;
      if(v*w>0 || v===w)continue;
      const f=v/(v-w);
      if(Math.abs((dx+(ax-dx)*f)*cos-(dz+(az-dz)*f)*sin)<width*.5+.12)return true;
    }
    return false;
  }

  intercept(s:Soldier,victim:Soldier,dt:number){
    const m=this.m;
    for(const site of this.active){
      const {x,y,z,sin,cos}=site;
      const dx=s.pos.x-x,dz=s.pos.z-z;
      if(Math.abs(dx)>3 || Math.abs(dz)>3 || Math.abs(s.pos.y-y)>1.3)continue;
      const v=dx*sin+dz*cos,kind=s.zombie,king=m.zombies?.boss?.actor===s;
      const giant=king || kind==='colossus', heavy=giant || kind==='brute';
      if(Math.abs(v)>(giant?2.15:heavy?1.8:1.35) || Math.abs(dx*cos-dz*sin)>site.width*.5+.12)continue;
      const across=(victim.pos.x-x)*sin+(victim.pos.z-z)*cos;
      if(v*across>0)continue;
      if(s.ai){s.ai.velX=s.ai.velZ=0;}
      if(this.attacks.get(s)!==site){
        s.windup=s.howling=0;
        this.attacks.set(s,site);
      }
      if(s.cooldown>0)return true;
      if(!s.windup){s.windup=heavy?.87:.52;return true;}
      s.windup=Math.max(0,s.windup-dt);
      if(s.windup)return true;
      s.cooldown=heavy?.84:.62;
      s.zombieStrike=.38;
      const hit=king?160:giant?120:heavy?74:kind==='skitter'?18:kind==='runner'?23:31;
      site.hp=Math.max(0,site.hp-hit);
      site.struckAt=m.time;
      if(!site.hp){
        this.active.delete(site);
        for(const [attacker,target] of this.attacks)if(target===site)this.cancel(attacker);
      }
      m.ev.emit(site.hp?'nightBash':'nightBreach',site);
      return true;
    }
    this.cancel(s);
    return false;
  }

  /** Pack separation, knockback and steering momentum may still carry a
   * stopped attacker forward. Resolve those contacts after the AI step. */
  tick(_dt:number){
    if(!this.active.size){this.contact.clear();return;}
    for(const s of this.m.teams[1-this.m.player.team]){
      if(s.state!=='alive'){this.contact.delete(s);this.cancel(s);continue;}
      const p=s.pos;
      let touching=false;
      for(const site of this.active){
        const {x,y,z,sin,cos}=site,dx=p.x-x,dz=p.z-z;
        if(Math.abs(dx)>3 || Math.abs(dz)>3 || Math.abs(p.y-y)>1.3)continue;
        const v=dx*sin+dz*cos;
        if(Math.abs(v)>1.4 || Math.abs(dx*cos-dz*sin)>site.width*.5+.12)continue;
        touching=true;
        let contact=this.contact.get(s);
        if(contact?.site!==site){
          contact={site,side:v>0?1:-1};
          this.contact.set(s,contact);
        }
        if(v*contact.side<.48){
          const move=.48*contact.side-v;
          p.x+=sin*move;
          p.z+=cos*move;
        }
        break;
      }
      if(!touching)this.contact.delete(s);
    }
  }

  dispose(){
    for(const {door,open,swing} of this.doors){
      if(this.m.dyn.shellByPart.get(door)?.stage===3) continue;
      door.broken=false;
      this.m.dyn.setDoor(this.m.col,door,open);
      door.swing=swing;
    }
    for(const {wall,stage} of this.yards)if(this.m.dyn.shellByPart.get(wall)?.stage!==3)this.m.dyn.setStage(this.m.col,wall,stage);
    this.yards.length=this.doors.length=0;
    this.contact.clear();this.attacks.clear();this.active.clear();
  }
}
