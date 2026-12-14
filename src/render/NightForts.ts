import * as T from 'three/webgpu';
import type { Game } from '../Game';
import type { Match } from '../sim/Match';
import { plankCount, type FortSite } from '../sim/NightForts';
import { GeoAcc, release, UNIT } from '../world/Geo';

const brass=0xe8aa55, dark=0x34201c, iron=0x283345, wood=0x865333;
const slant=[-.047,.093,-.082];

// Bake the spill from the entry lamps on both faces. The boards remain
// readable on the low graphics preset, without extra lights per house.
function lit(a:GeoAcc,strength=1){
  for(let i=0;i<a.col.length;i+=3){
    const level=strength*(.2+.41*Math.abs(a.nor[i+2])+.53*Math.max(0,a.nor[i+1]));
    a.col[i]*=level;
    a.col[i+1]*=level;
    a.col[i+2]*=level;
  }
  return a.build();
}

// A worn brass frame and a green lantern on each face mark an entrance.
// All four batches are local to the run and shared by every house.
function frame(){
  const a=new GeoAcc(), glow=new GeoAcc();
  for(const sign of [-1,1]){
    const x=sign*1.16;
    a.box(x,1.33,0,.205,2.66,.6,dark);
    a.box(x,1.24,0,.135,2.46,.62,wood);
    a.box(x,.2,0,.25,.38,.65,iron);
    a.box(x,2.45,0,.24,.19,.64,brass);
    for(let i=0;i<3;i++){
      const y=.48+i*.51;
      a.box(x,y,0,.22,.22,.66,iron);
      a.box(x,y+.07,0,.2,.024,.67,brass);
    }
    // Metal strips sunk into the stone threshold point out the crossing.
    for(let i=0;i<3;i++){
      const z=sign*(.46+i*.23);
      a.box(0,.081,z,1.72,.022,.16,0x45424a);
      for(const dir of [-1,1])glow.box(dir*.17,.096,z,.35,.008,.042,0x6ebda9,0,-dir*sign*.35);
    }
    // A hanging shield shows three rails, with studs repeated on the boards.
    const z=.32*sign;
    a.box(0,2.79,z,.59,.59,.13,brass,0,0,Math.PI*.25);
    a.box(0,2.79,z+sign*.018,.51,.51,.135,0x103b3c,0,0,Math.PI*.25);
    for(let i=0;i<3;i++)glow.box(0,2.79+(i-1)*.108,z+sign*.095,i===1?.46:.28,.059,.022,0xc5ffe6,0,0,i===1?-.07:.03);
    for(const side of [-1,1]){
      const lampX=side*1.16, lampZ=sign*.37;
      a.box(lampX,2.17,lampZ,.26,.38,.21,iron);
      a.box(lampX,2.41,lampZ,.34,.08,.33,brass);
      a.box(lampX,1.94,lampZ,.3,.07,.29,brass);
      glow.box(lampX,2.17,lampZ,.217,.312,.25,0x5ffaca);
      glow.box(lampX,2.17,lampZ,.078,.285,.263,0xeaffce);
      for(let j=0;j<3;j++)glow.box(side*(.52+j*.16),2.66,sign*.326,.072,.125,.035,0x63edc0,0,0,-side*.37);
    }
  }
  a.box(0,2.69,0,2.68,.25,.62,dark);
  a.box(0,2.825,0,2.76,.06,.64,brass);
  return [lit(a,.76),glow.build()];
}

function plank(){
  const a=new GeoAcc();
  a.box(0,0,0,2.49,.25,.115,0xbb713b);
  a.box(0,.115,0,2.47,.028,.123,0xe0a662);
  a.box(0,-.115,0,2.45,.03,.125,0x713824);
  for(const side of [-1,1]){
    a.box(side*1.108,0,0,.132,.26,.14,iron);
    a.box(side*1.108,0,0,.085,.25,.144,brass);
    for(const y of [-.068,.068])a.prim(UNIT.cyl,side*1.108,y,0,.055,.163,.055,0x544236,Math.PI*.5);
    for(let i=0;i<4;i++){
      const length=.42+.27*Math.sin(i*1.7);
      a.box(side*(.81-.18*i),-.07+.044*i,0,length,.013,.119,i%2?0x884924:0xedab5b,0,0,.023*Math.sin(i+side));
    }
    for(let i=0;i<3;i++)a.box(side*(.114+.082*i),0,0,.036,.132,.129,0xffcd74,0,0,side*.57);
  }
  return lit(a);
}

/** Recessed shelves, bundled timber and painted diamond banners. Keep the
 * usable floor, windows and AI entry lanes clear on both sides. */
function stocks(){
  const a=new GeoAcc();
  for(const dir of [-1,1]){
    const x=dir*2.35;
    a.box(x,1.16,.215,1.24,2.2,.11,0x143235);
    a.box(x,1.22,.29,.41,.41,.09,brass,0,0,.785);
    a.box(x,1.22,.345,.32,.32,.032,0x264d48,0,0,.785);
    for(const post of [-1,1])a.box(x+.615*post,1.17,.3,.065,2.36,.15,wood);
    for(const y of [.18,.85,1.67,2.27])a.box(x,y,.34,1.34,.065,.32,wood);
    for(let i=0;i<4;i++){
      a.box(x+.036*Math.sin(i),.298+i*.14,.38,1.04,.12,.18,i%2?0xbd8445:0x925931,0,0,i%2?.018:-.009);
      for(const side of [-1,1])a.box(x+.36*side,.298+i*.14,.478,.044,.12,.012,iron);
    }
    for(let j=0;j<7;j++){
      const h=.345+.12*Math.sin(j);
      a.box(x+(j-3)*.14,1.7+h*.5,.33,.107,h,.19,[0xb64436,0x477178,brass,0x26404a][j%4],0,0,j===0?.17:0);
    }
    // On the street side, salvage boards crisscross sealed shutters.
    const u=dir*2.76;
    a.box(u,1.63,-.2,1.64,1.92,.13,dark);
    for(let i=-2;i<=2;i++){
      a.box(u+.30*i,1.61,-.255,.278,1.72,.095,i%2?0x1f4e53:0x2e6261);
      a.box(u+.30*i,2.21,-.308,.185,.044,.028,0xe6ac5e);
    }
    for(const side of [-1,1]){
      a.box(u,1.63+side*.92,-.31,1.86,.124,.246,wood);
      a.box(u,1.63+side*.628,-.318,1.61,.103,.063,iron);
      a.box(u,1.53+side*.06,-.408+side*.052,1.97,.208,.077,side>0?0xab6c42:0x955733,0,0,dir*side*.54);
      for(const end of [-1,1])a.box(u+end*.71,1.53+side*(.06+dir*end*.422),-.46+side*.052,.05,.05,.034,brass);
    }
  }
  return lit(a,.72);
}

export class NightFortView {
  private root=new T.Group();
  private readonly material=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  private frames:T.InstancedMesh;
  private lights:T.InstancedMesh;
  private racks:T.InstancedMesh;
  private boards:T.InstancedMesh;
  private transform=new T.Object3D();
  private color=new T.Color();
  private lastBash=-99;
  private readonly sites:FortSite[];

  constructor(private g:Game,private m:Match){
    this.sites=m.zombies!.forts.sites;
    const limit=Math.max(1,this.sites.length);
    const [beams,glass]=frame();
    this.frames=new T.InstancedMesh(beams,this.material,limit);
    this.lights=new T.InstancedMesh(glass,this.material,limit);
    this.racks=new T.InstancedMesh(stocks(),this.material,limit);
    this.boards=new T.InstancedMesh(plank(),this.material,3*limit);
    for(const mesh of [this.frames,this.lights,this.racks,this.boards]){
      mesh.count=0;
      mesh.frustumCulled=false;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      this.root.add(mesh);
    }
    this.root.name='Hollow Night · Barricades';
    g.gr.scene.add(this.root);
    m.ev.on('nightBoard',(q:FortSite)=>{
      g.audio.build();
      g.audio.play('thud','sfx',.73,1.07,q.x,q.y+1,q.z,5,40,.08);
      if(plankCount(q)===3)g.ui.note('Fully boarded · Your squad can pass');
    });
    m.ev.on('nightBash',(q:FortSite)=>{
      if(m.time-this.lastBash<.11)return;
      this.lastBash=m.time;
      g.audio.play('thud','sfx',.78,.81,q.x,q.y+1,q.z,10,45);
      if(!g.settings.data.reducedMotion)g.effects.debris(q.x,q.y+1,q.z,0xd59759,4,.088);
    });
    m.ev.on('nightBreach',(q:FortSite)=>{
      g.audio.play('wood','sfx',.91,.79,q.x,q.y+1,q.z,14,60);
      if(!g.settings.data.reducedMotion)g.effects.debris(q.x,q.y+1,q.z,0xb8753c,18,.2);
      if(Math.hypot(m.player.pos.x-q.x,m.player.pos.z-q.z)<24){
        g.access.caption('breach','Splintering boards',q.x,q.z);
        g.ui.note(q.rear?'Rear barricade breached!':'Front barricade breached!');
      }
    });
    this.update();
  }

  update(){
    const p=this.m.player.pos,t=this.m.time,o=this.transform,quiet=this.g.settings.data.reducedMotion;
    const {lights,frames,boards,racks}=this;
    frames.count=lights.count=boards.count=racks.count=0;
    for(const q of this.sites){
      const dx=p.x-q.x,dz=p.z-q.z;
      if(dx*dx+dz*dz>60**2)continue;
      o.position.set(q.x,q.y,q.z);
      o.rotation.set(0,q.yaw,0,'YXZ');
      o.scale.set(q.width/2.2,q.height/2.6,1);
      o.updateMatrix();
      frames.setMatrixAt(frames.count++,o.matrix);
      lights.setMatrixAt(lights.count,o.matrix);
      const danger=q.hp>0 && t-q.struckAt<1.8;
      lights.setColorAt(lights.count++,danger?this.color.setRGB(3.6,.25,.08):this.color.setRGB(1,1,1));
      if(!q.rear && q.room.w>=7.9 && q.width>=2)racks.setMatrixAt(racks.count++,o.matrix);
      if(!q.hp)continue;
      const count=plankCount(q),age=t-q.builtAt;
      const impact=quiet?0:Math.max(0,1-(t-q.struckAt)*3.6);
      // The player steps over the folded rails. Lower only while crossing,
      // keeping the widest gap at eye level when defending the doorway.
      const near=Math.abs(dx*q.cos-dz*q.sin)<q.width*.5+.18;
      const height=near?T.MathUtils.smoothstep(Math.abs(dx*q.sin+dz*q.cos),.13,.96):1;
      for(let i=0;i<count;i++){
        const slide=!quiet && i===count-1?Math.max(0,1-age*6):0;
        o.position.y=q.y+.14+(.34+i*.49)*height+slide*.23;
        o.rotation.z=(slant[i]+impact*.068*Math.sin(t*82)+slide*.25)*height;
        o.scale.y=.28+.72*height;
        o.updateMatrix();
        boards.setMatrixAt(boards.count,o.matrix);
        this.color.setRGB(1+impact*2+slide,.94-impact*.58+slide,.84-impact*.43+slide);
        boards.setColorAt(boards.count++,this.color);
      }
    }
    for(const mesh of [lights,frames,boards,racks])if(mesh.count)mesh.instanceMatrix.needsUpdate=true;
    if(boards.instanceColor)boards.instanceColor.needsUpdate=true;
    if(lights.instanceColor)lights.instanceColor.needsUpdate=true;
  }

  dispose(){
    this.root.removeFromParent();
    release(this.root);
    for(const mesh of [this.frames,this.lights,this.racks,this.boards]){mesh.geometry.dispose();mesh.dispose();}
    this.material.dispose();
  }
}
