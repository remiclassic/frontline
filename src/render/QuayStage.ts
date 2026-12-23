import { sceneFrame } from '../core/Resolution';
import * as T from 'three/webgpu';
import type { Game } from '../Game';
import type { ClassId } from '../config';
import type { Look } from '../core/Career';
import { lerp, smoothstep as ease } from '../core/math';
import { Soldier } from '../sim/Soldier';
import { CampRig } from '../warcamp/CampActor';
import { GeoAcc, UNIT, release, sharedMat } from '../world/Geo';
import { FIGURE } from './creatures/Figure';
import { solveLimb } from './SoldierRig';
import { ferry, launch } from './QuayWorldArt';

export interface QuayOptions {
  scene:'intro'|'turn'|'pier';
  cls:ClassId;
  look:Look;
  won?:boolean;
  route?:'alongside'|'beacon';
  token?:boolean;
}
export type QuayShot='dock'|'raceDay'|'pilot'|'offer'|'captain'|'start'|
  'finish'|'ferry'|'watch'|'call'|'return'|'notice'|'photo'|'banks'|'wipe'|'reaction'|'write'|'answer'|'post';
type Actor={rig:CampRig, body:Soldier, eye:number, top:number};
type Canvas=CanvasRenderingContext2D;
const pi=Math.PI;
const brass=0xe7a843,tar=0x142430,oak=0x73452f,cream=0xffe3ab,teal=0x116379;
const pawn=new T.Vector3(),pole=new T.Vector3();

/** Keep Wisp's cached face untouched. Iona wears her blue pilot's hood,
 * raised goggles, wing badges, and a red silk knot at the neck. */
export function dressIona(rig:CampRig):()=>void {
  const {head,spine}=rig.joints;
  const original=head.geometry;
  const hood=head.geometry=original.clone();
  const colors=hood.getAttribute('color');
  for(let i=0;i<colors.count;i++){
    const r=colors.getX(i),g=colors.getY(i),b=colors.getZ(i);
    if(g>r&&g>1.25*b)colors.setXYZ(i,.14*g,1.05*g,1.52*g);
  }
  const flight=new GeoAcc(),knot=new GeoAcc();
  for(const s of [-1,1]){
    flight.prim(UNIT.cyl16,.063*s,.312,-.128,.126,.055,.126,0x542e1d,pi/2);
    flight.prim(UNIT.cyl16,.063*s,.312,-.161,.113,.017,.113,brass,pi/2);
    flight.prim(UNIT.cyl16,.063*s,.312,-.171,.087,.012,.087,0x25485c,pi/2);
    flight.prim(UNIT.ico,.063*s+.018,.326,-.181,.019,.024,.009,0xb8f7ff);
    flight.prim(UNIT.cyl16,.163*s,.183,.006,.14,.051,.14,0x123146,0,0,pi/2);
    flight.prim(UNIT.cyl16,.19*s,.183,.006,.107,.012,.107,brass,0,0,pi/2);
    flight.prim(UNIT.cyl16,.199*s,.183,.006,.079,.01,.079,teal,0,0,pi/2);
    for(let j=0;j<3;j++)flight.box(.206*s,.196-j*.014,.008,.009,.008,.071-j*.016,cream);
  }
  flight.box(0,.305,-.129,.061,.023,.017,brass);
  flight.prim(UNIT.ico1,0,.327,.02,.298,.122,.277,teal);
  knot.prim(UNIT.ico1,0,.47,-.004,.46,.17,.419,0xb82d1d);
  knot.prim(UNIT.ico1,.065,.44,-.201,.118,.11,.087,0xf15e35);
  knot.box(.112,.341,-.204,.079,.19,.041,0xd33725,0,0,.39);
  knot.box(.046,.34,-.211,.062,.182,.037,0xeb5326,0,0,-.22);
  const gear=new T.Mesh(flight.build(),sharedMat),scarf=new T.Mesh(knot.build(),sharedMat);
  head.add(gear);spine.add(scarf);
  return ()=>{
    head.geometry=original;
    hood.dispose();
    for(const part of [gear,scarf]){
      part.removeFromParent();release(part);part.geometry.dispose();
    }
  };
}

// Stage geometry is owned by this presentation. Character geometry stays
// in the game's shared caches, including the player's equipped wardrobe.
export class QuayStage {
  private scene=new T.Scene();
  private camera=new T.PerspectiveCamera(34,1,.025,130);
  private paint=new T.MeshLambertNodeMaterial({vertexColors:true});
  private unlit=new T.MeshBasicNodeMaterial({vertexColors:true,toneMapped:false});
  private materials=new Set<T.Material>([this.paint,this.unlit]);
  private geometries=new Set<T.BufferGeometry>();
  private textures=new Set<T.Texture>();
  private captain:Actor;
  private iona:Actor;
  rivetSpeech(speaker:string){
    const actor=speaker==='Captain'?this.captain:speaker==='Rivet'?this.rivet:undefined
    return actor?.rig.rivet?.speech
  }
  rivetNarration?:boolean;
  private rivet?:Actor;
  private flag=new T.Group();
  private ferry=new T.Group();
  private windows=new T.Group();
  private lamp=new T.Group();
  private notice=new T.Group();
  private page=new T.Group();
  private photo=new T.Group();
  private pencil=new T.Group();
  private writing?:T.Mesh;
  private blank?:T.Mesh;
  private waves=new T.Group();
  private rain=new T.Group();
  private boats:T.Group[]=[];
  private passengers:Actor[]=[];
  private guest?:Actor;
  private undress?:()=>void;
  private time=0;
  private readonly reduced:boolean;
  private readonly dusk:boolean;
  constructor(private g:Game, private options:QuayOptions) {
    this.reduced=g.settings.data.reducedMotion||matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.dusk=options.scene!=='intro';
    this.scene.add(this.flag,this.ferry,this.lamp,this.notice,this.waves,this.rain,this.pencil);
    this.ferry.add(this.windows);
    this.notice.add(this.page,this.photo);
    this.harbour();
    this.deck();
    this.captain=this.actor('Captain',options.cls,options.look);
    this.iona=this.actor('Iona','marksman',null);
    if(!this.dusk&&options.cls!=='engineer')this.rivet=this.actor('Rivet','engineer',null);
    if(options.scene==='turn') {
      const deck=new T.Group();
      deck.rotation.y=-1.32;
      this.ferry.add(deck);
      this.passengers=[this.actor('Porter','medic',null,'Quartermaster'),this.actor('Smith','engineer',null,'Smith')];
      for(const p of this.passengers)deck.add(p.rig.root);
    }
    if(options.scene==='pier'&&options.route==='alongside')this.guest=this.actor('Porter','medic',null,'Quartermaster');
    if(this.options.scene==='pier')this.timetable();
    if(!this.dusk)this.pennant();
  }
  private mesh(geometry:T.BufferGeometry,material:T.Material,parent:T.Object3D) {
    this.materials.add(material);
    this.geometries.add(geometry);
    const item=new T.Mesh(geometry,material);
    parent.add(item);
    return item;
  }
  private batch(a:GeoAcc,parent:T.Object3D=this.scene,unlit=false) {
    return this.mesh(a.build(),unlit?this.unlit:this.paint,parent);
  }
  private texture(w:number,h:number,draw:(c:Canvas)=>void) {
    const canvas=document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    draw(canvas.getContext('2d')!);
    const tex=new T.CanvasTexture(canvas);
    tex.colorSpace=T.SRGBColorSpace;
    this.textures.add(tex);
    return tex;
  }
  private card(parent:T.Object3D,x:number,y:number,z:number,w:number,h:number,draw:(c:Canvas)=>void) {
    const map=this.texture(768,384,draw);
    const mat=new T.MeshBasicNodeMaterial({map,toneMapped:false,side:T.DoubleSide});
    const plane=this.mesh(new T.PlaneGeometry(w,h),mat,parent);
    plane.position.set(x,y,z);
    plane.rotation.y=pi;
    return plane;
  }
  private softLight(){
    return this.texture(96,96,c=>{
      const radial=c.createRadialGradient(48,48,0,48,48,47);
      radial.addColorStop(0,'white');radial.addColorStop(.31,'#ffffff6b');radial.addColorStop(1,'#ffffff00');
      c.fillStyle=radial;c.fillRect(0,0,96,96);
    });
  }
  private harbour(){
    const dusk=this.dusk;
    const key=new T.DirectionalLight(0xffe1b1,2.6),rim=new T.DirectionalLight(dusk?0x92dbff:0xffba78,3.75);
    key.position.set(-2.5,3,-4);rim.position.set(2,2.4,3);
    const light=new T.PointLight(0xffb044,5,5,1.5);
    light.position.set(1.6,1.95,-.7);
    this.scene.add(key,rim,light,new T.HemisphereLight(dusk?0xacc3ff:0xd0e9ff,0xf7ab72,1.37));
    this.scene.fog=new T.Fog(dusk?0x6578a1:0xf2ae8a,9,62);
    // A colour gradient on a dome surrounds the skyline on reverse angles.
    const sky=new T.SphereGeometry(78,32,42);
    const colors=[];
    const skyTop=new T.Color(dusk?0x132442:0x30729c), mid=new T.Color(dusk?0x575a91:0xf08a60);
    const horizon=new T.Color(dusk?0xe3a19a:0xffe6a4);
    for(let i=0;i<sky.attributes.position.count;i++){
      const y=sky.attributes.position.getY(i);
      const c=horizon.clone().lerp(mid,ease(-3,13,y)).lerp(skyTop,ease(6,32,y));
      colors.push(c.r,c.g,c.b);
    }
    sky.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    this.mesh(sky,new T.MeshBasicNodeMaterial({vertexColors:true,side:T.BackSide,fog:false,toneMapped:false}),this.scene);
    const stars=new GeoAcc(), coast=new GeoAcc(),lit=new GeoAcc();
    stars.prim(UNIT.ico1,5,5.6,34,3.2,3.2,3.2,dusk?0xfff6d7:0xfff8cc);
    for(let i=0;i<98;i++) {
      const x=Math.sin(i*813)*39,y=8+12*Math.sin(i*46)**2;
      if(dusk)stars.prim(UNIT.ico,x,y,38,.066,.066,.066,0xfff3e4);
      if(!(i%6))stars.prim(UNIT.ico1,x,1.6+y*.33,34,8,.18+i%5*.084,2,dusk?0x9d8198:0xffd39d);
    }
    for(let i=-16;i<=16;i++){
      coast.prim(UNIT.ico,i*3,-3,30+Math.cos(i*26)*4,12,10+6*Math.cos(i*2.87)**2,11,dusk?0x25375d:0x4a6679);
      const h=1.1+2.2*Math.cos(i*42)**2, x=i*2.3,z=19+2*Math.sin(i*18);
      const wall=dusk?0x233747:[0xb05d44,0xa76f50,0x59797e,0xc68b5e][Math.abs(i%4)];
      coast.box(x,h/2-.74,z,2.15,h,2.7,wall);
      coast.prim(UNIT.prism,x,h-.34,z,2.55,.92,3.2,wall);
      coast.box(x+.62,h,z+.33,.29,1,.36,0x3b3c51);
      coast.prim(UNIT.cyl,x,h-.59,z-1.62,.22,.04,.22,brass,pi/2);
      for(const side of [-1,1]){
        coast.box(x+side*.67,h-.29,z,1.72,.13,3.38,i%2?0x332d3c:0x873e39,0,0,-side*.635);
        const wx=x+side*.48;
        coast.box(wx,h-1.26,z-1.36,.51,.62,.06,tar);
        lit.box(wx,h-1.26,z-1.408,.33,.47,.04,i%3?0xffcf67:0xff9245);
        coast.box(wx,h-1.26,z-1.44,.038,.49,.04,oak).box(wx,h-1.19,z-1.44,.39,.038,.04,oak);
        coast.box(wx,h-1.58,z-1.466,.58,.09,.24,cream);
      }
    }
    // Lighthouse on the breakwater. Its lantern is shuttered on a beacon return.
    coast.prim(UNIT.ico1,-5,-.61,14,6,2.14,4,0x31374a);
    for(let j=0;j<5;j++)coast.prim(UNIT.cyl16,-5,.57+j*.68,14,1.28-.09*j,.69,1.28-.09*j,j%2?0xad3028:cream);
    coast.prim(UNIT.cyl16,-5,3.99,14,1.37,.21,1.37,tar);
    coast.prim(UNIT.cyl16,-5,4.41,14,.72,.78,.72,tar);
    coast.prim(UNIT.cone,-5,5.06,14,1.51,.67,1.51,0xa23e27);
    for(let j=0;j<10;j++) {
      const dx=Math.cos(j*pi/5),dz=Math.sin(j*pi/5);
      coast.prim(UNIT.cyl6,-5+.39*dx,4.45,14+.39*dz,.052,.86,.052,tar);
      coast.prim(UNIT.cyl6,-5+.61*dx,4.24,14+.61*dz,.04,.35,.04,tar);
      coast.box(-5+.61*dx,4.42,14+.61*dz,.04,.04,.416,tar,0,-j*pi/5);
    }
    for(const j of [0,1,2])coast.prim(UNIT.cyl,-5,.73+1.14*j,13.38+j*.084,.193,.076,.193,tar,pi/2);
    this.lamp.position.set(-5,4.41,14);
    this.batch(new GeoAcc().prim(UNIT.cyl16,0,0,0,.77,.67,.77,0xffed95),this.lamp,true);
    const glow=new T.SpriteNodeMaterial({map:this.softLight(),transparent:true,depthWrite:false,
      color:0xffb54c,blending:T.AdditiveBlending});
    this.materials.add(glow);
    const flare=new T.Sprite(glow);
    flare.scale.setScalar(3.8);flare.position.z=-.48;this.lamp.add(flare);
    for(const x of [-9,8,14]){
      coast.prim(UNIT.cyl,x,1.63,12,.1,5,.1,oak);
      coast.box(x+.04,-.24,12,3.6,.68,1.38,tar);
      coast.box(x,2.94,12,2.7,.08,.08,brass);
      for(let j=0;j<6;j++)coast.box(x,.55+j*.38,12.06,2.49-.3*j,.396,.08,j%2?0xf6bf97:cream);
    }
    this.batch(stars,this.scene,true);this.batch(coast);this.batch(lit,this.scene,true);
    const sea=this.options.scene==='turn'?-.41:-.79;
    const water=new GeoAcc().box(0,sea-.08,0,86,.16,86,dusk?0x1b3e61:0x266589);
    const ripples=new GeoAcc();
    for(let i=0;i<660;i++){
      const x=13*Math.sin(i*244.31),z=1+(i*5.615)%18;
      const color=Math.abs(x+5)<1.2||Math.abs(x-2.1)<.8?0xffcc77:dusk?0x6285a9:0x9cc5d4;
      ripples.prim(UNIT.ico,x,sea+.035,z,.22+(i%10)*.095,.042,.132,color);
    }
    this.batch(water);
    this.batch(ripples,this.waves,true);
    if(dusk&&!this.reduced) {
      const drops=new GeoAcc();
      for(let i=0;i<220;i++){
        drops.box(Math.sin(i*186)*3.5,5*Math.cos(i*243)**2,Math.cos(7*i)*3,.003,.098,.003,0x9fb6d3,0,0,.18);
      }
      const mat=new T.MeshBasicNodeMaterial({vertexColors:true,transparent:true,opacity:.34,depthWrite:false});
      const batch=this.mesh(drops.build(),mat,this.rain);
      for(const y of [-5,5]){const copy=batch.clone();copy.position.y=y;this.rain.add(copy)}
    }
    const hull=new GeoAcc(),windows=new GeoAcc();
    ferry(hull,windows);
    const ship=this.batch(hull,this.ferry);
    this.batch(windows,this.windows,true);
    for(const part of [ship,this.windows])part.rotation.y=-1.32;
    this.ferry.scale.setScalar(.446);
  }
  private deck(){
    const detail=new GeoAcc(),bulbs=new GeoAcc();
    if(this.options.scene==='turn') {
      for(const side of [-1,1]) {
        const boat=new T.Group(),shell=new GeoAcc(),lights=new GeoAcc();
        this.boats.push(boat);
        this.scene.add(boat);
        launch(shell,lights,side===1?'player':'rival');
        boat.scale.setScalar(.724);
        this.batch(shell,boat);
        this.batch(lights,boat,true);
      }
      return;
    }
    for(let i=-11;i<=11;i++){
      detail.box(i*.334,-.11,0,.33,.21,4.58,[0x805139,0x966043,0x955436,0x965e3f][(i+12)%4]);
      for(const z of [-1.77,1.76])detail.prim(UNIT.cyl,i*.334,0,z,.023,.01,.023,tar);
    }
    const glow=new T.SpriteNodeMaterial({map:this.softLight(),depthWrite:false,transparent:true,blending:T.AdditiveBlending,color:0xff9a3d});
    this.materials.add(glow);
    for(const x of [-3.41,-1.86,1.86,3.41]) {
      detail.prim(UNIT.cyl,x,.97,1.46,.14,3.53,.14,oak);
      for(const y of [.13,.74,1.61,2.7])detail.prim(UNIT.cyl,x,y,1.46,.17,.058,.17,brass);
      detail.box(x,1.74,1.45,.31,.095,.31,tar).prim(UNIT.cone4,x,2.2,1.46,.58,.34,.58,tar,0,pi/4);
      bulbs.prim(UNIT.cyl,x,1.92,1.46,.246,.32,.246,0xffe780);
      const lamp=new T.Sprite(glow);lamp.scale.setScalar(1.22);lamp.position.set(x,1.94,1.29);this.scene.add(lamp);
    }
    for(let i=0;i<38;i++){
      const x=(i-18.5)*.18,y=2.31+x*x*.042;
      detail.box(x,y,1.5,.189,.023,.02,tar,0,0,x*.084);
      detail.box(x,.64+.062*x*x,1.46,.21,.038,.038,0xc68a55,0,0,x*.124);
      if(i%2)bulbs.prim(UNIT.ico1,x,y-.056,1.49,.064,.095,.064,0xffce69);
      else if(!this.dusk)detail.prim(UNIT.cone4,x,y-.147,1.48,.28,.28,.04,i%4?teal:0xed5940,pi,0,-.08);
    }
    this.batch(detail);this.batch(bulbs,this.scene,true);
  }
  private pennant(){
    const flag=new GeoAcc().prim(UNIT.cyl,0,.116,0,.029,.55,.029,oak);
    flag.prim(UNIT.ico1,0,.399,0,.058,.058,.058,brass);
    for(let i=0;i<12;i++) {
      const z=Math.sin(i*.57)*.035;
      flag.box((i+.5)*.029,.256,z,.034,.2-.015*i,.022,i===0||i===4?cream:0xc82c1d);
    }
    if(this.options.token) {
      flag.prim(UNIT.cyl16,.04,-.102,0,.11,.024,.11,brass,pi/2);
      flag.prim(UNIT.cyl16,.04,-.102,-.012,.081,.015,.081,teal,pi/2);
      flag.box(.04,-.1,-.023,.041,.04,.01,cream,0,0,pi*.25);
    }
    this.batch(flag,this.flag);
  }
  private timetable(){
    const frame=new GeoAcc();
    frame.box(0,.676,.344,.11,1.352,.1,oak);
    frame.box(0,1.21,.302,.84,.418,.054,oak);
    for(const s of [-1,1]){
      frame.box(.4*s,1.21,.261,.032,.418,.05,brass);
      frame.box(0,1.21+s*.2,.26,.85,.024,.052,brass);
    }
    this.batch(frame,this.notice);
    const sign=(c:Canvas)=>{
      c.fillStyle='#174153';c.fillRect(0,0,768,384);
      c.fillStyle='#ffd891';c.textAlign='center';c.font='bold 46px Georgia';
      c.fillText('✦    G U L L    Q U A Y    ✦',384,67);
      c.fillRect(82,96,608,5);
      c.fillStyle='#ffebbd';c.font='bold 104px Georgia';c.fillText('LAST BOAT',384,207);
      c.fillStyle='#ffd279';c.font='bold 128px Georgia';c.fillText('6 PM',384,343);
    };
    this.card(this.notice,0,1.21,.272,.76,.381,sign);
    this.page.position.set(0,1.401,.254);
    this.card(this.page,0,-.194,0,.747,.386,c=>{
      c.fillStyle='#e6c68a';c.fillRect(0,0,768,384);
      c.strokeStyle='#ac4a2d';c.lineWidth=8;c.strokeRect(18,18,732,348);
      c.fillStyle='#173546';c.textAlign='center';
      c.font='bold 48px Georgia';c.fillText('GULL QUAY',384,97);
      c.fillStyle='#ab331e';c.font='bold 112px Georgia';c.fillText('REGATTA',384,227);
      c.fillStyle='#173546';c.font='bold 48px Georgia';c.fillText('TODAY   •   5 PM',384,313);
      c.fillStyle='#61372720';
      for(let i=0;i<65;i++){
        c.beginPath();c.ellipse((i*245)%768,(i*109)%384,4+i%9,6+i%12,.1,0,pi*2);c.fill();
      }
    });
    // A sepia print of race day. The timetable and cup appear in both years.
    const pin=new GeoAcc().prim(UNIT.cyl16,-.126,.101,.042,.009,.091,.009,tar,pi/2);
    pin.prim(UNIT.ico1,-.126,.101,-.006,.022,.022,.017,brass);
    this.batch(pin,this.photo);
    this.card(this.photo,0,0,0,.386,.229,c=>{
      c.fillStyle='#ffefd6';c.fillRect(0,0,768,384);
      c.fillStyle='#b68953';c.fillRect(21,21,726,321);
      c.fillStyle='#f0ce86';c.fillRect(21,21,726,166);
      c.fillStyle='#855c3a';
      c.beginPath();c.moveTo(21,187);
      for(let j=0;j<=12;j++)c.lineTo(21+j*60.5,109+45*Math.sin(j*7.6));
      c.lineTo(747,187);c.fill();
      for(let j=0;j<24;j++){
        c.fillStyle=j%3?'#835634':'#f8d192';
        c.fillRect(23+(j*107)%671,201+(j*37)%134,48,3);
      }
      c.fillStyle='#6c4325';c.fillRect(55,77,291,123);c.fillRect(180,194,24,146);
      c.fillStyle='#ffe4a6';c.textAlign='center';c.font='bold 38px Georgia';
      c.fillText('LAST BOAT',201,127);c.fillText('6 PM',201,181);
      const disk=(x:number,y:number,r:number,color:string)=>{
        c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*pi);c.fill();
      };
      c.fillStyle='#633f2a';c.fillRect(406,197,134,141);
      disk(412,119,23,'#5f371c');disk(531,119,23,'#5f371c');
      disk(471,146,75,'#633f2a');disk(465,171,42,'#e3b67d');
      for(const x of [446,495])disk(x,131,9,'#321c16');
      disk(465,158,14,'#422615');
      c.fillStyle='#ffe697';c.fillRect(355,230,81,44);c.fillRect(387,262,17,42);c.fillRect(367,297,57,12);
      disk(617,266,65,'#704423');
      for(const x of [594,638]){disk(x,254,23,'#e5c08f');disk(x,254,11,'#482713')}
      disk(616,277,8,'#ffd873');
      c.fillStyle='#ffefd6';c.fillRect(21,332,726,38);
      c.fillStyle='#693b20';c.font='italic bold 23px Georgia';
      c.fillText('Rivet & Iona    •    Second place',384,361);
    });
    const pencil=new GeoAcc().prim(UNIT.cyl6,0,.084,0,.017,.175,.017,0xe9a53a);
    pencil.prim(UNIT.cone,0,-.01,0,.019,.028,.019,tar,pi);
    this.batch(pencil,this.pencil);
    this.writing=this.card(this.notice,0,1.212,.254,.748,.37,c=>{
      c.fillStyle='#f8dfad';c.fillRect(0,0,768,384);
      c.fillStyle='#12344a';c.textAlign='center';c.font='bold 54px Georgia';c.fillText('GULL QUAY',384,91);
      c.fillStyle='#134b63';c.font='bold 71px Georgia';c.fillText('Night crossing',384,196);
      c.fillStyle='#9b392b';c.font='italic bold 71px Georgia';c.fillText('Crew wanted',384,303);
      c.fillRect(112,326,531,4);
    });
    this.blank=this.mesh(new T.PlaneGeometry(.746,.13),
      new T.MeshBasicNodeMaterial({color:0xf8dfad,toneMapped:false}),this.notice);
    this.blank.rotation.y=pi;
  }
  private actor(name:string,cls:ClassId,look:Look|null,role?:string) {
    const body=new Soldier(name==='Captain'?1:name==='Iona'?318:name==='Porter'?320:319,name,0,cls);
    body.state='alive';
    const rig=new CampRig(body,look,name==='Captain',true);
    rig.quiet=true;
    if(rig.aura)rig.aura.reduced=this.reduced;
    if(name==='Iona')this.undress=dressIona(rig);
    if(role)rig.costume(role);
    rig.root.traverse(o=>{
      if(o instanceof T.Mesh&&o.geometry.hasAttribute('color'))o.material=this.paint;
    });
    this.scene.add(rig.root);
    const shadow=new T.MeshBasicNodeMaterial({map:this.softLight(),color:0x160f13,transparent:true,depthWrite:false,opacity:.84});
    const foot=this.mesh(new T.PlaneGeometry(1.52,.97),shadow,rig.root);
    foot.rotation.x=-pi/2;foot.position.y=.008;
    const actor={rig,body,eye:0,top:0};
    const start=name==='Rivet'?0:name==='Iona'?-.58:.58;
    for(let i=0;i<9;i++)this.pose(actor,start,0,name==='Rivet'?.597:0,start*1.18,false,0,.04);
    actor.eye=rig.joints.head.getWorldPosition(pawn).y+.19;
    actor.top=new T.Box3().setFromObject(rig.joints.head).max.y;
    return actor;
  }
  private pose(a:Actor,x:number,y:number,z:number,yaw:number,talk:boolean,look:number,dt:number,move=0,wave=false) {
    const {body:s,rig:r}=a, t=4+this.time;
    const ground=()=>y;
    s.gait.begin(s);
    s.pos.set(x,y,z);s.yaw=yaw;
    if(move)s.gait.finish(s,dt);
    else s.gait.step(s,dt,0,0,0);
    r.root.position.copy(s.pos);r.root.rotation.y=yaw;
    r.friendly=Number(!this.dusk);
    r.attention=look;
    r.update(s,{t,dt,move,crouch:0,prone:0,lie:0,reviving:false,kick:0,ground,onDeck:!move},true);
    r.relax(s,t,dt,move,wave?'wave':talk?'talk':move?'idle':'listen',this.reduced,false,ground,t%2.25);
    if(r.rivet&&this.rivetNarration!==undefined)r.rivet.activity(t,this.reduced,talk&&this.rivetNarration);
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
  private exchange(shot:QuayShot,k:number,dt:number) {
    const {flag,iona,rivet,captain}=this;
    const take=shot==='dock'?(rivet?ease(.3,.89,k):1):1;
    const pass=shot==='offer'?ease(.3,.84,k):Number(shot==='captain'||shot==='start');
    const x=lerp(lerp(-.18,-.242,take),.31,pass), y=.862+.085*Math.sin(pi*pass)+.06*Math.sin(pi*take);
    const z=lerp(.24,-.156,take);
    flag.position.set(x,y,z);
    flag.rotation.z=-.121+.074*Math.sin(2*this.time);
    if(rivet)this.reach(rivet,0,x,y+.04,z,1-ease(.11,.46,take),dt);
    this.reach(iona,1,x,y-.025,z,(1-ease(.45,.86,pass)),dt);
    this.reach(captain,0,x+.021,y+.03,z,ease(.04,.42,pass),dt);
  }
  private atPier(shot:QuayShot,k:number,dt:number) {
    const {captain,iona,page,photo,pencil}=this;
    const lift=shot==='notice'?ease(.1,.85,k):Number(shot!=='return');
    const show=shot==='photo'?ease(.04,.61,k):Number(shot!=='return'&&shot!=='notice');
    const write=shot==='write'||shot==='answer'||shot==='post';
    this.writing!.visible=write;
    page.visible=lift<.999;
    page.rotation.x=lift*2.36;
    photo.visible=show>0&&!write;
    photo.position.set(-.139-.129*(1-show),1.081-.31*(1-show),.184-.23*(1-show));
    photo.rotation.z=.167*show;
    pencil.visible=shot==='write';
    if(shot==='notice') {
      const pos=page.localToWorld(pawn.set(.224,-.358,0));
      this.reach(captain,0,pos.x,pos.y,pos.z-.035,ease(0,.14,k)*(1-ease(.7,.99,k)),dt);
    }
    if(shot==='photo')this.reach(iona,1,-.303,photo.position.y,.154-.23*(1-show),1-ease(.65,.93,k),dt);
    if(shot==='wipe')this.reach(iona,1,-.31+.13*ease(.23,.68,k),1.037,.136,ease(0,.18,k)*(1-ease(.72,.97,k)),dt);
    this.blank!.visible=shot==='write'&&k<.91;
    if(shot==='write'){
      const line=ease(.07,.92,k);
      const tip=.259-.52*line;
      // Reveal the lettering along the pencil stroke, also when scrubbing back.
      this.blank!.position.set((tip-.373)/2,1.107,.25);
      this.blank!.scale.x=(tip+.373)/.746;
      pencil.position.set(tip,1.113+Math.sin(68*line)*.018,.215);
      pencil.rotation.set(-.89,.28,-.67);
      this.reach(captain,0,pencil.position.x+.052,pencil.position.y+.03,.152,1,dt);
    }
  }
  render(shot:QuayShot,speaker:string,progress:number,dt:number) {
    const {captain:c,iona:i,camera:cam,options:{scene},reduced}=this;
    if(!reduced)this.time+=dt;
    const t=this.time,k=reduced?.96:progress;
    const turn=scene==='turn',pier=scene==='pier';
    const cx=turn?1.01:.58,ix=-cx;
    const arrival=shot==='return'?1-ease(.06,.76,k):0;
    const board=shot==='notice'||shot==='photo'||shot==='write'||shot==='wipe'||shot==='post';
    const glance=shot==='banks'?1-ease(.32,.82,k):0;
    const wait=shot==='finish'?ease(.6,1,k):shot==='call'?1-ease(0,.4,k):turn?1:0;
    const cy=turn?.05+.046*Math.sin(t*2.1):0,iy=turn?.05+.053*Math.sin(t*2.1+1.6):0;
    const focus=board?1.33:turn?.51:.72;
    const speak=shot!=='reaction'||k<.5;
    this.pose(c,cx+.54*arrival,cy,.36*arrival,focus+.38*arrival,speaker==='Captain'&&speak,
      .23+.35*glance,dt,arrival>0&&arrival<1?.64:0);
    this.pose(i,ix,iy,0,-focus-.8*wait,speaker==='Iona'&&speak,-.22-.39*glance,dt);
    const bow=board?.3:shot==='reaction'?.17+.18*ease(.3,.9,k):.09*glance;
    c.rig.joints.head.rotateX(-bow);
    i.rig.joints.head.rotateX(-bow*.58);
    if(this.rivet){
      this.pose(this.rivet,0,0,.597,-.22,speaker==='Rivet',-.17,dt);
    }
    if(this.guest){
      const guest=this.guest;
      guest.rig.root.visible=shot==='return'&&k<.89;
      if(guest.rig.root.visible) {
        const go=ease(.22,.88,k);
        this.pose(guest,1.78+go*1.94,0,.18-go*.87,1.18-2.38*ease(.19,.47,k),false,.17,dt,go>0?.84:0);
        const sleeve=c.rig.joints.armL[1].getWorldPosition(pawn);
        this.reach(guest,0,sleeve.x,sleeve.y,sleeve.z,1-ease(.09,.25,k),dt);
      }
    }
    if(!this.dusk)this.exchange(shot,k,dt);
    if(pier)this.atPier(shot,k,dt);
    if(turn){
      for(const [j,boat] of this.boats.entries()){
        boat.position.set(j?cx:ix,(j?cy:iy)-.42,-.31);
        boat.visible=shot!=='ferry';
      }
      c.rig.root.visible=i.rig.root.visible=shot!=='ferry';
      this.passengers.forEach((passenger,n)=>this.pose(passenger,-.9,1.04,n*1.4+.55,1.54,false,0,dt,0,n===0));
    }
    this.ferry.position.set(turn?0:3.58,(turn?-.41:-.79)+.027*Math.sin(t*1.8),turn?7.2:8);
    this.ferry.rotation.z=.023*Math.sin(t*.91)+(turn?.07:0);
    this.windows.visible=!turn||shot==='finish'||(shot==='ferry'&&k<.29&&!reduced);
    this.waves.position.set(.125*Math.sin(t),.01*Math.sin(2.56*t),.078*Math.sin(t*1.8));
    this.rain.position.set(0,-(t*3.95)%5,0);
    this.lamp.visible=!(pier&&this.options.route==='beacon'&&(shot!=='return'||k>.58));
    const aspect=sceneFrame.aspect;
    cam.aspect=aspect;
    cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[9]=innerHeight<470?-.204:-.167;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    const pan=reduced?0:ease(0,1,k);
    const close=(actor:Actor,side:number)=>{
      const height=Math.max(1.07,(actor.top-actor.eye)*3.8);
      const d=Math.max(height/.60,1.67/aspect)-.08*pan;
      const x=actor.body.pos.x,y=actor.eye+actor.body.pos.y;
      cam.position.set(x-side*.81,y+.017,-d);
      cam.lookAt(x-side*.192,y-.046,0);
    };
    if(shot==='pilot'||shot==='answer'||shot==='call')close(i,-1);
    else if(shot==='captain'||shot==='reaction'||shot==='watch'||(shot==='raceDay'&&!this.rivet))close(c,1);
    else if(shot==='raceDay'&&this.rivet) {
      cam.position.set(-.21,1.4,-Math.max(1.75,1.48/aspect));
      cam.lookAt(0,this.rivet.eye-.062,.48);
    } else if(shot==='ferry'){
      cam.position.set(-1.3+.4*pan,1.37,6.95-Math.max(7.1,10.6/aspect));
      cam.lookAt(0,.5,7.2);
    }else if(board) {
      const tight=shot==='wipe'||shot==='photo';
      const x=tight?-.12:0;
      const distance=tight?Math.max(.90,1.02/aspect):Math.max(1.32,1.63/aspect);
      cam.position.set(x+.067*pan,1.237,.196-distance);
      cam.lookAt(x,tight?1.105:1.184,.2);
    }else {
      const wide=shot==='dock'||shot==='finish'||shot==='return';
      const tall=c.top>2.07;
      const d=Math.max((wide?4.85:3.61)+(tall?.88:0),(turn?6.05:wide?4.58:3.76)/aspect);
      const x=shot==='return'?-.98+.83*pan:shot==='banks'?.73-.29*pan:-.08+.15*pan;
      const y=(i.eye+c.eye)*.5;
      cam.position.set(x,y+.071,-d+.24*pan);
      const enter=arrival*(this.guest?.49:.24);
      cam.lookAt(enter,wide?y-.24:y-.117,0);
    }
    this.g.gr.renderGameplayScene(this.scene,cam);
  }
  dispose(){
    this.undress?.();
    for(const actor of [this.captain,this.iona,this.rivet,this.guest,...this.passengers])actor?.rig.dispose();
    release(this.scene);
    for(const g of this.geometries)g.dispose();
    for(const m of this.materials)m.dispose();
    for(const tex of this.textures)tex.dispose();
    this.scene.clear();
  }
}
