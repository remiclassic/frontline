import * as T from 'three/webgpu';
import type { Inspection } from './Inspection';

const {sin,cos,PI}=Math;
const tau=PI*2;

// One small batch of folded facets, tethered to the weapon. Draw from
// the clip clock, including the trails, so a cancelled action leaves no debris.
export class InspectionArt extends T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>{
  private readonly points=new T.BufferAttribute(new Float32Array(768*3),3);
  private readonly colors=new T.BufferAttribute(new Float32Array(768*4),4);
  private readonly ink=new T.Color();
  private cursor=0;

  constructor(){
    super(new T.BufferGeometry(),new T.MeshBasicMaterial({
      vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,
    }));
    this.visible=this.frustumCulled=false;
    this.name='Inspection crest';
    this.geometry.setAttribute('position',this.points);
    this.geometry.setAttribute('color',this.colors);
  }
  private point(x:number,y:number,z:number,light:number,alpha:number){
    const i=this.cursor++,c=this.ink;
    this.points.setXYZ(i,x,y,z);
    this.colors.setXYZW(i,c.r+(1-c.r)*light,c.g+(1-c.g)*light,c.b+(1-c.b)*light,alpha);
  }
  // Fold a pointed lozenge on its centreline.
  private facet(x:number,y:number,u:number,v:number,width:number,alpha=1,z=0){
    const dx=u-x,dy=v-y,k=width/(Math.hypot(dx,dy)||1);
    for(let side=-1;side<=1;side+=2){
      this.point(x,y,z,.03,alpha*.67);
      this.point(u,v,z,.92,alpha);
      this.point(x+.47*dx-side*k*dy,y+.47*dy+side*k*dx,z-width,side>0?.32:0,alpha);
    }
  }
  private star(x:number,y:number,r:number){
    this.facet(x,y-r,x,y+r,r*.21);
    this.facet(x-r*.77,y,x+r*.77,y,r*.17);
  }
  private ring(r:number,h:number,angle:number,alpha:number){
    for(let j=0;j<24;j++){
      const a=j*tau/24+angle,b=a+.24;
      this.facet(r*cos(a),h*sin(a),r*cos(b),h*sin(b),.027,alpha,.28*sin(a));
    }
  }
  sample(clip:Inspection,mount:T.Group,active:boolean){
    const t=clip.progress,score=clip.score;
    this.visible=false;
    if(!active||!score||!clip.weight||t<=0||t>=1)return;
    this.visible=true;
    const motif=score.motif,arc=sin(PI*t),a=t*tau;
    this.cursor=0;
    this.ink.setHex(score.color);
    this.material.opacity=clip.weight*Math.min(1,arc*4);
    // The crest rises above the silhouette even as the stock rolls over.
    this.quaternion.copy(mount.quaternion).invert();
    this.position.set(.045*cos(PI*t),.024+.16*arc**.68,.084).applyQuaternion(this.quaternion);
    this.position.z-=.156;
    this.scale.setScalar(.054*Math.min(1,arc*2.7));
    if(motif==='wings'||motif==='drake'||motif==='storm'){
      const flap=sin(3*a)*.95;
      for(let s=-1;s<=1;s+=2){
        for(let j=0;j<4;j++){
          const span=1.37-j*.21;
          this.facet(0,.06-j*.07,s*span,.48-j*.24+span*.51*sin(flap),.14,1,span*.45*cos(flap));
        }
      }
      this.facet(0,-.52,0,.37,.17);
      if(motif==='drake'){
        for(let j=0;j<7;j++)this.facet(.22*sin(a+j*.6),-.37-.12*j,.22*sin(a+j*.6+.6),-.52-.12*j,.09-.01*j);
      }else if(motif==='storm'){
        this.facet(.17,.3,-.16,-.4,.12);
        this.facet(.1,-.22,-.23,-1,.1);
      }
    }else if(motif==='crown'||motif==='fox'||motif==='antler'){
      const fox=motif==='fox';
      for(let s=-1;s<=1;s+=2){
        if(motif==='antler'){
          const h=.5+.56*arc;
          this.facet(.1*s,-.43,s*h,.34,.11);
          for(let i=1;i<=3;i++)this.facet(s*h*i/3,-.43+.24*i,s*(h*i/3+.08),.47+.19*i,.078);
        }else if(fox){
          this.facet(0,-.58,s*.85,.24,.24);
          this.facet(.34*s,-.03,s*(.64+.13*sin(a*2)),.77,.21);
          this.facet(.16*s,-.18,.43*s,.05,.043,1,.07);
        }else{
          this.facet(0,-.4,.68*s,-.4,.076);
          this.facet(.4*s,-.28,.94*s,.53,.2);
          this.star(.94*s,.65,.11);
        }
      }
      this.facet(0,fox?-.56:-.34,0,fox?.22:.68,.22);
    }else if(motif==='chime'||motif==='orbit'||motif==='moon'){
      if(motif==='chime'){
        for(let i=0;i<3;i++){
          const r=(t*1.8+i/3)%1;
          this.ring(1.48*r,1.48*r,0,1-r);
        }
        this.star(0,0,.52+.2*cos(3*a));
      }else if(motif==='moon'){
        for(let i=0;i<14;i++){
          const b=1.02+i*.31;
          this.facet(.72*cos(b),.72*sin(b),.72*cos(b+.35),.72*sin(b+.35),.19*sin(PI*(i+.5)/14));
        }
        this.star(.44,.27*sin(a),.26);
      }else{
        this.ring(1.22,.36,a,.77);
        this.star(0,0,.68);
        this.star(1.22*cos(a),.36*sin(a),.25);
      }
    }else if(motif==='tide'||motif==='comet'||motif==='spark'||motif==='fang'){
      for(let j=0;j<7;j++){
        const f=(t+j*.387)%1,x=(j-3)*.34;
        if(motif==='tide'){
          const y=.41*sin(a*2+j*.85);
          this.facet(x,y-.44,x-.09,y+.12,.084);
          this.star(x-.09,y+.26,.105);
        }else if(motif==='comet'){
          const u=x-.65*f,v=1.2-2.2*f;
          this.facet(u+.33,v+.72,u,v,.04,sin(PI*f));
          this.star(u,v,.18*sin(PI*f));
        }else if(motif==='fang'){
          this.facet(x+.22,.25+.16*(j%2),x-.18,-.8+.16*Math.abs(j-3),.129);
        }else{
          const b=j*2.4;
          this.facet(.24*cos(b),.24*sin(b),1.36*f*cos(b),1.36*f*sin(b)-f*f*.52,.071,1-f);
        }
      }
    }else{
      const snow=motif==='snow',leaf=motif==='leaf',sun=motif==='sun';
      const n=snow?6:leaf?5:sun?12:8;
      for(let j=0;j<n;j++){
        const b=j*tau/n+a*(sun?.17:.35),x=cos(b),y=sin(b);
        const r=sun?.8+.34*(j%2):1;
        this.facet(.16*x,.16*y,x*r,y*r,snow?.06:sun?.11:.24,1,.21*sin(2*a+j));
        if(snow)for(let s=-1;s<=1;s+=2)this.facet(.56*x,.56*y,.84*x+s*.22*y,.84*y-s*.22*x,.043);
      }
      this.star(0,0,.41);
    }
    for(let j=0;j<6;j++){
      const b=j*2.4+a*.25,r=1.08+.36*cos(j*7+a);
      this.star(r*cos(b),r*.74*sin(b),.122*Math.abs(sin(2*a+j)));
    }
    this.geometry.setDrawRange(0,this.cursor);
    this.points.needsUpdate=this.colors.needsUpdate=true;
  }
}
