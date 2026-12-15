import * as T from 'three/webgpu';
import {FrostNightView} from './FrostNightView';
import type {FrostRescueView} from './FrostRescueView';
import type { Game } from '../Game';
import type { Match } from '../sim/Match';
import { underCover } from '../sim/FrostRoute';
import { atLot } from '../core/FrostLife';
import { GeoAcc, UNIT, sharedMat } from '../world/Geo';
import { FrostSteam } from './FrostSteam';
import { FrostCrowd } from './FrostCrowd';
import { crowdPose,frostCitizens } from '../sim/FrostCrowd';
import { FrostPostView } from './FrostPostView';

const lamp=new T.Color(3.2,1.34,.24),glow=new T.Color(.31,2.25,2.05);
const iron=0x233441,copper=0xb78048,ivory=0xe9d2a7;
// Roe's music box plays in three. A negative beat leaves space for the
// tavern voices. Use expedition time so pausing doesn't queue up notes.
const stoveWaltz=[0,2,4,7,-1,4,5,3,1,2,-1,0,3,5,7,6,-1,4,2,1,0,-1,-1,-1];
function fieldRadio(){
  const a=new GeoAcc();
  a.box(0,.37,0,.62,.72,.44,iron);
  a.box(0,.91,0,.78,.46,.58,0x91623e);
  a.box(0,.95,.305,.65,.32,.055,iron);
  for(let i=-2;i<=2;i++)a.box(i*.065-.09,.95,.34,.028,.2,.024,copper);
  a.prim(UNIT.cyl,.19,.96,.355,.16,.06,.16,lamp,Math.PI/2);
  a.box(.22,1.67,0,.035,1.08,.04,iron);
  a.prim(UNIT.ico,.22,2.22,0,.13,.18,.13,glow);
  for(const y of [1.2,1.5])a.prim(UNIT.cyl,-.18,y,0,.24,.065,.24,iron);
  a.prim(UNIT.cyl,-.18,1.35,0,.19,.27,.19,lamp);
  return new T.Mesh(a.build(),sharedMat);
}

function campBed(){
  const a=new GeoAcc();
  a.box(0,.08,0,.84,.15,1.91,0x2c3742);
  a.box(0,.17,.22,.85,.16,1.4,0x963725);
  for(let i=0;i<6;i++)a.box(0,.257,.09+.13*i,.77,.015,.039,i%2?0xad6137:ivory);
  a.prim(UNIT.ico1,0,.23,-.62,.72,.26,.52,ivory);
  a.prim(UNIT.cyl,.69,.23,-.63,.21,.41,.21,lamp);
  for(const y of [.05,.43])a.prim(UNIT.cyl,.69,y,-.63,.25,.08,.25,iron);
  return new T.Mesh(a.build(),sharedMat);
}

function spectralCar(){
  const a=new GeoAcc();
  const teal=0x397b8b;
  a.box(0,.92,0,2.52,1.04,10.5,teal);
  a.box(0,2.92,0,2.67,.25,10.78,teal);
  a.box(0,3.13,0,2.24,.16,8.48,iron);
  for(const s of [-1,1]){
    a.box(0,2.08,s*5.18,2.48,1.32,.08,glow);
    a.box(0,2.06,s*5.24,.12,1.38,.16,teal);
    a.box(s*1.21,2.08,0,.16,1.34,10.29,glow);
    for(let i=-4;i<=4;i++)a.box(s*1.24,2.04,i*1.29,.2,1.47,.16,teal);
    for(const y of [.7,1.37,2.76])a.box(s*1.29,y,0,.1,.1,10.53,ivory);
    for(const j of [-1,1]){
      a.prim(UNIT.cyl,.76*s,1,j*5.31,.47,.16,.47,glow,Math.PI/2);
      a.prim(UNIT.cyl,1.08*s,.46,j*3.94,.88,.34,.88,iron,0,0,Math.PI/2);
    }
  }
  const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.54,
    depthWrite:false,blending:T.AdditiveBlending});
  return new T.Mesh(a.build(),mat);
}

function aurora(){
  // Folded vertical curtains with a bright lower hem and transparent tops.
  const pos:number[]=[],colors:number[]=[],indices:number[]=[];
  for(let layer=0;layer<3;layer++){
    for(let i=0;i<=104;i++){
      const theta=Math.PI*2*i/104,r=118+layer*23+Math.sin(theta*7+layer)*10;
      const h=39+layer*15+11*Math.sin(theta*3+layer)+4*Math.cos(theta*13);
      const k=pos.length/3;
      for(let j=0;j<4;j++){
        const x=Math.cos(theta)*r,z=Math.sin(theta)*r;
        pos.push(x+j*3,h+[0,3,18,48][j],z-j*2);
        const a=([0,.51,.19,0][j])*(.64+.34*Math.sin(i*1.84));
        colors.push(layer===2?.6:.1,layer===2?.2:1,.84,a);
      }
      if(i)for(let j=0;j<3;j++)indices.push(k+j-4,k+j,k+j+1,k+j-4,k+j+1,k+j-3);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,4));
  geo.setIndex(indices);
  return new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,transparent:true,fog:false,
    side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}));
}

function fire(){
  const a=new GeoAcc();
  for(let i=-3;i<=3;i++){
    a.prim(UNIT.ico,i*.39,.73,.18*Math.sin(i),1.14,1.54-.12*Math.abs(i),.85,
      new T.Color(3.5,.41,.04),0,0,-.22*i);
    a.prim(UNIT.ico,i*.3,1.12,.16*Math.cos(i),.53,2.46-.29*Math.abs(i),.6,lamp,0,0,i*.12);
  }
  return new T.Mesh(a.build(),sharedMat);
}

/** Two instanced wing halves, each with its half of the body. No per-bird draw calls. */
function birds(){
  const a=new GeoAcc();
  a.prim(UNIT.ico,0,0,0,.18,.16,.62,0x2b3443);
  a.prim(UNIT.ico,0,.07,-.23,.19,.19,.23,0x1f293a);
  a.box(.23,.046,0,.52,.065,.29,0x29364a,0,0,.19);
  for(let j=0;j<5;j++)a.box(.53,.08,.07*j-.13,.43-j*.035,.038,.09,0x182035,0,-.3-j*.05,-.13);
  const flock=new T.InstancedMesh(a.build(),sharedMat,12);
  flock.frustumCulled=false;
  return flock;
}

/** Shares the expedition clock, so opening the map also pauses the sounds,
 * the tram and the smoke. Weather transitions themselves use Game.shiftWeather. */
export class FrostAtmosphere{
  private readonly radio=fieldRadio();
  private readonly bed=campBed();
  private readonly train=spectralCar();
  private readonly sky=aurora();
  private readonly flames=fire();
  private readonly smoke=new T.InstancedMesh(new T.IcosahedronGeometry(1),
    new T.MeshBasicMaterial({color:0x34313c,transparent:true,opacity:.34,depthWrite:false}),10);
  private readonly flock=birds();
  private readonly steam=new FrostSteam();
  private readonly crowd:FrostCrowd;
  private readonly night:FrostNightView;
  private readonly post=new FrostPostView();
  private readonly sleet=new T.InstancedMesh(new T.BoxGeometry(1,1,1),
    new T.MeshBasicMaterial({color:0xe8f7ff,transparent:true,opacity:.48,depthWrite:false}),180);
  private readonly obj=new T.Object3D();
  private readonly dark=new T.Mesh(new T.SphereGeometry(2,12,8),
    new T.MeshBasicMaterial({color:0x050d20,transparent:true,opacity:.37,depthWrite:false,
      depthTest:false,side:T.BackSide,fog:false}));
  private nextSound=3;
  private nextVoice=1.4;
  private speaker=0;
  private barBeat=-1;
  private nextStep=0;
  private steps=0;
  private phase=0;
  private called='';
  constructor(private g:Game,private m:Match,root:T.Group){
    this.dark.renderOrder=1200;
    root.add(this.steam,this.post);
    this.crowd=new FrostCrowd(root,m,g.gr.camera);
    this.night=new FrostNightView(root);
    this.smoke.frustumCulled=this.sleet.frustumCulled=false;
    for(const mesh of [this.radio,this.bed,this.train,this.sky,this.flames,this.smoke,this.flock,this.dark,this.sleet]){
      mesh.visible=false;
      root.add(mesh);
    }
  }
  private sound(inside:boolean){
    const {g,m}=this,a=g.audio,city=m.frostfall!.city,e=city.active,p=m.player.pos,t=m.time;
    if(g.settings.data.music>0&&Math.hypot(p.x+4.5,p.z-126)<9){
      const beat=Math.floor(city.clock*2.65);
      if(beat!==this.barBeat){
        this.barBeat=beat;
        const key=stoveWaltz[beat%stoveWaltz.length];
        if(key>=0)a.piano(key,true);
      }
    }
    if(e&&this.called!==e.id){
      this.called=e.id;
      if(e.kind==='distress'||e.kind==='turf')a.radio(26);
      else if(e.kind==='train'||e.kind==='fog')a.play('bronze','amb',.45,.53);
      else if(e.kind==='blackout')a.play('clack','amb',.61,.48);
      else a.frontierCall('signal');
    }
    if(this.steps && t>=this.nextStep){
      this.steps--;this.nextStep=t+.42;
      a.stepAt(p.x+this.steps-2,p.y+4,p.z-2,'wood',true);
    }
    // Sample only when the next voice is due. Keep the source at the
    // actual speaker, on the same storey, with gaps for radio calls.
    if(t>=this.nextVoice){
      this.nextVoice=t+2.7;
      for(let i=0;i<frostCitizens.length;i++){
        const idx=(this.speaker+i)%frostCitizens.length,who=frostCitizens[idx];
        if(Math.abs(p.y-who.y)>1.4||Math.abs(who.z-p.z)>66||Math.abs(who.x-p.x)>66)continue;
        const q=crowdPose(who,city.clock,e,p);
        if(Math.hypot(q.x-p.x,q.z-p.z)>12)continue;
        this.nextVoice=t+4.5+3.5*who.phase;
        this.speaker=(idx+1)%frostCitizens.length;
        if(q.pace>.6)a.stepAt(q.x,who.y,q.z,'stone',true);
        else if(!q.huddle)a.murmurs(q.x,who.y+1.4,q.z);
        break;
      }
    }
    if(t<this.nextSound)return;
    this.nextSound=t+5+(this.phase*7)%6;
    const i=this.phase++;
    if(e?.kind==='train'&&p.y<6){
      a.play('bronze','amb',.42,.65,e.x,e.y+2,e.z,16,86);
      for(let j=0;j<6;j++)a.play('clack','amb',.27,.52,e.x,e.y,e.z,11,57,j*.28);
    }else if(e?.kind==='fire'&&Math.hypot(e.x-p.x,e.z-p.z)<38){
      a.play('wood','amb',.44,.6,e.x,e.y,e.z,11,49);
      a.play('whiz','amb',.34,.28,e.x,e.y,e.z,11,49);
    }else if(inside||m.frostfall!.safe(p)){
      switch(i%4){
        case 0:a.play('clack','amb',.13,.74,p.x+3,p.y+1,p.z-6,5,27);break;
        case 1:a.play('hinge','amb',.29,.49,p.x-6,p.y+4,p.z+4,11,44);break;
        case 2:if(p.y>6&&inside)this.steps=4;else a.murmurs(p.x-4,p.y+1,p.z+2);break;
        default:a.play('whiz','amb',.13,.22,p.x+5,p.y+2,p.z-1,10,36);
      }
    }else if(i%3===0){
      for(let j=0;j<2;j++)a.play('bronze','amb',.44,.5+j*.07,p.x-45,p.y+26,p.z-44,42,185,j*1.12);
    }else if(i%3===1)a.play('hinge','amb',.21,.45,p.x+10,p.y+17,p.z-12,14,50);
    else a.play('whiz','amb',.13,.19,p.x-13,p.y+7,p.z+4,16,47);
  }
  draw(motion:boolean,rescue?:FrostRescueView){
    const m=this.m,city=m.frostfall!.city,p=m.player.pos,t=motion?city.clock:0;
    this.steam.clock=t;
    this.steam.storm=city.active?.kind==='blizzard';
    this.crowd.draw(motion,this.g.frost?.city.breach.active);
    this.post.draw(this.g.gr.camera,this.g.frost?.ledger.state.post,t,m);
    this.night.draw(this.g.gr.camera,city.clock,motion,city.active?.kind==='blackout',m.frostfall!.night,
      rescue,this.crowd.lamp);
    const e=city.active,k=e?.kind,indoor=underCover(p),camp=city.camp;
    this.sound(indoor);
    this.bed.visible=!!camp;
    if(camp)this.bed.position.set(camp.x+2,camp.y,camp.z+2);
    this.sky.visible=k==='aurora' && p.y>=6;
    if(this.sky.visible){
      this.sky.position.set(p.x,0,p.z);
      this.sky.rotation.y=t*.035;
    }
    this.dark.visible=k==='blackout'&&!m.frostfall!.safe(p)&&!this.g.frost?.city.town.grid.includes(atLot(p)?.id??'');
    if(this.dark.visible)this.dark.position.copy(this.g.gr.camera.position);
    this.radio.visible=!!e&&!e.district;
    if(e){
      this.radio.position.set(e.x+(k==='distress'?1:0),e.y+.025,e.z);
      this.radio.rotation.y=e.x<0?Math.PI/2:-Math.PI/2;
    }
    this.train.visible=k==='train'&&p.y<6;
    if(this.train.visible){
      this.train.position.set(-14.5,3.12,-110+20*Math.sin(t*.32));
      this.train.material.opacity=.44+.09*Math.cos(t*2.8);
    }
    this.flames.visible=this.smoke.visible=k==='fire'&&p.y>6;
    if(e&&this.flames.visible){
      this.flames.position.set(e.x+4,e.y,e.z);
      this.flames.scale.y=1.1+.18*Math.sin(t*8)+.12*Math.sin(t*11);
      for(let i=0;i<10;i++){
        const h=(i+t*1.7)%10;
        this.obj.position.set(e.x+4+h*.16,e.y+2+h,e.z+Math.sin(i*4)*.4);
        this.obj.rotation.set(t*.21,i,h*.18);
        this.obj.scale.setScalar(.58+h*.105);this.obj.updateMatrix();
        this.smoke.setMatrixAt(i,this.obj.matrix);
      }
      this.smoke.instanceMatrix.needsUpdate=true;
    }
    this.flock.visible=motion&&!indoor&&k!=='blizzard'&&k!=='rain'&&m.battle.time!=='night';
    if(this.flock.visible){
      for(let i=0;i<6;i++){
        const a=t*.215+.053*i,r=43+Math.sin(i*5)*5;
        const x=r*Math.cos(a),z=r*Math.sin(a);
        this.obj.position.set(p.x+x,49+Math.sin(i+t)*2,p.z+z);
        this.obj.scale.setScalar(1);
        for(let j=0;j<2;j++){
          const tilt=.53*Math.sin(t*8+i*.82);
          this.obj.rotation.set(0,Math.PI-a,j?Math.PI-tilt:tilt,'YXZ');
          this.obj.updateMatrix();this.flock.setMatrixAt(i*2+j,this.obj.matrix);
        }
      }
      this.flock.instanceMatrix.needsUpdate=true;
    }
    this.sleet.visible=motion&&!indoor&&(k==='rain'||k==='blizzard');
    if(this.sleet.visible){
      const storm=k==='blizzard';
      this.obj.rotation.set(0,0,storm?1.12:.28);
      this.obj.scale.set(storm?.032:.016,storm?.18:.45,.016);
      const wrap=(v:number,size:number)=>v-size*Math.floor(v/size);
      // A moving cell around the viewer. Wrap world positions, so walking
      // through the weather doesn't drag the entire sheet of sleet along.
      for(let i=0;i<this.sleet.count;i++){
        const x=wrap(i*8.457+t*(storm?11:3)-p.x,18)-9;
        const y=wrap(i*3.243-t*(storm?6:19)-p.y,10);
        const z=wrap(i*i*2.541+t*.7-p.z,18)-9;
        this.obj.position.set(p.x+x,p.y+y,p.z+z);
        this.obj.updateMatrix();this.sleet.setMatrixAt(i,this.obj.matrix);
      }
      this.sleet.instanceMatrix.needsUpdate=true;
    }
  }
  dispose(){
    this.post.dispose();
    this.crowd.dispose();
    this.night.dispose();
    this.steam.dispose();
    for(const mesh of [this.dark,this.train,this.sky,this.smoke,this.sleet])mesh.material.dispose();
    this.smoke.dispose();this.flock.dispose();this.sleet.dispose();
  }
}
