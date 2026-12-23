import { Vector3 } from 'three/webgpu';
import type { PowerArt } from './PowerArt';

const TAU=2*Math.PI;
const GOLDEN_ANGLE=2.399963;
const ease=(t:number)=>1-(1-t)**3;
const clamp=(t:number)=>Math.max(0,Math.min(1,t));
const envelope=(t:number,inAt:number,outAt:number)=>clamp(t/inAt)*clamp((1-t)/(1-outAt));

export type MagicForm='blast'|'frost'|'bolt'|'crystal'|'aura'|'portal'|'seal'|'ward'|'slash'|'smoke'|'sparks';

export function magicForm(name:string,family:string):MagicForm {
  const key=name.toLowerCase();
  if(family==='Portals'||key==='teleport')return 'portal';
  if(family==='Magic shields')return 'ward';
  if(family==='Magic circles')return 'seal';
  if(family==='Smoke effects')return 'smoke';
  if(family==='Sparks')return 'sparks';
  if(key.includes('lightning')||key.includes('electro')||key.includes('laser'))return 'bolt';
  if(family==='Slash effects'||key.includes('slash'))return 'slash';
  if(key.includes('snow'))return 'frost';
  if(key.includes('crystal')||key.includes('meteor')||key.includes('stone'))return 'crystal';
  if(family==='Character auras'||key.includes('plexus'))return 'aura';
  if(key.startsWith('smoke'))return 'smoke';
  return 'blast';
}

/** Geometry gives the imported textures a silhouette and parallax independent of bloom. */
export class MagicShapes {
  private a=new Vector3();
  private b=new Vector3();
  private c=new Vector3();
  private d=new Vector3();
  private p=new Vector3();

  constructor(private art:PowerArt) {}

  private arc(at:Vector3,radius:number,width:number,start:number,span:number,tilt:number,alpha:number,steps=18){
    const {art}=this;
    const sy=Math.sin(tilt),sz=Math.cos(tilt);
    const point=(angle:number,r:number,opacity:number)=>{
      const h=Math.sin(angle)*r;
      art.vertex(at.x+Math.cos(angle)*r,at.y+sy*h,at.z+sz*h,opacity);
    };
    for(let i=1;i<=steps;i++){
      const f=(i-1)/steps,g=i/steps;
      const u=start+span*f,v=start+span*g;
      const left=width*(.10+.90*Math.sin(Math.PI*f)),right=width*(.10+.90*Math.sin(Math.PI*g));
      point(u,radius,alpha*Math.sin(Math.PI*f)**.35);
      point(u,radius-left,0);
      point(v,radius,alpha*Math.sin(Math.PI*g)**.35);
      point(v,radius-right,0);
    }
  }

  private membrane(at:Vector3,r:number,t:number,tint:number,alpha:number){
    const {art}=this;
    const point=(latitude:number,longitude:number)=>{
      const y=Math.sin(latitude),x=Math.cos(latitude)*Math.cos(longitude),z=Math.cos(latitude)*Math.sin(longitude);
      const facing=Math.max(0,-(x*art.forward.x+y*art.forward.y+z*art.forward.z));
      const edge=(1-facing)**2;
      const ripple=.7+.3*Math.sin(latitude*10-t*17);
      art.vertex(at.x+r*x,at.y+r*(y+.81),at.z+r*z,(.027+.29*edge*facing)*alpha*ripple);
    };
    art.tone(tint,1.32);
    for(let row=0;row<6;row++){
      const from=-.93+row*.415,to=from+.415;
      for(let col=0;col<24;col++){
        const u=col*TAU/24,v=(col+1)*TAU/24;
        point(from,u);point(to,u);point(from,v);point(to,v);
      }
    }
  }

  private shards(at:Vector3,scale:number,t:number,tint:number,count:number,bright:number,crystal=false){
    const {a,b,c,d,art}=this;
    for(let i=0;i<count;i++){
      const age=clamp((t-(i%4)*.039)/.83);
      const alpha=envelope(age,.07,.48)*bright;
      if(!alpha)continue;
      const angle=i*GOLDEN_ANGLE;
      const speed=(.62+(i%5)*.14)*scale;
      const r=speed*ease(age);
      const y=(Math.sin(age*Math.PI)*(.35+(i%4)*.18)+.13)*scale;
      a.set(at.x+Math.cos(angle)*r,at.y+y,at.z+Math.sin(angle)*r);
      const length=(crystal ? .26+(i%4)*.065 : .12)*scale*(1-.47*age);
      const width=(crystal ? .037+(i%3)*.011 : .034)*scale;
      b.copy(a).addScaledVector(art.up,length).addScaledVector(art.right,Math.cos(angle)*length*.81);
      c.copy(a).lerp(b,.29).addScaledVector(art.right,width);
      d.copy(a).lerp(b,.60).addScaledVector(art.right,-width*.81);
      art.tone(tint,1.22);
      art.triangle(a,b,c,alpha*.9);
      art.tone(0xe9f6ff,1.65);
      art.triangle(d,b,a,alpha*.85);
      if(i%3===0){
        art.halo(b,.23*scale,.27*scale,alpha*.48);
        if(crystal){
          c.copy(a).addScaledVector(art.up,-.18*scale).addScaledVector(art.right,-Math.cos(angle)*.17*scale);
          art.tone(tint,1.7);
          art.beam(a,c,.016*scale,0,alpha*.59);
        }
      }
    }
  }

  private shell(at:Vector3,scale:number,t:number,tint:number,bright:number,portal:boolean){
    const {p,art,a,b,c}=this;
    const appear=envelope(t,.13,.65)*bright, r=scale*(.39+.58*ease(clamp(t*2.1)));
    if(!appear)return;
    if(!portal)this.membrane(at,r,t,tint,appear);
    for(let i=0;i<4;i++){
      const y=portal?0:(i-1.5)*.37*r;
      p.copy(at);p.y+=y+(portal?r*.82:r*.73);
      if(portal)p.z+=(i-1.5)*.19*r;
      const belt=portal?r*(1-.08*i):Math.sqrt(r*r-y*y);
      const tilt=portal?Math.PI/2:0;
      const start=t*(i%2?-3.4:4)+i*1.24;
      art.tone(tint,1.45);
      this.arc(p,belt,.030*scale,start,4.35,tilt,appear*.84);
      art.tone(0xe9fcff,1.75);
      this.arc(p,belt,.014*scale,start+.36,1.26,tilt,appear*.92,8);
      if(!portal&&i<3){
        const u=start+2.4, v=u+.27;
        a.set(p.x+Math.cos(u)*belt,p.y,p.z+Math.sin(u)*belt);
        b.set(p.x+Math.cos(v)*belt,p.y,p.z+Math.sin(v)*belt);
        c.set(p.x+Math.cos(v)*belt*.88,p.y+.29*r,p.z+Math.sin(v)*belt*.88);
        art.tone(tint);
        art.triangle(a,b,c,appear*.22);
      }
    }
    p.copy(at);p.y+=r*.68;
    art.tone(tint,1.38);
    art.halo(p,1.9*r,2.1*r,appear*(portal?.55:.28));
    art.tone(0xeaf9ff,1.65);
    if(portal)art.glint(p,.17*scale,appear*.86);
  }

  draw(form:MagicForm,at:Vector3,s:number,t:number,tint:number,bright:number){
    const {art,a,b,c,p}=this;
    if(t>=1||bright<=0)return;
    const flash=Math.max(0,1-t/.17)**2*bright;
    const wave=clamp((t-.08)/.48);
    switch(form){
      case 'portal':
      case 'ward':
        this.shell(at,s,t,tint,bright,form==='portal');
        break;
      case 'frost':
      case 'crystal': {
        if(form==='frost'&&t<.62)this.shell(at,s*.62,t*1.6,tint,bright,false);
        art.tone(tint,1.15);
        this.arc(at,(.22+.88*ease(wave))*s,.029*s,t,TAU*.92,0,(1-wave)*bright);
        this.shards(at,s,t,tint,form==='frost'?10:8,bright,true);
        break;
      }
      case 'seal':
      case 'aura': {
        const alpha=envelope(t,.16,.70)*bright;
        for(let i=0;i<6;i++){
          const angle=i*TAU/6+t*(form==='aura'?2:1.1);
          const r=(.35+.54*ease(clamp(t*2.8)))*s;
          p.copy(at);
          p.y+=form==='aura'?(i%3)*.29*s:.055*s;
          art.tone(tint,1.35);
          this.arc(p,r,.022*s,angle,.74,0,alpha,6);
          a.set(p.x+Math.cos(angle)*r,p.y,p.z+Math.sin(angle)*r);
          b.copy(a).addScaledVector(art.up,.13*s);
          c.copy(a).addScaledVector(art.right,.07*s);
          art.tone(0xfff6cb,1.65);
          art.triangle(a,b,c,alpha*.86);
          if(i%2===0)art.halo(b,.34*s,.5*s,alpha*.36);
        }
        break;
      }
      case 'bolt': {
        const alpha=envelope(t,.045,.27)*bright;
        for(let branch=0;branch<4;branch++){
          const angle=branch*GOLDEN_ANGLE+.42;
          a.copy(at);a.y+=.12*s;
          for(let i=1;i<=6;i++){
            const f=i/6,step=f*(.38+ease(t)*.86)*s;
            b.set(at.x+Math.cos(angle)*step,at.y+f*s*(branch%2?.88:.5),at.z+Math.sin(angle)*step);
            b.x+=Math.sin(i*4.35+branch*1.9+t*22)*.15*s;
            art.tone(tint,1.38);
            art.beam(a,b,.043*s*(1-f*.7),.021*s*(1-f*.6),alpha*.64);
            art.tone(0xe5f6ff,2);
            art.beam(a,b,.014*s*(1-f*.7),.007*s,alpha);
            a.copy(b);
          }
        }
        break;
      }
      case 'slash': {
        const alpha=envelope(t,.055,.36)*bright;
        const angle=-1.9+ease(t)*3.2,r=(.56+.48*t)*s;
        p.copy(at);p.y+=.19*s;
        art.tone(tint,1.4);
        this.arc(p,r,.091*s,angle-1.75,1.75,.53,alpha);
        art.tone(0xffefcb,2.05);
        this.arc(p,r*1.02,.027*s,angle-1.26,1.29,.53,alpha,12);
        break;
      }
      case 'blast':
      case 'sparks': {
        const blast=form==='blast';
        if(blast){
          art.tone(tint,1.42);
          this.arc(at,(.21+1.02*ease(wave))*s,.048*s,0,TAU*.94,.09,(1-wave)*bright);
        }
        this.shards(at,s*(blast?1:.72),t,tint,blast?9:5,bright);
        break;
      }
      case 'smoke':
        // Smoke keeps a soft silhouette and a grounded skirt. No bright impact core.
        art.tone(tint,.62);
        this.arc(at,(.2+.81*ease(wave))*s,.044*s,.35,4.9,0,(1-wave)*bright*.34);
        return;
    }
    if(flash){
      p.copy(at);p.y+=.18*s;
      art.tone(tint,1.8);
      art.halo(p,1.27*s,1.13*s,flash*.65);
      art.tone(0xfff4dc,2.1);
      art.glint(p,.16*s,flash);
    }
  }
}
