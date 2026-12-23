import * as T from 'three/webgpu';
import type { ClassId } from '../config';
import type { Order } from '../core/BlackwakeSave';
import { Soldier } from '../sim/Soldier';
import { GeoAcc, release, sharedMat, UNIT } from '../world/Geo';
import { CampRig, type Emote } from './CampActor';

const oak=0x71442d,beam=0x482d25,navy=0x1a3647,sea=0x226070,gold=0xe9b454;
const ivory=0xf9e6bc,red=0xa22e34,slate=0x536578,pi=Math.PI;
const x=119.22,y=2.923,z=-44.14,ground=()=>y;
type Resident={rig:CampRig,s:Soldier,action:Emote};

/** A new wharf beyond the collision rail, leaving room at the bridge for
 * the night crossing notice and the fishing club. Only the signed order
 * determines what is built. Replay and simulated orders never reach here. */
export class BlackwakePost {
  readonly label:string;
  private root=new T.Group();
  private residents:Resident[]=[];
  private geos:T.BufferGeometry[]=[];
  private light=new T.MeshBasicNodeMaterial({vertexColors:true,toneMapped:false});
  private lettering:T.MeshBasicNodeMaterial;
  private elapsed=0;
  private clock=0;
  constructor(scene:T.Scene,readonly order:Order){
    const ward=order==='evacuate',cloth=ward?ivory:navy,trim=ward?red:gold;
    this.label=ward?'Field hospital':'Coastal garrison';
    scene.add(this.root);this.root.position.set(x,y,z);
    this.root.name='East Bridge · '+this.label;
    const a=new GeoAcc(),lights=new GeoAcc();
    // Piles, cross braces, deck and four hanging brass lamps.
    for(let j=-9;j<=9;j++)a.box(j*.222,-.083,0,.216,.166,3.47,j%2?oak:0x865738);
    for(const s of [-1,1]){
      a.box(0,-.241,1.51*s,4.51,.244,.192,beam);
      for(const p of [-1,1]){
        const u=s*1.948,v=p*1.48;
        a.box(u,-2.16,v,.283,4.89,.283,beam).box(u,1.24,v,.15,2.61,.15,oak)
          .box(u,.24,v,.316,.12,.314,gold).box(u,2.267,v,.204,.221,.214,trim)
          .box(u,1.935,v,.207,.071,.214,navy)
          .box(u*.73,-1.115,v,.154,1.93,.119,oak,0,0,-s*.57);
        lights.box(u,2.017,v,.181,.153,.185,0xffd575);
      }
    }
    if(ward){
      // A striped canvas ridge, an occupied cot and a medical table.
      for(const s of [-1,1]){
        a.box(s*1.046,2.927,0,2.416,.088,3.71,ivory,0,0,-s*.356)
          .box(s*1.984,1.338,-.393,.063,2.32,2.37,0xd6c2a1);
        for(const k of [-1,1])a.box(s*1.046,2.94,k*1.63,2.425,.116,.211,red,0,0,-s*.356);
        for(const k of [-1,1]){
          a.box(.722+s*.441,.241,.311+k*.98,.071,.552,.073,beam);
          a.box(-.996+s*.559,.41,-.67+k*.39,.077,.81,.077,oak);
        }
      }
      a.box(0,1.405,-1.5,3.92,2.513,.068,ivory)
        .box(.722,.408,.311,1.03,.116,2.06,oak)
        .box(.722,.497,.311,.961,.085,2.031,ivory)
        .prim(UNIT.ico1,.722,.563,-.44,.869,.166,.53,0xffffff)
        .box(.722,.581,1.041,.957,.094,.604,0x287677)
        .box(-.996,.831,-.67,1.357,.107,.98,oak);
      for(let i=0;i<5;i++){
        const u=-1.48+.23*i,v=-.62+.08*(i%3);
        a.prim(UNIT.cyl,u,1.022,v,.156,.284,.156,i%2?sea:0x7e3a2c)
          .prim(UNIT.cyl,u,1.021,v,.159,.116,.158,ivory)
          .prim(UNIT.cyl,u,1.181,v,.105,.066,.105,gold);
      }
      this.resident('medic','Camp medic',-.58,.631,pi+.93,'study');
      const patient=this.resident('crewman','Returning soldier',.722,.321,pi-.42,'sit');
      const band=new GeoAcc().prim(UNIT.cyl16,0,.263,0,.354,.116,.376,ivory,0,0,.122)
        .prim(UNIT.cyl16,0,.297,0,.352,.066,.369,0xccc6b1,0,0,-.031)
        .box(.094,.265,-.163,.053,.059,.017,0x894940,0,.21,.61);
      this.batch(band,patient.joints.head);
    }else{
      // The replacement watch has a crenellated lookout and signal desk.
      a.box(0,2.53,0,4.468,.231,3.71,slate).box(0,2.739,0,4.386,.258,3.652,navy)
        .box(0,2.887,0,4.443,.069,3.721,gold);
      // A raised coast chart, with the sea road still open between posts.
      a.box(0,1.64,-1.472,3.798,.114,.127,oak)
        .box(0,1.504,-1.364,1.879,1.197,.123,beam)
        .box(0,1.504,-1.281,1.781,1.094,.053,sea);
      for(let i=-5;i<=5;i++){
        const u=i*.154,h=1.564+Math.sin(.89*i)*.181;
        a.box(u,h,-1.219,.16,.029,.023,ivory,0,0,.71*Math.cos(.89*i));
        if(i===0||Math.abs(i)===5)a.box(u,h,-1.197,.113,.113,.027,gold,0,0,pi/4);
        const b=1.203+.074*Math.cos(i);
        a.box(u,(b+1)/2,-1.231,.152,b-1,.017,0x759c79);
      }
      for(let i=0;i<8;i++){
        const u=-1.844+.526*i;
        a.box(u,3.068,1.585,.34,.336,.496,slate).box(u,3.24,1.585,.371,.064,.509,navy);
      }
      for(const s of [-1,1]){
        a.box(s*1.968,.53,0,.13,.147,3.081,oak).box(s*1.46,3.52,-.19,.072,1.784,.072,oak)
          .prim(UNIT.ico1,s*1.46,4.406,-.19,.145,.145,.145,gold)
          .box(s*1.066,3.96,-.19,.79,.524,.048,sea)
          .box(s*1.084,3.947,-.153,.242,.242,.028,gold,0,0,.785);
        for(let i=0;i<3;i++){
          const u=s*(1.372-.623*(i%2)),h=.295+.558*Math.floor(i/2);
          a.box(u,h,-.921,.605,.546,.76,oak).box(u,h,-.532,.768,.056,.044,beam,0,0,.698);
        }
      }
      a.box(0,.406,.349,1.112,.812,.826,oak).box(0,.84,.349,1.248,.094,.921,beam)
        .box(0,.898,.349,.838,.027,.776,ivory).box(.127,.917,.252,.549,.018,.029,red,0,.68);
      this.resident('rifleman','Drill captain',-.982,.921,pi+.32,'salute');
      this.resident('scout','Dispatch clerk',1.096,.48,pi-.58,'study');
    }
    a.box(0,2.401,1.81,3.689,.581,.154,beam).box(0,2.401,1.903,3.605,.523,.052,trim);
    this.batch(a);this.batch(lights,this.root,this.light);
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=144;
    const c=canvas.getContext('2d')!;
    c.fillStyle=ward?'#ffecd2':'#15394c';c.fillRect(0,0,1024,144);
    c.fillStyle=ward?'#9c2535':'#f6cb75';c.textAlign='center';c.font='bold 69px Georgia';
    c.fillText(this.label.toUpperCase(),512,96,787);
    for(const u of [57,967]){
      c.save();c.translate(u,72);c.rotate(pi/4);c.fillRect(-27,-27,54,54);
      c.fillStyle=ward?'#ffecd2':'#15394c';c.fillRect(-14,-14,28,28);c.restore();
    }
    const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
    this.lettering=new T.MeshBasicNodeMaterial({map:texture,toneMapped:false});
    const sign=new T.Mesh(new T.PlaneGeometry(3.526,.473),this.lettering);
    sign.position.set(0,2.401,1.939);this.geos.push(sign.geometry);this.root.add(sign);
    for(let i=0;i<13;i++)this.tick(.069,true);
  }

  private batch(a:GeoAcc,parent:T.Object3D=this.root,m:T.Material=sharedMat){
    const g=a.build();this.geos.push(g);parent.add(new T.Mesh(g,m));
  }
  private resident(cls:ClassId,name:string,u:number,v:number,yaw:number,action:Emote){
    const s=new Soldier(932+this.residents.length,name,0,cls);
    s.state='alive';
    const rig=new CampRig(s,null,false,true);
    rig.costume(name);rig.quiet=true;rig.root.name=name;
    s.pos.set(x+u,y+(action==='sit'?.542:0),z+v);s.yaw=yaw;
    rig.root.position.copy(s.pos);rig.root.rotation.y=yaw;
    this.root.parent!.add(rig.root);
    this.residents.push({rig,s,action});
    return rig;
  }
  tick(dt:number,reduced:boolean,walker?:{x:number,z:number}){
    const dist=walker?Math.hypot(walker.x-x,walker.z-z):0;
    this.root.visible=dist<112;
    this.elapsed+=dt;this.clock+=dt;
    for(const {rig} of this.residents)rig.root.visible=dist<41;
    if(dist>=41||this.clock<(dist<13?1/30:1/9))return;
    const t=this.elapsed,delta=Math.min(this.clock,.121);
    this.clock=0;
    for(const {rig,s,action} of this.residents){
      const age=t%9,pose=action==='salute'&&(reduced||age>=2.25)?'idle':action;
      rig.update(s,{dt:delta,t,move:0,lie:0,prone:0,crouch:0,kick:0,reviving:false,ground,onDeck:true},true);
      rig.relax(s,t,delta,0,pose,reduced,action==='sit',ground,age);
    }
  }
  dispose(){
    for(const {rig} of this.residents){
      rig.root.removeFromParent();rig.dispose();release(rig.root);
    }
    this.root.removeFromParent();release(this.root);
    this.geos.forEach(g=>g.dispose());
    this.lettering.map?.dispose();this.lettering.dispose();this.light.dispose();
  }
}
