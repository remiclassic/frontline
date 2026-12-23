import { sceneFrame } from '../core/Resolution';
import * as T from 'three/webgpu';
import type { Game } from '../Game';
import type { ClassId } from '../config';
import type { Look } from '../core/Career';
import { smoothstep as ease, mulberry32 } from '../core/math';
import type { BankWorker, QuayRoute } from '../core/Quay';
import { Soldier } from '../sim/Soldier';
import { CampRig, type Emote } from '../warcamp/CampActor';
import { GeoAcc, UNIT, release } from '../world/Geo';
import { FIGURE } from './creatures/Figure';
import { solveLimb } from './SoldierRig';
import { dressIona } from './QuayStage';

export interface BlackwakeOptions {
  scene:'wake'|'gate'|'truth'|'choice'|'dawn';
  cls:ClassId;
  look:Look;
  route?:QuayRoute;
  first?:BankWorker;
  ending?:'evacuate'|'hold';
  secret?:boolean;
}
export type Shot='wreck'|'flag'|'knock'|'open'|'breath'|'roll'|'buried'|'evidence'|'lead'|
  'rise'|'convoy'|'cargo'|'orders'|'witness'|'uniform'|'vey'|'chain'|'account'|'son'|'lure'|
  'jaw'|'still'|'eyes'|'flood'|'guard'|'weigh'|'verdict'|'change'|'return'|'proof'|'mother'|'end';
export type Voice=''|'Captain'|'Rivet'|'Clover'|'Iona'|'Survivor'|'Commodore Vey';
type Actor={body:Soldier,rig:CampRig,eye:number,top:number};

const pi=Math.PI,brass=0xc99754,ink=0x182334,stone=0x435263,pale=0xe3d5b3,wood=0x734939;
const fire=0xffce78,teal=0x50fff4,copper=0xa73d2b;
const pawn=new T.Vector3(),pole=new T.Vector3();
const {sin,cos}=Math;

/** All vessels and actors move in the same set. The water line is below
 * the lip of the pier at y=-0.84. Looking from the pier to sea is +Z. */
export class BlackwakeStage {
  private show=new T.Scene();
  private camera=new T.PerspectiveCamera(36,1,.03,210);
  private paint=new T.MeshLambertNodeMaterial({vertexColors:true});
  private lit=new T.MeshBasicNodeMaterial({vertexColors:true,toneMapped:false});
  private geo=new Set<T.BufferGeometry>();
  private mats=new Set<T.Material>();
  private halo:T.CanvasTexture;
  private cast:Actor[]=[];
  private hero:Actor;
  private ally:Actor;
  private iona?:Actor;
  private vey?:Actor;
  private man?:Actor;
  private removeHood?:()=>void;
  private fort=new T.Group();
  private ship:T.Group[]=[];
  private deck=new T.Group();
  private rain=new T.Group();
  private water=new T.Group();
  private lid=new T.Group();
  private tusks=new T.Group();
  private lure=new T.Group();
  private beast=new T.Group();
  private ranks:{actor:Actor,lid:T.Group,x:number,z:number}[]=[];
  private ribbons:T.Mesh[]=[];
  private mist:T.Sprite[]=[];
  private arms:T.Mesh[]=[];
  private chains:T.Group[]=[];
  private rim=new T.DirectionalLight(0x79d9ff,4.4);
  private flame=new T.PointLight(0xff731e,3,5.2,1.6);
  private reduced:boolean;
  private dawn:boolean;
  private well:boolean;
  private time=0;
  private phase=0;
  private rand=mulberry32(3848);
  constructor(private g:Game,private o:BlackwakeOptions) {
    this.reduced=g.settings.data.reducedMotion||matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.dawn=o.scene==='dawn';
    this.well=o.scene==='truth'||o.scene==='choice';
    this.show.add(this.deck,this.fort,this.rain,this.water,this.beast,this.flame,this.rim);
    this.beast.add(this.tusks,this.lure);
    this.deck.add(this.lid);
    const canvas=document.createElement('canvas');canvas.width=canvas.height=96;
    const c=canvas.getContext('2d')!,gr=c.createRadialGradient(48,48,0,48,48,48);
    gr.addColorStop(0,'white');gr.addColorStop(.26,'#ffffff6b');gr.addColorStop(1,'#ffffff00');
    c.fillStyle=gr;c.fillRect(0,0,96,96);
    this.halo=new T.CanvasTexture(canvas);
    this.sky();
    this.pier();
    if(this.well)this.undertow();
    else{
      if(o.scene==='gate'||this.dawn)this.stronghold();
      for(let j=0;j<(o.scene==='gate'?3:1);j++)this.vessel(j);
    }
    this.hero=this.actor('Captain',o.cls,o.look);
    this.ally=o.cls==='medic'?this.actor('Rivet','engineer'):this.actor('Clover','medic');
    if(this.well)this.vey=this.actor('Commodore Vey','support');
    if(o.scene==='wake'||o.scene==='choice')this.iona=this.actor('Iona','marksman');
    if(o.scene==='wake'||this.dawn)this.man=this.actor('Survivor','crewman');
  }
  private mesh(geo:T.BufferGeometry,m:T.Material,parent:T.Object3D=this.show){
    const p=new T.Mesh(geo,m);parent.add(p);this.geo.add(geo);this.mats.add(m);return p;
  }
  private batch(a:GeoAcc,parent:T.Object3D=this.show,lit=false){
    return this.mesh(a.build(),lit?this.lit:this.paint,parent);
  }
  private sprite(parent:T.Object3D,x:number,y:number,z:number,w:number,color:number,opacity=1,thin=1,mist=false){
    const m=new T.SpriteNodeMaterial({color,map:this.halo,opacity,transparent:true,depthWrite:false,
      blending:mist?T.NormalBlending:T.AdditiveBlending,toneMapped:false,fog:false});
    this.mats.add(m);
    const s=new T.Sprite(m);parent.add(s);s.position.set(x,y,z);s.scale.set(w,w*thin,1);return s;
  }
  private actor(name:Voice|'Rank',cls:ClassId,look:Look|null=null){
    const body=new Soldier(this.cast.length+1,name,0,cls);
    body.state='alive';
    const rig=new CampRig(body,look,name==='Captain',true);
    rig.quiet=true;
    if(rig.aura)rig.aura.reduced=this.reduced;
    if(name==='Iona')this.removeHood=dressIona(rig);
    const {head,spine}=rig.joints;
    if(name==='Commodore Vey'||name==='Rank'||name==='Survivor'){
      // Vey and the missing company share the roster's frames but wear
      // Admiralty blue. Only tint copies of the game's cached fabric.
      const vey=name==='Commodore Vey';
      rig.root.traverse(obj=>{
        if(!(obj instanceof T.Mesh)||obj===head||obj.parent===head||!obj.geometry.hasAttribute('color'))return;
        const g=obj.geometry.clone(),c=g.getAttribute('color');
        for(let j=0;j<c.count;j++){
          const r=c.getX(j),v=c.getY(j),b=c.getZ(j);
          const k=Math.max(r,v,b);
          if(vey?r>.25&&v>.29*r&&v<.88*r&&v>b*1.75:k>.055&&k>Math.min(r,v,b)*1.51){
            c.setXYZ(j,.034*k,.14*k,.245*k);
          }
        }
        this.geo.add(g);obj.geometry=g;
      });
    }
    if(name==='Commodore Vey'){
      const hat=new GeoAcc(),collar=new GeoAcc();
      hat.prim(UNIT.cyl16,0,.314,0,.45,.105,.426,ink)
        .prim(UNIT.cyl16,0,.344,0,.46,.017,.435,brass)
        .prim(UNIT.ico1,0,.271,-.22,.391,.051,.234,ink)
        .box(0,.315,-.221,.061,.061,.021,brass,0,0,.785);
      collar.prim(UNIT.ico1,0,.497,.015,.683,.207,.558,0x142a43);
      for(const s of [-1,1]){
        collar.prim(UNIT.ico1,s*.29,.439,-.021,.246,.115,.319,brass);
        for(let j=0;j<4;j++)collar.box(s*.29,.25+j*.045,-.163,.101,.02,.026,brass);
      }
      this.batch(hat,head);this.batch(collar,spine);
    }
    if(name==='Rank'){
      const cap=new GeoAcc().prim(UNIT.cyl16,0,.256,0,.356,.129,.349,ink)
        .prim(UNIT.cyl16,0,.215,0,.362,.019,.356,brass)
        .box(0,.255,-.181,.04,.04,.02,pale,0,0,.785);
      this.batch(cap,head);
    }
    if(name==='Survivor'){
      const dressing=new GeoAcc().prim(UNIT.cyl16,0,.263,0,.354,.116,.376,pale,0,0,.122)
        .prim(UNIT.cyl16,0,.297,0,.352,.066,.369,0xc9c2a0,0,0,-.031)
        .box(.094,.265,-.163,.053,.059,.017,0x894940,0,0,.61);
      this.batch(dressing,head);
      const collar=new GeoAcc().prim(UNIT.ico1,0,.44,0,.54,.149,.465,pale)
        .box(-.077,.35,-.205,.13,.28,.027,pale,0,0,-.31)
        .box(-.076,.35,-.225,.076,.022,.015,ink,0,0,-.31);
      this.batch(collar,spine);
    }
    rig.root.traverse(obj=>{if(obj instanceof T.Mesh&&obj.geometry.hasAttribute('color'))obj.material=this.paint});
    this.show.add(rig.root);
    const foot=this.mesh(new T.PlaneGeometry(1.57,.94),
      new T.MeshBasicNodeMaterial({map:this.halo,color:0x020618,transparent:true,depthWrite:false,opacity:.92}),rig.root);
    foot.rotation.x=-pi/2;foot.position.y=.011;
    const a={body,rig,eye:0,top:0};
    this.cast.push(a);
    for(let j=0;j<9;j++)this.pose(a,0,0,0,0,'',.04);
    a.eye=head.getWorldPosition(pawn).y+.19;
    a.top=new T.Box3().setFromObject(head).max.y;
    return a;
  }
  rivetSpeech(speaker:string){
    const actor=speaker==='Captain'?this.hero:speaker==='Rivet'?this.ally:undefined
    return actor?.rig.rivet?.speech
  }
  rivetNarration?:boolean;
  private pose(a:Actor,x:number,y:number,z:number,yaw:number,voice:Voice,dt:number,look=0,down=0,move=0,emote?:Emote){
    const {rig:r,body:b}=a,t=4+this.time,ground=()=>y;
    b.gait.begin(b);b.pos.set(x,y,z);b.yaw=yaw;
    if(move)b.gait.finish(b,dt);else b.gait.step(b,dt,0,0,0);
    r.root.position.copy(b.pos);r.root.rotation.y=yaw;r.attention=look;r.root.visible=true;
    r.update(b,{t,dt,move,crouch:0,prone:0,lie:0,reviving:false,kick:0,ground,onDeck:!move},true);
    r.relax(b,t,dt,move,emote??(voice===b.name?'talk':move?'idle':'listen'),this.reduced,false,ground,2.2*this.phase);
    if(r.rivet&&this.rivetNarration!==undefined)r.rivet.activity(t,this.reduced,voice===b.name&&this.rivetNarration);
    r.joints.head.rotateX(-down);
  }
  private lift(x:number,y:number,z:number,dt:number){
    const r=this.hero.rig,{spine,hands,armU,armL,paws,item}=r.joints;
    const f=FIGURE[r.character];
    const hand=hands[1].copy(spine.worldToLocal(pawn.set(x,y,z)));
    solveLimb(armU[1],armL[1],hand,f.arm,f.fore,pole.set(.42,-1,.25));
    paws[1].solve(armU[1],armL[1],item,undefined,0,dt,true);
    paws[1].grasp(.86);
  }

  private sky(){
    const {dawn,well,rand}=this;
    const horizon=dawn?0xffd396:well?0x193d4b:0x8eaebe;
    const key=new T.DirectionalLight(dawn?0xffd6bd:0xffddc6,2.23);
    key.position.set(-2,2,-4);this.rim.position.set(1,2,4);
    if(dawn)this.rim.color.set(0xff9145);
    this.show.add(key,new T.HemisphereLight(0x9fc8ff,0xf28b65,1.14));
    this.show.fog=new T.Fog(well?0x164255:dawn?0xc68969:0x546f83,4,well?32:83);
    const dome=new T.SphereGeometry(150,28,48),colors:number[]=[];
    for(let j=0;j<dome.attributes.position.count;j++){
      const y=dome.attributes.position.getY(j),c=new T.Color(horizon);
      c.lerp(new T.Color(dawn?0xce6970:0x20374d),ease(-6,19,y)).lerp(new T.Color(0x061022),ease(14,39,y));
      colors.push(c.r,c.g,c.b);
    }
    dome.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    this.mesh(dome,new T.MeshBasicNodeMaterial({vertexColors:true,side:T.BackSide,fog:false,toneMapped:false}));
    const rocks=new GeoAcc(),glow=new GeoAcc(),spray=new GeoAcc(),water=new GeoAcc();
    water.box(0,-1.46,23,174,1,168,well?0x154655:dawn?0x435668:0x213d51);
    for(let i=0;i<1400;i++){
      const x=(rand()-.5)*88,z=rand()*61-5,w=rand();
      const track=Math.abs(x+9)<1.6+.16*(42-z)&&dawn;
      water.prim(UNIT.ico,x,-.94+rand()*.08,z,.58+3*w,.05+.41*w,.11+.39*w,
        track?0xe28654:rand()>.72?0x4e7e8e:0x2e4c63,0,.1*rand(),.05*rand());
    }
    this.batch(water,this.water);
    for(let j=0;j<62;j++){
      const s=j%2?1:-1,h=2+rand()*29,z=25+55*rand();
      rocks.prim(UNIT.ico,s*(17+rand()*23),-3,z,8+rand()*11,h,15,stone,.34,.41,s*.23);
    }
    if(!well){
      const x=-11,y=dawn?8:17,z=68;
      this.mesh(new GeoAcc().prim(UNIT.ico1,x,y,z,6.2,6.2,6.2,dawn?0xfff4c1:0xbde7ff).build(),
        new T.MeshBasicNodeMaterial({vertexColors:true,toneMapped:false,fog:false}));
      this.sprite(this.show,x,y,z,40,dawn?0xffa43b:0x8bccff,.65);
    }
    for(let j=0;j<12;j++){
      this.mist.push(this.sprite(this.show,0,1,6+3.7*j,17+rand()*24,dawn?0xf3b280:0x9ac4d7,.19,.19,true));
    }
    if(!dawn){
      for(let j=0;j<970;j++){
        const x=rand()*24-12,y=rand()*22-2,z=rand()*25-5;
        if(well)glow.prim(UNIT.ico,x,y,z,.019,.019,.019,j%5?0x6798af:fire);
        else spray.box(x,y,z,.012,.13+rand()*.18,.01,0xa2cfe5,0,0,.3);
      }
      if(well)this.batch(glow,this.rain,true);
      else this.mesh(spray.build(),new T.MeshBasicNodeMaterial({vertexColors:true,transparent:true,opacity:.29,depthWrite:false}),this.rain);
    }
    this.batch(rocks);
  }
  private pier(){
    const a=new GeoAcc(),lit=new GeoAcc(),{rand,dawn,well}=this;
    for(let j=0;j<26;j++){
      const x=.35*(j-12);
      a.box(x,-.15,-1,.342,.3,6,well?stone:j%4?wood:0x604033);
      for(let i=0;i<3;i++)a.box(x,.002,-3+i*2.3,.025,.007,.026,brass);
    }
    // Encircling walls behind the well leave a ragged skylight in the vault.
    if(well){
      for(let i=-10;i<=10;i++){
        const angle=i*.16,x=10*sin(angle),z=9+11*cos(angle),h=13+2*cos(i);
        a.box(x,4,z,2.94,h,1.1,ink,0,angle);
        a.box(x,4,z,1,8,1.28,stone,0,angle);
        for(const n of [1,6,8])a.box(x,n,z,2.22,.18,1.46,stone,0,angle);
        if(i%2===0){
          const x1=x-.89*sin(angle),z1=z-.89*cos(angle);
          lit.box(x1,4.53,z1,.128,2.9,.143,teal,0,angle);
          lit.box(x1,2.61,z1,.38,.38,.19,teal,0,angle,pi/4);
          this.sprite(this.deck,x1,3.49,z1,3.8,teal,.32,1.65);
        }
      }
    }
    for(const side of [-1,1]){
      a.box(side*3.91,-1.3,1,1,4,1.3,ink)
        .prim(UNIT.cyl,side*3.91,.8,1,.55,.23,.55,brass)
        .prim(UNIT.cyl,side*3.91,1.09,1,.33,.51,.33,ink);
      lit.prim(UNIT.cyl,side*3.91,1.08,1,.37,.29,.37,fire);
      this.sprite(this.deck,side*3.91,1.08,1,2,0xff800f);
      if(well){
        for(let i=0;i<6;i++){
          const x=side*(5.9+rand()),z=3.8+3.54*i;
          a.prim(UNIT.cyl,x,6,z,1.57,17,1.57,stone);
          for(let h=0;h<5;h++)a.prim(UNIT.cyl,x,3*h,z,1.92,.28,1.92,ink);
          for(let j=0;j<8;j++)lit.box(x,2+j*.21,z-.821,.021,.14,.018,teal);
          const chain=new GeoAcc(),links=new T.Group();
          links.position.set(x*.79,12.63,z-.79);this.chains.push(links);this.deck.add(links);
          for(let j=0;j<36;j++){
            const y=-.397*j;
            for(const d of [-1,1]){
              if(j%2===0){
                chain.box(d*.113,y,0,.06,.499,.075,brass);
                chain.box(0,y+d*.224,0,.246,.063,.075,brass);
              }else{
                chain.box(0,y,d*.113,.075,.499,.06,brass);
                chain.box(0,y+d*.224,0,.075,.063,.246,brass);
              }
            }
          }
          this.batch(chain,links);
        }
      }
      if(dawn){
        const ward=this.o.ending==='evacuate',x=side*3.18;
        a.box(x,1.86,.73,.09,3.72,.12,ink).box(x,2.98,.73,.85,.028,.045,brass)
          .box(x,2.34,.73,.79,1.32,.031,ward?pale:0x174056);
        for(const angle of [-1,1])a.box(x,2.43,.701,.155,.6,.027,ward?copper:brass,0,0,angle*(ward?pi/4:.43));
      }
    }
    if(this.o.scene==='wake'){
      const lid=new GeoAcc();
      for(const s of [-1,1]){
        a.box(s*.463,.381,-.11,.075,.76,2.08,wood).box(0,.381,-.11+s*1,.93,.76,.08,wood);
        for(let j=0;j<3;j++)a.box(s*.472,.38,.56-.67*j,.075,.766,.103,brass);
      }
      for(let i=0;i<6;i++)lid.box(-.4+.16*i,.046,-.11,.154,.084,2.08,i%2?0x7a4930:wood);
      for(let i=0;i<3;i++)lid.box(0,.094,.58-i*.694,.997,.029,.09,brass);
      lid.box(0,.118,.239,.195,.034,.207,pale,0,.785);
      this.lid.position.y=.76;
      this.batch(lid,this.lid);
    }
    this.batch(a,this.deck);this.batch(lit,this.deck,true);
  }

  private stronghold(){
    const masonry=new GeoAcc(),lit=new GeoAcc(),{fort,rand}=this;
    fort.position.z=42;
    for(const s of [-1,1]){
      for(let j=0;j<31;j++){
        const h=4+rand()*13,z=rand()*7;
        masonry.prim(UNIT.ico,s*(7+rand()*24),-4,z,3+rand()*10,h,9,stone,0,rand(),s*.19);
      }
      for(let j=0;j<5;j++){
        const x=s*(7+5*j),y=15-1.8*j,z=j-.5;
        masonry.box(x,y*.5-3,z,5, y,5,stone);
        for(let k=0;k<3;k++){
          masonry.box(x,y-k*3-3,z,5.16,.32,5.19,ink);
          for(let u=0;u<3;u++)lit.box(x+u-1,y-k*3-4.6,z-2.55,.23,1.5,.08,fire);
        }
        for(let k=0;k<4;k++)masonry.box(x-1.9+1.3*k,y-2.6,z-2.24,.8,.9,.84,stone);
      }
      const x=s*8;
      masonry.prim(UNIT.cyl,x,7,-3,6,19,6,0x394450).prim(UNIT.cyl16,x,16.4,-3,6.7,1,6.7,ink)
        .prim(UNIT.cone,x,21,-3,6.81,5.8,6.81,ink).prim(UNIT.cone,x,24,-3,.53,3,.53,brass);
      for(let k=0;k<5;k++)masonry.prim(UNIT.cyl,x,3.1*k+1,-3,6.27,.37,6.27,ink);
      for(let k=0;k<8;k++){
        const u=cos(k*pi/4),v=sin(k*pi/4);
        masonry.prim(UNIT.cyl6,x+2.62*u,17.8,-3+2.62*v,.29,2.23,.29,ink);
        for(let j=0;j<4;j++)lit.prim(UNIT.cyl6,x+3*u,3.1*j+5,-3+3*v,.36,1.93,.36,fire);
      }
      lit.prim(UNIT.cyl16,x,17.72,-3,4.71,1.89,4.71,fire);
      this.sprite(fort,x,17.77,-6,15,0xff842a,.83);this.sprite(fort,x,17.74,-6,32,fire,.33,.038);
      for(let j=0;j<22;j++){
        const k=j/21;
        masonry.box(s*(4.05+6.1*k),k*k*14+1.6,-4.5,.256,.13+1.43*k,.28,brass,0,0,-s*(1.22-k));
      }
      for(let j=0;j<7;j++){
        const a=(j+.5)*pi/14;
        masonry.box(s*5*cos(a),4.26+5*sin(a),-1,2.4,1.1,2.2,stone,0,0,s*a);
      }
    }
    masonry.box(0,11,0,13,2.7,3,ink).box(0,14,1,7,7,4,stone)
      .prim(UNIT.cone4,0,21,1,12,8,9,ink,0,pi/4).prim(UNIT.cone,0,25,1,.7,6,.7,brass);
    lit.box(0,14,-1.12,1.6,1.6,.1,fire,0,0,pi/4);
    this.batch(masonry,fort);this.batch(lit,fort,true);
  }
  private vessel(index:number){
    const b=new T.Group(),a=new GeoAcc(),lit=new GeoAcc();
    this.show.add(b);this.ship.push(b);
    a.box(0,.12,0,3.42,1.48,10.9,ink).box(0,.89,0,3.67,.14,11.23,wood)
      .box(0,1.86,-3.84,2.58,1.87,2.11,stone).box(0,2.83,-3.84,2.94,.13,2.38,ink)
      .prim(UNIT.cyl,0,4,-4,.15,4.2,.15,ink).prim(UNIT.cyl,-.7,3.31,-4.1,.63,1.63,.63,ink)
      .prim(UNIT.cyl,-.7,4.1,-4.1,.66,.21,.66,copper);
    lit.box(0,2.29,-3.84,2.65,.43,2.18,fire);
    for(let i=-2;i<=2;i++){
      a.box(i*.517,2.24,-3.84,.097,.65,2.24,ink);
      a.box(0,2.24,-3.84+i*.508,2.69,.65,.098,ink);
    }
    for(let i=-5;i<=5;i++)a.box(0,.962,i*1.06,3.66,.023,.023,ink);
    a.box(0,.114,5.468,1.34,.46,.042,ink).box(0,.114,5.519,.28,.28,.042,brass,0,0,pi/4);
    for(let i=-6;i<=6;i++){
      const x=i*.325;
      a.box(x,.046,5.58-.24*x*x,.36,.91,.38,0x223142);
    }
    for(const s of [-1,1]){
      a.box(1.71*s,.36,0,.12,.23,10.93,copper).box(1.68*s,1.56,0,.08,.085,11,brass);
      for(let j=0;j<9;j++){
        const z=1.34*(j-4);
        a.box(1.68*s,1.21,z,.071,.66,.07,ink).box(1.705*s,1.26,z-.29,.041,.044,.78,brass,0,0,.13);
        a.prim(UNIT.cyl,s*1.783,.605,z,.222,.057,.222,brass,0,0,pi/2);
        a.prim(UNIT.cyl,s*1.819,.605,z,.126,.066,.126,ink,0,0,pi/2);
      }
      lit.prim(UNIT.ico,s*1.62,1.75,5,.23,.32,.23,fire);
      this.sprite(b,s*1.62,1.75,5,2,0xff6418);
      for(let j=0;j<3;j++){
        const z=2.57*j-1.35;
        const x=s*.748;
        if(index||this.o.scene!=='gate'||j===0){
          a.box(x,1.177,z,.78,.52,2.03,wood);
          for(const i of [-1,1])a.box(x,1.443,z+.67*i,.811,.028,.116,brass);
          continue;
        }
        a.box(x,1.022,z,.8,.12,2.05,wood);
        for(const side of [-1,1]){
          a.box(x+side*.39,1.19,z,.05,.42,2.08,wood);
          a.box(x,1.19,z+side,.76,.42,.08,wood);
        }
        const lid=new T.Group(),cover=new GeoAcc();
        cover.box(s*.4,0,0,.81,.052,2.04,wood);
        for(const i of [-1,1])cover.box(s*.4,.031,.67*i,.811,.028,.116,brass);
        lid.position.set(x-s*.4,1.43,z);
        b.add(lid);this.batch(cover,lid);
        const cls=(['scout','rifleman','marksman','engineer'] as const)[this.ranks.length];
        this.ranks.push({actor:this.actor('Rank',cls),x,z,lid});
      }
    }
    this.batch(a,b);this.batch(lit,b,true);
    const flag=new T.PlaneGeometry(2.48,1.54,20,6);
    flag.translate(1.24,-.77,0);
    const m=this.mesh(flag,new T.MeshBasicNodeMaterial({side:T.DoubleSide,color:0xfff8e3}),b);
    m.position.set(0,5.99,-4);this.ribbons.push(m);
  }
  private undertow(){
    const hull=new GeoAcc(),glow=new GeoAcc(),jaw=new GeoAcc(),{beast,lure}=this;
    hull.prim(UNIT.ico1,0,0,0,10,7.3,6,0x115065)
      .prim(UNIT.ico1,0,-.69,-2.37,7.2,3.8,1.68,0x1b0d29);
    jaw.prim(UNIT.ico1,0,-2.32,-2.07,8.5,2.4,3.4,0x184150);
    for(let i=-6;i<=6;i++){
      const x=i*.52,y=cos(i*.21);
      hull.prim(UNIT.cone,x,.57*y-.33,-2.85-.48*y,.49,.55+.71*(i%2?y:1),.52,pale,pi,0,-x*.14);
      jaw.prim(UNIT.cone,x,-.86-.28*y,-2.81-.64*y,.48,.81+.38*y,.44,pale,0,0,-x*.19);
    }
    for(const s of [-1,1]){
      for(let j=0;j<3;j++){
        const x=s*(1.47+1.04*j),y=1.31-.32*j,z=-2.9+.34*j,d=1.13-j*.19;
        hull.prim(UNIT.ico1,x,y,z+.21,d*1.41,d*1.4,d,ink)
          .box(x,y+.53,z,.97*d,.31,.71,0x256272,0,0,s*.38)
          .prim(UNIT.ico,x,y,z-.46*d,.13,.66*d,.1,ink);
        glow.prim(UNIT.ico1,x,y,z,d,d*.81,d,teal);
        this.sprite(beast,x,y,z-.62,3.6,teal,.63);
      }
      for(let j=0;j<8;j++){
        const a=j*.38,x=s*4*cos(a),y=3*sin(a);
        hull.prim(UNIT.ico,x,y,-.71,2.54,1.7,2.18,0x225671,.39,0,s*a);
      }
      for(let i=0;i<6;i++){
        const arm=new GeoAcc(),tip=new GeoAcc();
        for(let j=0;j<10;j++){
          const x=.95*sin(j*.48),w=1.14-j*.074;
          arm.prim(UNIT.ico1,x,j*.84,0,w,1.34,w,0x433161,0,0,-.54*cos(j*.48));
        }
        tip.prim(UNIT.ico1,-.95,8.11,0,.49,.61,.5,teal);
        const m=this.batch(arm,beast);this.batch(tip,m,true);this.arms.push(m);
        m.position.set(s*(2+i*.59),-1.9,.9);m.rotation.z=s*(.37-i*.22);
      }
    }
    for(let j=0;j<16;j++)hull.prim(UNIT.ico,0,2.78+2.71*sin(j*.187),-j*.29,.22,.651,.33,0x305f59,1.16*sin(j*.187),0,0);
    this.batch(hull,beast);this.batch(jaw,this.tusks);
    this.batch(glow,beast,true);this.sprite(lure,0,0,0,4,fire,.89);
    this.batch(new GeoAcc().prim(UNIT.ico1,0,0,0,.78,1,.78,fire),lure,true);
    lure.position.set(0,3.32,-4.41);
    if(this.o.scene==='choice'){
      const lights=new GeoAcc();
      for(const x of [-2.8,.68,3.81]){
        const z=11+x*.31;
        lights.prim(UNIT.ico1,x,.07,z,.39,.55,.39,fire).prim(UNIT.cyl6,x,-.84,z,.07,1.6,.07,0x314747);
        this.sprite(this.show,x,.17,z,3.68,fire);
      }
      this.batch(lights,this.show,true);
    }
  }

  private direct(shot:Shot,v:Voice,k:number,dt:number){
    const {hero,ally,iona,man,vey,dawn,phase:p,camera:c,ship,beast,time:t}=this;
    const watch=shot==='wreck'||shot==='rise'||shot==='convoy'||shot==='jaw'||shot==='eyes'||shot==='still';
    const up=ease(.05,.8,k),nod=sin(pi*k),wave=.082*sin(1.9*t);
    const place=(x:number,y:number,z:number,tx:number,ty:number,tz:number)=>{
      c.position.set(x,y,z);c.lookAt(tx,ty,tz);
    };
    const close=(a:Actor,side:number)=>{
      const h=Math.max(.98,(a.top-a.eye)*3.72);
      const d=Math.max(h/.645,1.45/c.aspect)-.185*p;
      const {x,y,z}=a.body.pos;
      place(x+side*((a===iona?.266:.573)+.249*p),y+a.eye-.083*nod,z-d,x+.119*side,y+a.eye-.084,z);
    };
    this.flame.position.set(-.32,1.25,-.83);this.flame.intensity=1.36+.22*sin(5*t);
    this.cast.forEach(a=>a.rig.root.visible=false);
    this.deck.visible=shot!=='convoy'&&shot!=='cargo'&&shot!=='flag';
    this.fort.position.y=dawn&&this.o.ending==='evacuate'?-15:0;
    if(this.o.scene==='wake'){
      const b=ship[0],dock=shot==='wreck'?up:1,wide=shot==='flag';
      b.rotation.set(-.034+wave*.42,2.69,.118+wave*.36);
      b.position.set(-2.6+1.94*dock,-.86+wave,14.1-5.2*dock);
      this.pose(hero,-.921,0,.17,watch?-2.96:-1.02,v,dt,watch?.05:-.12,
        watch?-.08:shot==='knock'||shot==='open'?.44:shot==='lead'?.064:.18);
      this.pose(ally,.96,0,.25,watch?2.92:1.04,v,dt,.12,watch?0:.27);
      this.pose(iona!,-2.02,0,.74,watch?-2.48:-.772,v,dt,-.19,watch?0:.106);
      const open=shot==='open'?up:Number(!watch&&!wide&&shot!=='knock');
      const impact=shot==='knock'&& !this.reduced?
        Math.max(...[.19,.67,1.16,2.64].map(s=>Math.max(0,1-18*Math.abs(3.7*k-s)))):0;
      this.lid.position.y=.76+.017*impact+.041*sin(open*pi);
      this.lid.position.z=-2.11*open;
      if(shot==='open'&&open<.79)this.lift(-.46,.87,.627-1.38*open,dt);
      if(man&&open>.62){
        const height=shot==='open'?ease(.62,1,open):1;
        this.pose(man,0,.696-man.eye+.523*height,.253,.22,v,dt,.21,.22-.134*nod);
      }
      switch(shot){
        case 'wreck':
          place(-1.85+2.47*p,3.73-1.66*p,-6.44+2.23*p,-.14,1.73,5.38);break;
        case 'flag':{
          const a=b.localToWorld(pawn.set(1.04,5.24,-4));
          place(a.x+2.14-3.77*p,a.y-.83, a.z-5.43+p,a.x,a.y,a.z);break;
        }
        case 'knock':case 'open':
          place(-.39+.75*p,2.94-.51*open,-2.71+.17*p,0,.79+.398*open,.121);break;
        case 'breath':case 'buried':close(man!,1);break;
        case 'roll':close(ally,-1);break;
        case 'evidence':close(iona!,1);break;
        default:close(hero,1);
      }
    }else if(this.o.scene==='gate'){
      const row=shot==='cargo',traffic=shot==='convoy';
      const f=row?1:traffic?p:0;
      ship.forEach((b,i)=>{
        b.position.set(i===0?0:i===1?-6.28:7.36,-.91+.07*sin(i+t),28-i*8+f*4);
        b.rotation.set(.009*sin(t+i),i===0?0:i===1?.35:-.28,.054*sin(1.56*t+i));
      });
      this.ranks.forEach(({actor,lid,x,z},i)=>{
        const open=row?ease(i*.055,.29+i*.055,k):0;
        lid.rotation.z=Math.sign(x)*open*1.78;
        if(open<.34)return;
        const lift=ease(.34,1,open);
        const pos=ship[0].localToWorld(pawn.set(x,1.066,z-.768+.63*lift));
        this.pose(actor,pos.x,pos.y,pos.z,pi-.269,v,dt,-.32,.23*(1-lift));
        actor.rig.root.rotation.x=ship[0].rotation.x+(1-lift)*1.53;
        actor.rig.root.rotation.z=ship[0].rotation.z;
      });
      this.pose(hero,-.76,0,1.14,watch?3.07:-.83,v,dt,-.22,-.12);
      this.pose(ally,.747,0,1.157,watch?2.97:.92,v,dt,.26,.078);
      if(shot==='rise')place(-1.62+2.97*p,1.6+4.93*p,-3.63-4.96*p,0,4+6.96*p,34);
      else if(traffic)place(-11+6.3*p,14.53-3*p,-2+1.11*p,0,1.23,20);
      else if(row)place(3.17-2.34*p,4.31-2.91*p,39.7-.54*p,0,1.08,34.12);
      else close(shot==='orders'?hero:ally,shot==='orders'?1:-1);
    }else if(this.well){
      const reveal=shot==='lure',burst=shot==='jaw',after=shot==='still';
      const rise=reveal?-4.97+1.45*up:burst?-3.52+7.24*up:3.72-10*up;
      beast.visible=reveal||burst||after;
      beast.position.set(.17*sin(t),rise+wave,11.41);
      beast.rotation.set(.027*sin(t*2),.13*sin(t*.65),wave*.7);
      this.tusks.position.y=burst?-1.83*ease(.35,.81,k):-.31;
      this.arms.forEach((a,i)=>{a.rotation.x=.36*sin(1.63*i+1.451*t)});
      this.lure.position.x=.25*sin(2.24*t);
      const shift=watch?1:reveal?up:0;
      this.pose(hero,-.83,0,.124,-.844-2.14*shift,v,dt,-.13,.15*nod-.32*shift);
      this.pose(vey!,1.02,0,.22,.974+2*shift,v,dt,.23,shot==='son'?.29*up:.141-.3*shift);
      this.pose(ally,-1.871,0,.84,shift?-2.31:-.841,v,dt,-.16,-.15*shift);
      if(iona)this.pose(iona,2.237,0,.431,.898,v,dt,.15,.112);
      if(shot==='chain')place(1.26,2.93+p,4.29,5.34,5+4.32*p,10.02);
      else if(reveal)place(1.72-2*p,.51,-.91+5.6*p,0,-.63,7.18);
      else if(burst||after)place(.84-1.21*p,1.05+.75*p,-4.13-p,0,1.13+.54*Math.max(0,rise),8.71);
      else if(shot==='eyes')place(-1.63+2*p,2.15-.67*p,2.36,0,.23,11);
      else if(shot==='flood')close(iona!,-1);
      else if(shot==='uniform')place(.31-p,1.49,-4.76+.82*p,0,1.43,0);
      else if(v==='Captain')close(hero,1);
      else close(vey!,-1);
    }else{
      const hold=this.o.ending==='hold',last=shot==='end',wide=shot==='change';
      const b=ship[0];b.position.set(-7+6.3*p,-.86+wave,11.4+(hold?1:-1)*3*p);
      b.rotation.set(0,hold?1.21:1.93,.023*sin(t));
      const walk=last?ease(.455,.972,k):0;
      this.pose(hero,-.723,0,.12+1.06*walk,-.838-2.1*walk,v,dt,-.192,.17*nod,walk>0&&walk<1?.75:0);
      this.pose(man!,.81,0,.064,.95,v,dt,.21,.22*(1-up));
      this.pose(ally,1.75,0,.641,.72,v,dt,.236,.034);
      if(wide)place(-.41+3.43*p,1.64+1.26*p,-6.11-2*p,0,1.47+1.95*p,4.52);
      else if(last)place(-1.76+2.14*p,1.53+.32*p,-3.617-p,0,1.24,.36);
      else if(shot==='proof')close(ally,-1);
      else if(shot==='verdict')close(hero,1);
      else close(man!,-1);
    }
  }
  render(shot:Shot,voice:Voice,progress:number,dt:number){
    if(!this.reduced)this.time+=dt;
    const t=this.time,c=this.camera,k=this.reduced?.96:progress;
    this.phase=this.reduced?.88:ease(0,1,k);
    this.water.position.set(.34*sin(t),.051*sin(1.41*t),.161*sin(.89*t));
    this.rain.position.y=this.well?-10+t%8:-(6.4*t%9);
    this.mist.forEach((cloud,j)=>{cloud.position.x=(j%2?-1:1)*(8+j*.45)+3*sin(t*.38+j)});
    this.ribbons.forEach(({geometry})=>{
      const a=geometry.getAttribute('position');
      for(let j=0;j<a.count;j++){
        const x=a.getX(j);
        a.setZ(j,x*(.173*sin(x*4-7*t)+.064*sin(6*t+a.getY(j))));
      }
      a.needsUpdate=true;
    });
    this.chains.forEach((links,j)=>{
      const shock=shot==='jaw'||shot==='still'?1:shot==='lure'?ease(0,.45,k):.08;
      links.rotation.z=shock*.081*sin(3.4*t+j*2.3);
      links.rotation.x=shock*.052*cos(2.5*t+j);
    });
    this.rim.intensity=4.2+(this.reduced||this.dawn||this.well?0:4*Math.max(0,1-3*Math.abs(t%8-2.51)));
    c.aspect=sceneFrame.aspect;
    c.fov=c.aspect<1.16?47:36;c.updateProjectionMatrix();
    c.projectionMatrix.elements[9]=innerHeight<470?-.218:-.174;
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    this.direct(shot,voice,k,dt);
    this.g.gr.renderGameplayScene(this.show,c);
  }
  dispose(){
    this.removeHood?.();
    this.cast.forEach(a=>a.rig.dispose());
    release(this.show);
    this.geo.forEach(g=>g.dispose());
    this.mats.forEach(m=>m.dispose());
    this.halo.dispose();this.show.clear();
  }
}
