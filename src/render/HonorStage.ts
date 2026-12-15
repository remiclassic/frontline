import * as T from 'three/webgpu';
import { mulberry32, smoothstep } from '../core/math';
import { GeoAcc, release, UNIT } from '../world/Geo';
import type { HonorActors } from './HonorActors';

const turn = Math.PI * 2;

/** A stepped, enamelled drum. All the metalwork on a plinth shares one draw. */
function plinth(lead: boolean, enamel: number) {
  const a = new GeoAcc(), trim = lead ? 0xffbf50 : 0xc8b5a0;
  const depth = lead ? .34 : .19;
  const ring = (y:number, diameter:number, height:number, color:number) =>
    a.prim(UNIT.cyl16, 0,y,0,diameter,height,diameter,color,0,Math.PI/16);
  ring(-depth/2,1.52,depth,0x191c28);
  ring(-depth+.018,1.66,.056,0x4b3524);
  ring(-depth+.053,1.60,.022,trim);
  ring(-depth/2,1.54,depth-.11,enamel);
  ring(-.052,1.62,.066,0x433027);
  ring(-.025,1.64,.037,trim);
  ring(-.008,1.54,.016,0x34313a);
  for (let i=0; i<32; i++) {
    const t = i*turn/32, x = Math.sin(t), z = Math.cos(t);
    a.box(.691*x,.001,.691*z,.013,.003,i%4?.04:.102,trim,0,t);
    if (lead && !(i%2)) a.box(.76*x,-.17,.76*z,.061,.061,.025,trim,0,t,Math.PI/4);
  }
  // Contact shadow beneath the boots.
  for (let i=0; i<4; i++) {
    a.prim(UNIT.cyl16,0,.002+i*.001,0,.99-i*.15,.001,.56-i*.07,[0x2c2930,0x221f28,0x14141c,0x101016][i]);
  }
  return a.build();
}

/** The battlefield photograph is defocused once, behind the live figures.
 * The light and foil of the central standard follow the lead mark on resize. */
function paint(canvas:HTMLCanvasElement, field:HTMLImageElement, w:number, h:number,
               x:number, y:number, radius:number, color:string) {
  const ctx = canvas.getContext('2d')!;
  ctx.save();
  ctx.scale(canvas.width/w,canvas.height/h);
  ctx.fillStyle='#192737';
  ctx.fillRect(0,0,w,h);
  if (field.naturalWidth) {
    const k = Math.max(w/field.naturalWidth,h/field.naturalHeight)*1.06;
    const sw=field.naturalWidth*k, sh=field.naturalHeight*k;
    ctx.filter='blur(5px)';
    ctx.globalAlpha=.65;
    ctx.drawImage(field,(w-sw)/2,(h-sh)/2,sw,sh);
    ctx.globalAlpha=1;
    ctx.filter='none';
  }
  const sky=ctx.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,'#060c19f5');
  sky.addColorStop(.42,'#14243c4d');
  sky.addColorStop(.61,'#09121c80');
  sky.addColorStop(.76,'#090e18f2');
  sky.addColorStop(1,'#080c14');
  ctx.fillStyle=sky;
  ctx.fillRect(0,0,w,h);
  ctx.translate(x,y);
  const light=ctx.createRadialGradient(0,0,0,0,0,radius*2.4);
  light.addColorStop(0,'#ffdf8ada');
  light.addColorStop(.38,'#ed9e375b');
  light.addColorStop(1,'#ed9e3700');
  ctx.fillStyle=light;
  ctx.fillRect(-w,-h,2*w,2*h);
  ctx.scale(radius,radius);
  // A royal standard vanishes into the shadow above the proscenium.
  const silk=ctx.createLinearGradient(0,-2,0,1);
  silk.addColorStop(0,'#080d1700');
  silk.addColorStop(.43,color+'b0');
  silk.addColorStop(1,color+'22');
  ctx.fillStyle=silk;
  ctx.fillRect(-.77,-2,1.54,3);
  const edge=ctx.createLinearGradient(0,-1.6,0,1.2);
  edge.addColorStop(0,'#ffe9aa00');
  edge.addColorStop(.43,'#ffe6a488');
  edge.addColorStop(1,'#ffe9aa00');
  ctx.fillStyle=edge;
  for(const side of [-1,1])for(const offset of [.71,.76])ctx.fillRect(side*offset,-1.6,.009,2.8);
  const rays=ctx.createRadialGradient(0,0,.3,0,0,1.62);
  rays.addColorStop(0,'#ffe5a37a');
  rays.addColorStop(1,'#ffe8ba00');
  ctx.fillStyle=rays;
  ctx.strokeStyle='#ffde9770';
  ctx.lineWidth=.006;
  for(const r of [.92,.965]){
    ctx.beginPath();
    ctx.arc(0,0,r,0,turn);
    ctx.stroke();
  }
  for(let i=0;i<48;i++){
    ctx.beginPath();
    ctx.moveTo(0,.32);
    ctx.lineTo(.035,1.58);
    ctx.lineTo(-.035,1.58);
    ctx.fill();
    ctx.fillRect(-.006,.96,.012,i%4?.035:.105);
    ctx.rotate(turn/48);
  }
  ctx.restore();
}

/** Rendered by GameRenderer's independent scene pass. Never repositions a
 * match actor, changes the battle camera or opens a second graphics context. */
export class HonorStage {
  readonly scene=new T.Scene();
  readonly camera=new T.PerspectiveCamera(30,1,.1,40);
  private readonly field=new Image();
  private readonly backdrop=new T.CanvasTexture(document.createElement('canvas'));
  private readonly material=new T.MeshStandardMaterial({vertexColors:true,roughness:.84,metalness:.1});
  private readonly bases:T.Mesh[];
  private readonly leaves=new T.InstancedMesh(new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({toneMapped:false}),100);
  private readonly leaf=new T.Object3D();
  private readonly seed=mulberry32(205);
  private readonly drift=Array.from({length:this.leaves.count},()=>
    ({x:this.seed()-.5,y:this.seed(),z:this.seed()*2.6-2,v:this.seed()+.46,phase:this.seed()*turn}));
  private layout='';
  private width=0;
  private elapsed=0;

  constructor(private cast:HonorActors, private windowEl:HTMLElement, photo:string, private colors:number[]) {
    const key=new T.DirectionalLight(0xffead0,3.2), rim=new T.DirectionalLight(0xffc570,4.4);
    const fill=new T.DirectionalLight(0xbad8ff,1.16);
    key.position.set(-.82,1.1,1.6);
    rim.position.set(.36,.6,-1);
    fill.position.set(1,.36,.48);
    this.scene.add(key,rim,fill,new T.HemisphereLight(0xf5f1f4,0xc3a28d,1.48));
    this.backdrop.colorSpace=T.SRGBColorSpace;
    this.backdrop.image.width=1920;
    this.backdrop.image.height=1080;
    this.scene.background=this.backdrop;
    this.field.onload=()=>{this.layout='';};
    this.field.src=photo;
    this.bases=cast.actors.map((actor,i)=>{
      const base=new T.Mesh(plinth(i===0,colors[i]),this.material);
      this.scene.add(actor,base);
      return base;
    });
    this.leaves.frustumCulled=false;
    const gold=[0xffce60,0xffefba,0xcb812e,0xf5af4c].map(c=>new T.Color(c));
    this.drift.forEach((_,i)=>this.leaves.setColorAt(i,gold[i%gold.length]));
    this.scene.add(this.leaves);
  }

  private frame() {
    const r=this.windowEl.getBoundingClientRect(), w=innerWidth, h=innerHeight;
    const key=[r.x,r.y,r.width,r.height,w,h].join('/');
    if (key===this.layout||r.height<=0||r.width<=0)return;
    this.layout=key;
    const n=this.bases.length, column=r.width/n;
    const scale=Math.min(r.height/2.88,column/1.92);
    this.width=w/scale;
    const camera=this.camera, center=r.left+r.width/2, horizon=r.bottom-scale*1.56;
    const distance=8.6;
    camera.position.set(0,2.16,distance);
    camera.lookAt(0,1.16,0);
    camera.fov=2*Math.atan(h/(2*scale*distance))*180/Math.PI;
    camera.setViewOffset(w,h,w/2-center,h/2-horizon,w,h);
    const leadX=n===2?center-column/2:center;
    this.bases.forEach((base,i)=>{
      const side=n===2?i-.5:i===0?0:i===1?-1:1;
      const actor=this.cast.actors[i];
      base.position.set(side*column/scale*(i?1.09:1.018),i?0:.18,i?-.64:0);
      actor.position.copy(base.position);
      actor.rotation.y=-side*.29;
    });
    paint(this.backdrop.image,this.field,w,h,leadX,horizon-.22*scale,1.19*scale,
      '#'+this.colors[0].toString(16).padStart(6,'0'));
    this.backdrop.needsUpdate=true;
  }

  update(dt:number,reduced:boolean) {
    this.frame();
    if (!reduced) this.elapsed+=dt;
    this.cast.update(dt,reduced);
    this.leaves.visible=!reduced;
    if(reduced)return;
    const t=this.elapsed;
    // A quick shower at the reveal settles to a slow flutter.
    const fall=t*.125+smoothstep(0,2.8,t)*.62;
    this.drift.forEach(({x,y,z,v,phase},i)=>{
      const p=(y+fall*v)%1, a=phase+t*v;
      const leaf=this.leaf;
      leaf.position.set(x*this.width*1.15+.24*Math.sin(a*2.5),3.62-4.16*p,z);
      leaf.rotation.set(a*3.4,a*1.3,a+Math.sin(a*4)*.8);
      const size=.025*v*Math.sin(p*Math.PI);
      leaf.scale.set(size,size*.41,size*.12);
      leaf.updateMatrix();
      this.leaves.setMatrixAt(i,leaf.matrix);
    });
    this.leaves.instanceMatrix.needsUpdate=true;
  }

  dispose() {
    this.field.onload=null;
    this.cast.dispose();
    for(const base of this.bases)base.geometry.dispose();
    this.material.dispose();
    this.leaves.geometry.dispose();
    this.leaves.material.dispose();
    this.leaves.dispose();
    this.backdrop.dispose();
    release(this.scene);
    this.scene.clear();
  }
}
