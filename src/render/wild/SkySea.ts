import * as T from 'three/webgpu';
import { angleDiff, clamp, damp, smoothstep } from '../../core/math';
import type { WildBeast } from '../../sim/WildBeast';
import { GeoAcc, release, sharedMat, UNIT } from '../../world/Geo';
import type { Terrain } from '../../world/Terrain';
import { BeastSignals } from '../BeastSignals';
import { fin, loft, ring, shade, type Paint } from '../creatures/Sculpt';

const sides=[-1,1], chalk=0xf2eeed, night=0x201932, plum=0x593a88, violet=0x9474c6;
const coral=0xff7553, lagoon=0x187785, deep=0x12324b, gold=0xffb53b;
const blue=new T.Color(.05,2.8,4.8);

function mesh(parent:T.Object3D,name:string,a:GeoAcc,material:T.Material=sharedMat){
  const m=new T.Mesh(a.build(),material);
  m.name=name;
  m.castShadow=m.receiveShadow=material===sharedMat;
  parent.add(m);
  return m;
}

type Slice=[z:number,y:number,width:number,height:number];
function tube(a:GeoAcc,points:Slice[],paint:number|Paint){
  loft(a,points.map(([z,y,w,h])=>ring('z',[0,y,z],w,h,10)),paint,
    {capStart:true,capEnd:true});
}

// Broad vanes terminate in alternating lightning bolts on the outer primaries.
function feather(a:GeoAcc,s:number,x:number,y:number,z:number,u:number,v:number,w:number,c:number){
  const bands=[[0,.46],[.34,1],[.78,.68]].map(([t,k])=>
    ring('x',[s*(x+u*t),y+.068*Math.sin(Math.PI*t),z+v*t],w*k,.103*k,5));
  loft(a,bands,(p,n)=>shade(c,Math.abs(p.x)>x+.69*u&&c!==chalk?1.36:n.y>.21?1.09:.88),
    {capStart:true,capEnd:[s*(x+u),y-.071,z+v]});
}

function wing(root:T.Object3D,s:number){
  const inner=new GeoAcc(),outer=new GeoAcc();
  loft(inner,[
    ring('x',[0,0,0],.686,.38,8),ring('x',[s*1.29,.084,.198],.866,.303,8),
    ring('x',[s*2.24,0,.14],.433,.22,8),
  ],(p,n)=>n.y<-.2?0xd5d1f0:plum,{capStart:true,capEnd:true});
  for(let i=0;i<6;i++){
    const x=.13+i*.304;
    feather(inner,s,x,0,.32,.55+i*.092,1.329-i*.032,.362,i%2?plum:violet);
    feather(inner,s,x,.246,.036,.77,.854,.369,i%2?chalk:violet);
  }
  for(let i=0;i<8;i++){
    const x=.016*i, length=3.79-i*.317;
    feather(outer,s,x,0,-.186+i*.073,length,-.53+i*.34,.33,i%3===1?chalk:i%3===2?plum:0x372465);
    feather(outer,s,x,.148,-.209+i*.058,length*.51,.011+i*.179,.251,i%2?0x558ad0:violet);
  }
  const arm=mesh(root,'Flight coverts',inner);
  arm.position.set(s*.442,.163,-.233);
  const hand=mesh(arm,'Flight primaries',outer);
  hand.position.set(s*2.139,0,.121);
  return {side:s,arm,hand};
}

/** Lift comes from paired shoulder and carpal rotations. A dive folds the
 * primaries back before flaring the entire wing across the landing arc. */
class Stormwing {
  private readonly wings;
  private readonly tail;
  private readonly neck;
  private readonly beak;
  private readonly talons;
  private bank=0;
  private yaw=0;
  constructor(private root:T.Group,lit:T.Material,plates:T.Mesh[]){
    const trunk=new GeoAcc(),head=new GeoAcc(),jaw=new GeoAcc(),crest=new GeoAcc();
    const stare=new GeoAcc(),tail=new GeoAcc();
    tube(trunk,[[-1.4,.115,.42,.406],[-.84,.085,.79,.811],[.18,0,.883,.854],
      [1.19,-.132,.473,.496],[1.79,-.15,.262,.22]],(p,n)=>n.y<-.15?chalk:p.z>.376?night:plum);
    tube(head,[[-.99,.128,.35,.261],[-.63,.158,.642,.57],[.08,.087,.693,.68],[.62,-.133,.491,.515]],
      (p,n)=>n.y<-.28?0xb9bce5:chalk);
    tube(head,[[-.789,.113,.377,.197],[-1.321,.06,.267,.208],[-1.57,-.039,.099,.119],[-1.591,-.241,.054,.027]],
      (p,n)=>n.y<-.34?0xb65627:gold);
    tube(jaw,[[.03,0,.314,.113],[-.622,.032,.194,.081],[-.751,.099,.065,.036]],0xdf7626);
    for(const s of sides){
      head.prim(UNIT.ico1,.414*s,.213,-.749,.526,.311,.456,night,0,-s*.561,s*.43);
      stare.prim(UNIT.ico,.468*s,.229,-.876,.383,.172,.25,blue,0,-s*.561,s*.43);
      fin(head,[s*.129,.22,-1.039],[s*.494,.465,-.45],[s*.976,.794,-.368],.247,plum);
      fin(head,[s*.214,.229,-1.043],[s*.468,.46,-.938],[s*1.13,.625,.11],.166,night);
      for(let i=0;i<4;i++){
        const y=.37-i*.201;
        fin(head,[s*.486,y,-.624],[s*.629,y+.145,-.192],
          [s*(1.06-i*.086),y-.24,.627],.249,i%2?chalk:violet);
      }
      for(let i=0;i<3;i++){
        const u=i*.23;
        fin(crest,[s*u,.41,-.431],[s*u,.506,.233],[s*(u+.22),1.359-u,1.19-u],.238,
          i%2?0x5496dc:0x72daff);
        const x=i*.153;
        fin(tail,[s*x,0,0],[s*(x+.267),.033,0],[s*(.39+i*.421),-.195,2.43-i*.336],.249,i%2?chalk:violet);
      }
    }
    mesh(root,'Thunderbird',trunk);
    this.tail=mesh(root,'Fan',tail);
    this.tail.position.set(0,-.153,1.216);
    this.neck=mesh(root,'Ruff',head);
    this.neck.position.set(0,.44,-1.08);
    this.beak=mesh(this.neck,'Beak',jaw);
    this.beak.position.set(0,-.182,-.691);
    mesh(this.neck,'Storm eyes',stare,lit);
    plates.push(mesh(this.neck,'Sky crest',crest));
    this.wings=sides.map(s=>wing(root,s));
    this.talons=sides.map(s=>{
      const a=new GeoAcc();
      loft(a,[ring('y',[0,0,0],.19,.224,6),ring('y',[0,-.623,.129],.112,.119,6)],
        gold,{capStart:true,capEnd:true});
      for(let i=-1;i<=1;i++){
        const x=i*.139;
        loft(a,[ring('z',[0,-.59,.129],.133,.105,5),
          ring('z',[x,-.656,-.191],.084,.081,5)],night,{capEnd:[2*x,-.799,-.299]});
      }
      const foot=mesh(root,'Talons',a);
      foot.position.set(s*.37,-.558,-.05);
      return foot;
    });
  }

  update(b:WildBeast,t:number,dt:number,wind:number,strike:number,dead:number){
    const u=b.progress, action=b.state==='attack';
    const dive=action?1-smoothstep(.55,.93,u):wind*.53;
    const flap=Math.sin(t*5.1+b.uid)*(1-dive)*(1-dead);
    const change=angleDiff(this.yaw,b.yaw);
    this.bank=damp(this.bank,clamp(change/Math.max(.016,dt),-1,1),3,dt);
    this.yaw=b.yaw;
    this.root.position.y+=1.6+.148*flap-dead*.94;
    this.root.rotation.set(-.048-.53*dive+.25*strike,b.yaw,-.43*this.bank+dead*1.06,'YXZ');
    this.neck.rotation.set(-.132-.19*wind+.148*strike,.127*Math.sin(t),0);
    this.tail.rotation.set(.126*flap-.33*strike,-.29*this.bank,.258*this.bank);
    this.beak.rotation.x=-.39*(wind+strike)-.067*(1+Math.cos(t*3.3));
    for(const {arm,hand,side:s} of this.wings){
      arm.rotation.set(-.173*flap,-s*dive*.79,s*(.19+.53*flap+.56*wind));
      hand.rotation.set(0,-s*(.125+.43*dive+.61*dead),s*(-.129+.485*Math.sin(t*5.1+b.uid-.82)*(1-dive)-.714*dead));
    }
    for(const foot of this.talons)foot.rotation.x=-.85+.88*wind+1.64*strike;
  }
}

class Tidebreaker {
  private readonly head;
  private readonly jaw;
  private readonly flippers;
  private readonly links:T.Mesh[]=[];
  private travel=0;

  constructor(private root:T.Group,lit:T.Material,plates:T.Mesh[]){
    const trunk=new GeoAcc(),skull=new GeoAcc(),jaw=new GeoAcc(),eyes=new GeoAcc(),crest=new GeoAcc();
    tube(trunk,[[-2,.37,1.51,1.49],[-.49,.12,2.04,1.865],[1.59,-.293,1.73,1.541],
      [2.48,-.51,1.194,1.149]],(p,n)=>n.y<-.2?0x85d2b7:n.y>.19?lagoon:deep);
    tube(skull,[[.871,.1,1.379,1.362],[-.551,.284,1.96,1.427],[-1.663,.06,1.62,.881],
      [-2.659,-.111,1.097,.518]],(p,n)=>n.y>.23?lagoon:n.y<-.38?0x3b253e:deep);
    tube(jaw,[[.621,0,1.31,.452],[-.65,-.2,1.619,.472],[-1.907,-.179,.988,.31]],
      (p,n)=>n.y>.61?0xb54459:0x74c8af);
    for(const s of sides) {
      skull.prim(UNIT.ico1,s*1.58,.492,-1.154,1.167,.622,1.119,deep);
      eyes.prim(UNIT.ico1,s*1.754,.515,-1.5,.794,.384,.784,blue,0,0,s*.38);
      eyes.prim(UNIT.ico1,s*1.997,.517,-1.759,.269,.352,.223,night);
      fin(skull,[s*1.175,.487,-2.061],[s*1.531,.946,-1.342],[s*2.507,1.184,-.847],.463,deep);
      fin(skull,[s*1.388,.523,-1.928],[s*1.859,.992,-1.094],[s*2.179,1.879,.357],.315,coral);
      skull.prim(UNIT.ico1,s*.56,.219,-2.616,.529,.294,.346,deep,0,-s*.27,s*.19);
      for(let j=0;j<5;j++){
        const x=1.035+j*.141, z=-2.47+j*.309;
        fin(skull,[s*x,-.24,z-.09],[s*x,-.187,z+.199],[s*.91*x,-(j===1?1.12:.841),z],.235,chalk);
        fin(jaw,[s*x,.11,z+.64],[s*x,.02,z+.87],[s*1.06*x,.552,z+.767],.164,chalk);
      }
      loft(skull,[ring('y',[s*1.23,-.125,-2.124],.196,.245,7),
        ring('y',[s*1.26,-.672,-2.19],.133,.15,7)],chalk,{capEnd:[s*1.084,-1.281,-2.134]});
      for(let i=0;i<3;i++){
        const y=i*.477;
        fin(skull,[s*1.41,y-.076,-.88],[s*1.52,y-.443,.2],[s*(2.68-i*.23),y+.462,1.15],.413,coral);
        eyes.prim(UNIT.ico,s*1.846,y-.23,-.344,.392,.139,.748,blue,-.43,s*-.22);
      }
      fin(crest,[s*.624,1.126,-1.48],[s*1.221,.854,-.141],[s*1.759,2.439,.95],.743,coral);
      const shield=new GeoAcc();
      for(let i=0;i<3;i++){
        const z=i*.83-1.124;
        fin(shield,[s*1.31,.662,z],[s*1.69,-.81,z-.299],[s*2.154,.19,z+1.695],.52,i%2?0x42a591:0x2d8a86);
      }
      plates.push(mesh(root,'Scale mantle',shield));
    }
    mesh(root,'Reef leviathan',trunk);
    this.head=mesh(root,'Tidal crown',skull);
    this.head.position.set(0,.502,-1.576);
    this.jaw=mesh(this.head,'Lower jaw',jaw);
    this.jaw.position.set(0,-.716,-.732);
    mesh(this.head,'Deep lights',eyes,lit);
    plates.unshift(mesh(this.head,'Coral antlers',crest));
    this.flippers=sides.map(s=>{
      const a=new GeoAcc();
      loft(a,[ring('x',[0,0,0],.687,.38,8),ring('x',[s*1.189,-.135,.41],.81,.26,8)],
        lagoon,{capStart:true,capEnd:[s*2.443,-.24,1.985]});
      fin(a,[s*.416,-.14,.588],[s*1.523,-.186,1.14],[s*1.593,-.128,2.588],.28,coral);
      const finBone=mesh(root,'Pectoral',a);
      finBone.position.set(s*1.448,-.797,-.503);
      return {s,finBone};
    });
    let prev:T.Object3D=root;
    for(let i=0;i<4;i++){
      const w=1.291-i*.243,tip=new GeoAcc();
      tube(tip,[[-.43,0,w,w],[.57,0,w*.91,w*.9],[1.55,0,w*.69,w*.67]],lagoon);
      fin(tip,[0,w*.89,-.224],[0,w*.81,1.016],[0,1.582*w,1.58],.23*w,coral);
      if(i===3)for(const s of sides)fin(tip,[0,.37,.021],[0,-.456,1.11],[s*2.309,.028,2.738],.657,coral);
      const bone=mesh(prev,'Wave tail',tip);
      bone.position.set(0,i===0?-.492:0,i===0?2.039:1.269);
      this.links.push(bone);
      prev=bone;
    }
  }

  update(b:WildBeast,t:number,dt:number,wind:number,strike:number,dead:number){
    const phase=this.travel+=dt*(2.54+b.speed*.39);
    this.root.position.y+=2.1+.22*Math.sin(t*1.821)-3.27*dead;
    this.root.rotation.set(.21*wind-.173*strike,b.yaw,.104*Math.sin(phase)+1.2*dead,'YXZ');
    this.head.rotation.set(.25*wind-.144*strike,.057*Math.sin(phase),0);
    this.jaw.rotation.x=-.217-.179*Math.cos(phase)-.56*(wind+strike);
    for(const {s,finBone} of this.flippers)finBone.rotation.z=s*(-.36+.276*Math.sin(phase));
    for(let i=0;i<this.links.length;i++){
      this.links[i].rotation.set(.17*Math.cos(phase-i*.54),.41*Math.sin(phase-i*.91),0);
    }
  }
}

/** Independent species animators share attack outlines, hit reactions,
 * plated parts and scene lifetime with the encounter system. */
export class SkySeaView {
  private readonly root=new T.Group();
  private readonly glow=new T.MeshBasicMaterial({vertexColors:true});
  private readonly signals:BeastSignals;
  private readonly plates:T.Mesh[]=[];
  private readonly rig:Stormwing|Tidebreaker;
  private time=0;
  constructor(scene:T.Scene,terrain:Terrain,private b:WildBeast) {
    this.root.name=b.id;
    this.rig=b.id==='stormwing'?new Stormwing(this.root,this.glow,this.plates):
      new Tidebreaker(this.root,this.glow,this.plates);
    this.signals=new BeastSignals(scene,terrain,b);
    scene.add(this.root);
  }
  update(dt:number){
    const b=this.b,t=this.time+=dt;
    const dead=b.state==='fallen'?smoothstep(0,1,b.progress):0;
    const wind=b.state==='windup'?smoothstep(.02,.84,b.progress):0;
    const attack=b.state==='attack'?1:b.state==='recover'?1-smoothstep(0,.81,b.progress):0;
    this.root.position.copy(b.pos);
    this.rig.update(b,t,dt,wind,attack,dead);
    if(b.state==='stagger')this.root.rotation.z+=.43*Math.sin(Math.PI*b.progress);
    this.glow.color.setScalar((1+wind+attack)*(1-dead));
    for(let i=0;i<this.plates.length;i++){
      const plate=this.plates[i];
      if(plate.visible&&b.spec.plate>0&&b.armor[i]===0){
        this.signals.break(plate);
        plate.visible=false;
      }
    }
    this.signals.update(dt);
  }
  dispose(){
    this.root.removeFromParent();
    release(this.root);
    this.root.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose();});
    this.glow.dispose();
    this.signals.dispose();
  }
}
