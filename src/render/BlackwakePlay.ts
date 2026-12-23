import { CarriedGear } from '../warcamp/CarriedGear';
import { equippedFinds } from '../core/CampDiscoveries';
import { sceneFrame } from '../core/Resolution';
import * as T from 'three/webgpu';
import type { GameRenderer } from './Renderer';
import { dot, mix, normalize, positionGeometry, smoothstep as ease, texture, uniform, vec2, vec3 } from 'three/tsl';
import { WEAPONS, type ClassId } from '../config';
import type { Look } from '../core/Career';
import { clamp, damp, mulberry32, smoothstep } from '../core/math';
import type { BlackwakeRun, WakeActor, WakeFixture } from '../sim/Blackwake';
import { Soldier } from '../sim/Soldier';
import { GeoAcc, release } from '../world/Geo';
import { CharacterRig } from './creatures/CharacterRig';
import { NOISE_TEX } from './Look';
import { launch } from './QuayWorldArt';
import { enemy } from './BlackwakeCast';
import { fixture, paving, ramparts } from './BlackwakeStone';
import { DungeonEffects } from './DungeonEffects';
import { ViewModel } from './ViewModel';
import { BlackwakeSignals } from './BlackwakeSignals';
import { interior, terrain } from './BlackwakeDepths';
import { device, movement, nameplate } from './BlackwakeProps';
import { wakeLens, WakeHands, type BlackwakeView } from './BlackwakeView';
export type { BlackwakeView };

function remove(root:T.Object3D){
  root.removeFromParent();release(root);
  root.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()});
  root.clear();
}
function glow(){
  const c=document.createElement('canvas');c.width=c.height=96;
  const p=c.getContext('2d')!,g=p.createRadialGradient(48,48,0,48,48,48);
  for(const [t,a] of [[0,1],[.12,.68],[.33,.22],[.62,.06],[1,0]])g.addColorStop(t,'rgba(255,255,255,'+a+')');
  p.fillStyle=g;p.fillRect(0,0,96,96);
  return new T.CanvasTexture(c);
}

export class BlackwakePlay {
  private readonly scene=new T.Scene();
  readonly camera=new T.PerspectiveCamera(42,1,.1,148);
  private readonly staticGroup=new T.Group();
  private readonly paint=new T.MeshLambertNodeMaterial({vertexColors:true});
  private readonly lamps=new T.MeshBasicNodeMaterial({vertexColors:true,toneMapped:false});
  private readonly floor=new T.MeshLambertNodeMaterial();
  private readonly water=new T.MeshBasicNodeMaterial();
  private readonly vault=new T.Mesh(new T.SphereGeometry(118,40,24),new T.MeshBasicNodeMaterial({
    fog:false,side:T.BackSide,depthWrite:false,toneMapped:false
  }));
  private readonly warmth=new T.SpriteNodeMaterial({map:glow(),color:0xff993d,transparent:true,opacity:.76,
    blending:T.AdditiveBlending,depthWrite:false,fog:false});
  private readonly rain=new T.MeshBasicNodeMaterial({transparent:true,opacity:.31,color:0xdaf5ff,depthWrite:false});
  private readonly rim=new T.PointLight(0x77deff,24,9,1.7);
  private readonly sun=new T.DirectionalLight(0xffd7b6,1.95);
  private readonly veil=new T.PointLight(0xff7d2a,40,16,1.62);
  private readonly boat=new T.Group();
  private readonly stream=uniform(0);
  private readonly hero:ReturnType<BlackwakePlay['actor']>;
  private readonly ally:ReturnType<BlackwakePlay['actor']>;
  private readonly allyMuzzle=new T.Vector3();
  private readonly signals=new BlackwakeSignals(this.scene);
  private readonly rivals=new Map<WakeActor,ReturnType<typeof enemy>>();
  private readonly props=new Map<WakeFixture,{art:T.Group,active:boolean}>();
  private readonly focus=new T.Vector3();
  private hands?:WakeHands;
  private arms?:{pc:NonNullable<BlackwakeView['pc']>,vm:ViewModel};
  private readonly equipment=new DungeonEffects(this.scene);
  private fov=78;
  private readonly projected=new T.Vector3();
  private readonly weather:T.Mesh;
  private zone?:BlackwakeRun['zone'];
  private readonly signs=new Map<string,T.MeshBasicNodeMaterial>();
  private readonly wheels:{wheel:T.Group,speed:number}[]=[];
  private readonly hoist=new T.Group();
  private time=0;

  constructor(cls:ClassId,private look:Look,private reduced:boolean){
    this.hero=this.actor(cls,look);
    this.ally=this.actor(cls==='medic'?'engineer':'medic',null);
    const night=0x18364d;
    this.scene.background=new T.Color(night);
    this.scene.fog=new T.Fog(night,33,54);
    const moon=new T.DirectionalLight(0x69d3ff,2.54);
    moon.position.set(-3,6,-9);this.sun.position.set(5,9,4);
    this.model(this.boat,(g,l)=>launch(g,l,'player'));
    this.model(this.hoist,(g,l)=>{
      for(const s of [-1,1]){
        g.box(0,1.62+s*1.56,0,4.19,.32,2.31,0x333142);
        for(const a of [-1,1]){
          g.box(s*1.93,1.62,a*.94,.17,3.31,.18,0xb97c43);
          l.box(s*1.96,1.64,a*.94,.19,.61,.19,0xffb64d);
        }
        g.box(s*1.93,9.3,0,.11,12.24,.11,0x323847);
      }
      for(let i=-5;i<=5;i++)g.box(i*.34,1.57,-.98,.083,3.01,.18,0xc07c35);
    });
    this.scene.add(this.hoist);
    this.scene.add(this.staticGroup,this.rim,this.boat,this.veil,moon,this.sun,new T.HemisphereLight(0xbddfff,0x8c5963,.93));

    // Cold surf, slanted rain outside. The same pooled particles drift up
    // as furnace sparks in the fort. No renderer-specific post processing.
    const p=positionGeometry,t=this.stream;
    // A torn cloud deck, light bleeding through its edges around the moon.
    const sky=normalize(p),plane=sky.xz.div(sky.y.max(.001).add(.091));
    const cloud=texture(NOISE_TEX,plane.mul(vec2(.066,.054)).add(t.mul(.003))).r.mul(.45)
      .add(texture(NOISE_TEX,plane.mul(.16).add(t.mul(.006))).g.mul(.28))
      .add(texture(NOISE_TEX,plane.mul(.39).sub(t.mul(.003))).b.mul(.19))
      .add(texture(NOISE_TEX,plane.mul(.94)).r.mul(.08));
    const lunar=dot(sky,normalize(vec3(.44,.3,-1))).max(0);
    const air=mix(vec3(.14,.23,.29),vec3(.006,.014,.033),ease(-.04,.76,sky.y))
      .add(vec3(.32,.41,.51).mul(lunar.pow(24))).add(lunar.pow(320).mul(.41));
    const cloudMass=ease(.31,.69,cloud).mul(ease(.011,.16,sky.y));
    const smoke=mix(air,vec3(.007,.016,.03),cloudMass);
    this.vault.material.colorNode=smoke.add(ease(.9961,.99648,lunar).mul(cloudMass.oneMinus()).mul(1.64));
    this.scene.add(this.vault);
    const m=texture(NOISE_TEX,p.xz.mul(vec2(.018,.077)).add(vec2(t.mul(.01),t.mul(.05))));
    const ripples=texture(NOISE_TEX,p.xz.mul(vec2(.12,.51)).add(vec2(t.mul(-.057),t.mul(.268))));
    const crest=m.g.mul(.51).add(ripples.g.mul(.36)).add(m.r.mul(.13));
    this.water.colorNode=vec3(.003,.012,.021).add(vec3(.102,.29,.35).mul(crest.pow(3))).add(crest.pow(14));
    const drops=new GeoAcc(),rand=mulberry32(1619);
    for(let i=0;i<680;i++)drops.box(Math.round(rand()*48),Math.round(rand()*14),rand()*36-18,.017,.18+rand()*.29,.016,0xffffff,0,0,.31);
    const mid=p.xy.add(.5).floor();
    this.rain.positionNode=vec3(mid.add(vec2(4.61,-14.72).mul(t)).mod(vec2(48,14)).add(p.xy.sub(mid)).sub(vec2(24,2)),p.z);
    this.weather=new T.Mesh(drops.build(),this.rain);this.weather.frustumCulled=false;
    this.scene.add(this.weather);
  }
  private actor(cls:ClassId,look:Look|null){
    const body=new Soldier(look?921:922,'Crew',0,cls);
    body.state='alive';
    const rig=new CharacterRig(body,look,'nwc');
    rig.root.traverse(o=>{if(o instanceof T.Mesh)o.material=this.paint});
    rig.root.scale.setScalar(1);
    this.scene.add(rig.root);
    const gear=look?new CarriedGear(rig):undefined;
    gear?.set(equippedFinds());
    return {body,rig,gear};
  }
  private cast(actor:ReturnType<BlackwakePlay['actor']>,a:WakeActor,dt:number,r:BlackwakeRun,v:BlackwakeView,roll=1){
    const {rig,body:b}=actor;
    const hero=a===r.hero;
    const portrait=hero&&!!v.menu;
    if(hero&&v.pc){
      const {m,using,ads}=v.pc,p=m.player;
      rig.root.position.copy(p.pos);
      rig.root.rotation.set(0,p.yaw,0);
      rig.update(p,{dt,t:m.time,move:clamp(p.speed/5,0,1),lie:0,prone:Number(p.prone),crouch:Number(p.crouch),
        kick:r.recoil,aim:ads,reviving:using,ground:(x,z)=>r.aboard?a.y:r.floorAt(x,z)});
      this.signals.actor(a,2.51);
      return;
    }
    if(portrait){
      // Portrait staging is render-only, independent of the saved berth or
      // most recent encounter. Face into the book and leave the fort visible.
      const c=this.camera;
      const x=c.position.x+.49*3.13*Math.tan(c.fov*Math.PI/360)*c.aspect;
      a={...a,x,z:c.position.z-3.13,hp:1,moving:false,attack:0,hit:0};
    }
    const floor=portrait?r.floorAt(a.x,a.z):a.y;
    if(Math.hypot(b.pos.x-a.x,b.pos.z-a.z)>2)b.pos.set(a.x,floor,a.z);
    if(hero){
      if(WEAPONS[r.primary]&&b.slot.def.id!==r.primary)b.slot.def=WEAPONS[r.primary];
      b.airborne=!portrait&&r.lift>0;b.crouch=!portrait&&r.crouch>.5;b.reloadT=portrait?0:r.reloadCd;
      b.pitch=v.menu?0:v.pitch;
    }else{
      b.pitch=r.allyPitch;
      b.reloadT=r.allyReload;
    }
    b.gait.begin(b);b.pos.set(a.x,floor+.065+(hero&&!portrait?r.lift:0),a.z);
    const swing=hero&&!portrait&&!this.reduced?Math.sin(Math.PI*clamp((.68-r.meleeCd)/.35,0,1)):0;
    b.yaw=portrait?Math.PI-.67:hero?v.yaw-.54*swing:a.yaw+Math.PI;
    b.gait.rollPhase=roll;
    b.gait.roll=smoothstep(0,.19,roll)*(1-smoothstep(.81,1,roll));b.gait.travelForward=1;
    b.gait.finish(b,dt);b.speed=b.gait.speed;
    if(a.hit>0)b.lastHurtT=this.time;
    if(a.attack>0)b.lastShotT=this.time;
    rig.root.position.copy(b.pos);
    rig.root.rotation.set(0,b.yaw,0);
    const down=a.hp<=0;
    rig.update(b,{dt,t:this.time,move:Number(a.moving),lie:0,prone:down?.97:0,crouch:hero&&!portrait?r.crouch:0,
      kick:hero&&!portrait?r.recoil:Math.min(a.attack*5,.8),aim:(hero?v.ads&&!portrait||a.attack>0:r.allyAim)?1:0,reviving:false,
      ground:(x,z)=>hero&&r.aboard&&!portrait?floor+.065:r.floorAt(x,z)+.065});
    this.signals.actor(a,down?1.17:2.51);
  }
  private model(group:T.Group,draw:(g:GeoAcc,l:GeoAcc)=>void){
    const g=new GeoAcc(),l=new GeoAcc();draw(g,l);
    if(g.vertexCount)group.add(new T.Mesh(g.build(),this.paint));
    if(l.vertexCount)group.add(new T.Mesh(l.build(),this.lamps));
  }
  private stage(run:BlackwakeRun){
    const zone=run.zone,fresh=zone!==this.zone,group=this.staticGroup;
    if(fresh){
      this.zone=zone;
      this.wheels.length=0;
      remove(group);this.scene.add(group);this.props.clear();
      const lamps:[number,number,number][]=[];
      const archive=['canal','works','vault','spire','sanctum'].includes(zone);
      this.model(group,(g,l)=>(archive?interior:ramparts)(run,g,l,lamps));
      if(zone==='works'||zone==='spire'||zone==='canal'){
        const gears=zone==='works'?[[-3.4,9.7,3.1],[2.63,10.3,2.21],[6.74,10.61,1.44]]:
          zone==='spire'?[[0,15.6,3.9]]:[[-9,7,2.63],[9,7,2.63]];
        for(const [x,y,r] of gears){
          const wheel=new T.Group();
          this.model(wheel,(g,l)=>movement(g,l,r));
          wheel.position.set(x,y,1.54-run.depth*.5);
          group.add(wheel);
          this.wheels.push({wheel,speed:(this.wheels.length%2?-1:1)*.61/r});
        }
      }
      this.floor.map?.dispose();this.floor.map=paving(run,lamps);this.floor.needsUpdate=true;
      const floor=new T.Mesh(terrain(run),this.floor);group.add(floor);
      const sea=new T.Mesh(new T.PlaneGeometry(160,160).rotateX(-Math.PI/2),this.water);
      sea.position.y=zone==='canal'?.22:zone==='spire'?-12:-1.11;group.add(sea);
      for(const p of lamps){
        const spark=new T.Sprite(this.warmth);spark.position.set(...p);spark.scale.setScalar(4.91);group.add(spark);
      }
      this.hoist.visible=zone==='spire';
      this.hoist.position.set(14,run.fixtures.some(f=>f.kind==='lift'&&f.active)?9:17,-31.96);
      this.boat.visible=!!run.skiff||zone==='coast';
      this.boat.position.set(run.options.route==='alongside'?-14:run.options.route==='beacon'?14:0,-.98,run.depth*.5+1.51);
      const lantern=zone==='canal'?0x61ffeb:zone==='sanctum'?0x96bbff:0xff993d;
      this.warmth.color.set(lantern);
      this.sun.color.set(({coast:0xffbd86,gatehouse:0xffb681,chapel:0xffb998,well:0xadcee0,done:0xffd7b6,
        canal:0x62b9be,works:0xff8559,vault:0xffbe68,sanctum:0xb285f1,spire:0xf8bdb4})[zone]);
      this.veil.position.set(0,4+run.floorAt(0,-run.depth*.5),1-run.depth*.5);
      this.veil.color.set(zone==='well'?0x48fdef:zone==='chapel'?0xff403d:lantern);
      const rain=zone==='coast'||zone==='spire';
      this.rain.color.set(rain?0xc9edff:lantern);
      this.weather.scale.set(1,rain?1:.14,1);
    }
    const reset=this.props.keys().next().value!==run.fixtures[0];
    if(reset){
      for(const a of this.props.values())remove(a.art);
      this.props.clear();
    }
    for(const f of run.fixtures){
      const entry=this.props.get(f);
      if(entry&&entry.active===f.active)continue;
      if(entry)remove(entry.art);
      const art=new T.Group();art.position.set(f.x,f.y,f.z);
      this.model(art,(g,l)=>{
        if(!device(g,l,f))fixture(f,g,l);
        if(f.y>0&&f.solid)g.box(0,-.3,0,f.w,.61,f.d,0x202734);
        if(f.kind==='trap'){
          // Gratings follow the bank, keeping the warning above the paving.
          for(const b of [g,l])for(let j=0;j<b.pos.length;j+=3)
            b.pos[j+1]+=run.floorAt(f.x+b.pos[j],f.z+b.pos[j+2])-f.y;
        }
      });
      if(f.kind==='portal'&&f.label){
        let sign=this.signs.get(f.label);
        if(!sign){sign=nameplate(f.label);this.signs.set(f.label,sign)}
        for(const s of [-1,1]){
          const board=new T.Mesh(new T.PlaneGeometry(3.51,.66),sign);
          board.position.set(0,3.09,.624*s);board.rotation.y=s<0?Math.PI:0;
          art.add(board);
        }
      }
      group.add(art);this.props.set(f,{art,active:f.active});
    }
    return fresh||reset;
  }
  marker(run:BlackwakeRun){
    const t=run.target;if(!t)return;
    const p=this.projected.set(t.x,run.floorAt(t.x,t.z)+2.49,t.z).project(this.camera);
    return {x:(p.x+1)*50,y:(1-p.y)*50,behind:p.z>1};
  }
  origin(r:BlackwakeRun,v:BlackwakeView){return wakeLens(r,v)}
  render(gr:GameRenderer,r:BlackwakeRun,dt:number,v:BlackwakeView,companion=false){
    dt=clamp(dt,0,.08);this.time+=dt;
    const snap=this.stage(r),h=r.hero,c=this.camera;
    const roll=this.reduced?undefined:r.effects.find(f=>f.kind==='roll');
    const aspect=sceneFrame.aspect;
    if(!v.pc)c.position.copy(this.origin(r,v));
    const first=v.pc?!v.pc.m.player.showBody:!v.menu&&c.position.x===h.x&&c.position.z===h.z&&c.position.y===r.eyeHeight;
    if(companion)c.position.set(r.ally.x,r.ally.y+1.75,r.ally.z);
    this.hero.rig.root.visible=companion||!first;
    // A carved arch immediately behind the Captain can fill half the
    // shoulder view at wide aspect ratios. Restore it as the player turns.
    for(const [f,{art}] of this.props)if(f.kind==='portal'){
      const behind=(f.x-h.x)*Math.sin(v.yaw)+(f.z-h.z)*Math.cos(v.yaw);
      art.visible=!!v.menu||first||behind<.6||Math.hypot(f.x-c.position.x,f.z-c.position.z)>4.75;
    }
    if(v.menu){
      const pan=this.reduced?0:.18*Math.sin(this.time*.32);
      const x=(r.zone==='canal'?-15.31:-3.12)+pan;
      const z=r.zone==='works'?-9.64:r.zone==='spire'?20.4:r.zone==='coast'||r.zone==='canal'?15.1:10.8;
      c.position.set(x,1.01+r.floorAt(x,z-3.13),z);
      c.lookAt(this.focus.set(c.position.x,c.position.y+.25,c.position.z-3.13));c.fov=39;
    }else if(!v.pc){
      const lens=clamp(v.fov,52,104)*(v.ads?.7:1);
      this.fov=snap||this.reduced?lens:damp(this.fov,lens,28,dt);
      c.rotation.set(v.pitch,v.yaw,0,'YXZ');
      c.fov=this.fov;
    }
    c.aspect=aspect;c.updateProjectionMatrix();c.updateMatrixWorld();
    this.vault.position.copy(c.position);
    this.signals.begin(v.yaw,!!v.menu,c.position,r);
    this.hero.gear?.update(dt,this.reduced);
    this.cast(this.hero,h,Math.max(.001,dt),r,v,roll&&!v.menu?roll.age/roll.ttl:1);
    this.ally.rig.root.visible=!v.menu&&!companion;
    if(!v.menu){
      this.cast(this.ally,r.ally,Math.max(.001,dt),r,v);
      const firing=r.ally.attack>0&&this.ally.rig.muzzleWorld(this.allyMuzzle);
      this.signals.allyMuzzle=firing?this.allyMuzzle:undefined;
    }
    for(const [a,e] of this.rivals)if(!r.foes.includes(a)){remove(e.body);this.rivals.delete(a)}
    for(const a of r.foes){
      let e=this.rivals.get(a);
      if(!e){e=enemy(a,this.paint,this.lamps);this.rivals.set(a,e);this.scene.add(e.body)}
      e.body.visible=!v.menu&&a.hp>0;
      if(!e.body.visible)continue;
      e.body.position.set(a.x,.093+a.y,a.z);e.body.rotation.y=a.yaw;
      e.animate(this.time);this.signals.actor(a,e.height);
    }
    this.equipment.draw(v.pc?.m,this.reduced);
    this.signals.draw(r,dt,this.reduced);
    const outdoor=r.zone==='coast'||r.zone==='spire';
    const fog=this.scene.fog as T.Fog;fog.near=outdoor?14:9;fog.far=outdoor?74:r.depth+18;
    fog.color.set(({coast:0x344962,gatehouse:0x3b4754,chapel:0x643640,well:0x153b47,done:0x344962,
      works:0x612c24,spire:0x5d5673,vault:0x45291b,sanctum:0x342651,canal:0x073342})[r.zone]);
    const t=this.reduced?0:this.time;
    for(const {wheel,speed} of this.wheels)wheel.rotation.z=t*speed;
    if(this.hoist.visible&&r.fixtures.some(f=>f.kind==='lift'&&f.active)){
      this.hoist.position.y=this.reduced?9:Math.max(9,this.hoist.position.y-dt*4.75);
    }
    if(r.skiff){
      this.boat.position.set(r.skiff.x,.22+Math.sin(t*1.93)*.031,r.skiff.z);
      this.boat.rotation.set(0,r.skiff.yaw+Math.PI,Math.sin(t*1.31)*.022);
    }else if(this.boat.visible){
      this.boat.rotation.set(0,-Math.PI/2,this.reduced?0:Math.cos(this.time*1.2)*.036);
      this.boat.position.y=-.98+(this.reduced?0:Math.sin(this.time*2.2)*.061);
    }
    this.rim.position.set(h.x-.76,3.45+h.y,h.z+1.7);
    this.rim.color.set(h.hit>0?0xff5752:0x91dcff);
    this.rim.intensity=24+h.hit*98;
    if(v.menu){
      this.rim.position.copy(this.hero.rig.root.position).add(this.focus.set(-1.9,2.8,1.36));
      this.rim.color.set(0xffbf87);this.rim.intensity=14;
    }
    this.stream.value=t*(outdoor?1:-.2);
    this.weather.visible=!this.reduced;this.weather.position.set(c.position.x,c.position.y-1.1,c.position.z);
    this.warmth.opacity=.73+(this.reduced?0:.084*Math.sin(this.time*11));
    const renderer=gr.renderer;
    renderer.info.reset();gr.renderGameplayScene(this.scene,c);
    if(v.pc){
      if(this.arms?.pc!==v.pc){
        this.arms?.vm.dispose();
        const vm=new ViewModel(c,0,this.look,v.settings);
        vm.setCharacter(this.hero.rig.character,this.look);
        vm.bind(v.pc.m);
        vm.resetPresentation(v.pc.m.player.slot.def.id);
        this.arms={pc:v.pc,vm};
      }
      const {vm}=this.arms;
      vm.update(dt,v.pc,v.pc.m);
      if(vm.root.visible&&!r.dead)gr.renderGameplayLayer(vm.layer,v.pc.ads);
    }else if(first&&!companion&&!r.dead){
      this.hands??=new WakeHands(c,this.hero.rig.character,this.look,this.reduced);
      this.hands.render(gr,r,v,dt,this.time);
    }
  }
  dispose(){
    this.hero.gear?.dispose();
    for(const {rig} of [this.hero,this.ally]){
      rig.root.removeFromParent();rig.disposeCape();release(rig.root);
    }
    this.equipment.dispose();this.arms?.vm.dispose();
    this.hands?.dispose();this.signals.dispose();release(this.scene);
    this.vault.material.dispose();this.vault.geometry.dispose();
    remove(this.staticGroup);remove(this.weather);remove(this.boat);remove(this.hoist);
    for(const e of this.rivals.values())remove(e.body);
    for(const sign of this.signs.values()){sign.map?.dispose();sign.dispose()}
    this.floor.map?.dispose();this.warmth.map?.dispose();
    for(const m of [this.floor,this.warmth,this.paint,this.lamps,this.rain,this.water])m.dispose();
  }
}
