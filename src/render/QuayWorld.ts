import * as T from 'three/webgpu';
import { cameraPosition, dot, length, max, mix, normalize, positionGeometry, positionWorld,
  smoothstep, texture, uniform, uv, vec2, vec3 } from 'three/tsl';
import { clamp, damp, TAU } from '../core/math';
import { gates, lights, type QuayPhase } from '../sim/QuayRun';
import { GeoAcc, release, UNIT } from '../world/Geo';
import { NOISE_TEX } from './Look';
import { ferry, islands, launch, pennant, waterfront } from './QuayWorldArt';

export type QuayVisualState={
  phase:QuayPhase;
  dusk?:boolean;
  gate:number;
  target?:{x:number;z:number;r:number};
  speed:number;
  rivalSpeed:number;
  beam:number;
  lit:number;
};
const amber=0xffc135, mint=0x58ffce, white=0xfff4c1, ink=0x132f44;
const brass=0xdb8531, cream=0xffe7bd, red=0xd7412e;
const sunset=new T.Vector3(-.275,.178,-1).normalize();

/** A self-contained harbour on the game's existing renderer. World positions
 * are the simulation's. Only the child decks receive the heave and roll. */
export class QuayWorld{
  readonly scene=new T.Scene();
  readonly player=new T.Group();
  readonly rival=new T.Group();
  readonly rescue=new T.Group();
  readonly ferry=new T.Group();
  readonly playerDeck=new T.Group();
  readonly rivalDeck=new T.Group();
  readonly rescueDeck=new T.Group();
  readonly ferryDeck=new T.Group();
  private readonly paint=new T.MeshLambertNodeMaterial({vertexColors:true});
  private readonly lantern=new T.MeshBasicNodeMaterial({vertexColors:true,toneMapped:false});
  private readonly clock=uniform(0);
  private readonly dusk=uniform(0);
  private readonly sun=new T.DirectionalLight(0xffcb8e,3.4);
  private readonly fill=new T.DirectionalLight(0xffeee4,1.18);
  private readonly fog=new T.Fog(0xffaf8a,53,346);
  private readonly route=new T.Group();
  private readonly signal=new T.Group();
  private readonly beam=new T.Group();
  private readonly ring=new T.Group();
  private readonly aim=new T.MeshBasicNodeMaterial({color:amber,toneMapped:false,fog:false});
  private readonly marked=gates.map(()=>new T.Group());
  private readonly posts:{post:T.Group;halo:T.Mesh;lamp:T.MeshBasicNodeMaterial}[]=[];
  private readonly wakes:T.Mesh[]=[];
  private readonly gulls:{root:T.Group;wings:T.Group[]}[]=[];
  private readonly ferryPanes:T.Mesh;
  private readonly beacon=new T.MeshBasicNodeMaterial({color:0xffdc67,toneMapped:false});

  constructor(private readonly midnight=false){
    this.sun.position.copy(sunset);this.sun.position.y=.54;
    this.fill.position.set(.5,.76,1);
    this.scene.add(this.sun,this.fill,midnight?new T.HemisphereLight(0xbedbff,0x8976ad,1.47):new T.HemisphereLight(0xfff2ff,0xb4868e,1.65));
    this.scene.background=new T.Color(0xffc294);
    this.scene.fog=this.fog;
    this.skyAndWater();
    this.batch(this.scene,islands);
    this.batch(this.scene,waterfront);
    this.scene.add(this.player,this.rival,this.ferry,this.rescue,this.route,this.signal,this.beam,this.ring);
    this.player.add(this.playerDeck);this.rival.add(this.rivalDeck);
    this.ferry.add(this.ferryDeck);this.rescue.add(this.rescueDeck);
    this.batch(this.playerDeck,(g,l)=>launch(g,l,'player'));
    this.batch(this.rivalDeck,(g,l)=>launch(g,l,'rival'));
    this.batch(this.rescueDeck,(g,l)=>launch(g,l,'rescue'));
    this.ferryPanes=this.batch(this.ferryDeck,ferry)!;
    this.rescue.visible=false;
    for(const root of [this.player,this.rival,this.rescue,this.ferry]){
      this.wash(root);
      const shadow=new T.Mesh(new T.CircleGeometry(1,24),new T.MeshBasicNodeMaterial({
        color:0x11334a,transparent:true,opacity:.55,depthWrite:false}));
      shadow.rotation.x=-Math.PI/2;
      shadow.scale.set(root===this.ferry?2.7:1.48,root===this.ferry?6.4:3.1,1);
      shadow.position.y=.014;root.add(shadow);
    }
    this.course();
    this.lamp();
    if(!midnight)this.flock();
  }

  private batch(parent:T.Object3D,build:(g:GeoAcc,light:GeoAcc)=>void){
    const g=new GeoAcc(),l=new GeoAcc();
    build(g,l);
    if(g.vertexCount)parent.add(new T.Mesh(g.build(),this.paint));
    if(!l.vertexCount)return;
    const lamps=new T.Mesh(l.build(),this.lantern);
    parent.add(lamps);
    return lamps;
  }

  /** Two sky layers and the sun reflected across the chop. Sample the game's
   * tiled noise in world coordinates so the sea stays put as the camera turns. */
  private skyAndWater(){
    const sky=new T.MeshBasicNodeMaterial({side:T.BackSide,fog:false,depthWrite:false,toneMapped:false});
    const dir=normalize(positionGeometry),v=dir.y,t=this.clock;
    const sun=this.midnight?normalize(vec3(-.095,.184,-1)):vec3(sunset.x,sunset.y,sunset.z);
    const towards=max(dot(dir,sun),0);
    const horizon=mix(vec3(.97,.46,.375),vec3(1,.62,.263),towards.pow(6));
    const bands=mix(horizon,vec3(.4,.323,.623),smoothstep(.061,.456,v));
    const air=mix(bands,vec3(.068,.153,.438),smoothstep(.395,.91,v));
    const q=dir.xz.div(max(v,0).add(.157)).mul(.066).add(vec2(t.mul(.0006),0));
    const cloud=texture(NOISE_TEX,q).b.mul(.75).add(texture(NOISE_TEX,q.mul(4.1)).b.mul(.25));
    const patch=smoothstep(.519,.556,cloud).mul(smoothstep(.035,.216,v)).mul(.63);
    const light=mix(vec3(.651,.287,.32),vec3(1,.685,.458),smoothstep(.571,.72,cloud));
    const haze=towards.pow(22).mul(.46).add(towards.pow(122).mul(.42));
    const disc=smoothstep(.99836,.99866,towards);
    const day=mix(mix(air,light,patch).add(vec3(.74,.34,.056).mul(haze)),vec3(1,.952,.665),disc);
    // The sun has dropped by the time the ferry loses power. Keep the
    // lamps and moon bright enough for the two routes to read in silhouette.
    const fading=mix(vec3(.68,.238,.294),vec3(.039,.048,.17),smoothstep(.014,.263,v));
    const moon=mix(fading.add(vec3(.14,.13,.21).mul(haze)).add(vec3(.09,.062,.132).mul(patch)),
      vec3(.92,.945,1),disc);
    if(this.midnight){
      // Wind across the inlet tears narrow windows in the cloud cover.
      const high=smoothstep(.023,.467,v);
      const night=mix(vec3(.137,.185,.314),vec3(.009,.014,.066),high);
      const polar=texture(NOISE_TEX,dir.xz.mul(.45).add(vec2(0,t.mul(.007)))).g;
      const veil=smoothstep(.38,.64,polar).mul(smoothstep(.05,.26,v)).mul(smoothstep(.25,.615,v).oneMinus());
      const stars=smoothstep(.859,.939,texture(NOISE_TEX,q.mul(32)).r).mul(high);
      const halo=towards.pow(64).mul(.39).add(towards.pow(347).mul(.67));
      const blue=night.add(vec3(.083,.102,.149).mul(patch)).add(vec3(.003,.255,.201).mul(veil)).add(vec3(.26,.49,.57).mul(halo));
      sky.colorNode=mix(blue.add(vec3(.97,1,.99).mul(stars)),vec3(1,.925,.739),disc);
    }else sky.colorNode=mix(day,moon,this.dusk);
    sky.positionNode=positionGeometry.add(cameraPosition);
    const vault=new T.Mesh(new T.SphereGeometry(496,36,18),sky);
    vault.frustumCulled=false;vault.renderOrder=8;this.scene.add(vault);

    const sea=new T.MeshBasicNodeMaterial({toneMapped:false,fog:false});
    const p=positionWorld.xz,ray=positionWorld.sub(cameraPosition),view=normalize(ray);
    const waves=texture(NOISE_TEX,p.mul(vec2(.009,.034)).sub(vec2(t.mul(.003),t.mul(.014))));
    const chop=texture(NOISE_TEX,p.mul(vec2(.028,.132)).add(vec2(t.mul(.007),t.mul(.05))));
    const swell=waves.b.mul(.7).add(chop.g.mul(.3));
    const surface=mix(vec3(.007,.087,.164),vec3(.058,.322,.362),swell);
    const broad=smoothstep(.33,.76,waves.r).mul(.102);
    const height=view.y.negate().add(swell.sub(.5).mul(.315));
    const horizonRay=normalize(view.xz);
    const angle=max(dot(horizonRay,normalize(sun.xz)),0);
    const skyTint=mix(vec3(.218,.223,.401),vec3(.957,.48,.217),angle.pow(6));
    const bank=mix(surface,skyTint,smoothstep(.01,.371,height).oneMinus().mul(.66));
    const strand=smoothstep(.566,.749,swell).mul(.148).add(broad);
    const glitter=angle.pow(114).mul(smoothstep(.498,.752,chop.r.mul(.6).add(waves.b.mul(.4))))
      .mul(smoothstep(.324,.84,height).oneMinus());
    const fleck=smoothstep(.769,.836,chop.b).mul(smoothstep(.467,.622,waves.g));
    const openWater=bank.add(vec3(.044,.39,.436).mul(strand))
      .add(vec3(1.7,.919,.309).mul(glitter)).add(vec3(.68,.74,.613).mul(fleck));
    // The harbour recedes into reflected pine and slate. The dock and the
    // harbour lights have narrow, broken reflections at their actual berths.
    const wiggle=chop.g.sub(.5).mul(.7).add(waves.b.sub(.5).mul(1.6));
    const bankX=p.x.add(wiggle);
    const stain=max(smoothstep(15,47,bankX),smoothstep(32,68,bankX.negate()));
    const z=p.y.add(56).add(wiggle);
    const wharf=smoothstep(24,34,bankX).mul(smoothstep(3.44,5.25,z.abs()).oneMinus());
    const shade=max(stain.mul(.57),wharf.mul(.76));
    const reflection=smoothstep(.05,.64,z.abs().sub(3.33).abs()).oneMinus()
      .mul(smoothstep(19,31,bankX)).mul(smoothstep(31.4,33,bankX).oneMinus()).mul(chop.r);
    const colour=mix(openWater,vec3(.012,.075,.122),shade).add(vec3(.91,.48,.117).mul(reflection));
    const inlet=mix(colour,horizon,smoothstep(98,316,length(ray)));
    const midnight=inlet.mul(vec3(.32,.39,.69)).add(vec3(.062,.21,.52).mul(glitter))
      .add(vec3(.72,.34,.084).mul(reflection));
    if(this.midnight){
      const seaFog=smoothstep(30,123,length(ray));
      const tide=midnight.mul(vec3(.33,.45,.61)).add(vec3(.22,.38,.37).mul(glitter))
        .add(vec3(.63,.41,.129).mul(reflection));
      sea.colorNode=mix(tide,vec3(.137,.185,.314),seaFog);
    }else sea.colorNode=mix(inlet,midnight,this.dusk);
    const water=new T.Mesh(new T.PlaneGeometry(1000,1000),sea);
    water.rotation.x=-Math.PI/2;this.scene.add(water);
  }

  /** Broad bubbly wake in the screw wash, fine filaments following both bow
   * waves. Its length is eased separately so it drains as the launch stops. */
  private wash(root:T.Group){
    const m=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,toneMapped:false});
    const t=this.clock,u=uv().x.sub(.5).abs().mul(2),v=uv().y.oneMinus();
    const n=texture(NOISE_TEX,uv().mul(vec2(.49,.63)).add(vec2(0,t.mul(.389))));
    const edge=v.mul(.664).add(.272).add(n.g.sub(.5).mul(.077));
    const spray=smoothstep(.015,.104,u.sub(edge).abs()).oneMinus();
    const wash=smoothstep(.026,.393,u).oneMinus().mul(smoothstep(.1,.25,v));
    const taper=smoothstep(0,.17,v).mul(smoothstep(.355,.978,v).oneMinus());
    m.colorNode=mix(vec3(.188,.695,.694),vec3(.95,1,.95),n.b);
    m.opacityNode=max(spray,wash).mul(taper).mul(smoothstep(.074,.587,n.r));
    const wake=new T.Mesh(new T.PlaneGeometry(1,1),m);
    wake.rotation.x=-Math.PI/2;wake.scale.set(8,1,1);wake.visible=false;
    root.add(wake);this.wakes.push(wake);
  }

  private course(){
    gates.forEach(({x,z},i)=>{
      const pair=new T.Group(),active=this.marked[i];
      pair.position.set(x,0,z);pair.add(active);
      this.route.add(pair);
      this.batch(pair,(g,l)=>{
        for(const s of [-1,1]){
          const end=9*s,c=i%2?0xc23f27:0x12649c;
          g.prim(UNIT.cyl,end,.225,0,1.84,.606,1.84,ink);
          g.prim(UNIT.cyl,end,.64,0,1.8,.268,1.8,cream);
          g.prim(UNIT.cyl,end,1.022,0,1.407,.551,1.407,c);
          g.prim(UNIT.cone,end,1.509,0,1.39,.501,1.39,cream);
          g.prim(UNIT.cyl,end,3.05,0,.151,3.43,.151,ink);
          g.prim(UNIT.cyl,end,4.574,0,.319,.19,.319,brass);
          pennant(g,end,4.016,0,2.14*s,1.06,c);
          for(let j=0;j<=i;j++)l.box(end+s*.225,2.63+.256*j,0,.59,.129,.24,white);
        }
      });
      this.batch(active,(_,l)=>{
        for(const s of [-1,1]){
          const end=9*s;
          l.prim(UNIT.cyl,end,1.008,0,1.453,.392,1.453,amber);
          l.prim(UNIT.ico1,end,4.968,0,.667,.734,.667,white);
          for(let i=0;i<2;i++)for(const j of [-1,1])
            l.box(end-s*(.861+i*.813),2.815+.31*j,0,.997,.238,.253,amber,0,0,s*j*.708);
        }
        for(let j=0;j<18;j++)l.box(j-8.5,.118,0,.56,.089,.153,white);
      });
    });
    lights.forEach(({x,z})=>{
      const post=new T.Group();
      this.signal.add(post);post.position.set(x,0,z);
      this.batch(post,g=>{
        g.prim(UNIT.cyl,0,.256,0,1.25,.773,1.25,red);
        g.prim(UNIT.cyl,0,.795,0,1.017,.316,1.017,white);
        g.prim(UNIT.cyl,0,2.126,0,.186,2.68,.186,ink);
        g.prim(UNIT.cyl,0,3.51,0,1.13,.19,1.13,ink);
        g.prim(UNIT.cone,0,4.942,0,1.656,.75,1.656,red);
      });
      const m=new T.MeshBasicNodeMaterial({color:amber,toneMapped:false,fog:false});
      const lamp=new T.Mesh(new T.CylinderGeometry(.473,.473,1,8),m);
      lamp.position.y=4.1;post.add(lamp);
      const halo=new T.Mesh(new T.TorusGeometry(1.48,.115,5,28),m);
      halo.rotation.y=Math.atan2(57-x,-56-z);halo.position.y=4.1;post.add(halo);
      this.posts.push({post,halo,lamp:m});
    });
    const arc=new GeoAcc();
    for(let i=0;i<48;i++){
      const a=i*TAU/48,x=Math.sin(a),z=Math.cos(a);
      if(i%4!==3)arc.box(x,.093,z,.142,.121,.051,white,0,a);
      if(i%6===0)arc.box(x,.291,z,.049,.463,.05,white,0,a);
    }
    this.ring.add(new T.Mesh(arc.build(),this.aim));
  }

  private lamp(){
    const housing=new T.Mesh(new T.CylinderGeometry(.426,.426,1.071,14),this.beacon);
    housing.position.set(57,9.829,-56);this.scene.add(housing);
    this.beam.position.set(57,9.85,-56);
    const lens=new T.Mesh(new T.CylinderGeometry(.38,.48,.391,12),this.aim);
    lens.rotation.x=-Math.PI/2;lens.position.z=-.445;this.beam.add(lens);
    const m=new T.MeshBasicNodeMaterial({color:0xffeb95,transparent:true,depthWrite:false,
      blending:T.AdditiveBlending,fog:false,side:T.DoubleSide});
    m.opacityNode=smoothstep(.01,1,uv().y).mul(.164).add(.036);
    const cone=new T.CylinderGeometry(.297,6.66,90,26,1,true);
    cone.translate(0,-45,0);cone.rotateX(Math.PI/2);
    const light=new T.Mesh(cone,m);
    light.rotation.x=-.08;this.beam.add(light);
    const core=new T.Mesh(new T.CylinderGeometry(.161,1.028,78,10,1,true),m);
    core.rotation.x=Math.PI/2-.08;core.position.set(0,-3.116,-38.875);this.beam.add(core);
  }

  private flock(){
    for(let i=0;i<6;i++){
      const root=new T.Group(),wings=[new T.Group(),new T.Group()];
      this.gulls.push({root,wings});this.scene.add(root);root.add(...wings);
      this.batch(root,g=>{
        g.prim(UNIT.ico,0,0,0,.225,.211,.671,cream);
        g.prim(UNIT.ico,0,.06,-.274,.183,.189,.239,white);
        g.prim(UNIT.ico,0,.036,-.417,.089,.083,.171,amber);
      });
      wings.forEach((wing,j)=>{
        const d=j===0?-1:1;
        this.batch(wing,g=>{
          g.prim(UNIT.ico,d*.238,.085,0,.704,.141,.365,cream,0,0,d*.282);
          g.prim(UNIT.ico,d*.661,.105,.069,.656,.097,.243,ink,0,-d*.172,-d*.283);
        });
      });
    }
  }

  update(dt:number,time:number,s:QuayVisualState){
    this.clock.value=time;
    if(this.dusk.value!==Number(!!s.dusk)){
      this.dusk.value=Number(!!s.dusk);
      this.sun.color.set(s.dusk?0x9ebcff:0xffcb8e);
      this.sun.intensity=s.dusk?2.65:3.4;
      this.fill.color.set(s.dusk?0xffb482:0xffeee4);
      this.fog.color.set(s.dusk?0x79648e:0xffaf8a);
      if(this.midnight){
        this.sun.color.set(0x92cfff);this.sun.intensity=2.3;
        this.fill.color.set(0xffca9a);this.fill.intensity=1.4;
        this.fog.color.set(0x657dab);this.fog.near=14;this.fog.far=119;
      }
    }
    this.route.visible=s.phase==='race';
    for(let i=0;i<this.marked.length;i++){
      const group=this.marked[i];
      group.visible=s.gate===i;
      const pair=group.parent!,passed=s.gate>i;
      pair.position.y=passed?damp(pair.position.y,-5.8,4,dt):.087*Math.sin(time*1.85+i);
      pair.visible=!passed||(dt>0&&pair.position.y>-5.4);
    }
    const focus=s.target,walk=s.phase==='walk';
    this.ring.visible=!!focus&&focus.r>0&&!this.route.visible;
    if(focus&&this.ring.visible){
      this.ring.position.set(focus.x,walk?8:0,focus.z);
      this.ring.scale.set(focus.r,1,focus.r);
      this.ring.rotation.y=time*.26;
      const inside=Math.hypot(focus.x-this.player.position.x,focus.z-this.player.position.z)<=focus.r;
      this.aim.color.set(inside?mint:amber);
    }
    this.signal.visible=walk||s.phase==='light'||s.lit>0;
    this.beam.visible=s.phase==='light'||s.lit>0;
    this.beam.rotation.y=s.beam;
    this.beacon.color.set(this.beam.visible?0xfff8bd:0xa57846);
    this.posts.forEach(({post,halo,lamp},i)=>{
      post.position.y=.08*Math.sin(time*2-i);
      post.rotation.z=.043*Math.cos(time*1.5+i);
      halo.visible=i<=s.lit;
      lamp.color.set(i<s.lit?mint:i===s.lit?amber:0xa27555);
    });
    this.ferryPanes.visible=!s.dusk;
    const decks=[this.playerDeck,this.rivalDeck,this.rescueDeck,this.ferryDeck];
    const speeds=[s.speed,s.rivalSpeed,this.rescue.visible?7:0,0];
    for(let i=0;i<decks.length;i++){
      const deck=decks[i],v=clamp(speeds[i]/8,0,1),t=time*1.79+i*2.2;
      deck.position.y=.054*Math.sin(t)+.019*Math.sin(3*t);
      deck.rotation.x=.019*Math.sin(t*.926)+v*.042;
      deck.rotation.z=.029*Math.sin(t*1.37);
      const wake=this.wakes[i];
      wake.scale.y=damp(wake.scale.y,v*15,4,dt);
      wake.position.set(0,.035,wake.scale.y/2-1.542);
      wake.visible=wake.scale.y>1.1;
    }
    this.gulls.forEach(({root,wings},i)=>{
      const a=time*.103+i*.46;
      root.position.set(Math.sin(a)*41-4,9+i*.767+Math.cos(a*2),Math.cos(a)*42-16-i);
      root.rotation.y=a-Math.PI/2;
      root.rotation.z=.16*Math.cos(a*1.25);
      const flap=Math.sin(time*6+i)*(.303+.3*Math.sin(time*.85+i));
      wings[0].rotation.z=-flap;wings[1].rotation.z=flap;
    });
  }

  /** Called after the session detaches its own actor rigs. */
  dispose(){
    release(this.scene);
    const materials=new Set<T.Material>();
    this.scene.traverse(o=>{
      if(o instanceof T.Mesh){o.geometry.dispose();materials.add(o.material)}
    });
    materials.forEach(m=>m.dispose());
    this.scene.clear();
  }
}
