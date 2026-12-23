import * as T from 'three/webgpu';
import {frostExits} from '../world/Frostfall';
import {release,sharedMat} from '../world/Geo';
import type {FrostEscort} from '../sim/FrostEscort';
import {boardingArch,boardingLabel,hideout,postWidth} from './FrostRescueArt';
import type {NightLight} from './FrostNightLight';

const sea=0x46ffe3,ice=0xaedfff,sun=0xffac4f,red=0xff603d;

/** The clerk, driver and pharmacist leave different equipment behind.
 * Reuse one physical arch at the nearest open exit. Its posts sit on
 * the actual extraction ring and clear the east-west convoy lane. */
export class FrostRescueView {
  private readonly den:T.Mesh;
  private readonly gate=new T.Group();
  private readonly frame=new T.Mesh(boardingArch(),sharedMat);
  private readonly label=boardingLabel();
  private exit=-1;
  private called=false;
  constructor(parent:T.Group,readonly escort:FrostEscort){
    const q=escort.rescue;
    this.den=new T.Mesh(hideout(q),sharedMat);
    this.den.name='Frostfall · '+q.person+'’s belongings';
    this.den.position.set(q.x,q.y,q.z);
    this.gate.name='Frostfall · passenger gate';
    this.gate.add(this.frame);
    if(this.label)this.gate.add(this.label.group);
    this.gate.visible=this.den.visible=false;
    parent.add(this.den,this.gate);
  }
  draw(eye:T.Vector3,rings:readonly {visible:boolean}[],called:number){
    const q=this.escort.rescue;
    this.den.visible=Math.abs(eye.y-q.y-1)<4&&eye.distanceToSquared(this.den.position)<34**2;
    let nearest=84**2;
    this.exit=-1;
    if(this.escort.following)for(let i=0;i<frostExits.length;i++){
      if(!rings[i].visible||called>=0&&called!==i)continue;
      const {x,y,z}=frostExits[i];
      if((y<6)!==(eye.y<7.25))continue;
      const d=(x-eye.x)**2+(z-eye.z)**2;
      if(d<nearest){nearest=d;this.exit=i;}
    }
    this.gate.visible=this.exit>=0;
    this.called=called>=0;
    if(this.gate.visible){
      const p=frostExits[this.exit],r=p.route.radius;
      this.gate.position.set(p.x,p.y,p.z-Math.sqrt(r*r-postWidth*postWidth));
    }
  }
  lights(l:NightLight,t:number,rich:boolean,wick?:T.Vector3){
    const e=this.escort,q=e.rescue,p=e.pos;
    const flutter=1+.048*Math.cos(5.73*t)+.033*Math.sin(t*12.27);
    const k=l.fade(p.x,p.y+1,p.z,40,2);
    if(k&&wick){
      const {x,y,z}=wick;
      l.glow(x,y,z,1.47,1.54,sea,k*.61*flutter);
      l.glow(x,y,z,.545,.584,sea,k*1.48);
      l.plane(x,p.y+.102,z,2.21,2.14,'y',sea,k*.63*flutter);
      if(rich){
        l.beam(x,y,z,0,p.y+.094-y,0,.89,sea,k*.24);
        if(t){
          const u=(t*.61)%1;
          l.glow(p.x-.34*Math.sin(e.yaw)+u*.26,y+.52+.33*u,p.z-.34*Math.cos(e.yaw),
            .16+.48*u,.08+.28*u,ice,k*.24*Math.sin(u*Math.PI));
        }
      }
    }
    if(this.den.visible){
      const x=q.x-.91,y=q.y+.796,z=q.z-.094;
      const tint=q.district==='outer'?ice:q.district==='mile'?0xb68cff:0xff8744;
      const a=l.fade(x,y,z,32,5);
      l.glow(x,y,z,2.74,2.64,sea,.55*a*flutter);
      l.glow(x,y,z,.87,.87,sea,1.18*a);
      l.plane(x,q.y+.115,z,4.64,4.31,'y',sea,.65*a);
      if(rich){
        // Slanting light from the broken front windows catches the
        // figures and the swirl of dust above the dropped letters.
        l.beam(q.x+3,q.y+2.82,q.z+5.83,-4.18,-2.71,-6.45,3.42,tint,a*.245);
        l.plane(q.x+.21,q.y+.119,q.z+.57,2.15,3.17,'y',tint,a*.26,'pane',-.53);
        for(let j=0;j<11;j++){
          const u=(t*.13+j*.618)%1;
          l.glow(x+.57+1.63*Math.cos(j*6.93+u),y-.62+2.36*u,z+Math.sin(j*2.61+u),
            .07,.08,tint,a*1.96*Math.sin(u*Math.PI));
        }
      }
    }
    if(!this.gate.visible)return;
    const {x,y,z}=this.gate.position;
    const s=l.fade(x,y+2,z,85,13);
    if(!s)return;
    const p2=frostExits[this.exit],color=this.called?sun:sea;
    for(const side of [-1,1]){
      const a=x+side*postWidth;
      l.glow(a,y+1.86,z,3.8,4.37,sea,s*.59*flutter);
      l.glow(a,y+3.79,z,2.17,2.41,color,s*.83);
      l.plane(a,y+.107,z,5.81,5.26,'y',sea,s*.8);
      if(rich){
        l.beam(a,y+1.87,z,-side*.85,-1.71,1.83,2.39,sea,s*.28);
        if(y>6)l.beam(a,y+3.8,z,side*(3.7+Math.sin(t*.52)),21,2.12,6.75,color,s*.235);
      }
    }
    l.glow(x,y+2.58,z,6.36,2.13,sun,s*.23);
    const r=p2.route.radius-.06;
    for(let i=0;i<24;i++){
      const phase=i*Math.PI/12,shine=.35+.66*(.5+.5*Math.cos(t*3-3*phase))**4;
      l.glow(x+r*Math.cos(phase),y+.159,p2.z+r*Math.sin(phase),1.51,.51,
        e.phase==='frightened'?red:color,s*shine);
    }
  }
  dispose(){
    this.gate.removeFromParent();this.den.removeFromParent();
    release(this.gate);release(this.den);
    this.frame.geometry.dispose();this.den.geometry.dispose();this.label?.dispose();
  }
}
