export type Mission='dock'|'west'|'east';
type Point={x:number;z:number};
type Shot=Point&{vx:number;vz:number;friendly:boolean};
const dist=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z);
const clamp=(x:number,r:number)=>Math.max(-r,Math.min(r,x));

export class Passage{
  readonly sea:boolean;
  readonly player={x:0,z:7};
  readonly gates:Point[]=[];
  readonly obstacles:Point[]=[];
  readonly guards:(Point&{hp:number;reload:number;angle:number})[]=[];
  shots:Shot[]=[];
  time=0;
  hp=5;
  gate=0;
  angle=0;
  vx=0;
  vz=0;
  cooldown=0;
  hurt=0;
  brake=0;
  result:''|'won'|'lost'='';
  constructor(readonly site:Mission,readonly inlet:boolean,readonly escort:boolean,readonly fog:boolean){
    this.sea=site==='dock';
    if(this.sea){
      const s=inlet?-1:1;
      this.gates=[{x:s*4,z:-4},{x:-s*4,z:-19},{x:s*3,z:-34}];
      this.obstacles=[{x:-s*2,z:-4},{x:s*2,z:-17},{x:-s*3,z:-32},{x:0,z:-26}];
      this.hp=escort?6:5;
    }else{
      this.obstacles=[{x:-3,z:2},{x:3,z:2},{x:0,z:-3}];
    }
    const count=this.sea?(inlet?3:2):site==='west'?3:5;
    for(let i=0;i<count;i++)this.guards.push({x:0,z:this.sea?[-9,-24,-29][i]:[0,-2,-6,-5,0][i],hp:3,reload:1+i*.33,angle:0});
    this.patrol(0);
  }
  private blocked(p:Point,r:number){return this.obstacles.some(o=>dist(o,p)<r);}
  private visible(a:Point,b:Point){
    const dx=b.x-a.x,dz=b.z-a.z;
    return !this.obstacles.some(o=>{
      const t=Math.max(0,Math.min(1,((o.x-a.x)*dx+(o.z-a.z)*dz)/(dx*dx+dz*dz||1)));
      return Math.hypot(o.x-a.x-dx*t,o.z-a.z-dz*t)<1.12;
    });
  }
  private fire(a:Point,b:Point,friendly:boolean){
    const v=(friendly?15:5)/(dist(a,b)||1);
    this.shots.push({x:a.x,z:a.z,vx:(b.x-a.x)*v,vz:(b.z-a.z)*v,friendly});
  }
  private damage(){
    if(this.hurt>0)return;
    this.hurt=1.2;
    if(--this.hp===0)this.result='lost';
  }
  private patrol(dt:number){
    const p=this.player;
    this.guards.forEach((g,i)=>{
      if(!g.hp)return;
      const phase=this.time*(.65+i*.09)+i*2.3;
      if(this.sea){
        g.x=Math.sin(phase)*6;
        g.angle=Math.cos(phase)>0?-Math.PI/2:Math.PI/2;
        if(dist(g,p)<(this.escort?1.35:2.25))this.damage();
      }else{
        const side=i%2?-1:1;
        g.x=side*(i===4?1.5:4.5)+Math.sin(phase)*(i===4?1:1.65);
        g.angle=Math.atan2(g.x-p.x,g.z-p.z);
        g.reload-=dt;
        if(dist(g,p)<1)this.damage();
        if(g.reload<=0&&dist(g,p)<11&&this.visible(g,p)){
          this.fire(g,p,false);g.reload=this.site==='east'?1.75:2.1;
        }
      }
    });
  }
  private advance(dt:number,x:number,z:number,action:boolean){
    this.time+=dt;
    this.hurt-=dt;this.cooldown-=dt;this.brake-=dt;
    const p=this.player,speed=(this.sea?5.2:6.4)/Math.max(1,Math.hypot(x,z));
    if(this.sea&&action)this.brake=.38;
    const drag=1-Math.exp(-dt*(this.sea&&this.brake<=0?3.1:18));
    this.vx+=((this.brake>0?0:x*speed)-this.vx)*drag;
    this.vz+=((this.brake>0?0:-z*speed)-this.vz)*drag;
    if(Math.hypot(this.vx,this.vz)>.15)this.angle=Math.atan2(-this.vx,-this.vz);
    for(const axis of ['x','z'] as const){
      const old=p[axis];
      p[axis]=axis==='x'?clamp(p.x+dt*this.vx,8):Math.max(this.sea?-38:-8,Math.min(8,p.z+dt*this.vz));
      if(this.blocked(p,this.sea?1.72:1.48)){
        p[axis]=old;
        if(this.sea&&Math.abs(axis==='x'?this.vx:this.vz)>2.4)this.damage();
      }
    }
    this.patrol(dt);
    if(this.result)return;
    if(this.sea){
      if(dist(p,this.gates[this.gate])<1.9&&++this.gate===this.gates.length)this.result='won';
      return;
    }
    if(action&&this.cooldown<=0){
      const target=this.guards.filter(g=>g.hp&&this.visible(p,g)).sort((a,b)=>dist(p,a)-dist(p,b))[0];
      if(target){
        this.angle=Math.atan2(p.x-target.x,p.z-target.z);
        this.fire(p,target,true);this.cooldown=.27;
      }
    }
    this.shots=this.shots.filter(b=>{
      b.x+=b.vx*dt;b.z+=b.vz*dt;
      if(Math.abs(b.x)>9||Math.abs(b.z)>9||this.blocked(b,1.12))return false;
      if(!b.friendly&&dist(b,p)<.61){this.damage();return false;}
      if(b.friendly){
        const victim=this.guards.find(g=>g.hp&&dist(b,g)<.68);
        if(victim){victim.hp--;return false;}
      }
      return true;
    });
    if(!this.result&&this.guards.every(g=>!g.hp))this.result='won';
  }
  tick(dt:number,x:number,z:number,action:boolean){
    for(let left=Math.min(.1,dt);left>0&&!this.result;){
      const step=Math.min(left,1/90);
      this.advance(step,x,z,action);
      left-=step;
    }
  }
}
