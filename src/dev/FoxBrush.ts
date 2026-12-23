import {mapTail} from './FoxAtlas';
import * as T from 'three/webgpu';
import {tailJoint} from '../render/creatures/Tails';

// A single closed pelt in the first joint's frame. The control stations are
// absolute (back, drop, half width, half depth) along the original fox sweep.
const stations=[
  [-.041,-.025,.013,.018],[.015,.025,.063,.067],[.109,.131,.092,.103],
  [.204,.254,.116,.128],[.352,.36,.139,.163],[.515,.442,.132,.153],
  [.632,.517,.108,.13],[.728,.622,.068,.08],[.803,.73,.002,.003]
];
const {sin,cos,PI}=Math;
function curve(t:number,k:number){
  t=T.MathUtils.clamp(t,0,8);
  const i=Math.min(7,Math.floor(t)),u=t-i;
  const a=stations[Math.max(0,i-1)][k],b=stations[i][k],c=stations[i+1][k],d=stations[Math.min(8,i+2)][k];
  return b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a)));
}
const first=new T.Vector3(...tailJoint('fox',0)), second=first.clone().add(new T.Vector3(...tailJoint('fox',1)));
const smooth=T.MathUtils.smoothstep;
export class FoxBrush {
  readonly mesh=new T.BufferGeometry();
  private rest:number[]=[];
  private weights:number[]=[];
  private a=new T.Matrix4();
  private b=new T.Matrix4();
  private before=new T.Matrix4().makeTranslation(-first.x,-first.y,-first.z);
  private after=new T.Matrix4().makeTranslation(-second.x,-second.y,-second.z);
  private p=new T.Vector3();
  private q=new T.Vector3();
  private world=new T.Vector3();
  constructor(level:number,base=new T.Color(0xd76b28),cream=new T.Color(0xf6e1bc),premium=false,studio=false,craft=false,cut=0,atlas=false,soft=false){
    const n=(premium?[0,12,20,26,32]:[0,12,18,24,32])[level], rows=(premium?[0,14,24,34,46]:[0,14,22,32,46])[level];
    const idx:number[]=[],paint:number[]=[],finish:number[]=[],colors:number[]=[],skin:number[]=[];
    for(let r=0;r<=rows;r++)for(let i=0;i<n;i++){
      const angle=i*PI*2/n;
      // Stagger two rows around the cream paint break so it follows the locks.
      const f=r/rows;
      const lock=.43*sin(5*angle+.7)+.18*cos(3*angle)+.095*sin(9*angle);
      const t=soft?8*f:cut?8*f+.26*sin(5*angle+f*11)*sin(f*PI)**2:8*f+lock*(craft?1.32:studio?1.18:1)*Math.max(0,1-Math.abs(f-.75)*5);
      const z=curve(t,0),y=-curve(t,1);
      const pitch=Math.atan2(curve(t+.001,1)-curve(t-.001,1),curve(t+.001,0)-curve(t-.001,0));
      const comb=cos(angle*5+t*.64)*.5+.5;
      const crest=.5+.5*cos(7*angle+1.65*t+.62*sin(3*angle+t));
      const tuft=soft?(.5+.5*cos(3*angle+t*.49))**2*smooth(t,.8,3)*(1-smooth(t,6.2,8)):cut?1.77*crest**3*smooth(t,1,3.6)*(1-smooth(t,6.9,8)):(craft?1.73:studio?1.24:1)*comb**3*smooth(t,2,4)*(1-smooth(t,6.4,8));
      const swell=soft?1+.13*sin(PI*f)+.09*smooth(t,4.8,6.5)-.13*smooth(t,6.7,8):cut?1+.056*sin(t*1.45)+.09*smooth(t,3,6)-.23*smooth(t,6.45,8):premium?1+.12*Math.exp(-t*t)+.028*sin(t*1.6)-.07*smooth(t,6,8):1;
      const h=curve(t,3)*cos(angle)*(1+.092*tuft)*swell;
      this.rest.push(curve(t,2)*sin(angle)*(1+.1*tuft)*swell,y+(soft?.022*smooth(t,6,8):cut?-.052*smooth(t,6.7,8):0)+(premium?.018*sin(f*PI*2):0)+h*cos(pitch)-.012*tuft,z+h*sin(pitch)+.018*tuft+(cut?.054*smooth(t,6.6,8):0));
      const m=smooth(t,2.1,3.95),e=smooth(t,4.05,5.95);
      this.weights.push(1-m,m-e,e);skin.push(1-m,m-e,e);
      const tint=base.clone().lerp(cream,soft?smooth(f+.034*sin(4*angle+1.1)+.018*cos(3*angle),.676,.725):cut?smooth(f+.071*lock+.047*sin(angle*7+t*1.65),.618,.745):craft?smooth(f+.065*sin(angle*7+f*4)+.029*cos(angle*11),.633,.745):studio?smooth(f+.034*sin(angle*7+f*4),.644,.724):premium?smooth(f+.014*sin(angle*7),.666,.713):smooth(f,.676,.737))
        .multiplyScalar(.97+.12*cos(angle)+.063*sin(3*angle+t*.73)+tuft*.09);
      if(cut&&!soft)tint.multiplyScalar(.77+.23*crest+.07*sin(11*angle+2*t));
      colors.push(tint.r,tint.g,tint.b);
      paint.push(0,(1-smooth(t,0,2))*.72,tuft,0);
      finish.push(.86,1);
      const a=r*n+i,b=r*n+(i+1)%n;
      if(r<rows)idx.push(a,a+n,b,b,a+n,b+n);
    }
    for(let i=1;i<n-1;i++){
      const end=n*rows;idx.push(0,i,i+1,end,end+i+1,end+i);
    }
    // Sweep short locks from inside the brush. Sample the underlying
    // joint weights along each lock to keep the tips attached in turns.
    if(craft&&!cut&&level>=2){
      const steps=level===4?7:4,sides=level===4?7:5;
      for(let k=0;k<(level===4?16:8);k++){
        const start=this.rest.length/3,angle=k*2.399;
        const t0=3.15+(k%4)*.83,span=1.42+.22*cos(k);
        for(let j=0;j<=steps;j++){
          const u=j/steps,t=t0+span*u,a=angle+.23*u;
          const pitch=Math.atan2(curve(t+.01,1)-curve(t-.01,1),curve(t+.01,0)-curve(t-.01,0));
          const lift=.64+.48*u+.12*sin(PI*u);
          const m=smooth(t,2.1,3.95),e=smooth(t,4.05,5.95);
          for(let i=0;i<sides;i++){
            const b=2*PI*i/sides,r=.041*(1-u*u),w=r*sin(b),d=r*cos(b);
            const h=(curve(t,3)*lift+d)*cos(a)-w*sin(a);
            this.rest.push((curve(t,2)*lift+d)*sin(a)+w*cos(a),-curve(t,1)+.018*sin(t*PI/4)+h*cos(pitch),curve(t,0)+h*sin(pitch)+.022*u);
            this.weights.push(1-m,m-e,e);skin.push(1-m,m-e,e);
            const tint=base.clone().lerp(cream,smooth(t+.32*sin(k),5.05,5.91)).multiplyScalar(.74+.3*u+.08*cos(b));
            colors.push(tint.r,tint.g,tint.b);paint.push(0,.35*(1-u),.1,0);finish.push(.86,1);
            const l=start+j*sides+i,q=start+j*sides+(i+1)%sides;
            if(j<steps)idx.push(l,l+sides,q,q,l+sides,q+sides);
          }
        }
      }
    }
    const mesh=this.mesh;
    mesh.setIndex(idx);
    mesh.setAttribute('position',new T.Float32BufferAttribute(this.rest,3).setUsage(T.DynamicDrawUsage));
    mesh.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    mesh.setAttribute('pilotPaint',new T.Float32BufferAttribute(paint,4));
    mesh.setAttribute('brushWeights',new T.Float32BufferAttribute(skin,3));
    mesh.setAttribute('finish',new T.Float32BufferAttribute(finish,2));
    if(atlas)mapTail(mesh,n,rows);
    mesh.computeVertexNormals();
    (mesh.attributes.normal as T.BufferAttribute).setUsage(T.DynamicDrawUsage);
    mesh.boundingSphere=new T.Sphere(new T.Vector3(0,-.3,.36),.99);
  }
  pose(middle:T.Object3D,tip:T.Object3D){
    middle.updateMatrix();tip.updateMatrix();
    this.a.multiplyMatrices(middle.matrix,this.before);
    this.b.multiplyMatrices(middle.matrix,tip.matrix).multiply(this.after);
    const pos=this.mesh.attributes.position;
    for(let i=0;i<pos.count;i++){
      const j=i*3,p=this.p.fromArray(this.rest,j);
      const out=this.world.copy(p).multiplyScalar(this.weights[j]);
      if(this.weights[j+1])out.addScaledVector(this.q.copy(p).applyMatrix4(this.a),this.weights[j+1]);
      if(this.weights[j+2])out.addScaledVector(this.q.copy(p).applyMatrix4(this.b),this.weights[j+2]);
      pos.setXYZ(i,out.x,out.y,out.z);
    }
    pos.needsUpdate=true;
    this.mesh.computeVertexNormals();
    return this.mesh;
  }
}
