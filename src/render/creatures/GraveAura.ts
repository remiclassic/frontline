import * as T from 'three/webgpu';
import { TAU } from '../../core/math';

// The eclipse and all of its rays share one draw. The transparent falloff is
// in the vertex colours, so the fire reads even with bloom switched off.
function fire(g:T.BufferGeometry){
  const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,
    depthWrite:false,toneMapped:false});
  mat.forceSinglePass=true;
  return new T.Mesh(g,mat);
}

function eclipse(){
  const pos:number[]=[],col:number[]=[],idx:number[]=[];
  const c=new T.Color();
  function point(a:number,r:number,tint:number,opacity=1){
    pos.push(Math.sin(a)*r,Math.cos(a)*r,0);
    c.setHex(tint);
    col.push(c.r,c.g,c.b,opacity);
    return pos.length/3-1;
  }
  function arc(start:number,end:number,r0:number,r1:number,tint:number,inner=1,outer=1) {
    const n=Math.ceil((end-start)*28);
    for(let i=0;i<=n;i++){
      const a=start+(end-start)*i/n;
      const j=point(a,r0,tint,inner);
      point(a,r1,tint,outer);
      if(i)idx.push(j-2,j-1,j,j,j-1,j+1);
    }
  }
  function gem(a:number,width:number,base:number,middle:number,tip:number,tint:number,opacity=1){
    const j=point(a,base,tint,opacity);
    point(a-width,middle,tint,opacity);point(a,tip,tint,opacity);point(a+width,middle,tint,opacity);
    idx.push(j,j+1,j+2,j,j+2,j+3);
  }
  arc(0,TAU,.32,.418,0xff3405,0,.46);
  arc(0,TAU,.418,.51,0xff4406,.53,0);
  const step=TAU/12;
  for(let i=0;i<12;i++){
    const a=i*step,mid=a+step/2;
    arc(a+.044,a+step-.044,.406,.435,0xd4330e);
    arc(a+.05,a+step-.05,.415,.427,0xffdd76);
    arc(a+.115,a+step-.115,.386,.391,0xff9e39);
    arc(a+.09,a+step-.09,.459,.464,0xffba45);
    gem(mid,.023,.44,.462,.485,0xfff3ad);
    const tip=i%3===0?.605:.532;
    gem(a,.083,.34,.422,tip+.043,0xff5a12,.38);
    gem(a,.053,.359,.422,tip,0xffb541);
    gem(a,.038,.38,.422,tip-.036,0x8a1920);
    gem(a,.02,.391,.422,.476,0xfff3b0);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(col,4));
  g.setIndex(idx);
  return fire(g);
}

const sparks=36;
function embers(){
  const g=new T.BufferGeometry(),idx:number[]=[],col:number[]=[];
  // Two diamonds per ember, one soft surround and one small hot core.
  for(let i=0;i<sparks;i++){
    for(let j=0;j<2;j++){
      const k=i*10+j*5;
      for(let n=0;n<4;n++){
        idx.push(k+4,k+n,k+(n+1)%4);
        col.push(1,.065,.003,j?.84:0);
      }
      col.push(1,j?.86:.105,j?.32:.004,j?1:.69);
    }
  }
  g.setIndex(idx);
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(sparks*30),3).setUsage(T.DynamicDrawUsage));
  g.setAttribute('color',new T.Float32BufferAttribute(col,4));
  g.boundingSphere=new T.Sphere(new T.Vector3(0,0,.23),1.35);
  return fire(g);
}

/** Local-space sparks stream back with running speed. A fresh takedown
 * briefly brightens the eclipse without changing any simulation state. */
export class GraveAura extends T.Group {
  readonly halo=eclipse();
  readonly motes=embers();
  reduced=false;
  private kills:number;
  private lastFlare=-Infinity;
  constructor(kills:number){
    super();
    this.kills=kills;
    this.name='Grave Sovereign · eclipse';
    this.halo.position.z=.31;
    this.add(this.halo,this.motes);
  }
  step(t:number,kills:number,move:number,visible:boolean,combat=false,aim=0){
    this.visible=visible;
    if(t<this.lastFlare || !visible || this.reduced)this.lastFlare=-Infinity;
    else if(kills>this.kills && t-this.lastFlare>.45)this.lastFlare=t;
    this.kills=kills;
    if(!visible)return;
    const age=t-this.lastFlare,flare=age<.8?Math.sin(Math.sqrt(age/.8)*Math.PI):0;
    const time=this.reduced?0:t;
    this.halo.rotation.z=time*.13;
    // Keep the over-shoulder sightline clear. Full regalia on the turntable.
    this.halo.scale.setScalar((combat?.81:1)*(1+.016*Math.sin(time*2)+.115*flare));
    this.halo.material.opacity=combat?.88*(1-aim):1;
    this.motes.material.opacity=combat?1-aim:1;
    this.halo.material.color.setRGB(1+flare,1+flare*1.5,1+flare);
    this.motes.visible=!this.reduced;
    if(this.reduced)return;
    const pos=this.motes.geometry.getAttribute('position');
    for(let i=0;i<sparks;i++){
      const seed=i*2.39996;
      const u=(i*.618034+time*(.42+.035*(i%7)))%1;
      const x=(i%2?1:-1)*(.24+.21*u+.122*Math.sin(seed+u*4)+.16*flare);
      const y=-.64+u*(1.19+.23*Math.sin(seed*3)+.16*flare);
      const z=.026+.28*Math.cos(seed+u*2.5)+u*move*.51;
      const size=Math.sin(Math.PI*u)*(.009+.003*(i%4))*(1+flare*.9);
      for(let j=0;j<2;j++){
        const k=i*10+j*5,r=size*(j?.62:2.6),h=r*(j?2.3:1.6);
        pos.setXYZ(k,x-r,y,z-r*.46);
        pos.setXYZ(k+1,x+size*.5,y+h,z);
        pos.setXYZ(k+2,x+r,y,z+r*.46);
        pos.setXYZ(k+3,x-size*.5,y-h,z);
        pos.setXYZ(k+4,x,y,z);
      }
    }
    pos.needsUpdate=true;
  }
  dispose(){
    this.removeFromParent();
    for(const part of [this.halo,this.motes]){
      part.geometry.dispose();
      part.material.dispose();
    }
  }
}
