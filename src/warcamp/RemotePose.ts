// Display-only clock. Never predict past the latest server position.
export class RemotePose {
  x=0;y=0;z=0;yaw=0;pitch=0;aim=0;
  private remaining=0;
  private ready=false;
  target(x:number,y:number,z:number,yaw:number,pitch:number,aim:number,interval:number,reset:boolean,warp=2){
    const dx=this.x-x,dy=this.y-y,dz=this.z-z;
    this.remaining=!this.ready||reset||interval>.24||dx*dx+dy*dy+dz*dz>warp*warp?0:Math.min(.14,Math.max(1/30,interval));
    this.ready=true;
    this.x=x;this.y=y;this.z=z;this.yaw=yaw;this.pitch=pitch;this.aim=aim;
  }
  sample(body:{pos:{x:number;y:number;z:number};yaw:number;pitch:number;aimWeight?:number},dt:number){
    const a=this.remaining>0?Math.min(1,Math.max(0,dt)/this.remaining):1;
    this.remaining=Math.max(0,this.remaining-dt);
    const p=body.pos;
    p.x+=(this.x-p.x)*a;p.y+=(this.y-p.y)*a;p.z+=(this.z-p.z)*a;
    const turn=this.yaw-body.yaw;
    body.yaw+=Math.atan2(Math.sin(turn),Math.cos(turn))*a;
    body.pitch+=(this.pitch-body.pitch)*a;
    if(body.aimWeight!==undefined)body.aimWeight+=(this.aim-body.aimWeight)*a;
  }
}
