import * as THREE from 'three/webgpu';
import type { Game } from '../Game';
import type { ClassId } from '../config';
import { DEFAULT_LOOK, type Look } from '../core/Career';
import { hunterLook } from '../core/Hunts';
import { clamp } from '../core/math';
import { FIGURE } from '../render/creatures/Figure';
import { solveLimb } from '../render/SoldierRig';
import { Soldier } from '../sim/Soldier';
import { GeoAcc, release, sharedMat, UNIT } from '../world/Geo';
import { CampRig, type Emote } from './CampActor';
import type { Brawl } from './OffDutyGames';
import { TavernRoom } from './TavernRoom';

const floor=()=>0, seat=.46, pi=Math.PI;
const elbow=new THREE.Vector3();

function rosette(dye:number) {
  const a=new GeoAcc();
  for(const side of [-1,1]){
    a.prim(UNIT.ico,side*.049,.016,0,.115,.092,.046,dye,.1,0,side*.46);
    a.prim(UNIT.ico,side*.04,.016,-.024,.086,.04,.018,0x801233,.1,0,side*.46);
    a.box(side*.036,-.04,.013,.037,.13,.014,dye,.4,0,side*.51);
  }
  a.prim(UNIT.ico,0,0,-.021,.058,.065,.047,0xffce69);
  return new THREE.Mesh(a.build(),sharedMat);
}

function tankard(){
  const a=new GeoAcc();
  a.prim(UNIT.cyl,0,0,0,.178,.224,.178,0xb56825);
  for(const y of [-.09,.087])a.prim(UNIT.cyl,0,y,0,.186,.029,.186,0xffcc64);
  for(const y of [-.067,.063])a.box(.119,y,0,.103,.027,.025,0xffcc64);
  a.box(.16,0,0,.025,.156,.027,0xffcc64);
  for(let i=0;i<8;i++)a.prim(UNIT.ico,.057*Math.sin(i*1.73),.117+.014*Math.sin(i),.057*Math.cos(i*1.73),.103,.075,.1,0xffedc0);
  a.prim(UNIT.ico,.038,.059,-.078,.052,.141,.041,0xffedc0);
  return new THREE.Mesh(a.build(),sharedMat);
}

function custardHat(){
  const a=new GeoAcc();
  a.prim(UNIT.cyl16,0,0,0,.58,.075,.58,0xb45d22);
  a.prim(UNIT.ico1,0,.073,0,.564,.187,.564,0xfff1c9);
  for(let i=0;i<17;i++){
    const r=i*2*pi/17,x=.25*Math.sin(r),z=.25*Math.cos(r);
    a.prim(UNIT.ico,x,.026,z,.122,.129,.122,0xffb747);
    if(i%3===0)a.prim(UNIT.ico,x,-.07,z,.086,.25+.089*Math.sin(i),.086,0xfff5e0);
  }
  a.prim(UNIT.ico,0,.188,0,.132,.129,.132,0xd7263f);
  a.prim(UNIT.cyl6,.026,.27,0,.015,.115,.014,0x506029,0,0,-.46);
  return new THREE.Mesh(a.build(),sharedMat);
}

/** Guests use the walking rig on the taproom's flat floor, independent of
 * terrain and the visitor simulation outside. Extra poses target the wrists. */
class Guest extends CampRig {
  private s:Soldier;
  private age=0;
  private pose:Emote='idle';
  private props:THREE.Mesh[]=[];
  private mug?:THREE.Mesh;
  constructor(id:number,cls:ClassId,name:string,x:number,z:number,yaw:number,look:Look,bench=false){
    const s=new Soldier(id,name,0,cls);
    s.state='alive';
    super(s,look,false);
    this.s=s;
    this.root.name=name;
    this.place(x,z,yaw,bench?seat:0);
  }
  place(x:number,z:number,yaw:number,y=0){
    this.s.yaw=this.root.rotation.y=yaw;
    this.s.pos.set(x,y,z);
    this.root.position.copy(this.s.pos);
  }
  crown(pie:THREE.Mesh,age:number){
    this.head.localToWorld(pie.position.set(0,.335,0));
    const fall=1-clamp(age/.46,0,1);
    pie.position.y+=1.92*fall*(2-fall);
    pie.rotation.z=-.14+fall*2*pi;
    pie.scale.y=1-.45*Math.sin(pi*clamp((age-.46)/.18,0,1));
  }
  bowPin(color:number) {
    const pin=rosette(color);
    pin.position.set(-.117,.296,-.095);
    pin.rotation.z=.21;
    this.head.add(pin);
    this.props.push(pin);
  }
  pour(){
    const mug=this.mug=tankard();
    this.spine.add(mug);
    this.props.push(mug);
  }
  frame(dt:number,time:number,pose:Emote,reduced:boolean) {
    const s=this.s;
    if(this.pose!==pose){this.age=0;this.pose=pose;}
    this.age+=dt;
    this.friendly=pose==='talk'||pose==='wave'?1:0;
    this.update(s,{dt,t:time,move:0,lie:0,prone:0,crouch:0,kick:0,reviving:false,ground:floor});
    this.relax(s,time,dt,0,pose,reduced,s.pos.y===seat,floor,this.age);
    if(this.mug){
      const h=FIGURE[this.character].torso*.47-.052+(reduced?0:Math.sin(time*3.4)*.043);
      this.mug.position.set(-.136,h,-.41);
      this.reach(0,-.265,h,-.378);
    }
  }
  private reach(i:number,x:number,y:number,z:number){
    const f=FIGURE[this.character];
    this.hand[i].set(x,y,z);
    solveLimb(this.armU[i],this.armL[i],this.hand[i],f.arm,f.fore,elbow.set(i?.42:-.42,-1,.25));
  }
  play(note:number,t:number,reduced:boolean){
    this.spine.rotation.x-=.22;
    this.head.rotation.x-=.13;
    this.head.rotation.z+=reduced?0:Math.sin(t*3)*.055;
    for(let i=0;i<2;i++){
      const playing=note>=0&&Math.floor(note/4)===i;
      this.reach(i,playing?(note-3.5)*.049:(i?1:-1)*.194,.53+(playing?0:.066),-.313);
    }
  }
  box(b:Brawl,hero:boolean,reduced:boolean) {
    const t=b.impact;
    const attack=b.cue!==0, win=b.correct===hero;
    const windup=!hero&&b.phase==='cue'&&attack;
    const thrust=(start:number)=>Math.sin(pi*clamp((t-start)/.4,0,1));
    const swing=hero&&b.correct?thrust(attack?.32:0):!hero&&(!b.correct||attack)?thrust(0):0;
    const flinch=win?0:thrust(hero||!attack?.14:.46);
    const evade=hero&&b.correct&&b.cue===1?thrust(-.02):0;
    const guard=hero&&b.correct&&b.cue===2?thrust(-.02):0;
    const flex=!hero&&b.cue===0&&b.phase==='cue';
    const side=b.cue===1?0:1;
    const f=FIGURE[this.character], high=f.torso*.47;
    const effort=reduced?.55:1;
    this.spine.rotation.x+=effort*(.38*flinch-.19*swing-.53*evade);
    this.spine.rotation.y+=effort*(side?1:-1)*(.36*swing-(windup?.31:0));
    this.head.rotateX(.38*flinch);
    this.head.rotateZ(effort*.32*flinch);
    this.hips.position.z+=effort*(.094*flinch-.109*swing);
    for(let i=0;i<2;i++){
      const punch=i===side?swing:0, sign=i?1:-1;
      this.reach(i,sign*(flex?.4:.187-.104*punch-.08*guard),
        high+(flex?.263:.008+.13*guard+.04*punch+(i===side&&windup?.14:0)),
        flex?-.12:-.326-.31*punch+(i===side&&windup?.17:0));
    }
  }
  override dispose(){
    super.dispose();
    for(const p of this.props)p.geometry.dispose();
    this.root.removeFromParent();
    release(this.root);
  }
}

export type PubView='home'|'bar'|'piano'|'brawl'|'poker'|'dice'|'blackjack';

export class TavernStage {
  readonly scene=new THREE.Scene();
  readonly camera=new THREE.PerspectiveCamera(62,1,.045,30);
  private room=new TavernRoom();
  private pie=custardHat();
  private guests:Guest[]=[];
  private hero!:Guest;
  private biscuit:Guest;
  private keys:Guest;
  private nell:Guest;
  private tess:Guest;
  private crowd:Guest[];
  private time=0;
  private last='';
  private shadow=new THREE.Mesh(new THREE.CircleGeometry(1,24),new THREE.MeshBasicMaterial({
    color:0x180c14,transparent:true,opacity:.52,depthWrite:false,
  }));
  private pads:THREE.Mesh[]=[];
  constructor(private g:Game){
    const key=new THREE.DirectionalLight(0xffe1bc,2.21);
    key.position.set(3,5,4);
    const rim=new THREE.DirectionalLight(0xff9c51,1.6);
    rim.position.set(-3,2,-4);
    this.scene.add(this.room.root,this.pie,new THREE.HemisphereLight(0xffebd6,0xffaa79,1.66),key,rim);
    const add=(cls:ClassId,name:string,x:number,z:number,yaw:number,outfit:Partial<Look>,sit=false)=>{
      const q=new Guest(1301+this.guests.length,cls,name,x,z,yaw,{...DEFAULT_LOOK,...outfit},sit);
      this.guests.push(q);
      this.scene.add(q.root);
      return q;
    };
    this.nell=add('medic','Nell',-3.94,-3.55,pi+.18,{uniform:'winter',scarf:'rose'});
    this.nell.bowPin(0xf43558);
    this.nell.costume('Innkeeper');
    this.nell.pour();
    this.tess=add('leader','Tess',-1.84,-3.59,pi-.22,{uniform:'night',scarf:'sage'});
    this.tess.bowPin(0x27bda6);
    this.tess.costume('Camp cook');
    this.keys=add('engineer','Forte',4.33,-3.465,0,{uniform:'night',cape:'court'},true);
    this.keys.costume('Hoist operator');
    this.crowd=[
      add('rifleman','Pip',-3.8,.04,pi,{scarf:'rose'},true),
      add('scout','Berry',-2.19,1.65,pi/2,{cape:'brook'},true),
      add('marksman','Mallow',-5.41,1.65,-pi/2,{uniform:'night'},true),
      add('support','Oak',4.25,-.1,pi,{uniform:'woodland'},true),
      add('leader','Larkspur',2.89,1.26,-pi/2,{cape:'court'},true),
      add('medic','Fennel',5.61,1.26,pi/2,{uniform:'winter'},true),
    ];
    this.crowd[0].costume('Innkeeper');
    this.crowd[2].costume('Royal archivist');
    this.biscuit=add('crewman','Biscuit',.49,1,pi/2,{uniform:'winter',scarf:'indigo'});
    this.biscuit.costume('Welcoming officer');
    for(let i=0;i<2;i++){
      const pad=this.shadow.clone();
      pad.rotation.x=-pi/2;
      pad.scale.set(.46,.32,1);
      this.scene.add(pad);
      this.pads.push(pad);
    }
    this.visit();
    // Settle tails, hands and seat contacts before the first frame is shown.
    for(let i=0;i<14;i++)for(const q of [...this.crowd,this.keys])q.frame(.06,i*.06,'sit',false);
  }
  visit(){
    const {career,choice}=this.g;
    const look=hunterLook(career.data.look,undefined,career.data.regalia?.equipped,choice.cls);
    const next=JSON.stringify([choice.cls,look]);
    if(next===this.last)return;
    this.last=next;
    this.hero?.dispose();
    this.hero=new Guest(1318,choice.cls,'You',-.49,1,-pi/2,look);
    this.scene.add(this.hero.root);
  }
  tick(dt:number,view:PubView,b:Brawl,note:number,speaker:string,dealer:string) {
    const t=this.time+=dt, reduced=this.g.settings.data.reducedMotion;
    const cam=this.camera;
    cam.aspect=this.g.gr.camera.aspect;
    const shot=(x:number,y:number,z:number,a:number,h:number,c:number,fov:number)=>{
      cam.position.set(x,y,z);
      cam.lookAt(a,h,c);
      cam.fov=Math.min(92,2*Math.atan(Math.tan(fov*pi/360)*Math.max(1,1.46/cam.aspect))*180/pi);
      cam.updateProjectionMatrix();
    };
    if(view==='bar')shot(-2.8,1.59,-.39,-2.85,1.4,-3.6,48);
    else if(view==='piano')shot(2.31,1.87,-2.63,4.36,1.02,-3.9,51);
    else if(view==='brawl')shot(.02,1.34,4.74,0,.84,1,45);
    else if(view==='poker'||view==='blackjack')shot(-5.19,2.15,4.29,-4.72,1.13,.35,43);
    else if(view==='dice')shot(2.31,2.08,3.88,3.28,1,0,51);
    else shot(.21,2.32,5.12,0,.68,-2.47,64);
    this.room.tick(reduced?0:t,note);
    const bar=view==='bar', fight=view==='brawl', over=fight&&b.phase==='over';
    this.pie.visible=over;
    this.nell.frame(dt,t,bar&&speaker==='Nell'?'talk':'idle',reduced);
    this.tess.frame(dt,t,bar&&speaker==='Tess'?'talk':t%7<2?'wave':'clap',reduced);
    this.keys.frame(dt,t,'sit',reduced);
    this.keys.play(note,t,reduced);
    const [pip,berry,,oak]=this.crowd;
    const swap=view==='poker'&&dealer==='Berry', dice=view==='dice';
    pip.place(dice?4.25:swap?-2.19:-3.8,dice?-.1:swap?1.65:.04,swap?pi/2:pi,seat);
    berry.place(swap?-3.8:-2.19,swap?.04:1.65,swap?pi:pi/2,seat);
    oak.place(dice?-3.8:4.25,dice?.04:-.1,pi,seat);
    for(const q of this.crowd)q.frame(dt,t,'sit',reduced);
    this.biscuit.root.visible=this.hero.root.visible=fight||view==='home';
    if(fight){
      this.hero.place(-.49,1,-pi/2);
      this.biscuit.place(.49,1,pi/2);
    }else{
      this.hero.place(-.92,-.54,pi+.51);
      this.biscuit.place(.89,-1.14,pi-.77);
    }
    for(const [i,q] of [this.hero,this.biscuit].entries()){
      const pad=this.pads[i], pos=q.root.position;
      pad.visible=q.root.visible;
      pad.position.set(pos.x,.037,pos.z);
      if(!q.root.visible)continue;
      const loser=over&&b.won!==(i===0);
      q.frame(dt,t,over?(loser?'listen':'cheer'):fight?'idle':i===0?'dance':'clap',reduced);
      if(loser)q.crown(this.pie,reduced?1:b.time);
      if(fight&&!over)q.box(b,i===0,reduced);
    }
  }
  dispose(){
    this.room.dispose();
    this.hero.dispose();
    for(const q of this.guests)q.dispose();
    this.shadow.geometry.dispose();
    this.shadow.material.dispose();
    this.pie.geometry.dispose();
    release(this.scene);
    this.scene.clear();
  }
}
