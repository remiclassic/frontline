import {Vector3} from 'three/webgpu';
import type {PowerArt} from './PowerArt';

const {cos,sin,PI}=Math;
const seals={grove:[0x24e496,0xffef91,8],thorn:[0x9752ff,0xffbaff,7],beacon:[0xff5626,0xffcb63,6]};

// Evaluate from the cast clock so pausing or seeking never accumulates particles.
export class SpellPack {
  private a=new Vector3();
  private b=new Vector3();
  private c=new Vector3();
  private d=new Vector3();
  private side=new Vector3();
  private up=new Vector3();
  constructor(private art:PowerArt){}

  emberImpact(p:Vector3,age:number,bonus:boolean){
    const {art,a,b,c,d}=this;
    const flash=Math.max(0,1-age/(bonus?.14:.105))**2;
    if(flash){
      art.tone(0xff5519,1.45);
      art.halo(p,bonus?1.48:.62,bonus?1.26:.56,.62*flash);
      art.tone(0xffe9b1,2.5);
      art.glint(p,bonus?.32:.16,flash);
    }
    if(bonus){
      // The hot edge breaks into curved brush strokes after the impact flash.
      const wave=Math.max(0,(age-.032)/.38);
      if(wave<1){
        const radius=.25+1.04*(1-(1-wave)**3);
        const alpha=(1-wave)**1.6;
        for(let j=0;j<5;j++){
          const start=j*PI*.4+wave*.25;
          const span=.56+(j%3)*.15;
          for(let i=0;i<7;i++){
            const f=i/7,g=(i+1)/7;
            const u=start+f*span,v=start+g*span;
            a.copy(p).addScaledVector(art.right,cos(u)*radius).addScaledVector(art.up,sin(u)*radius*.86);
            b.copy(p).addScaledVector(art.right,cos(v)*radius).addScaledVector(art.up,sin(v)*radius*.86);
            const width=.059*(1-wave)*sin(PI*(f+g)*.5)+.005;
            art.tone(j%2?0xf65320:0xff8534,1.5);
            art.beam(a,b,width,width,alpha*.85);
            art.tone(0xffd47a,2);
            art.beam(a,b,width*.28,width*.28,alpha);
          }
        }
      }
    }
    for(let i=0;i<(bonus?12:5);i++){
      const t=(age-(i%4)*.027)/(bonus?.68:.4);
      if(t<0||t>=1)continue;
      const angle=i*2.39996+.34;
      const speed=(bonus?1.72:.65)*(.65+(i%5)*.11);
      const reach=.08+speed*(1-(1-t)**2);
      const fade=(1-t)**1.35;
      a.copy(art.right).multiplyScalar(cos(angle)).addScaledVector(art.up,sin(angle)*.76);
      b.copy(p).addScaledVector(a,reach).addScaledVector(art.up,t*(bonus?.15:.42)-t*t*.32);
      c.copy(b).addScaledVector(a,-(bonus?.27:.105)*fade).addScaledVector(art.up,-.025*fade);
      d.copy(b).addScaledVector(a,.022);
      art.tone(0xff4b1c,1.6);
      art.beam(b,c,(bonus?.043:.026)*fade,0,fade*.94);
      art.tone(i%3?0xffc364:0xfff0b9,2.1);
      art.beam(d,b,(bonus?.029:.019)*fade,.009,fade);
      if(i%3===0)art.halo(b,.24,.21,fade*.48);
    }
  }

  seal(kind:keyof typeof seals,p:Vector3,r:number,t:number,alpha:number){
    const {a,b,c,d,art}=this,[edge,heart,count]=seals[kind];
    const y=p.y+.07;
    art.tone(edge,1.8);
    art.ring(a.set(p.x,y,p.z),r,r*.045,alpha);
    art.ring(a,r*.86,r*.014,alpha);
    for(let i=0;i<count;i++){
      const u=2*PI*i/count+t*.28,x=cos(u),z=sin(u);
      a.set(p.x+x*r*.28,y,p.z+z*r*.28);
      b.set(p.x+x*r*.94,y+(kind==='thorn'?.21:0),p.z+z*r*.94);
      c.set(p.x+(x*.63-z*.17)*r,y+.045,p.z+(z*.63+x*.17)*r);
      d.set(p.x+(x*.63+z*.17)*r,y+.045,p.z+(z*.63-x*.17)*r);
      art.tone(edge,1.6);
      art.triangle(a,b,c,.23*alpha);
      art.beam(a,c,.006,.017,alpha);
      art.beam(b,d,.018,.004,alpha);
      art.tone(heart,1.8);
      art.beam(c,b,.004,.012,alpha);
      art.glint(b,.075*r,alpha);
      const f=(t*.46+i*.618)%1,v=u+f*1.4,w=.075*r*sin(PI*f);
      a.set(p.x+r*.8*cos(v),y+f*(kind==='thorn'?1.68:1.24),p.z+r*.8*sin(v));
      b.copy(a).addScaledVector(art.up,w*2);
      c.copy(a).addScaledVector(art.right,w);
      d.copy(a).addScaledVector(art.up,-w*1.6);
      art.triangle(a,b,c,alpha*.88);
      art.tone(edge,2);
      art.triangle(a,d,c,alpha*.89);
      art.halo(a,w*9,w*8,alpha*.45);
    }
  }

  // Twin tapering flames orbit the projectile's actual flight axis.
  flare(p:Vector3,dir:Vector3,t:number,size:number,alpha:number){
    const {a,b,c,d,art,side,up}=this;
    if(size<=0)return;
    if(Math.abs(dir.y)>.96)side.set(0,0,1);else side.set(0,1,0);
    side.cross(dir).normalize();
    up.crossVectors(dir,side);
    a.copy(p).addScaledVector(dir,-size*5);
    art.tone(0xff4212,2);
    art.beam(p,a,.21*size,0,alpha);
    art.halo(p,3*size,3*size,.82*alpha);
    art.tone(0xffed99,2.4);
    art.beam(p,a,.094*size,0,alpha);
    art.glint(p,.42*size,alpha);
    for(let j=0;j<2;j++){
      b.copy(p);
      for(let i=1;i<=20;i++){
        const f=i/20,u=j*PI+f*9-t*10,r=size*(.16+.34*f)*sin(PI*f);
        c.copy(p).addScaledVector(dir,-size*6*f).addScaledVector(side,r*cos(u)).addScaledVector(up,r*sin(u));
        art.tone(j?0xff9942:0xff254e,2);
        art.beam(b,c,.088*size*(1-f),.072*size*(1-f),alpha*(1-f*f));
        if(i%4===0){
          d.copy(c).addScaledVector(side,1.4*r*cos(u));
          art.halo(c,size*1.65,size*1.65,.41*alpha);
          art.glint(d,.12*size,alpha*(1-f));
        }
        b.copy(c);
      }
    }
  }
}
