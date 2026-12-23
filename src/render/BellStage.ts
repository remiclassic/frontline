import { sceneFrame } from '../core/Resolution';
import * as T from 'three/webgpu';
import type { Game } from '../Game';
import { CampRig, type Emote } from '../warcamp/CampActor';
import { rowan } from '../warcamp/Rowan';
import { Soldier } from '../sim/Soldier';
import { release } from '../world/Geo';
import type { ClassId } from '../config';
import type { StoryChapter, StoryChoices } from '../core/StoryChapters';
import type { Cue, Moment, Shot } from '../core/BellScript';

const roles:Record<string, [ClassId,string?]>={
  Clover:['medic'],Rowan:['support'],Nell:['engineer','Royal courier'],Senn:['crewman','Campaign marshal'],
  Bramble:['rifleman'],Oak:['support','Innkeeper'],Timber:['crewman','Mechanic'],Rivet:['engineer','Workshop foreman'],
  Wisp:['marksman'],Acorn:['scout'],Bryn:['scout','Dispatch clerk'],Fern:['medic','Quartermaster'],
  Fen:['rifleman','Smith'],Ash:['support','Camp cook'],Lark:['leader','Huntsmaster'],
  Porter:['crewman'],Dyer:['engineer','Tailor'],Clerk:['scout','Roster keeper'],Driver:['crewman','Mechanic'],
  Surveyor:['marksman'],Grower:['rifleman','Herbalist'],Saltwright:['engineer'],Singer:['medic'],
  Potter:['rifleman','Smith'],Laundress:['medic','Tailor'],Foreman:['crewman','Workshop foreman'],
};
type Player={name:string;pose:CampRig;body:Soldier;side:number;eye:number};
const ground=()=>0;
const gold=0xdca04e,bronze=0x9d5524,ink=0x203139,wood=0x663627,red=0x9b2932,paper=0xf6dda0;
const tau=2*Math.PI;

/** A pocket stage on the game's renderer. No second WebGL context or simulated match.
 * The captain is the camera. Keep cast members on opposite sides of the eyeline. */
export class BellStage {
  private scene=new T.Scene();
  private camera=new T.PerspectiveCamera(34,1,.035,80);
  private cast=new Map<string,Player>();
  private props=new T.Group();
  private bell=new T.Group();
  private pendulum=new T.Group();
  private pull=new T.Group();
  private train=new T.Group();
  private onDeck=false;
  private answered=0;
  private leaves:T.Mesh[]=[];
  private dust:T.Mesh[]=[];
  private pieces=new Set<T.BufferGeometry>();
  private finishes=new Map<number,T.Material>();
  private paint=new T.MeshLambertNodeMaterial({vertexColors:true});
  private plate:T.Texture;
  private backdrop:T.Mesh;
  private time=0;
  private elapsed=0;
  private typing='';
  private shot:Shot='wide';
  private cue?:Cue;
  private primary!:Player;
  private listener!:Player;
  private focus=new T.Vector3();
  private move=1;
  private water?:T.Mesh;
  private receiver?:T.Group;
  private wheel?:T.Group;
  private curtain=false;
  private weather:'snow'|'rain'|'ash'|'light';
  private readonly reduced:boolean;
  private readonly box=new T.BoxGeometry();
  private readonly ball=new T.IcosahedronGeometry(1,0);
  private readonly disc=new T.CylinderGeometry(1,1,1,24);
  constructor(private g:Game,private chapter:StoryChapter,private moment:Moment,private choices:StoryChoices,people:string[]){
    const {id,map}=chapter;
    const home=id==='16'&&moment==='close';
    this.reduced=g.settings.data.reducedMotion||matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.weather=home?'light':['02','06','09','12','D02'].includes(id)?'rain':
      ['08','11','D04','D05','D09'].includes(id)?'snow':['10','14','15','16'].includes(id)?'ash':'light';
    const cold=this.weather==='rain'||this.weather==='snow';
    this.scene.background=new T.Color(cold?0xb2cbd5:0xf1b57d);
    this.plate=new T.TextureLoader().load(new URL('./fields/'+(home?'oakheart':map)+'.jpg',document.baseURI).href);
    this.plate.colorSpace=T.SRGBColorSpace;
    const bg=new T.MeshBasicNodeMaterial({map:this.plate,color:cold?0xa8bbd4:0xffdbb7,toneMapped:false});
    this.finishes.set(-1,bg);
    this.backdrop=new T.Mesh(new T.PlaneGeometry(1,1),bg);
    this.pieces.add(this.backdrop.geometry);
    this.backdrop.rotation.y=Math.PI;
    this.scene.add(this.backdrop);
    const key=new T.DirectionalLight(0xffead2,2.05),rim=new T.DirectionalLight(cold?0xb6e0ff:0xffc27d,3.15);
    key.position.set(3,5,-4);rim.position.set(-4,3,4);
    this.scene.add(new T.HemisphereLight(cold?0xd9ebff:0xfff1df,0xbf8a82,1.25),key,rim);
    const hall=home||['01','03','12','13','D09'].includes(id);
    this.scenery(cold,hall);
    if(!hall)this.location(id);
    this.exhibit(id);
    const names=Array.from(new Set([...people,'Clover','Rowan'])).filter(n=>n!=='Captain'&&n!=='Stage');
    this.primary=this.actor(names[0],1);this.listener=this.actor(names[1],-1);
    for(let i=0;i<38;i++){
      const d=this.mesh(this.ball,this.weather==='snow'?0xffffff:this.weather==='ash'?0xffac46:cold?0xc9e5ff:0xffde81,
        0,0,0,.008,this.weather==='rain'?.085:.008,.008);
      this.dust.push(d);
    }
  }

  private actor(name:string,side:number){
    const known=this.cast.get(name);
    if(known)return known;
    const [cls,outfit]=roles[name]??['leader','Map reader'];
    const body=new Soldier(80+this.cast.size,name,0,cls);
    body.state='alive';
    const pose=new CampRig(body,null,false,true,name==='Rowan'?rowan:undefined);
    if(outfit)pose.costume(outfit);
    pose.root.traverse(o=>{if(o instanceof T.Mesh)o.material=this.paint});
    this.scene.add(pose.root);
    const person={name,pose,body,side,eye:1.58};
    this.cast.set(name,person);
    for(let i=0;i<10;i++)this.act(person,.035);
    const point=pose.joints.head.getWorldPosition(new T.Vector3());
    person.eye=point.y+(name==='Rowan'?.24:.16);
    return person;
  }
  private act(a:Player,dt:number){
    const {pose,body,side}=a;
    const speaking=a.name===this.typing,still=this.reduced;
    const t=still?2:this.time+3;
    const pitch=this.shot==='detail'?-.24:0;
    body.yaw=side*(speaking?.38:.62);
    body.pos.set(side*.69,0,0);
    pose.root.position.copy(body.pos);
    pose.root.rotation.y=body.yaw;
    body.pitch=pitch;
    pose.attention=side*(speaking?-.13:.18);
    pose.friendly=Number(a.name!=='Senn'&&this.cue!=='hush');
    const action:Emote=this.shot==='detail'?'study':speaking?'talk':'listen';
    pose.update(body,{dt,t,move:0,lie:0,prone:0,crouch:0,kick:0,reviving:false,ground});
    pose.relax(body,t,dt,0,action,still,false,ground);
  }
  private mesh(geometry:T.BufferGeometry,color:number,x:number,y:number,z:number,w:number,h:number,d:number,group:T.Object3D=this.scene){
    this.pieces.add(geometry);
    let material=this.finishes.get(color);
    if(!material){
      material=new T.MeshStandardNodeMaterial({color,roughness:.71,metalness:color===gold||color===bronze?.33:0});
      this.finishes.set(color,material);
    }
    const m=new T.Mesh(geometry,material);
    m.position.set(x,y,z);m.scale.set(w,h,d);
    group.add(m);return m;
  }
  private scenery(cold:boolean,hall:boolean){
    const block=(x:number,y:number,z:number,w:number,h:number,d:number,c:number)=>this.mesh(this.box,c,x,y,z,w,h,d);
    for(let i=-9;i<=9;i++)block(.37*i,-.061,0,.365,.12,5,i%2?0x70422f:wood);
    block(0,.78,1.36,7,.16,.22,wood);block(0,.88,1.36,7,.04,.24,gold);
    for(let i=-8;i<=8;i++)block(.38*i,.38,1.36,.1,.76,.14,wood);
    for(const s of [-1,1]){
      if(!hall)continue;
      block(1.79*s,1.56,.61,.27,3.12,.26,wood);
      block(1.5*s,2.8,.6,.19,1.18,.21,wood).rotation.z=-s*.72;
      for(const h of [.33,1.06,2.33,2.92])block(1.79*s,h,.61,.3,.074,.29,gold);
      const silk=cold?0x164354:red;
      block(1.38*s,2.29,.88,.45,1.55,.04,silk);
      block(1.38*s,1.51,.88,.32,.32,.04,silk).rotation.z=Math.PI/4;
      for(const dx of [-.19,.19])block(1.38*s+dx,2.29,.85,.013,1.53,.02,gold);
      block(1.38*s,1.91,.84,.19,.19,.04,gold).rotation.z=Math.PI/4;
      block(1.38*s,1.91,.81,.11,.11,.02,silk).rotation.z=Math.PI/4;
      block(1.29*s,1.12,1.1,.16,.33,.16,0xffdf8c);
      for(const y of [.94,1.29])block(1.29*s,y,1.1,.24,.06,.24,bronze);
      block(1.29*s,1.36,1.1,.16,.15,.16,ink).rotation.z=.77;
    }
    if(hall){block(0,3.03,.63,4.7,.28,.29,wood);block(0,3.08,.46,4.7,.034,.024,gold)}
    block(0,.43,-1.01,3.56,.86,.13,0x3e2422);
    for(const s of [-1,1])block(1.41*s,.43,-1.083,.048,.86,.03,bronze);
    block(0,.86,-.73,3.7,.17,.86,wood);block(0,.89,-1.17,3.71,.028,.026,gold);
    for(let i=0;i<5;i++)block(0,.95,-.38-.17*i,3.7,.026,.164,i%2?0x955736:0x875132);
    for(const side of [-1,1]){
      const book=block(.96*side,.987,-.86,.52,.053,.34,side<0?0x283d34:red);
      book.rotation.y=.22*side;
      block(.96*side,1.019,-.86,.5,.02,.31,paper).rotation.copy(book.rotation);
      for(let n=0;n<4;n++)block(.96*side,1.031,-.95+.044*n,.31-.025*n,.003,.009,wood).rotation.copy(book.rotation);
    }
    // The suspended bronze bell and its clapper have separate pivots.
    if(hall)this.scene.add(this.bell,this.pull);
    this.bell.position.set(0,2.91,.36);
    const outline=[[.001,-.07],[.115,-.08],[.156,-.15],[.178,-.31],[.207,-.4],[.26,-.45],[.262,-.48],[.233,-.48],[.18,-.408],[.145,-.29],[.112,-.17],[.001,-.12]];
    this.mesh(new T.LatheGeometry(outline.map(([x,y])=>new T.Vector2(x,y)),32),gold,0,0,0,1,1,1,this.bell);
    this.mesh(this.disc,bronze,0,-.056,0,.054,.14,.054,this.bell);
    this.bell.add(this.pendulum);
    this.mesh(this.disc,ink,0,-.34,0,.014,.4,.014,this.pendulum);
    this.mesh(this.ball,bronze,0,-.52,0,.065,.068,.065,this.pendulum);
    for(const [i,x] of [-.355,.355].entries()){
      const height=i?1.52:1.03;
      const parent=i?this.pull:this.bell.parent??this.pull;
      this.mesh(this.disc,0xd4a661,x,2.91-height/2,.4,.012,height,.012,parent);
      this.mesh(this.ball,bronze,x,2.91-height,.4,.038,.072,.038,parent);
    }
    this.props.position.set(0,.975,-.76);this.scene.add(this.props);
  }
  private location(id:string){
    const beam=(x:number,y:number,z:number,w:number,h:number,d:number,c:number)=>this.mesh(this.box,c,x,y,z,w,h,d);
    if(['06','09','D02','D07','D08'].includes(id)){
      this.onDeck=true;
      // A rolling deck with two halyards, a yardarm and a signal pennant.
      this.mesh(this.disc,wood,1.51,1.82,.74,.093,3.71,.093);
      beam(.2,2.82,.78,3.68,.08,.09,wood);
      for(const x of [-1.49,-1.33,1.24])this.mesh(this.disc,gold,x,1.74,.78,.011,2.34,.011);
      for(let i=0;i<5;i++)beam(-1.41,2.66-.14*i,.77,.31,.14,.04,i%2?paper:0x275299);
      for(const x of [-1.42,1.17]){
        const ring=new T.TorusGeometry(.218,.062,6,22);
        this.mesh(ring,0xf7c265,x,1,.69,1,1,1);
        for(const s of [-1,1])beam(x+s*.212,1,.69,.144,.103,.127,red);
      }
    }else if(['08','D01','D04'].includes(id)){
      for(const s of [-1,1]){
        beam(s*1.89,1.63,.84,.13,3.26,.16,ink);
        beam(s*1.52,2.76,.84,.084,1.04,.13,ink).rotation.z=-s*.84;
      }
      beam(0,3.07,.77,5,.11,.38,ink);
      this.scene.add(this.train);
      for(const x of [-6,-2,2,6]){
        this.mesh(this.box,0x264b47,x,1.31,3,3.86,1.72,1.5,this.train);
        this.mesh(this.box,ink,x,2.25,3,3.92,.23,1.67,this.train);
        this.mesh(this.box,gold,x,1.09,2.21,3.86,.045,.035,this.train);
        for(let i=0;i<6;i++)this.mesh(this.box,i%3?0xffda84:0x5d8295,x-1.5+.6*i,1.62,2.23,.47,.64,.08,this.train);
      }
    }else if(['10','14','16','D03'].includes(id)){
      for(const s of [-1,1]){
        const x=1.75*s;
        this.mesh(this.disc,ink,x,1.23,.89,.19,2.5,.19);
        for(const y of [.86,1.95,2.4])this.mesh(this.disc,bronze,x,y,.89,.23,.074,.23);
        this.mesh(new T.TorusGeometry(.49,.063,6,32),bronze,x,1.54,.5,1,1,1);
        for(let i=0;i<4;i++)beam(x,1.54,.5,.055,.98,.064,gold).rotation.z=i*Math.PI/4;
        this.mesh(this.disc,ink,x,1.54,.5,.104,.18,.104).rotation.x=Math.PI/2;
      }
    }else if(['04','07','11','D05','D11'].includes(id)){
      for(const s of [-1,1]){
        beam(s*1.69,1.6,.81,.14,3.2,.14,wood);
        for(const y of [2.29,2.78]){
          beam(s*1.69,y,.81,1.06,.09,.13,wood);
          for(const n of [-1,1])this.mesh(this.disc,0x588982,s*1.69+.38*n,y+.118,.81,.06,.18,.06);
        }
      }
      for(const y of [2.46,2.95]){
        const cable=new T.CatmullRomCurve3([new T.Vector3(-2.07,y,.81),new T.Vector3(0,y-.19,.81),new T.Vector3(2.07,y,.81)]);
        this.mesh(new T.TubeGeometry(cable,12,.012,5),ink,0,0,0,1,1,1);
      }
    }else{
      for(const s of [-1,1]){
        beam(1.71*s,1.54,1,.11,3.08,.11,wood);
        for(let i=0;i<5;i++){
          const x=s*(1.49+.33*Math.sin(i*1.74));
          this.mesh(this.ball,i%2?0xb2aa38:0x668138,x,2.74+i*.13,.95,.71,.5,.63);
          this.mesh(this.ball,i%2?0xdf7023:red,x,2.38+i*.056,.7,.074,.082,.074);
        }
      }
    }
  }
  private exhibit(id:string){
    const group=this.props;
    const part=(x:number,y:number,z:number,w:number,h:number,d:number,c:number)=>this.mesh(this.box,c,x,y,z,w,h,d,group);
    part(0,0,0,1.2,.028,.66,ink);part(0,.018,0,1.155,.014,.62,gold);
    part(0,.03,0,1.135,.014,.6,paper);
    const map=['04','06','09','11','14','15','16','D05','D11','D12'].includes(id);
    if(id==='04'&&(this.moment==='decision'||this.moment==='close')){
      // Nell is still only a voice until Switchback. Keep her end of the call off screen.
      part(0,.11,0,.78,.14,.37,0x28403b);
      part(0,.185,0,.74,.026,.34,wood);
      for(const s of [-1,1]){
        part(s*.325,.119,0,.032,.17,.388,gold);
        part(s*.213,.248,0,.047,.12,.094,bronze);
        this.mesh(this.disc,gold,s*.25,.109,-.197,.03,.026,.03,group).rotation.x=Math.PI/2;
      }
      part(0,.11,-.188,.21,.084,.012,gold);
      for(let i=0;i<7;i++)part(i*.024-.072,.118,-.197,.009,.049,.009,ink);
      const handset=this.receiver=new T.Group();
      group.add(handset);
      this.mesh(this.disc,ink,0,.36,0,.036,.51,.036,handset).rotation.z=Math.PI/2;
      for(const s of [-1,1]){
        this.mesh(this.disc,ink,s*.233,.298,0,.061,.15,.061,handset);
        this.mesh(this.disc,gold,s*.233,.263,0,.073,.031,.073,handset);
        this.mesh(this.disc,ink,s*.233,.237,0,.084,.043,.084,handset);
      }
      const wire=new T.CatmullRomCurve3([[.25,.34,0],[.43,.36,-.03],[.44,.056,-.23],[.32,.062,-.28],[.37,.11,-.19]].map(v=>new T.Vector3(...v)));
      this.mesh(new T.TubeGeometry(wire,32,.013,6),ink,0,0,0,1,1,1,group);
    }else if(map&&!(id==='16'&&this.moment==='close')){
      part(0,.047,0,1.06,.024,.54,0x659564);
      for(const s of [-1,1]){
        part(.22*s,.073,-.048,.052,.026,.38,0x3381a0).rotation.y=-s*.52;
        part(.09*s,.075,.16,.21,.042,.044,0x3381a0);
      }
      part(0,.068,.2,.06,.06,.18,0x3381a0);
      for(let i=0;i<5;i++){
        const x=i*.051;
        part(.31+x,.12,.1-i%2*.18,.023,.11,.023,wood);
        this.mesh(this.ball,i%2?0xffb048:0xd65f30,.31+x,.181,.1-i%2*.18,.064,.078,.067,group);
      }
      for(const x of [-.46,-.38])part(x,.087,0,.016,.021,.49,ink);
      for(let i=0;i<8;i++)part(-.42,.081,i*.06-.21,.125,.017,.022,wood);
      for(const s of [-1,1]){
        part(s*.074,.107,0,.118,.09,.11,paper);
        part(s*.074,.157,0,.094,.094,.12,red).rotation.z=Math.PI/4;
      }
      if(id==='16'&&this.moment==='decision')this.water=part(this.choices.basin==='rail'?-.392:.392,.07,0,.274,.026,.5,0x327d9a);
    }else if(id==='08'&&this.moment==='open'||id==='16'&&this.moment==='close'){
      for(const x of [-.35,0,.35]){
        const bowl=new T.LatheGeometry([[0,.032],[.084,.032],[.137,.107],[.139,.14],[.123,.14],[.117,.111],[.076,.056],[0,.056]].map(([a,b])=>new T.Vector2(a,b)),18);
        this.mesh(bowl,x===0?0x204658:wood,x,.014,0,1,1,1,group);
        this.mesh(this.disc,0xe59842,x,.129,0,.112,.014,.112,group);
        for(let i=0;i<5;i++)this.mesh(this.ball,i%2?0x849943:paper,x+.069*Math.sin(i*1.3),.14,.061*Math.cos(i*1.3),.021,.012,.021,group);
      }
    }else if(['08','10','D03','D04','D08'].includes(id)){
      const wheel=this.wheel=new T.Group();
      group.add(wheel);wheel.position.y=.07;
      this.mesh(new T.TorusGeometry(.235,.034,8,24),gold,0,0,0,1,1,1,wheel).rotation.x=Math.PI/2;
      for(let i=0;i<3;i++)this.mesh(this.box,bronze,0,0,0,.43,.058,.037,wheel).rotation.y=i*Math.PI/3;
      this.mesh(this.disc,gold,0,.026,0,.069,.12,.069,wheel);
      for(const s of [-1,1])part(.4*s,.062,0,.17,.043,.33,red);
    }else{
      const roll=id==='01'&&this.moment!=='close'||id==='13'||id==='16';
      if(roll){
        for(let i=0;i<9;i++){
          const x=.46-i*.115;
          part(x,.048,0,.099,.025,.45,wood);
          part(x,.062,.13,.084,.012,.103,bronze);
          const leaf=this.mesh(this.ball,i===8?0xeaa13a:0xffd271,x,.072,-.03,.055,.025,.138,group);
          this.leaves.push(leaf);
          part(x,.094,-.08,.008,.006,.16,bronze);
        }
      }else{
        for(let i=0;i<6;i++)part(.081,.043,.186-i*.058,.55+(i%3)*.055,.005,.01,wood);
        part(-.337,.055,0,.106,.022,.6,red);
        this.mesh(this.disc,red,-.34,.084,-.09,.096,.052,.096,group);
        part(-.34,.112,-.09,.06,.009,.06,gold).rotation.y=.785;
        part(-.28,.115,-.048,.024,.012,.042,wood).rotation.y=.785;
        for(const x of [.47,-.47])this.mesh(this.disc,0xffdb95,x,.084,0,.052,.6,.052,group).rotation.x=Math.PI/2;
      }
    }
  }
  cut(name:string,other:string,shot:Shot,cue?:Cue){
    this.elapsed=0;this.shot=shot;this.cue=cue;this.typing=name;
    if(cue==='call'||cue==='roll')this.answered=0;
    if(cue==='ninth')this.answered=8;
    const speaker=name==='Captain'||name==='Stage'?other:name;
    const main=this.actor(speaker||'Clover',this.listener.side);
    const friend=other&&other!==speaker?other:(this.primary!==main?this.primary.name:this.listener.name);
    const second=this.actor(friend,-main.side);
    second.side=-main.side;
    this.primary=main;this.listener=second;
    for(const a of this.cast.values())a.pose.root.visible=a===main||a===second;
    this.move=main.side;
  }
  render(dt:number){
    if(this.curtain)return;
    this.time+=dt;this.elapsed+=dt;
    const {camera:cam,primary:a,listener:b,shot}=this;
    const t=this.reduced?0:this.time;
    const sweep=this.reduced?0:Math.min(1,this.elapsed/6);
    const aspect=sceneFrame.aspect;
    const portrait=aspect<1,small=aspect<.72;
    const detail=shot==='detail',near=shot==='near'||shot==='quiet';
    this.act(a,dt);this.act(b,dt);
    const x=this.move*.69;
    if(this.receiver&&detail){
      this.focus.set(0,1.17,-.76);
      const d=Math.max(1.34,1.85/aspect);
      cam.position.set(-.29+sweep*.23,1.17+d*.52,-.76-d*.86);
    }else if(this.cue==='ninth'&&this.bell.parent&&!this.leaves.length){
      this.focus.set(0,2.59,.36);
      cam.position.set(.15-.22*sweep,2.17,-Math.max(.98,.98/aspect));
    }else if(detail){
      this.focus.set(0,1,-.76);
      const d=Math.max(1.51,2.35/aspect);
      cam.position.set(-.17+sweep*.16,1+d*.8,-.76-d*.6);
    }else if(near){
      const tall=a.pose.character==='rabbit'||a.pose.character==='stag'&&a.name!=='Rowan';
      const d=Math.max(tall?2.26:1.89,1.19/aspect)+(shot==='quiet'?.26:0)-.12*sweep;
      this.focus.set(x-this.move*(portrait?.035:.183),a.eye+(tall?.098:-.024),-.072);
      cam.position.set(x-this.move*(.63+sweep*.12),a.eye+.026,-d);
    }else{
      const wide=shot==='wide',d=Math.max(wide?4.85:3.25,(wide?4.75:3.6)/aspect)-sweep*.28;
      this.focus.set(0,wide?1.635:(a.eye+b.eye)/2-.177,0);
      cam.position.set(Math.sin(t*.19)*(small?.11:.24),wide?1.74:1.52,-d);
    }
    cam.aspect=aspect;cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[9]=portrait?-.245:-.173;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cam.lookAt(this.focus);
    if(this.onDeck)cam.rotateZ(.015*Math.sin(t*1.13));
    const bgWidth=Math.max(26,aspect*17);
    this.backdrop.scale.set(bgWidth,bgWidth*9/16,1);
    this.backdrop.position.set(0,1.9,11);
    const strike=this.cue==='call'||this.cue==='ninth';
    const k=this.reduced?0:strike?.54*Math.exp(-this.elapsed*.9)*Math.sin(this.elapsed*6.5):.022*Math.sin(t*1.8);
    this.bell.rotation.z=k;this.pendulum.rotation.z=-k*1.65;
    this.pull.position.y=this.reduced?0:strike?-.27*Math.sin(Math.min(Math.PI,this.elapsed*3.9)):0;
    if(this.receiver)this.receiver.rotation.z=this.cue==='call'?.04*Math.sin(t*39):.008*Math.sin(t*12);
    this.train.position.x=this.reduced?0:(this.time*.95)%4-2;
    if(this.wheel)this.wheel.rotation.y=t*.24;
    if(this.water)this.water.position.y=.071+.128*Math.min(1,this.reduced?1:this.elapsed*.4);
    this.leaves.forEach((leaf,i)=>{
      const lag=this.elapsed-i*.325;
      const up=this.cue==='roll'&&i<8?lag:i===8&&this.cue==='ninth'?this.elapsed:-1;
      if(up>=.17)this.answered=Math.max(this.answered,i+1);
      const amount=up<0?Number(i<this.answered):this.reduced?1:Math.min(1,up*6);
      leaf.rotation.x=.86*amount;leaf.position.y=.072+.112*amount;
    });
    const speed=this.weather==='rain'?2.5:this.weather==='snow'?.33:-.17;
    this.dust.forEach((m,i)=>{
      const cycle=(i*.653-t*speed*.25)%1;
      m.position.set(Math.sin(i*33.91)*2.1+Math.sin(t+i)*.085,(cycle+1)%1*4,(i%11)*.26-.93);
    });
    this.g.gr.renderGameplayScene(this.scene,cam);
  }
  dispose(){
    this.curtain=true;
    for(const {pose} of this.cast.values())pose.dispose();
    release(this.scene);
    this.pieces.forEach(p=>p.dispose());this.finishes.forEach(m=>m.dispose());
    this.paint.dispose();this.plate.dispose();this.scene.clear();this.cast.clear();
  }
}
