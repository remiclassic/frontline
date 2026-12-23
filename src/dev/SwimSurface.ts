import * as T from 'three/webgpu';
import { mulberry32, smoothstep, TAU } from '../core/math';
import type { CharacterRig } from '../render/creatures/CharacterRig';
import type { Soldier } from '../sim/Soldier';

function paint(size:number,draw:(c:CanvasRenderingContext2D)=>void){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  draw(canvas.getContext('2d')!);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

// A repeating field of broken reflections. Keep the centre of the water
// transparent enough to see the ankle and finger silhouettes below it.
function reflections(c:CanvasRenderingContext2D) {
  const rnd=mulberry32(17);
  c.fillStyle='#197e8e';
  c.fillRect(0,0,512,512);
  c.lineCap='round';
  for(let i=0;i<345;i++){
    const x=rnd()*512,z=rnd()*512,len=4+rnd()**3*59;
    const lift=(rnd()-.5)*4;
    c.lineWidth=1+rnd()*3;
    c.strokeStyle=i%4?'#8edcd9':'#014454';
    c.globalAlpha=.05+.33*rnd()**3;
    for(const offset of [0,-512]){
      c.beginPath();c.moveTo(x+offset,z);
      c.quadraticCurveTo(x+offset+.4*len,z-lift,x+offset+len,z+lift);
      c.stroke();
    }
  }
}

function ripple(c:CanvasRenderingContext2D){
  c.translate(128,128);
  const rnd=mulberry32(25);
  c.lineCap='round';
  c.strokeStyle='#d4fff9';
  for(let i=0;i<26;i++){
    const angle=rnd()*TAU,r=76+rnd()*32,end=angle+.07+rnd()*.91;
    c.beginPath();c.arc(0,0,r,angle,end);
    c.lineWidth=12;c.globalAlpha=.12;c.stroke();
    c.lineWidth=1.6+rnd()*3;c.globalAlpha=.4+rnd()*.57;c.stroke();
  }
}

// A broken bow wave and two feathered trails, opened away from the
// swimmer so that the moving hands remain visible through the surface.
function wake(c:CanvasRenderingContext2D){
  const rnd=mulberry32(7);
  c.translate(256,0);
  c.strokeStyle='#b0eee9';
  c.lineCap='round';
  for(const sign of [-1,1])for(let i=0;i<92;i++){
    const z=44+rnd()*400;
    const end=Math.min(502,z+6+58*rnd());
    const width=(rnd()-.5)*(.12*z+9);
    const x=(depth:number)=>sign*(6+Math.sqrt(depth-43)*6.8+.08*depth+width);
    c.beginPath();c.moveTo(x(z),z);
    c.quadraticCurveTo(x((z+end)/2)+6*rnd()-3,(z+end)/2,x(end),end);
    c.globalAlpha=(.4+rnd()*.6)*(1-z/510);
    c.lineWidth=.8+rnd()*3;c.stroke();
    c.globalAlpha*=.17;c.lineWidth+=7;c.stroke();
  }
}

/** Motion lab reference for Match.infantryFloor, in metres from the actor
 * root. All animation uses study time, including pause and frame stepping. */
export class SwimSurface extends T.Group {
  private readonly map=paint(512,reflections);
  private readonly surface:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>;
  private readonly trail:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>;
  private readonly rings:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>[]=[];
  private readonly hands=[new T.Vector3(),new T.Vector3()];
  private readonly point=new T.Vector3();
  private index=0;
  private nextWake=0;

  constructor(){
    super();
    this.map.wrapS=this.map.wrapT=T.RepeatWrapping;
    this.map.repeat.set(16,16);
    const plane=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
    this.surface=new T.Mesh(plane,new T.MeshBasicMaterial({
      map:this.map,transparent:true,opacity:.36,depthWrite:false,side:T.DoubleSide,toneMapped:false,
    }));
    this.surface.scale.setScalar(80);
    this.trail=new T.Mesh(plane,new T.MeshBasicMaterial({
      map:paint(512,wake),transparent:true,depthWrite:false,toneMapped:false,
    }));
    this.trail.renderOrder=1;
    this.add(this.surface,this.trail);
    const map=paint(256,ripple);
    for(let i=0;i<12;i++){
      const mesh=new T.Mesh(plane,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}));
      mesh.renderOrder=1;
      this.rings.push(mesh);
      this.add(mesh);
    }
    this.reset();
  }

  reset(){
    for(const mesh of this.rings)mesh.visible=false;
    for(const hand of this.hands)hand.y=NaN;
    this.index=0;this.nextWake=.18;
  }

  private emit(x:number,z:number,t:number,strength:number){
    const ring=this.rings[this.index++%this.rings.length];
    ring.visible=true;
    ring.position.set(x,.004,z);
    ring.rotation.y=this.index*2.4;
    ring.userData.start=t;
    ring.userData.strength=strength;
  }

  tick(s:Soldier,rig:CharacterRig,t:number){
    const {x,y,z}=s.pos;
    this.position.y=y+1.14;
    this.surface.position.set(x,0,z);
    this.map.offset.set((x+t*.046)/5,(-z+t*.071)/5);
    // Anchor each contact in the water even as the inspection camera
    // follows the swimmer. Interpolate the crossing on slow frame rates.
    const {paws}=rig.joints;
    for(let i=0;i<2;i++){
      const hand=this.hands[i],p=paws[i].mesh.getWorldPosition(this.point);
      p.y-=this.position.y;
      if(t>.28 && hand.y*p.y<=0 && hand.y!==p.y){
        hand.lerp(p,hand.y/(hand.y-p.y));
        this.emit(hand.x,hand.z,t,p.y<0?1:.68);
      }
      hand.copy(p);
    }
    const drive=smoothstep(0,1.9,s.speed);
    this.trail.material.opacity=.62*drive;
    this.trail.position.set(x,.002,z+.16);
    this.trail.scale.set(1.65+.09*Math.sin(s.gait.strokePhase*2),1,2.29+.07*Math.sin(t*5));
    if(t>=this.nextWake){
      this.emit(x,z-.37*drive,t,.44);
      this.nextWake=t+.68-.42*drive;
    }
    for(const ring of this.rings)if(ring.visible){
      const age=t-ring.userData.start;
      const radius=.21+age*(1.65-.46*age);
      ring.visible=age<1.22;
      ring.scale.setScalar(radius);
      ring.material.opacity=.81*ring.userData.strength*(1-smoothstep(.01,1.22,age));
    }
  }
}
