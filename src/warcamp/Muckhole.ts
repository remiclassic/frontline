import * as T from 'three/webgpu';
import {GeoAcc,UNIT,release} from '../world/Geo';
import type {Game} from '../Game';
import type {Walker} from './Walker';
import {pierWatch,buildCavern,CavernPlan,cavernStop,stops} from './MooncapCaverns';
import {KeepPlan} from './KeepPlan';

export const cellarDoor={x:15,z:5.7,yaw:-1.6};
const floor=-18;
class CellarPlan extends KeepPlan{
  override floor(){return floor;}
  override blocked(x:number,_y:number,z:number,r=.34){
    return Math.abs(x)>4.15-r||z>5.2-r||z< -2.65+r||
      (Math.abs(x)>2.12-r&&Math.abs(z-.9)<1.05+r||Math.abs(x)>2.8-r&&Math.abs(Math.abs(z-.9)-1.32)<.33+r||Math.abs(x)>3.12-r&&z<-.48+r);
  }
}
const oak=0x80462d,dark=0x38202a,brass=0xe9ac50,green=0x195456,cream=0xffdfac;
function furnish(a:GeoAcc,l:GeoAcc){
  a.box(0,4.25,0,9,.25,11,dark);
  for(let i=-10;i<=10;i++)a.box(i*.42,-.08,0,.414,.16,11,i%2?0x633626:0x75412e);
  a.box(0,.012,1,2.3,.02,7.2,green);
  for(const s of [-1,1]){
    a.box(s*1.05,.026,1,.04,.01,7,brass);
    a.box(s*4.47,2,0,.25,4.4,11,0x5a3935).box(0,2,s*5.44,9,4.4,.28,0x533034);
    for(const z of [-4,-2,0,2,4]){
      a.box(s*4.16,2,z,.34,4.2,.32,oak).box(s*2.1,3.94,z,4.2,.32,.35,oak);
      a.box(s*3.57,3.43,z,1.55,.24,.32,oak,0,0,s*.72);
      for(const y of [.29,2.7])a.box(s*4.16,y,z,.39,.085,.37,brass);
    }
    for(const z of [-2,2]){
      const x=s*2.52;
      a.box(x,3.56,z,.04,.7,.04,brass);
      for(const y of [2.74,3.25])a.prim(UNIT.cyl,x,y,z,.49,.1,.49,dark);
      l.prim(UNIT.cyl,x,3,z,.32,.46,.32,0xffc269);
    }
    const x=s*3.14;
    a.prim(UNIT.cyl,x,.47,.9,.48,.94,.48,dark).prim(UNIT.cyl16,x,.95,.9,1.85,.12,1.85,oak);
    for(const z of [-.42,2.22]){
      a.prim(UNIT.cyl,x,.29,z,.33,.58,.33,oak).prim(UNIT.cyl,x,.58,z,.65,.12,.65,green);
    }
    a.prim(UNIT.cyl,x,1.18,.9,.12,.34,.12,cream);
    l.prim(UNIT.ico1,x,1.42,.9,.095,.18,.095,0xffbd56);
    for(let i=0;i<4;i++)a.box(x+s*.42,1.02,.5+i*.21,.21,.016,.16,cream,0,i*.24);
    a.box(s*.82,1.45,5.12,.22,2.9,.22,oak);
    l.box(s*.16,2.45,5.04,.42,.06,.05,0xffcc66,0,0,-s*.65);
  }
  for(let i=0;i<8;i++)a.box(0,.2+i*.28,5.14,1.6,.09,.14,brass);
  a.box(0,.54,-3.22,6.8,1.08,.95,dark).box(0,1.13,-3.22,7,.16,1.15,oak);
  for(let i=-6;i<=6;i++)a.box(i*.51,.55,-2.73,.47,.88,.05,green);
  a.box(0,.28,-2.59,6.8,.07,.08,brass);
  for(const y of [1.32,2.08,2.84]){
    a.box(0,y,-5,7.5,.09,.55,oak);
    for(let i=-9;i<=9;i++){
      if(Math.abs(i)<3||(i+Math.round(y*4))%5===0)continue;
      const x=i*.38,h=.25+.05*(i*i%3);
      l.prim(UNIT.ico1,x,y+.19,-4.93,.28,h,.28,i%3?0x26eade:0xff963a);
      a.prim(UNIT.cyl,x,y+.4,-4.93,.11,.23,.11,green).prim(UNIT.ico1,x,y+.53,-4.93,.18,.1,.18,brass);
    }
  }
  // The cellar's brass inlay follows the runner to the bar.
  for(const s of [-1,1]){
    for(let i=-4;i<=10;i++){
      a.box(s*.9,.032,i*.42,.105,.008,.105,brass,0,Math.PI/4);
    }
    for(let i=-8;i<=8;i++)a.box(s*4.31,.69,i*.61,.1,1.38,.59,i%2?oak:dark);
    a.box(s*4.24,1.41,0,.21,.1,10.6,brass);
    for(const z of [-1,3]){
      a.box(s*4.25,2.38,z,.07,1.73,1.15,green);
      for(const h of [1.56,3.19])a.box(s*4.19,h,z,.11,.07,1.34,brass);
      for(let i=-8;i<=8;i++){
        const t=i*.25;
        a.box(s*4.19,2.4+.38*Math.sin(t),z+s*.36*Math.cos(t),.04,.106,.1,brass,t,0,0);
      }
    }
    for(const z of [-2,-1.03]){
      a.prim(UNIT.cyl16,s*3.63,.68,z,.96,1.36,.96,oak);
      for(const y of [.1,.39,1.03,1.29])a.prim(UNIT.cyl16,s*3.63,y,z,1,.085,1,dark);
      a.prim(UNIT.cyl16,s*3.63,1.36,z,.81,.02,.81,0x51291e);
    }
    for(let i=0;i<4;i++)a.box(s*(.76+i*.58),.56,-2.68,.139,.139,.038,brass,0,0,.785);
    for(const x of [.78,1.05,2.45]){
      a.prim(UNIT.cyl,s*x,1.36,-3.15,.22,.3,.22,0xa75b2a);
      for(const y of [1.24,1.5])a.prim(UNIT.cyl,s*x,y,-3.15,.235,.035,.235,brass);
    }
  }
  for(const z of [-1.6,1.9]){
    for(let i=0;i<4;i++)a.box(0,.034+i*.003,z,(.82-i*.17),.003,(.82-i*.17),[brass,dark,green,brass][i],0,Math.PI/4);
  }
  a.box(-2.72,1.025,1.21,.82,.028,.61,0xab3020);
  a.box(-2.72,1.05,1.63,.073,.019,.38,0xab3020);
  a.box(-2.98,1.28,1.06,.056,.47,.056,dark,0,0,.28);
  a.prim(UNIT.ico1,-3.085,1.62,1.06,.14,.53,.07,cream,0,0,.28);
  // Nell, a masked raccoon in a green waistcoat and a copper monocle.
  const fur=0x95837a;
  a.prim(UNIT.ico1,0,1.21,-4,.92,1.18,.65,green);
  a.prim(UNIT.ico1,0,1.97,-4,1.06,.92,.85,fur);
  for(const s of [-1,1]){
    a.prim(UNIT.ico1,s*.39,2.31,-4,.32,.38,.24,dark);
    a.prim(UNIT.ico1,s*.39,2.32,-3.91,.19,.22,.12,0xdd9278);
    a.prim(UNIT.ico1,s*.235,1.99,-3.67,.56,.32,.19,dark,0,0,s*.19);
    a.prim(UNIT.ico1,s*.19,2,-3.58,.115,.14,.06,brass);
    a.prim(UNIT.ico,s*.19,2,-3.54,.06,.1,.04,0x120f15);
    a.prim(UNIT.ico1,s*.44,1.33,-3.65,.28,.28,.74,fur);
    a.prim(UNIT.ico1,s*.44,1.31,-3.29,.24,.19,.27,dark);
  }
  a.prim(UNIT.ico1,0,1.81,-3.6,.53,.34,.38,cream).prim(UNIT.ico1,0,1.88,-3.41,.18,.12,.12,dark);
  a.box(0,1.55,-3.75,.76,.14,.26,0xbb3830,0,0,.13);
  for(let i=0;i<18;i++){
    const t=i*Math.PI/9;
    a.box(.19+.13*Math.cos(t),2+.13*Math.sin(t),-3.51,.05,.023,.027,brass,0,0,t+Math.PI/2);
  }
  // Open ledger with a wax seal on the west table.
  for(const s of [-1,1]){
    a.box(-2.72+s*.18,1.045,1.21,.36,.06,.54,cream);
    for(let i=0;i<5;i++)a.box(-2.72+s*.18,1.08,1.05+i*.055,.25,.01,.014,dark);
  }
  a.prim(UNIT.cyl,-2.47,1.09,1.4,.13,.04,.13,0xbe3824);
}

export class Muckhole{
  private bar=new T.Scene();
  private cave?:T.Scene;
  private passage=new CavernPlan();
  get underground(){return this.w.keep===this.passage;}
  get scene(){return this.underground?this.cave!:this.bar;}
  private watch?:T.Mesh;
  private watchTime=0;
  get cavernStation(){
    if(!this.underground)return;
    const p=this.watch?.position;
    return cavernStop(this.w.x,this.w.z)??(p&&Math.hypot(p.x-this.w.x,p.z-this.w.z)<1.7?'watch':undefined);
  }
  changeRoom(descend:boolean){
    if(!this.inside||descend===this.underground)return;
    if(descend&&!this.cave){
      this.cave=buildCavern();
      this.watch=pierWatch();
      this.cave.add(this.watch);
    }
    this.w.leaveKeep=undefined;
    this.w.keep=descend?this.passage:this.plan;
    this.w.teleport(0,descend?5.35:-1.7,0,floor);
    this.w.leaveKeep=()=>this.detach();
    this.tick();
    this.game.audio.door(0,floor,this.w.z);
  }
  get camera(){return this.game.gr.camera;}
  private plan=new CellarPlan();
  get inside(){return this.underground||this.w.keep===this.plan;}
  get interior():Muckhole|undefined{return this.inside?this:undefined;}
  constructor(private game:Game,private w:Walker){}
  private build(){
    const a=new GeoAcc(),l=new GeoAcc();
    furnish(a,l);
    const room=new T.Group();
    room.position.y=floor;
    room.add(new T.Mesh(a.build(),new T.MeshLambertMaterial({vertexColors:true})),
      new T.Mesh(l.build(),new T.MeshBasicMaterial({vertexColors:true})));
    this.scene.add(room,new T.HemisphereLight(0xffdfbf,0xab7471,1.22));
    for(const [x,z,color] of [[-2.52,2,0xffac57],[2.52,-2,0xffac57],[0,-3,0x63faff]]){
      const light=new T.PointLight(color,x===0?5:27,8);
      light.position.set(x,2.85,z);
      room.add(light);
    }
  }
  enter(){
    if(this.inside)return;
    if(!this.scene.children.length)this.build();
    this.w.leaveKeep?.();
    this.w.keep=this.plan;
    this.w.teleport(0,3.45,0,floor);
    this.w.leaveKeep=()=>this.detach();
    this.tick();
    this.game.audio.door(0,floor,3.45);
  }
  tick(dt=0){
    if(!this.inside)return;
    if(this.underground&&this.watch){
      this.watchTime+=dt;
      const t=this.watchTime*.61;
      this.watch.position.set(3.6*Math.sin(t),floor+.04+.027*Math.abs(Math.sin(8*t)),-3.2);
      this.watch.rotation.y=Math.atan2(Math.cos(t),.28);
    }
    this.w.actor.keep=this.w.keep;
    if(this.w.actor.root.parent!==this.scene)this.scene.add(this.w.actor.root);
  }
  private detach(){
    this.w.leaveKeep=undefined;
    this.w.keep=this.w.actor.keep=undefined;
    this.game.gr.scene.add(this.w.actor.root);
  }
  leave(){
    if(!this.inside)return;
    this.detach();
    this.w.teleport(cellarDoor.x,cellarDoor.z,Math.PI/2);
  }
  station(){
    if(!this.inside||this.underground)return;
    const {x,z}=this.w;
    if(z>3.85&&Math.abs(x)<1.55)return 'exit';
    if(z< -1&&Math.abs(x)<2.55)return 'nell';
    if(Math.hypot(x+2.72,z-1.21)<1.87)return 'ledger';
  }
  prompt(){
    if(this.underground){
      const stop=this.cavernStation;
      if(stop==='watch')return 'Pier watch · Check manifest';
      return stop?stops[stop].name:'Mooncap Caverns · Shipping register';
    }
    switch(this.station()){
      case 'exit':return 'Climb to the Copper Acorn';
      case 'nell':return 'Nell · Secret merchant';
      case 'ledger':return 'Inspect the open ledger';
      default:return 'The Muckhole · Case notes';
    }
  }
  dispose(){
    if(this.inside)this.detach();
    for(const scene of [this.bar,this.cave]){
      if(!scene)continue;
      release(scene);
      scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();o.material.dispose();}});
      scene.clear();
    }
  }
}
