import {ornament,worn} from '../living/Ornaments';
import {livingEnabled} from '../living/Traits';
import {equippedFinds} from '../core/CampDiscoveries';
import {brassKey} from './Keepsakes';
import * as T from 'three/webgpu';
import { MECH_COLORS, MECH_FRAMES, type MechLoadout } from '../core/Mechs';
import { clamp, damp, TAU } from '../core/math';
import { release, sharedMat, UNIT } from '../world/Geo';
import { MechForge, brass, bronze, coal, crest, edge, gold, half, ivory, nickel, sides, steel } from './MechForge';

const hide=0x562f25,oak=0x955835,ruby=0xb33120,black=0x130f12;
const phosphor=0xa7f787,amber=0xffbf5b;

function dial(a:MechForge,b:MechForge,x:number,y:number,z:number,r:number,health:boolean){
  a.disc(x,y,z,2.42*r,.063,coal,true);
  a.disc(x,y,z+.026,2.28*r,.042,brass,true);
  a.disc(x,y,z+.047,2.1*r,.018,black,true);
  b.disc(x,y,z+.056,1.96*r,.009,0xfed597,true);
  for(let i=0;i<=24;i++){
    const t=(i/24-.5)*4.85;
    const red=health?i<=5:i>=21;
    const pos=i%3?.843:.77;
    b.box(x+Math.sin(t)*pos*r,y+Math.cos(t)*pos*r,z+.063,r*(i%3?.037:.075),r*(i%3?.136:.25),
      .004,red?ruby:coal,0,0,-t);
  }
  b.box(x,y-r*.48,z+.063,r*.43,.007,.006,coal);
  if(health)b.box(x,y-r*.48,z+.063,.007,r*.4,.006,coal);
}

function consolePanel(a:MechForge,b:MechForge,l:MechLoadout){
  const paint=MECH_COLORS[l.paint];
  a.plate(0,-.97,-1.141,1.711,.481,.219,coal);
  a.plate(0,-.905,-1.11,1.143,.51,.193,steel);
  a.plate(0,-.926,-1.031,1.12,.494,.124,brass);
  a.plate(0,-.932,-1.016,1.084,.477,.109,hide);
  a.plate(0,-.916,-.981,1.039,.416,.054,paint);
  a.plate(0,-.683,-1.054,.558,.116,.234,coal);
  a.plate(0,-.686,-1.012,.532,.084,.172,brass);
  a.plate(0,-.813,-.978,.524,.308,.118,steel);
  a.plate(0,-.813,-.941,.468,.285,.066,gold);
  a.plate(0,-.813,-.91,.448,.263,.021,coal);
  b.plate(0,-.813,-.897,.42,.241,.015,0x123929);
  // Etched range circles and horizon lines on the carriage inclinometer.
  for(let i=-4;i<=4;i++){
    b.box(i*.043,-.813,-.888,.002,.204,.002,0x35754d);
    if(i%2===0)b.box(0,-.813+i*.022,-.888,.39,.002,.002,0x35754d);
  }
  for(const r of [.047,.095])for(let i=0;i<32;i++){
    const t=i*TAU/32;
    b.box(r*Math.sin(t),-.813+r*Math.cos(t),-.886,.198*r,.002,.002,0x89bc5d,0,0,-t);
  }
  for(const s of sides){
    b.box(s*.154,-.813,-.885,.074,.004,.002,phosphor);
    for(let i=-2;i<=2;i++)b.box(s*.172,-.813+i*.031,-.885,.029,.003,.002,phosphor);
    dial(a,b,s*.37,-.834,-.953,.093,s<0);
    a.plate(s*.371,-.973,-.941,.223,.063,.064,coal);
    for(let i=-1;i<=1;i++)b.disc(s*.372+i*.071,-.971,-.905,.028,.016,i===0?amber:0xe56b36);
    for(const y of [-.754,-.896])a.rivet(s*.491,y,-.95,.018,nickel);
    a.box(s*.48,-.73,-.948,.026,.016,.008,brass);
  }
}

function wing(a:MechForge,b:MechForge,l:MechLoadout,s:number){
  const paint=MECH_COLORS[l.paint];
  a.plate(0,-.99,-1.219,.739,.565,.361,coal,0,-s*.146);
  a.plate(0,-.909,-1.067,.621,.391,.212,bronze);
  a.plate(0,-.909,-.986,.582,.353,.113,brass);
  a.plate(0,-.907,-.947,.542,.319,.054,steel);
  a.box(0,-.735,-.983,.499,.032,.139,paint);
  a.plate(.056*s,-.928,-.925,.323,.188,.065,black);
  for(let j=0;j<3;j++){
    const y=-.834-.054*j;
    for(let i=0;i<10;i++)b.box(s*(-.067+.027*i),y,-.888,.021,.033,.011,
      i<7-j*2?(j===1?0x71d299:amber):0x3c3924);
    a.disc(-.173*s,y,-.909,.043,.043,coal);
    a.rivet(-.173*s,y,-.883,.029,nickel);
  }
  for(const i of sides)a.rivet(.223*i,-.794,-.918,.022,nickel);
  // Leather grip and a broad cast thumb guard, kept out of the centre.
  a.plate(.314*s,-.916,-.822,.125,.623,.136,coal,0,0,.23*s);
  for(let i=0;i<6;i++)a.box(s*(.263+.01*i),-.728-i*.036,-.818,.134,.031,.144,hide,0,0,.23*s);
  a.plate(.258*s,-.664,-.819,.17,.172,.158,steel,0,0,.23*s);
  a.disc(.261*s,-.647,-.739,.093,.023,brass);
  a.disc(.261*s,-.647,-.727,.067,.023,ruby);
}

function canopy(a:MechForge,b:MechForge,l:MechLoadout,s:number){
  const paint=MECH_COLORS[l.paint];
  // Paired window struts bound a thin triangular side light.
  const post=(x:number,x2:number,w:number,z:number,c:number)=>
    a.beam(x*s,-.962,z,x2*s,1.052,z,w,c);
  post(.143,-.262,.106,-1.047,coal);
  post(.139,-.261,.072,-.994,steel);
  post(.102,-.3,.02,-.976,brass);
  post(.233,.211,.188,-.974,hide);
  post(.226,.211,.109,-.895,paint);
  post(.188,.16,.026,-.884,gold);
  for(let i=0;i<7;i++){
    const y=-.656+i*.235,x=-.061-y*.2;
    a.rivet(s*x,y,-.947,.033,i%2?gold:nickel);
    a.rivet(s*.223,y,-.839,.04,nickel);
  }
  a.beam(-.511*s,1.024,-1.033,.223*s,.552,-1.011,.099,coal);
  a.beam(-.488*s,1.021,-.991,.223*s,.561,-.974,.037,brass);
  a.plate(-.208*s,.812,-.972,.177,.189,.132,paint,0,0,.184*s);
  a.rivet(-.205*s,.819,-.909,.076,brass);
  a.plate(-.118*s,-.714,-1.033,.607,.463,.178,steel,0,0,.336*s);
  a.plate(-.086*s,-.7,-.951,.56,.425,.084,paint,0,0,.336*s);
  a.box(-.105*s,-.51,-.914,.504,.041,.071,brass,0,0,.336*s);
  a.disc(-.134*s,-.652,-.893,.201,.062,coal,true);
  a.disc(-.134*s,-.652,-.869,.164,.034,brass,true);
  a.disc(-.134*s,-.652,-.845,.13,.029,hide,true);
  crest(a,l.crest,-.134*s,-.652,-.827,.101);
  for(let j=0;j<3;j++)b.disc(s*.031,-.562-j*.064,-.895,.034,.027,j===0?amber:0xff733d);
}

function toy(a:MechForge,kind:MechLoadout['charm']){
  const dark=0x492822,fur=0xef7826;
  const length=kind==='none'?.112:.333;
  for(const s of sides)a.beam(0,0,0,.006*s,-length,.005,.004,s<0?hide:gold,true);
  for(let i=1;i<=3;i++)a.prim(UNIT.ico1,0,-length+i*.026,.005,.019,.024,.019,i===2?ruby:gold);
  a.disc(0,-length,.006,.026,.016,brass);
  if(kind==='none')return;
  if(kind==='dice'){
    for(const s of sides){
      const x=.048*s,y=s<0?-.429:-.516;
      a.beam(0,-length,.006,x,y,.004,.007,gold,true);
      a.plate(x,y,.004,.106,.107,.104,s<0?0xf8ead1:0xb12e31);
      const c=s<0?ruby:ivory;
      for(const dx of sides)for(const dy of sides)a.disc(x+.026*dx,y+.026*dy,.057,.019,.006,c);
      if(s<0)a.disc(x,y,.057,.019,.006,c);
      else for(const dx of sides)a.disc(x+.026*dx,y,.057,.019,.006,c);
      for(const dy of sides)a.prim(UNIT.cyl6,x-.052*s,y+.024*dy,.004,.019,.009,.019,c,0,0,half);
    }
  }else if(kind==='acorn'){
    a.prim(UNIT.ico1,0,-.472,0,.161,.208,.161,oak);
    a.prim(UNIT.cone,0,-.553,0,.061,.068,.061,bronze,Math.PI);
    a.prim(UNIT.ico1,0,-.401,0,.192,.121,.192,dark);
    a.prim(UNIT.cyl16,0,-.425,0,.182,.022,.182,brass);
    for(let j=0;j<12;j++){
      const t=j*TAU/12;
      a.prim(UNIT.ico,.085*Math.sin(t),-.401,.085*Math.cos(t),.046,.038,.035,bronze);
    }
    a.prim(UNIT.ico1,.057,-.363,.047,.129,.047,.063,0x8dbe4c,0,0,.39);
    a.prim(UNIT.ico1,.03,-.478,.074,.022,.063,.019,gold,0,0,-.21);
  }else{
    const fox=kind==='fox',color=fox?fur:0x82624d;
    a.prim(UNIT.ico1,0,-.503,0,.137,.161,.126,color);
    a.prim(UNIT.ico1,0,-.514,.023,.097,.129,.093,ivory);
    if(fox){
      a.prim(UNIT.ico1,.082,-.487,-.041,.069,.175,.078,fur,0,0,-.618);
      a.prim(UNIT.ico1,.121,-.429,-.035,.053,.076,.055,ivory,0,0,-.511);
      a.prim(UNIT.cyl,0,-.469,0,.154,.034,.134,0x327a71);
      a.plate(.046,-.503,.061,.033,.081,.018,0x327a71,0,0,.21);
    }
    a.prim(UNIT.ico1,0,-.405,.004,.189,.154,.148,color);
    for(const s of sides){
      a.prim(UNIT.cone4,s*.063,-.346,.009,.077,.114,.072,fox?dark:color,0,0,-s*.24);
      a.prim(UNIT.cone4,s*.063,-.353,.025,.061,.081,.069,fox?fur:brass,0,0,-s*.24);
      a.prim(UNIT.ico1,s*.04,fox?-.431:-.4,.047,.09,fox?.058:.097,.073,ivory);
      if(!fox)a.disc(.04*s,-.401,.078,.066,.015,amber,true);
      a.disc(s*.039,-.401,.079,fox?.026:.046,.019,black,true);
      a.disc(s*.039+.003,-.394,.09,.009,.004,ivory);
      a.prim(UNIT.ico1,s*.037,-.568,.024,.049,.048,.068,fox?dark:gold);
      a.prim(UNIT.ico1,s*.069,-.508,.009,.042,.087,.055,fox?fur:dark,0,0,s*.193);
    }
    a.prim(UNIT.ico,0,-.424,.084,.032,.027,.027,fox?black:brass);
  }
}

/** Camera-local cab. All parts are modelled in units of the half-frustum at
 * the windscreen. Corner fittings slide outward on wide displays, so needles
 * and charms retain their proportions across aspect and zoom changes. */
export class MechCockpit {
  readonly root=new T.Group();
  private cab=new T.Group();
  private dash=new T.Group();
  private struts:T.Group[]=[];
  private wings:T.Group[]=[];
  private needle:T.Mesh[]=[];
  private charm:T.Mesh;
  private horizon:T.Mesh;
  private lights=new T.MeshBasicMaterial({vertexColors:true,fog:false,toneMapped:false});
  private time=0;
  private step=0;
  private kick=0;
  private sway=0;
  private velocity=0;
  private pitch=0;
  private pitchVelocity=0;
  private prevSpeed=0;
  private fired=false;
  private keepsake?:T.Mesh;
  private disposed=false;

  constructor(readonly loadout:MechLoadout){
    this.root.name='Pilot compartment';
    this.root.add(this.cab);
    this.cab.add(this.dash);
    const add=(group:T.Group,name:string,a:MechForge,lit=false)=>{
      const m=new T.Mesh(lit?a.build():a.metal(),lit?this.lights:sharedMat);
      m.name=name;
      group.add(m);
      return m;
    };
    const panel=new MechForge(),lit=new MechForge();
    consolePanel(panel,lit,loadout);
    add(this.dash,'Instrument panel',panel);
    add(this.dash,'Gauge faces',lit,true);
    const header=new MechForge();
    header.box(0,1.042,-1.03,9,.274,.152,coal);
    header.box(0,.934,-.964,9,.065,.066,MECH_COLORS[loadout.paint]);
    header.box(0,.905,-.971,9,.024,.067,brass);
    header.box(0,-1.19,-1.345,9,.521,.293,coal);
    header.box(0,-.932,-1.259,9,.045,.116,brass);
    for(let i=-13;i<=13;i++)header.rivet(i*.202,.934,-.931,.026,nickel);
    add(this.cab,'Canopy sill',header);
    const selected=worn('cockpit');
    if(selected!==undefined){
      this.keepsake=ornament(selected,1.7);
      this.keepsake.position.set(.606,.925,-.917);this.cab.add(this.keepsake);
    }else if(livingEnabled()&&equippedFinds().includes('key')){
      const key=this.keepsake=new T.Mesh(brassKey(),sharedMat);
      key.name='Quartermaster’s key';key.position.set(.606,.925,-.917);
      key.scale.setScalar(1.6);this.cab.add(key);
    }
    const bar=new MechForge();
    bar.box(0,0,0,.173,.005,.003,phosphor);
    bar.box(0,0,0,.005,.037,.003,phosphor);
    this.horizon=add(this.dash,'Bank indicator',bar,true);
    this.horizon.position.set(0,-.813,-.883);
    for(const s of sides){
      const strut=new T.Group(),pod=new T.Group();
      this.cab.add(strut,pod);
      this.struts.push(strut);
      this.wings.push(pod);
      const rail=new MechForge(),bulbs=new MechForge(),side=new MechForge(),lamps=new MechForge();
      canopy(rail,bulbs,loadout,s);
      wing(side,lamps,loadout,s);
      add(strut,'Canopy rib',rail);
      add(strut,'Status lamps',bulbs,true);
      add(pod,'Controls',side);
      add(pod,'Switchboard',lamps,true);
      const hand=new MechForge();
      hand.box(0,.028,0,.006,.094,.003,ruby);
      hand.disc(0,0,.001,.025,.009,black);
      const pointer=add(this.dash,s<0?'Hull needle':'Speed needle',hand,true);
      pointer.position.set(s*.37,-.834,-.884);
      this.needle.push(pointer);
    }
    const pendant=new MechForge();
    toy(pendant,loadout.charm);
    this.charm=add(this.cab,'Pendant · '+loadout.charm,pendant);
    this.update(0,0,0,1,false);
  }

  update(dt:number,speed:number,turn:number,hpFraction:number,firing:boolean,aspect=16/9,verticalFov=75,motionScale=1){
    const zoom=Math.tan(clamp(verticalFov,10,140)*Math.PI/360);
    this.cab.scale.set(.47*zoom,.47*zoom,.47);
    const ratio=clamp(aspect,.35,4);
    this.dash.scale.x=Math.min(1,ratio/.97);
    this.dash.position.z=-.084;
    for(let i=0;i<2;i++){
      const s=i===0?-1:1;
      this.struts[i].position.x=s*ratio*.886;
      this.struts[i].scale.x=Math.min(1,ratio/1.28);
      this.wings[i].position.x=s*(.814+Math.max(0,ratio-1.8)*.182);
      this.wings[i].position.z=-.078;
      this.wings[i].visible=ratio>1.18;
    }
    const h=clamp(dt,0,.1);
    this.time+=h;
    if(this.keepsake)this.keepsake.rotation.z=motionScale*(.08*Math.sin(3*this.time)+.23*clamp(turn,-1,1));
    const motion=clamp(Math.abs(speed)/MECH_FRAMES[this.loadout.frame].speed,0,1);
    this.step+=speed*h*1.71;
    this.needle[0].rotation.z=(.5-clamp(hpFraction,0,1))*4.85;
    this.needle[1].rotation.z=(.5-motion)*4.85;
    this.horizon.rotation.z=damp(this.horizon.rotation.z,clamp(turn,-1,1)*.39,8,h);
    this.kick=firing&&!this.fired?1:damp(this.kick,0,16,h);
    this.fired=firing;
    this.dash.position.y=motionScale*(.009*motion*Math.cos(this.step*2)-.014*this.kick);
    // Lightly damped pendulum, integrated in small steps even after a long
    // frame. Actual acceleration, steering and impacts drive the swing.
    const acceleration=clamp(speed-this.prevSpeed,-4,4);
    this.prevSpeed=speed;
    this.pitchVelocity+=acceleration*.154;
    const target=clamp(turn,-1,1)*.333+.037*Math.sin(this.time*2.1)+.163*Math.sin(this.step)*motion;
    for(let remain=h;remain>0;remain-=1/120){
      const step=Math.min(1/120,remain);
      this.velocity+=((target-this.sway)*46-3.8*this.velocity)*step;
      this.pitchVelocity+=((this.kick*.39-this.pitch)*72-4.3*this.pitchVelocity)*step;
      this.sway=clamp(this.sway+this.velocity*step,-.51,.51);
      this.pitch=clamp(this.pitch+this.pitchVelocity*step,-.31,.31);
    }
    this.charm.position.set(.512*ratio,.932,-.963);
    this.charm.scale.setScalar(.93*Math.min(1,ratio/.95));
    // Correct the horizontal perspective stretch at the edge of a wide lens.
    this.charm.scale.x/=Math.hypot(1,.48*ratio);
    // The mount is to the pilot's right, so the toy should turn in towards
    // the eye line rather than face the side window.
    const yaw=-Math.atan2(this.charm.position.x,.963)+.115;
    this.charm.rotation.set(.157+motionScale*this.pitch,
      yaw+motionScale*(.29*this.sway+.074*Math.sin(this.time*1.81)),motionScale*this.sway,'ZXY');
  }

  dispose(){
    if(this.disposed)return;
    this.disposed=true;
    this.root.removeFromParent();
    release(this.root);
    this.root.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose();});
    this.lights.dispose();
  }
}
