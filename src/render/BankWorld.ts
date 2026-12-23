import * as T from 'three/webgpu';
import { cameraPosition, length, positionGeometry, smoothstep, texture, uniform, uv, vec2, vec3 } from 'three/tsl';
import { mulberry32, smoothstep as ease } from '../core/math';
import { approach, BankRun, bluff, keepers, lens, locks } from '../sim/BankRun';
import { bearing } from '../sim/QuayRun';
import { GeoAcc } from '../world/Geo';
import { NOISE_TEX } from './Look';
import { QuayWorld } from './QuayWorld';
import { bankScenery, lockDoor } from './BankWorldArt';

const gold=0xffbe4e,mint=0x46ffcd,stop=0xf6514b,dim=0x85463b;
const half=Math.PI/2;
type Signal={glass:T.MeshBasicNodeMaterial,light:T.SpriteNodeMaterial,glow:T.Sprite};

/** Night tide. The moving doors have the same easing and the same centres
 * as the two inlet barriers in BankRun. Fog banks drift below the tower. */
export class BankWorld extends QuayWorld{
  private readonly doors:T.Group[][]=[];
  private readonly halos:Signal[]=[];
  private readonly lanterns:Signal[]=[];
  private readonly rays=new T.Group();
  private readonly spray=uniform(0);
  private readonly veil=uniform(0);
  private readonly washLight:T.Texture;
  private readonly extra:T.SpriteNodeMaterial[]=[];
  private readonly painted=new T.MeshLambertNodeMaterial({vertexColors:true});
  private readonly bulbs=new T.MeshBasicNodeMaterial({vertexColors:true,toneMapped:false});
  private readonly drizzle:T.Mesh;
  private readonly shine:T.MeshBasicNodeMaterial;
  private readonly curtain:T.Mesh;
  private readonly glow:T.Group;
  private readonly lensSignal:Signal;
  constructor(){
    super(true);
    this.rival.visible=this.ferry.visible=false;
    this.washLight=this.soft();
    const g=new GeoAcc(),l=new GeoAcc();
    bankScenery(g,l);
    this.scene.add(new T.Mesh(g.build(),this.painted),new T.Mesh(l.build(),this.bulbs));
    for(const lock of locks){
      this.doors.push([-1,1].map(side=>{
        const a=new GeoAcc(),lit=new GeoAcc(),leaf=new T.Group();
        lockDoor(a,lit,side);
        leaf.add(new T.Mesh(a.build(),this.painted),new T.Mesh(lit.build(),this.bulbs));
        leaf.position.set(lock.x+side*7.15,0,lock.z);
        this.scene.add(leaf);return leaf;
      }));
      this.halos.push(this.signalLamp(lock.x,8.9,lock.z,1.34));
    }
    for(const k of keepers){
      const p=bluff(k.walk,k.lane);
      this.lanterns.push(this.signalLamp(p.x,p.y+1.7,p.z,.5));
    }
    this.lensSignal=this.signalLamp(lens.x,lens.y,lens.z,.82);
    this.rays.rotation.order='YXZ';
    this.rays.position.set(lens.x,lens.y,lens.z);this.scene.add(this.rays);
    this.shine=new T.MeshBasicNodeMaterial({transparent:true,blending:T.AdditiveBlending,color:0xffe48e,
      depthWrite:false,fog:false,side:T.DoubleSide});
    this.shine.opacityNode=smoothstep(.01,1,uv().y).mul(.132).add(.034);
    for(const width of [1.12,6.4]){
      const geo=new T.CylinderGeometry(.28,width,1,22,1,true);
      geo.translate(0,-.5,0);geo.rotateX(half);
      this.rays.add(new T.Mesh(geo,this.shine));
    }
    this.glow=new T.Group();this.playerDeck.add(this.glow);
    const warm=this.halo(0xffb653,.5);
    for(const side of [-1,1]){
      const s=new T.Sprite(warm);s.position.set(side,1.16,-1.29);s.scale.setScalar(1.74);this.glow.add(s);
    }
    const street=this.halo(0xffad58,.68);
    for(const x of [31.33,39.64])for(const z of [-59.33,-52.67]){
      const halo=new T.Sprite(street);halo.position.set(x,2.13,z);halo.scale.setScalar(3.22);this.scene.add(halo);
    }
    const rng=mulberry32(316);
    const mist=new GeoAcc();
    for(let i=0;i<13;i++){
      mist.box(-15+rng()*23,1.85+rng()*.93,78-i*12,87,5+rng()*3,.012,0x98adcd,0,(rng()-.5)*.51);
    }
    const gauze=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,color:0xc8dfff});
    const p=positionGeometry,f=texture(NOISE_TEX,p.xz.mul(vec2(.017,.044)).add(vec2(this.veil.mul(.013),p.y.mul(.059))));
    gauze.forceSinglePass=true;
    gauze.opacityNode=smoothstep(.14,.88,f.b).mul(smoothstep(.1,1.4,p.y)).mul(smoothstep(2,4.39,p.y).oneMinus())
      .mul(smoothstep(5,15,length(p.sub(cameraPosition)))).mul(.225);
    this.curtain=new T.Mesh(mist.build(),gauze);this.scene.add(this.curtain);
    const rain=new GeoAcc();
    for(let i=0;i<690;i++){
      rain.box(Math.round(32*rng()),Math.round(rng()*18),32*rng()-16,.009,.13+rng()*.19,.009,0xffffff,0,0,.18);
    }
    const drops=new T.MeshBasicNodeMaterial({transparent:true,opacity:.24,color:0xc4efff,depthWrite:false,fog:false});
    // Wrap each drop about its centre, keeping both ends on the same side of the seam.
    const mid=p.xy.add(.5).floor();
    const drift=p.z.mul(vec2(.573,.39)).add(vec2(2.7,-14.5).mul(this.spray));
    drops.positionNode=vec3(mid.add(drift).mod(vec2(32,18)).sub(vec2(16,9)).add(p.xy.sub(mid)),p.z);
    this.drizzle=new T.Mesh(rain.build(),drops);this.drizzle.frustumCulled=false;this.scene.add(this.drizzle);
  }
  private soft(){
    const c=document.createElement('canvas');c.width=c.height=64;
    const d=c.getContext('2d')!,g=d.createRadialGradient(32,32,0,32,32,32);
    for(const [x,a] of [[0,1],[.13,.69],[.35,.28],[.6,.089],[1,0]])g.addColorStop(x,`rgba(255,255,255,${a})`);
    d.fillStyle=g;d.fillRect(0,0,64,64);
    return new T.CanvasTexture(c);
  }
  private halo(color:number,opacity:number){
    const light=new T.SpriteNodeMaterial({map:this.washLight,color,transparent:true,opacity,depthWrite:false,
      fog:false,blending:T.AdditiveBlending});
    this.extra.push(light);return light;
  }
  private signalLamp(x:number,y:number,z:number,r:number):Signal{
    const glass=new T.MeshBasicNodeMaterial({toneMapped:false,fog:false,color:gold});
    const orb=new T.Mesh(new T.SphereGeometry(r,15,9),glass);
    orb.position.set(x,y,z);
    const light=this.halo(gold,.75);
    const glow=new T.Sprite(light);glow.position.copy(orb.position);
    glow.scale.setScalar(r*9.11);this.scene.add(orb,glow);
    return {glass,light,glow};
  }
  private tint(signal:Signal,color:number,power:number){
    signal.glass.color.set(color);signal.light.color.set(color);
    signal.light.opacity=power;
  }
  light(run:BankRun,c:T.PerspectiveCamera,dt:number,time:number,active:boolean){
    const boat=run.boat,closed=run.opened<2;
    const mooring=run.phase==='moor',inlet=run.phase==='inlet',signal=run.phase==='signal';
    const ring=active&&(mooring||inlet&&closed)&&run.pilot;
    const target=mooring?{x:25,z:-56}:{...approach(Math.min(1,run.opened))};
    this.update(dt,time,{
      phase:'choice',gate:0,dusk:true,speed:active?Math.abs(run.speed):0,rivalSpeed:0,
      beam:0,lit:0,target:ring?{...target,r:4.1}:undefined,
    });
    this.spray.value=this.veil.value=time;
    this.drizzle.visible=time>0;
    this.drizzle.position.copy(c.position);
    this.curtain.visible=active&&(inlet||signal&&boat.z> -45);
    const fog=this.scene.fog as T.Fog;
    fog.far=signal?135:inlet?102+13*Math.cos(time*.67):119;
    for(let i=0;i<this.doors.length;i++){
      const value=active?run.opening[i]:1;
      const swing=ease(0,1,value)*half;
      this.doors[i][0].rotation.y=swing;
      this.doors[i][1].rotation.y=-swing;
      const current=i===run.opened;
      const color=!active||i<run.opened?mint:!current?dim:signal?(run.green?mint:stop):gold;
      this.tint(this.halos[i],color,current?.83+.12*Math.sin(time*4):.32);
    }
    this.lanterns.forEach((s,i)=>{
      const warm=run.pilot||i<run.lamps;
      this.tint(s,warm?gold:i===run.lamps?0x75d8ff:dim,warm?.87:i===run.lamps?.55+.26*Math.sin(5*time):.07);
    });
    const remote=run.pilot||run.signalling?locks[Math.min(run.opened,1)]:boat;
    const theta=signal?run.beam:bearing(lens,remote);
    this.rays.visible=active&&(run.pilot||signal);
    this.rays.rotation.y=theta;
    const reach=Math.hypot(remote.x-lens.x,remote.z-lens.z);
    const altitude=run.signalling?8.9:1;
    this.rays.rotation.x=-Math.atan2(lens.y-altitude,reach);
    this.rays.scale.z=Math.hypot(reach,lens.y-altitude)+2;
    const colour=signal&&run.signalling&&run.aligned?run.green?mint:stop:0xffda84;
    this.shine.color.set(colour);
    this.tint(this.lensSignal,colour,signal?.68:.99);
  }
  override dispose(){
    this.extra.forEach(m=>m.dispose());
    this.washLight.dispose();super.dispose();
  }
}
