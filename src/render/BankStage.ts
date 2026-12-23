import { sceneFrame } from '../core/Resolution';
import * as T from 'three/webgpu';
import type { Game } from '../Game';
import type { ClassId } from '../config';
import type { Look } from '../core/Career';
import { lerp, smoothstep as ease, mulberry32 } from '../core/math';
import type { QuayRoute } from '../core/Quay';
import { Soldier } from '../sim/Soldier';
import { CampRig, type Emote } from '../warcamp/CampActor';
import { GeoAcc, UNIT, release, sharedMat } from '../world/Geo';
import { FIGURE } from './creatures/Figure';
import { solveLimb } from './SoldierRig';
import { dressIona } from './QuayStage';
import { pilotLamp } from './PilotLamp';
import { launch } from './QuayWorldArt';

export interface BankOptions {
  scene:'summons'|'passage'|'letters'|'home';
  cls:ClassId;
  look:Look;
  route:QuayRoute;
  first?:'baker'|'porter';
}
export type BankShot='clock'|'bridge'|'fog'|'trust'|'vow'|'cast'|
  'sail'|'guiding'|'wake'|'land'|'crew'|'listen'|
  'bread'|'tag'|'late'|'remember'|'light'|'pass'|'both'|
  'names'|'cape'|'ink'|'question'|'turn'|'answers';
export type Voice=''|'Captain'|'Iona'|'Mara'|'Penn';

type Actor={rig:CampRig,body:Soldier,eye:number,top:number};
const pi=Math.PI,brass=0xe3a73c,edge=0xffdd89,ivory=0xffedd4,claret=0x942533;
const slate=0x192c41,blue=0x18657a,oak=0x70352c;
const pawn=new T.Vector3(),pole=new T.Vector3();

/** Match the faces at the two stops to those on the boat. Clothes attach
 * to the existing skeleton, never to a cached species template. */
export function dressCrew(rig:CampRig, worker:'baker'|'porter'):()=>void {
  const {head,spine}=rig.joints,hat=new GeoAcc(),kit=new GeoAcc();
  const original=head.geometry,styled=head.geometry=original.clone();
  const colors=styled.getAttribute('color'), baker=worker==='baker';
  for(let i=0;i<colors.count;i++){
    const r=colors.getX(i),g=colors.getY(i),b=colors.getZ(i);
    if(baker&&g>.31&&r>=g&&g>b*.9)colors.setXYZ(i,r*.86,g*.59,b*.42);
    if(!baker&&r>1.4*g&&b<g)colors.setXYZ(i,.71*r,.88*g,.98*b);
  }
  if(baker){
    hat.prim(UNIT.cyl16,0,.283,0,.328,.079,.306,0xffe9cc);
    for(let i=0;i<7;i++){
      const a=i*.898;
      hat.prim(UNIT.ico1,Math.cos(a)*.117,.339+.016*Math.sin(a),Math.sin(a)*.104,.184,.141,.194,ivory);
    }
    hat.prim(UNIT.ico1,.02,.37,.006,.29,.158,.257,0xfffbeb);
    hat.prim(UNIT.cyl16,0,.261,0,.331,.019,.31,0x9e4333);
    kit.box(0,.211,-.156,.31,.411,.074,0xedb778);
    kit.box(0,.267,-.196,.218,.27,.016,0xffe6b8);
    for(const s of [-1,1]){
      kit.box(s*.104,.388,-.16,.041,.16,.033,0xf9daae,-.25,0,-s*.15);
      kit.prim(UNIT.ico,s*.091,.326,-.209,.024,.023,.012,brass);
    }
    kit.box(0,.121,-.199,.245,.095,.018,0xcb7043);
    kit.box(-.045,.173,-.209,.081,.097,.013,ivory,0,0,.22);
  }else{
    hat.prim(UNIT.cyl16,0,.271,0,.352,.082,.364,0x164d62);
    hat.prim(UNIT.cyl16,0,.25,0,.357,.018,.369,ivory);
    hat.prim(UNIT.ico1,0,.248,-.145,.296,.036,.194,0x152735);
    hat.prim(UNIT.ico1,0,.28,-.186,.049,.052,.016,brass);
    kit.prim(UNIT.ico1,0,.478,0,.561,.176,.451,blue);
    kit.prim(UNIT.ico1,0,.44,-.047,.526,.127,.455,0x164d62);
    kit.box(-.012,.257,-.221,.062,.591,.044,0x45302b,0,0,.79);
    kit.box(.227,.129,-.125,.212,.231,.205,0x70412a,0,0,.12);
    kit.box(.22,.167,-.225,.213,.148,.031,0x1f667a,0,0,.12);
    kit.box(.22,.18,-.244,.056,.055,.015,ivory,0,0,.82);
    kit.box(-.12,.421,-.225,.083,.126,.024,0xf6d7a0);
    for(let j=0;j<3;j++)kit.box(-.12,.4+j*.019,-.24,.06,.011,.008,blue);
  }
  const h=new T.Mesh(hat.build(),sharedMat),k=new T.Mesh(kit.build(),sharedMat);
  head.add(h);spine.add(k);
  return ()=>{
    head.geometry=original;styled.dispose();
    for(const m of [h,k]){m.removeFromParent();release(m);m.geometry.dispose()}
  };
}

/** A lane of lamps, filmed from the lip of the water and from above the bluff.
 * Cut state is derived from the current beat so scrubbing works both ways. */
export class BankStage {
  private scene=new T.Scene();
  private camera=new T.PerspectiveCamera(35,1,.025,168);
  private paint=new T.MeshLambertNodeMaterial({vertexColors:true});
  private lit=new T.MeshBasicNodeMaterial({vertexColors:true,toneMapped:false});
  private materials=new Set<T.Material>([this.paint,this.lit]);
  private geo=new Set<T.BufferGeometry>();
  private maps=new Set<T.Texture>();
  private undress:(()=>void)[]=[];
  private glow:T.SpriteNodeMaterial;
  private halo:T.Texture;
  private hero:Actor;
  private iona:Actor;
  private baker?:Actor;
  private porter?:Actor;
  private reduced:boolean;
  private pilot:boolean;
  private pier=new T.Group();
  private boat=new T.Group();
  private bank=new T.Group();
  private post=new T.Group();
  private water=new T.Group();
  private rain=new T.Group();
  private letter=new T.Group();
  private lamp=new T.Group();
  private flash=new T.PointLight(0xffa433,1.55,3.4,1.7);
  private lampGlow:T.Sprite;
  private clockHand=new T.Group();
  private letterPage=new T.Group();
  private reflection=new T.Group();
  private wakes=new T.Group();
  private time=0;
  private mist:T.Mesh[]=[];
  private line:{visitor:T.Group,lamp:T.Group,arm:T.Group}[]=[];
  private signal=new T.Group();
  private shroud=new T.Fog(0x546b9c,7,46);
  private moon=new T.Group();
  constructor(private g:Game,private options:BankOptions){
    this.reduced=g.settings.data.reducedMotion||matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.pilot=options.route==='alongside';
    this.scene.add(this.pier,this.boat,this.bank,this.water,this.rain,this.lamp,this.letter,this.reflection,this.signal,this.moon);
    this.pier.add(this.post);
    this.boat.add(this.wakes);
    this.post.add(this.clockHand);
    this.letter.add(this.letterPage);
    this.halo=this.texture(96,96,c=>{
      const grad=c.createRadialGradient(48,48,0,48,48,47);
      grad.addColorStop(0,'white');grad.addColorStop(.33,'#ffffff65');grad.addColorStop(1,'#ffffff00');
      c.fillStyle=grad;c.fillRect(0,0,96,96);
    });
    this.glow=new T.SpriteNodeMaterial({
      map:this.halo,color:0xff9829,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false
    });
    this.materials.add(this.glow);
    this.environment();this.set();this.papers();
    const lamp=new GeoAcc();
    pilotLamp(lamp,true);
    this.batch(lamp,this.lamp);
    this.flash.position.set(0,.235,-.12);
    this.lamp.add(this.flash);
    this.lampGlow=this.flare(this.lamp,0,.223,-.119,1.12);
    // The crew fits the cape only for this final scene. Never write a
    // preview to the career wardrobe, even when watching a second time.
    const outfit=options.scene==='home'?{...options.look,cape:this.pilot?'tidekeeper':'dawnfire'}:options.look;
    this.hero=this.actor('Captain',options.cls,outfit);
    this.iona=this.actor('Iona','marksman');
    if(options.scene==='passage'||options.scene==='letters'){
      this.baker=this.actor('Mara','medic');
      this.porter=this.actor('Penn','support');
    }
  }

  private mesh(g:T.BufferGeometry,m:T.Material,parent:T.Object3D=this.scene){
    this.materials.add(m);this.geo.add(g);
    const item=new T.Mesh(g,m);
    parent.add(item);return item;
  }
  private batch(a:GeoAcc,parent:T.Object3D=this.scene,lit=false){
    return this.mesh(a.build(),lit?this.lit:this.paint,parent);
  }
  private flare(parent:T.Object3D,x:number,y:number,z:number,r:number){
    const star=new T.Sprite(this.glow);
    star.scale.setScalar(r);star.position.set(x,y,z);parent.add(star);return star;
  }
  private texture(w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void){
    const canvas=document.createElement('canvas');
    canvas.width=w;canvas.height=h;draw(canvas.getContext('2d')!);
    const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;this.maps.add(tex);return tex;
  }
  private card(parent:T.Object3D,y:number,z:number,w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void){
    const mat=new T.MeshBasicNodeMaterial({map:this.texture(768,512,draw),toneMapped:false,side:T.DoubleSide});
    const plane=this.mesh(new T.PlaneGeometry(w,h),mat,parent);
    plane.rotation.y=pi;plane.position.set(0,y,z);return plane;
  }
  private actor(name:Voice,cls:ClassId,look:Look|null=null){
    const body=new Soldier(1+['Captain','Iona','Mara','Penn'].indexOf(name),name,0,cls);
    body.state='alive';
    const rig=new CampRig(body,look,name==='Captain',true);
    rig.quiet=true;
    if(rig.aura)rig.aura.reduced=this.reduced;
    if(name==='Iona')this.undress.push(dressIona(rig));
    if(name==='Mara'||name==='Penn')this.undress.push(dressCrew(rig,name==='Mara'?'baker':'porter'));
    rig.root.traverse(o=>{if(o instanceof T.Mesh&&o.geometry.hasAttribute('color'))o.material=this.paint});
    this.scene.add(rig.root);
    const foot=this.mesh(new T.PlaneGeometry(1.32,.97),
      new T.MeshBasicNodeMaterial({map:this.halo,color:0x060d21,transparent:true,depthWrite:false,opacity:.82}),rig.root);
    foot.rotation.x=-pi/2;foot.position.y=.008;
    const actor={body,rig,eye:0,top:0};
    for(let j=0;j<8;j++)this.pose(actor,0,0,0,0,'',.04);
    actor.eye=rig.joints.head.getWorldPosition(pawn).y+.19;
    actor.top=new T.Box3().setFromObject(rig.joints.head).max.y;
    return actor;
  }
  private pose(a:Actor,x:number,y:number,z:number,yaw:number,voice:Voice,dt:number,
    look=0,move=0,gesture?:Emote){
    const {rig:r,body:b}=a,t=this.time+3,ground=()=>y;
    b.gait.begin(b);b.pos.set(x,y,z);b.yaw=yaw;
    if(move)b.gait.finish(b,dt);else b.gait.step(b,dt,0,0,0);
    r.root.position.copy(b.pos);r.root.rotation.y=yaw;r.attention=look;
    r.update(b,{t,dt,move,crouch:0,prone:0,lie:0,reviving:false,kick:0,ground,onDeck:!move},true);
    const action=gesture??(voice===b.name?'talk':move?'idle':'listen');
    r.relax(b,t,dt,move,action,this.reduced,false,ground,t%2.25);
  }
  private reach(a:Actor,i:number,x:number,y:number,z:number,w:number,dt:number){
    if(!w)return;
    const {rig}=a,{spine,hands,armU,armL,paws,item}=rig.joints;
    const f=FIGURE[rig.character];
    const hand=hands[i].lerp(spine.worldToLocal(pawn.set(x,y,z)),w);
    solveLimb(armU[i],armL[i],hand,f.arm,f.fore,pole.set(i?.42:-.42,-1,.25));
    paws[i].solve(armU[i],armL[i],item,undefined,0,dt,true);
    paws[i].grasp(w);
  }

  private environment(){
    const dawn=this.options.scene==='home',rand=mulberry32(741);
    const key=new T.DirectionalLight(dawn?0xffddad:0xffdab2,2.65);
    key.position.set(-2,3,-4);
    const rim=new T.DirectionalLight(dawn?0xff8a51:0x7adfff,4.41);
    rim.position.set(1.7,2.2,3);
    this.scene.add(key,rim,new T.HemisphereLight(0x9bbfff,0xf89e70,1.16));
    this.scene.fog=this.shroud;
    const dome=new T.SphereGeometry(110,48,58);
    const night=new T.Color(dawn?0x203779:0x0c1635),haze=new T.Color(dawn?0xce6373:0x314576);
    const horizon=new T.Color(dawn?0xffd782:0x99c7ce);
    const colors:number[]=[];
    for(let j=0;j<dome.attributes.position.count;j++){
      const y=dome.attributes.position.getY(j);
      const c=horizon.clone().lerp(haze,ease(-3,13,y)).lerp(night,ease(6,39,y));
      colors.push(c.r,c.g,c.b);
    }
    dome.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    this.mesh(dome,new T.MeshBasicNodeMaterial({vertexColors:true,side:T.BackSide,fog:false,toneMapped:false}));
    const stars=new GeoAcc(),rock=new GeoAcc(),lit=new GeoAcc();
    for(let i=0;i<376;i++){
      const a=rand()*pi*2,d=rand()*.092+.038;
      stars.prim(UNIT.ico,39*Math.sin(a),3+rand()*35,39*Math.cos(a),d,d,d,ivory);
    }
    const mat=new T.MeshBasicNodeMaterial({vertexColors:true,toneMapped:false,fog:false});
    this.mesh(stars.build(),mat);
    const moon=new GeoAcc().prim(UNIT.ico1,0,0,0,4.6,4.6,4.6,dawn?0xffe6a8:0xffffef);
    this.mesh(moon.build(),mat,this.moon);
    const soft=new T.SpriteNodeMaterial({map:this.halo,color:dawn?0xff9138:0x6cbaef,transparent:true,
      blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false,opacity:.62});
    this.materials.add(soft);
    const misty=new T.Sprite(soft);misty.scale.setScalar(17);this.moon.add(misty);
    for(let j=-15;j<=15;j++){
      const x=j*2.73,z=20+2*Math.sin(j*12),h=1.5+2.5*rand();
      rock.prim(UNIT.ico,x,-2,29,11,6+rand()*7,12,0x102538);
      rock.box(x,h*.5-.9,z,2.52,h,2.94,j%2?0x314952:0x472940);
      rock.prim(UNIT.prism,x,h-.34,z,2.73,1.15,3.33,0x1d2b44);
      for(const s of [-1,1]){
        rock.box(x+.64*s,h-.24,z,1.86,.18,3.38,j%3?0x193242:0x723a36,0,0,-s*.73);
        const wx=x+s*.56;
        lit.box(wx,h-1.53,z-1.5,.47,.69,.036,j%3?0xfd8d39:0xffcc69);
        rock.box(wx,h-1.53,z-1.55,.054,.73,.08,slate);
        rock.box(wx,h-1.55,z-1.55,.52,.06,.08,slate);
      }
      if(j%3===0)rock.box(x+.82,h-.13,z+.36,.51,1.72,.42,slate);
    }
    for(const s of [-1,1]){
      for(let i=0;i<8;i++){
        const x=s*(10.4+rand()*5),z=rand()*14;
        rock.prim(UNIT.ico,x,-1,z,7,rand()*6+2,7,slate);
        for(let f=0;f<3;f++)rock.prim(UNIT.cone,x,1+f*.92,z,2.3-f*.55,3,2.3-f*.55,0x133a3d);
      }
    }
    // Copper roofs and the needle of Signal Bluff.
    for(let j=0;j<7;j++)rock.prim(UNIT.cyl16,-5.03,-.56+j*.72,14,1.44-.096*j,.74,1.44-.096*j,j%2?claret:ivory);
    rock.prim(UNIT.cyl16,-5.03,4.04,14,1.65,.14,1.65,brass);
    rock.prim(UNIT.cone,-5.03,5.45,14,1.72,.96,1.72,blue);
    rock.prim(UNIT.cyl,-5.03,5.91,14,.05,.67,.05,brass);
    this.signal.position.set(-5.03,4.53,14);
    this.batch(new GeoAcc().prim(UNIT.cyl16,0,0,0,.82,.98,.82,0xffefad),this.signal,true);
    this.flare(this.signal,0,0,-.43,5);
    this.batch(rock);this.batch(lit,this.scene,true);
    this.batch(new GeoAcc().box(0,-.846,0,130,.32,118,dawn?0x493e60:0x123552));
    const foam=new GeoAcc(),track=new GeoAcc();
    for(let i=0;i<1480;i++){
      const x=-13+26*rand(),z=-8+27*rand();
      foam.prim(UNIT.ico,x,-.652,z,.19+rand()*.86,.021,.038+rand()*.087,
        Math.abs(x+5)<.62||Math.abs(x-2.7)<.72?0xe8a44b:rand()<.65?0x266592:0x95bfca);
      if(i<158)track.prim(UNIT.ico,(rand()-.5)*4.8,-.633,z,.11+rand()*.16,.017,.094,0xffc457);
    }
    this.batch(foam,this.water,true);this.batch(track,this.reflection,true);
    const mistMat=new T.MeshBasicNodeMaterial({map:this.halo,transparent:true,opacity:.52,depthWrite:false,
      side:T.DoubleSide,color:dawn?0xffc2b7:0x95a8ca});
    for(let i=0;i<8;i++)this.mist.push(this.mesh(new T.PlaneGeometry(13+6*rand(),3.2+rand()*4.9),mistMat));
    if(!dawn&&!this.reduced){
      const drops=new GeoAcc();
      for(let i=0;i<412;i++)drops.box(rand()*10-5,rand()*7,rand()*12-4,.002,.11,.002,0x97c7df,0,0,.19);
      const batch=this.mesh(drops.build(),new T.MeshBasicNodeMaterial({vertexColors:true,transparent:true,
        opacity:.37,depthWrite:false}),this.rain);
      const copy=batch.clone();copy.position.y=7;this.rain.add(copy);
    }
  }
  private set(){
    const plank=new GeoAcc(),lights=new GeoAcc(),dais=new GeoAcc();
    for(let i=0;i<33;i++){
      const z=.95-i*.31;
      plank.box(0,-.09,z,6.8,.18,.302,i%2?0x784038:0x623632);
      for(const s of [-1,1]){
        plank.prim(UNIT.cyl6,s*3,.002,z,.048,.007,.048,slate);
        if(i%8===0){
          const x=3.19*s;
          plank.prim(UNIT.cyl,x,-.3,z,.214,2.88,.214,oak);
          plank.prim(UNIT.cyl,x,1.08,z,.23,.066,.23,brass);
          plank.box(x-.08*s,.67,z-1.22,.115,.14,2.54,oak);
          if(i<9){
            plank.prim(UNIT.cyl,x,1.13,z,.33,.08,.33,slate);
            lights.prim(UNIT.cyl,x,1.345,z,.21,.37,.21,0xffc858);
            plank.prim(UNIT.cone,x,1.64,z,.46,.26,.46,claret);
            this.flare(this.pier,x,1.34,z-.14,1.24);
          }
        }
      }
    }
    this.batch(plank,this.pier);this.batch(lights,this.pier,true);
    // The long jetty behind the launch, with individually carried lamps.
    dais.box(0,-.12,8.2,20,.24,1.72,oak);
    for(let j=-9;j<=9;j++)dais.prim(UNIT.cyl,j,-.54,7.68,.214,.91,.214,oak);
    this.batch(dais,this.bank);
    for(let j=0;j<13;j++){
      const d=new T.Group(),h=1.04+(j%4)*.092;
      const coats=new GeoAcc(),fur=[0x794837,0x87664f,0xbc6e36,0x665349][j%4];
      const wool=[0x7a3142,blue,0x884f34,0x413956,slate][j%5],side=j%3===0?-1:1;
      coats.prim(UNIT.cone,0,h*.481,0,.65,h*.738,.59,wool);
      coats.prim(UNIT.ico1,0,h*.519,0,.376,h*.382,.357,wool);
      coats.prim(UNIT.ico1,0,h*.78,0,.374,.422,.373,fur);
      coats.prim(UNIT.ico1,0,h*.746,-.138,.245,.127,.195,0xd5935e);
      coats.prim(UNIT.ico1,0,h*.761,-.24,.083,.063,.081,slate);
      for(const s of [-1,1]){
        coats.prim(j%4===1?UNIT.ico1:UNIT.cone,.114*s,h*.911,0,.15,j%4===3?.44:.21,.145,fur,0,0,-s*.17);
        coats.prim(UNIT.ico1,.065*s,h*.811,-.163,.041,.057,.034,slate);
        coats.prim(UNIT.cyl6,.1*s,h*.14,0,.131,h*.274,.146,slate);
      }
      coats.prim(UNIT.cyl6,-side*.192,h*.46,-.082,.127,.39,.119,wool,.34);
      coats.prim(UNIT.cyl,0,h*.643,0,.389,.094,.401,j%2?brass:claret);
      this.batch(coats,d);
      const arm=new T.Group(),lamp=new T.Group();
      d.add(arm,lamp);
      arm.position.set(.159*side,h*.579,-.135);
      const sleeve=new GeoAcc();
      sleeve.prim(UNIT.cyl6,0,.256,0,.123,.51,.122,wool);
      sleeve.prim(UNIT.ico1,0,.515,0,.146,.14,.128,fur);
      this.batch(sleeve,arm);
      const cage=new GeoAcc();
      cage.prim(UNIT.cyl,0,.138,0,.21,.047,.211,brass);
      cage.prim(UNIT.cyl,0,-.124,0,.19,.062,.19,slate);
      cage.box(0,.226,0,.028,.147,.042,brass);
      this.batch(cage,lamp);
      this.batch(new GeoAcc().prim(UNIT.cyl,0,0,0,.151,.229,.157,0xffe372),lamp,true);
      this.flare(lamp,0,0,-.092,1.68);
      d.rotation.y=(j-6)*.111;
      d.scale.setScalar(1.14-.226*(j%3===1?1:0));
      this.bank.add(d);this.line.push({visitor:d,lamp,arm});
    }
    const boat=new GeoAcc(),lit=new GeoAcc(),spray=new GeoAcc();
    launch(boat,lit,'player');this.batch(boat,this.boat);this.batch(lit,this.boat,true);
    this.flare(this.boat,0,1.15,-2.91,.94);
    for(let j=0;j<146;j++){
      const f=j/146,x=(1.14+f*1.61+.156*Math.sin(j*52))*(j%2?-1:1);
      spray.prim(UNIT.ico,x,.083,5.96*f-1.33,.226,.09,.49,j%4?0x5092b1:0xd8f6fa);
    }
    this.batch(spray,this.wakes,true);
  }

  private papers(){
    const {scene,first}=this.options;
    const board=new GeoAcc(),wood=new GeoAcc();
    for(const s of [-1,1]){
      board.box(.535*s,1.05,0,.096,2.16,.108,oak);
      board.prim(UNIT.ico1,.535*s,2.15,0,.15,.15,.15,brass);
    }
    board.box(0,1.29,0,1.21,.876,.09,slate).box(0,1.3,-.05,1.14,.82,.028,brass);
    board.box(0,.93,.046,1.22,.083,.126,oak);
    board.box(0,1.79,0,1.24,.136,.18,oak);
    this.post.position.set(0,0,.64);
    this.batch(board,this.post);
    const signed=scene==='home';
    this.card(this.post,1.29,-.069,1.09,.763,c=>{
      c.fillStyle='#ffedc4';c.fillRect(0,0,768,512);
      c.textAlign='center';c.fillStyle='#184154';
      c.font='bold 32px Georgia';c.fillText('E A S T    B R I D G E',384,69);
      c.font='bold 76px Georgia';c.fillText('Night crossing',384,163);
      c.font='italic 50px Georgia';c.fillStyle='#832e28';
      c.fillText(signed?'Crew roll':'Crew wanted',384,238);
      c.fillRect(74,259,620,3);
      c.fillStyle='#2f3e51';c.font='italic 48px Georgia';
      c.fillText('The Captain',384,328);
      const hands=first==='porter'?['Mara','Penn']:['Penn','Mara'];
      for(const [i,name] of hands.entries()){
        c.fillRect(111,408+69*i,546,2);
        if(signed)c.fillText(name,384,396+69*i);
      }
    });
    wood.prim(UNIT.cyl16,0,2.12,-.012,.71,.18,.71,slate,pi/2);
    wood.prim(UNIT.cyl16,0,2.12,-.12,.641,.04,.641,brass,pi/2);
    wood.prim(UNIT.cyl16,0,2.12,-.15,.566,.028,.566,ivory,pi/2);
    for(let j=0;j<12;j++){
      const t=pi*j/6;
      wood.box(-.24*Math.sin(t),2.12+.24*Math.cos(t),-.167,.015,j%3?.039:.056,.017,slate,0,0,t);
    }
    if(signed)wood.box(.077,2.142,-.177,.021,.175,.017,slate,0,0,-1.28);
    else wood.box(.042,2.055,-.177,.021,.186,.017,slate,0,0,.56);
    wood.box(-.069,2.194,-.184,.022,.212,.017,slate,0,0,.751);
    wood.prim(UNIT.cyl,0,2.12,-.202,.051,.042,.051,brass,pi/2);
    this.batch(wood,this.post);
    this.clockHand.position.set(0,2.12,-.194);
    this.batch(new GeoAcc().box(0,.091,0,.009,.192,.008,claret),this.clockHand);
    if(signed){
      this.card(this.letterPage,0,0,.488,.323,c=>{
        c.fillStyle='#f2e4ca';c.fillRect(0,0,768,512);c.fillStyle='#184154';
        c.textAlign='center';c.font='italic 47px Georgia';
        c.fillText('Dear Captain,',260,94);
        c.font='italic 58px Georgia';c.fillText('If the boat has',384,205);
        c.fillText('a timetable,',384,281);
        c.fillStyle='#8c3529';c.fillText('who waits for Penn?',384,367);
        c.fillRect(78,396,612,3);c.font='bold 28px Georgia';c.fillText('G U L L    Q U A Y',384,464);
      });
    }
  }

  private onWater(shot:BankShot,speaker:Voice,k:number,dt:number){
    const {hero:c,iona:i,pilot,boat,baker,porter}=this;
    const driver=pilot?c:i,guide=pilot?i:c;
    const guiding=shot==='guiding';
    const bob=Math.sin(this.time*2)*.052;
    const pass=shot==='sail'?ease(0,1,k):1;
    boat.position.set(guiding?-2.9:3.6-3.6*pass,-.69+bob,7.2-6.12*pass);
    boat.rotation.y=.47-.42*pass;
    boat.rotation.z=.031*Math.cos(this.time*2.3);
    this.wakes.visible=shot==='sail';
    this.pier.visible=guiding;
    this.pier.position.set(0,0,-3.9);
    this.lamp.visible=guiding;
    this.lamp.position.set(-.33,.62,-3.59);
    guide.rig.root.visible=guiding;
    this.pose(guide,0,0,-3.22,-.28,speaker,dt,-.19,0,'signal');
    if(guiding)this.reach(guide,0,-.33,1.205,-3.59,1,dt);
    for(const [index,rider] of [driver,baker,porter].entries()){
      if(!rider)continue;
      const pos=boat.localToWorld(pawn.set(index===0?0:index===1?-.46:.46,.58,index===0?.4:1.63));
      this.pose(rider,pos.x,pos.y,pos.z,boat.rotation.y,speaker,dt,index===0&&shot==='wake'?-.48:0,0,
        index===0&&shot!=='wake'?'carry':undefined);
      rider.rig.root.rotation.z=boat.rotation.z;
    }
  }

  private landing(shot:BankShot,speaker:Voice,k:number,dt:number){
    const {hero:c,iona:i,baker,porter,boat,options}=this;
    const home=options.scene==='home',workers=options.scene==='letters';
    const sail=shot==='fog'||shot==='cast'&&!this.pilot;
    const d=shot==='land'?1-ease(.04,.83,k):0;
    const cg=this.pilot?d:0,ig=this.pilot?0:d;
    const aid=shot==='pass'?ease(.12,.89,k):Number(shot==='both'||home);
    const lampShot=shot==='light'||shot==='pass'||shot==='both';
    this.pier.position.set(0,0,0);
    this.lamp.visible=workers||home;
    this.lamp.position.set(lerp(-.205,.212,aid),.36+.084*Math.sin(aid*pi),-.083);
    this.letter.visible=home&&['ink','question','turn','answers'].includes(shot);
    this.letter.position.set(.011,1.102,-.18);
    this.letter.rotation.z=shot==='ink'?.14*(1-k):0;
    this.letterPage.rotation.x=shot==='ink'?.74*(1-ease(0,.52,k)):.065;
    this.post.visible=(home||options.scene==='summons')&&!sail&&shot!=='cape'&&shot!=='cast';
    this.pier.visible=!sail;
    boat.position.set(sail?-.26:0,-.696+.039*Math.sin(this.time*2.2),sail?1.17:2.71);
    boat.rotation.y=sail?0:-pi/2;
    boat.rotation.z=.02*Math.sin(this.time*2.4);
    this.wakes.visible=false;
    const turn=shot==='cape'?ease(0,.61,k):0;
    const speak=shot==='remember'||shot==='late'?k>.16:true;
    this.pose(c,.615,.015-cg*.129,.085+cg*1.98,shot==='cape'?-.11+.17*turn:cg>.01?.31:.91,speaker,dt,.267,cg>.01?.74:0);
    this.pose(i,-.579,.015-ig*.129,.085+ig*1.98,ig>.01?-.16:-.85,speak?speaker:'',dt,-.27,ig>.01?.74:0);
    if(sail){
      const driver=this.pilot?c:i,guide=this.pilot?i:c;
      guide.rig.root.visible=false;
      this.pose(driver,-.26,boat.position.y+.58,1.57,0,speaker,dt,-.38,0,'carry');
    }
    if(baker&&porter){
      for(const [j,a] of [baker,porter].entries()){
        a.rig.root.visible=!lampShot&&shot!=='remember';
        const h=j===0?-1:1;
        this.pose(a,h*1.56,.008,.18,h*.96,speaker,dt,h*.24);
        if(a===porter){
          a.rig.joints.head.rotateX(-.157*Math.sin(k*pi));
          if(shot==='tag')this.reach(a,0,1.396,1.17,.145,ease(.07,.4,k)*(1-ease(.65,.95,k)),dt);
        }else if(shot==='bread'||shot==='late')a.rig.joints.head.rotateZ(.136*Math.sin(k*pi));
      }
    }
    if(this.lamp.visible){
      const p=this.lamp.position;
      this.reach(i,1,p.x-.015,p.y+.591,p.z,1-ease(.4,.74,aid),dt);
      if(!this.letter.visible)this.reach(c,0,p.x+.02,p.y+.591,p.z,ease(.23,.57,aid),dt);
      else{
        this.lamp.position.set(.145,0,-.16);
        this.reach(c,0,.24,1.025,-.16,1,dt);
        this.reach(i,1,-.212,1.042,-.18,1,dt);
      }
      if(lampShot||this.letter.visible){
        c.rig.joints.head.rotateX(-.29);i.rig.joints.head.rotateX(-.18);
      }
    }
  }

  private frame(shot:BankShot,k:number){
    const {camera:cam,hero:c,iona:i,boat}=this;
    const portrait=cam.aspect<1,pan=this.reduced?.5:ease(0,1,k);
    const close=(actor:Actor,side:number)=>{
      const height=Math.max(1.13,(actor.top-actor.eye)*3.84);
      const d=Math.max(height/.604,1.65/cam.aspect)-.122*pan;
      const {x,y,z}=actor.body.pos;
      cam.position.set(x-side*(.84+.29*pan),actor.eye+y+.018,z-d);
      cam.lookAt(x-side*.143,actor.eye+y-.055,z);
    };
    const insert=(x:number,y:number,z:number,d:number,w:number)=>{
      cam.position.set(x+.12*(1-pan),y+.057,z-Math.max(d,w/cam.aspect)+.044*pan);
      cam.lookAt(x,y,z);
    };
    const {x,z}=boat.position;
    switch(shot){
      case 'clock':insert(0,2.12,.45,1.65,1.24);break;
      case 'names':insert(0,1.31,.56,1.99,2.13);break;
      case 'trust':case 'remember':case 'turn':close(i,-1);break;
      case 'late':case 'bread':case 'tag':
        if(shot==='bread'||shot==='late'&&this.options.first!=='porter')close(this.baker!,-1);
        else close(this.porter!,1);
        break;
      case 'vow':case 'listen':case 'both':close(c,1);break;
      case 'light':insert(-.2,.62,-.11,1.31,.83);break;
      case 'ink':insert(0,1.1,-.19,.94,.97);break;
      case 'question':close(c,1);break;
      case 'fog':
        cam.position.set(5.6-2.1*pan,1.12+pan*.57,-7.4);
        cam.lookAt(0,.74,.55);break;
      case 'cast':close(i,this.pilot?-1:0);break;
      case 'sail':
        cam.position.set(x-5.16+6.84*pan,3.5-2.4*pan,z-Math.max(7.7,4.2/cam.aspect));
        cam.lookAt(x,.68,z-.39);break;
      case 'guiding':close(this.pilot?i:c,0);break;
      case 'wake':
        cam.position.set(x+2.51-4.41*pan,1.36+2.97*pan,z-Math.max(4.61+5.33*pan,5.7/cam.aspect));
        cam.lookAt(x,.92,z+2.74*pan);break;
      case 'cape':{
        const rev=Math.max(3.26,2.41/cam.aspect);
        cam.position.set(1.71-.663*pan,1.29,rev);
        cam.lookAt(.65,c.eye*.765,.1);break;
      }
      case 'pass':insert(0,1.032,0,2.91,1.97);break;
      default:{
        const wide=shot==='crew'||shot==='land'||shot==='answers';
        const full=shot==='answers'?3.37*pan:0;
        const d=Math.max((wide?5.6:3.86)+(c.top>2.04?.83:0),(shot==='crew'?6.52:4.15)/cam.aspect);
        const y=(c.eye+i.eye)*.5;
        cam.position.set((portrait?.32:.86)*(1-2*pan),y+.036+full*.57,-d+.36*pan-full);
        cam.lookAt(0,wide?y-.245:y-.12,shot==='land'?.5:0);
      }
    }
  }

  render(shot:BankShot,speaker:Voice,progress:number,dt:number){
    if(!this.reduced)this.time+=dt;
    const t=this.time,k=this.reduced?.97:progress;
    const {hero:c,iona:i,options,camera:cam}=this;
    const transit=shot==='sail'||shot==='guiding'||shot==='wake';
    const reveal=shot==='wake'?ease(.04,.84,k):Number(options.scene!=='summons'&&!transit);
    const dawn=options.scene==='home';
    c.rig.root.visible=i.rig.root.visible=true;
    c.rig.root.rotation.z=i.rig.root.rotation.z=0;
    this.pier.visible=true;
    this.post.visible=false;
    this.moon.position.set(dawn?-4.25:4.58,5.5,35);
    this.signal.visible=options.scene!=='summons';
    this.bank.position.z=2.51;
    this.bank.visible=options.scene!=='summons'&&(!transit||shot==='wake');
    this.shroud.color.set(dawn?0xbe7183:0x576d9b);
    this.shroud.near=shot==='fog'?2.01:7.1;
    this.shroud.far=shot==='fog'?17:34+reveal*16;
    this.clockHand.rotation.z=1.6+(this.reduced?0:Math.floor(3*k)*pi/30);
    this.mist.forEach((m,n)=>{
      const side=n%2?-1:1;
      m.position.set(side*(n*.98+reveal*4)+Math.sin(.26*t+13*n),.64+n*.192,6.81+n*1.35);
    });
    this.rain.position.set(.13*Math.sin(t),-5.4*t%7,0);
    this.water.position.set(.25*Math.sin(.82*t),.017*Math.sin(3*t),.094*Math.sin(1.81*t));
    this.reflection.visible=reveal>0;
    this.reflection.scale.x=reveal*4;
    this.reflection.position.x=.13*Math.sin(2.3*t);
    this.line.forEach(({visitor,lamp,arm},n)=>{
      const hand=ease(n/16,n/16+.24,reveal),step=t*2.98+n;
      visitor.position.set((n-6)*1.41+Math.sin(step*.29)*.091,.023*Math.sin(step),7.96+.24*Math.sin(n*61));
      arm.rotation.z=(n%3===0?1:-1)*(1.76-1.38*hand+.15*Math.cos(step));
      lamp.visible=hand>.02;
      lamp.position.set(-.524*Math.sin(arm.rotation.z),.524*Math.cos(arm.rotation.z)-.274,0).add(arm.position);
    });
    this.lampGlow.scale.setScalar(1.03+.084*Math.cos(6*t)+.031*Math.sin(17*t));
    this.flash.intensity=.934+.08*Math.cos(6*t);
    if(transit)this.onWater(shot,speaker,k,dt);
    else this.landing(shot,speaker,k,dt);
    cam.aspect=sceneFrame.aspect;
    cam.updateProjectionMatrix();cam.projectionMatrix.elements[9]=innerHeight<470?-.204:-.167;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    this.frame(shot,k);
    this.g.gr.renderGameplayScene(this.scene,cam);
  }
  dispose(){
    this.undress.forEach(f=>f());
    [this.hero,this.iona,this.baker,this.porter].forEach(a=>a?.rig.dispose());
    release(this.scene);
    this.geo.forEach(g=>g.dispose());this.materials.forEach(m=>m.dispose());
    this.maps.forEach(m=>m.dispose());this.scene.clear();
  }
}
