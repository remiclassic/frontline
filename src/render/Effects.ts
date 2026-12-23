import { lab, living } from './LivingWorld';
import * as THREE from 'three/webgpu';
import { GunFX } from './GunFX';
import { PowerArt } from './PowerArt';
import { SpellEffects } from './SpellEffects';
import { elementLife, type ElementTarget } from '../loot/Effects';
import { MagicPackFX } from './MagicPackFX';
import { magicRoutes, type MagicRoute } from './MagicRoutes';
import { SpellPack } from './SpellPack';
import { shotSurface,surfaces,type Surface } from '../world/GunSurfaces';
import type { Collider } from '../world/Colliders';
import { WARD } from '../config';
import { arsenalItem } from '../core/Arsenal';
import { UNIT } from '../world/Geo';
import { WATER_Y, MAP } from '../world/Layout';
import type { Section, Shell } from '../world/Dynamic';
import type { Smoker } from '../world/WorldBuilder';
import type { Match } from '../sim/Match';
import type { ImpactKind } from '../sim/PropPhysics';
import type { Soldier } from '../sim/Soldier';
import { CLASS_CHARACTER } from '../sim/CreatureMovement';
import { FIGURE } from './creatures/Figure';
import type { GameRenderer } from './Renderer';
import { CombatShapes, type CombatShape } from './CombatShapes';
import { BuildingFire } from './BuildingFire';

const MAXP = 1500;
const MAXD = 48;
const MAXT = 80;
const STRIDE = 22;
const TRACER_STRIDE = 13;
const MAXB = 96;
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const AXIS = new THREE.Vector3(0.6, 0.7, 0.38).normalize();
const Z = new THREE.Vector3(0, 0, 1);
const tracerShape = new THREE.CylinderGeometry(.47,.085,1,4,1,true).rotateX(Math.PI/2);
const ember=0xffb45c, starlight=0xffe9ac, jade=0x9af2bd;
// The tapered exhaust shares the body mesh. It stays connected at low frame rates.
const missileShape = new THREE.LatheGeometry([
  new THREE.Vector2(0, -3.2), new THREE.Vector2(.19, -1.2), new THREE.Vector2(.15, -.63),
  new THREE.Vector2(0, -.63), new THREE.Vector2(.135, -.42),
  new THREE.Vector2(.10, -.33), new THREE.Vector2(.10, .29), new THREE.Vector2(0, .59),
], 8).rotateX(Math.PI / 2);
const missileColors = [];
for (let i = 0; i <= 8; i++) {
  missileColors.push(1,.09,.01, 2,.65,.04, 2,1.7,.61, .17,.13,.1, .26,.23,.17, .84,.79,.63, .97,.82,.51, 1,.2,.04);
}
missileShape.setAttribute('color', new THREE.Float32BufferAttribute(missileColors, 3));

interface HitSurface {
  collider?:Collider; type:string; mat:number; nx:number; ny:number; nz:number;
}
interface Shot extends HitSurface {
  pellets?: HitSurface[];
  s: Soldier; cannon: boolean; type: string; mat: number;
  def?: { id:string } | null; pulseRadius?: number; ends?: THREE.Vector3[];
  mounted?: boolean; missile?: boolean;
  ox: number; oy: number; oz: number; ex: number; ey: number; ez: number;
  nx: number; ny: number; nz: number;
}

/** The simulation keeps stable ring slots. Only the packed prefix is drawn,
 * and a second update before rendering replaces the previous upload ranges. */
function submitInstances(mesh: THREE.InstancedMesh, count: number) {
  mesh.count = count;
  mesh.visible = count > 0;
  const matrices = mesh.instanceMatrix, colors = mesh.instanceColor!;
  matrices.clearUpdateRanges();
  colors.clearUpdateRanges();
  if (!count) return;
  matrices.addUpdateRange(0, count * matrices.itemSize);
  colors.addUpdateRange(0, count * colors.itemSize);
  matrices.needsUpdate = colors.needsUpdate = true;
}

/** Pooled, instanced particles + tracers and two pooled lights. No per-effect allocations. */
export class Effects {
  playerMuzzle: ((out: THREE.Vector3) => boolean) | null = null;
  private playerShot: Shot | null = null;
  private readonly gunFX:GunFX;
  private jet?: Shot;
  private jetLife=0;
  private fireT=0;
  private buildingFire:BuildingFire;
  private flames=new THREE.InstancedMesh(UNIT.ico,new THREE.MeshBasicMaterial({fog:false}),72);
  private pm: THREE.InstancedMesh;
  private tm: THREE.InstancedMesh;
  private missiles = new THREE.InstancedMesh(missileShape, new THREE.MeshBasicMaterial({ vertexColors: true }), 48);
  private trailAt = new WeakMap<object, number>();
  private p = new Float32Array(MAXP * STRIDE);
  private alive = new Uint8Array(MAXP);
  private pi = 0;
  private tr = new Float32Array(MAXT * TRACER_STRIDE);
  private tAlive = new Uint8Array(MAXT);
  private ti = 0;
  private muzzleLight = new THREE.PointLight(0xffc880, 0, 14, 1.6);
  private boomLight = new THREE.PointLight(0xffa550, 0, 55, 1.4);
  private cam = new THREE.Vector3();
  private ambT = 0;
  private m4 = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private v = new THREE.Vector3();
  private s = new THREE.Vector3();
  private c = new THREE.Color();
  private c2 = new THREE.Color();
  private d = new THREE.Vector3();
  private dm: THREE.InstancedMesh;
  private di = 0;
  private terrainH: ((x: number, z: number) => number) | null = null;
  /** bullet marks on walls and ground */
  private bm: THREE.InstancedMesh;
  private bi = 0;
  private dirt = 0xa8946a; private dirt2 = 0x8f8163;
  private readonly shapes:CombatShapes;
  private readonly fireArt:PowerArt;
  private readonly fireSpells:SpellPack;
  private readonly elementArt:PowerArt;
  private readonly elements:SpellEffects;
  private readonly statuses:{target:ElementTarget;life:number;name:'Frost'|'Scorch'|'Shock';start:number;last:number}[]=[];
  private readonly magic:MagicPackFX;
  private readonly magicCursor=new Map<MagicRoute,number>();
  private readonly emberImpacts:{pos:THREE.Vector3;age:number;bonus:boolean}[]=[];

  constructor(scene: THREE.Scene, private gr: GameRenderer, public smokers: Smoker[], private readonly reducedMotion=()=>false) {
    this.gunFX=new GunFX(scene);
    this.fireArt=new PowerArt(scene,'Helicopter hellfire',800,264);
    this.fireSpells=new SpellPack(this.fireArt);
    this.elementArt=new PowerArt(scene,'Elemental magic',6000,960);
    this.elements=new SpellEffects(this.elementArt);
    this.magic=new MagicPackFX(scene);
    this.shapes=new CombatShapes(scene);
    this.buildingFire=new BuildingFire(scene);
    this.flames.name='Emberwake stream';
    this.flames.count=0;
    this.flames.frustumCulled=false;
    this.flames.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.flames.setColorAt(0,this.c.setHex(ember));
    this.flames.instanceColor!.setUsage(THREE.DynamicDrawUsage);
    scene.add(this.flames);
    this.pm = new THREE.InstancedMesh(UNIT.ico, new THREE.MeshBasicMaterial({ color: 0xffffff }), MAXP);
    this.pm.name='World particles';
    this.pm.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.pm.frustumCulled = false;
    // Allocate the color attributes before shader warm-up, even for empty pools.
    this.pm.setColorAt(0, this.c.setHex(0xffffff));
    this.pm.instanceColor!.setUsage(THREE.DynamicDrawUsage);
    submitInstances(this.pm, 0);
    this.tm = new THREE.InstancedMesh(tracerShape, new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide,fog:false}), MAXT);
    this.tm.name='Combat tracer ribbons';
    this.tm.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.tm.frustumCulled = false;
    this.tm.setColorAt(0, this.c.setHex(starlight));
    this.tm.instanceColor!.setUsage(THREE.DynamicDrawUsage);
    submitInstances(this.tm, 0);
    // persistent scorch marks left by explosions
    this.dm = new THREE.InstancedMesh(UNIT.cyl, new THREE.MeshBasicMaterial({ color: 0x1b1916, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), MAXD);
    this.dm.frustumCulled = false;
    for (let i = 0; i < MAXD; i++) this.dm.setMatrixAt(i, ZERO);
    // The persistent core remains visible through transparent decal pixels.
    this.bm = new THREE.InstancedMesh(UNIT.ico1, new THREE.MeshBasicMaterial({ color: 0x151412, transparent: true, opacity: 0.7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), MAXB);
    this.bm.frustumCulled = false;
    for (let i = 0; i < MAXB; i++) this.bm.setMatrixAt(i, ZERO);
    this.missiles.name = 'Airborne missiles';
    this.missiles.frustumCulled = false;
    this.missiles.count = 0;
    scene.add(this.pm, this.tm, this.dm, this.bm, this.missiles, this.muzzleLight, this.boomLight);
  }

  /** Camp's practice range and social cues use particles, never the match
   * shot and explosion lights. Exclude both before building its programs. */
  setCombatLights(active: boolean) {
    this.muzzleLight.visible = this.boomLight.visible = active;
    if (!active) this.muzzleLight.intensity = this.boomLight.intensity = 0;
  }

  dispose(){
    this.elementArt.dispose();
    this.magic.dispose();
    this.gunFX.dispose();
    this.fireArt.dispose();
    for(const mesh of [this.pm,this.tm,this.dm,this.bm,this.missiles,this.flames]){
      mesh.removeFromParent();
      mesh.dispose();
      for(const mat of Array.isArray(mesh.material)?mesh.material:[mesh.material])mat.dispose();
    }
    this.muzzleLight.removeFromParent();this.boomLight.removeFromParent();
  }

  clearFilm(){
    this.elementArt.clear();
    this.statuses.length=0;
    this.magic.clear();
    this.emberImpacts.length=0;
    this.fireArt.clear();
    this.gunFX.clear();
    this.buildingFire.clear();
    this.jet=undefined;
    this.flames.count=0;
    this.missiles.count = 0;
    this.alive.fill(0);this.tAlive.fill(0);
    this.shapes.clear();
    this.playerShot=null;
    this.boomLight.intensity=this.muzzleLight.intensity=0;
    submitInstances(this.pm, 0);
    submitInstances(this.tm, 0);
    for(const mesh of [this.bm,this.dm]){
      for(let i=0;i<mesh.count;i++)mesh.setMatrixAt(i,ZERO);
      mesh.instanceMatrix.needsUpdate=true;
    }
  }
  cue(e:import('../core/BattleFilm').FilmCue){
    if(e.kind==='burst')this.explosion(e.x,e.y,e.z,e.radius);
    else if(e.kind==='flash'){
      this.tracer(e.x,e.y,e.z,e.ex,e.ey,e.ez,e.wide?.09:.03);
      this.muzzle(e.x,e.y,e.z,e.ex,e.ey,e.ez,e.wide?1.64:.55,ember,false);
      this.spawn(e.x,e.y,e.z,0,0,0,.08,e.wide?1.4:.38,.1,0xffea9f,0xffbb61,0,0,3);
    }else for(let i=0;i<this.n(8);i++){
      this.spawn(e.x+rnd(1),e.y-.7,e.z+rnd(1),rnd(2),1,rnd(2),3,1.3,5,0xe4e6e3,0xbfc3c1,-.1,1.2);
    }
  }

  bind(m: Match) {
    this.statuses.length=0;
    this.setCombatLights(true);
    const casts:Record<string,MagicRoute> = {
      mending:'mending', echo:'survey', roots:'roots', bramble:'ward', spring:'spring',
      veil:'veil', sentry:'forage', bulwark:'ward', jammer:'disruption', rally:'rally',
      tracker:'survey', recall:'travel', grapple:'spring', cache:'rally',
    };
    m.ev.on('power',({id,use})=>{
      if(use.owner.team!==m.player.team)return;
      if(!this.reducedMotion()&&(id==='roots'||id==='mending'||id==='echo'||(id==='bramble'&&use.owner.showBody)))return;
      const route=casts[id];
      if(route)this.magicVariant(route,use.pos.x,use.pos.y+.12,use.pos.z,1.35,.75);
    });
    m.ev.on('elementImpact',({pos,element,target}:{pos:THREE.Vector3;target?:ElementTarget;element:'ember'|'scorch'|'frost'|'shock'})=>{
      if(target&&(element==='scorch'||element==='frost'||element==='shock')&&!this.reducedMotion()&&!this.far(pos.x,pos.z,42)){
        const name=element==='shock'?'Shock':element==='frost'?'Frost':'Scorch';
        const life=elementLife(target);
        const current=this.statuses.find(s=>s.target===target&&s.name===name&&s.life===life);
        if(current){
          // Refresh the hold without restarting the crystal growth on every bullet.
          if(m.time-current.last>=(name==='Frost'?2:1.6))current.start=m.time;
          current.last=m.time;
        }else{
          const limit=this.gr.particleScale<.6?3:6;
          while(this.statuses.length>=limit)this.statuses.shift();
          this.statuses.push({target,life,name,start:m.time,last:m.time});
        }
        return;
      }
      if(element==='ember'||element==='scorch'){
        if(!this.far(pos.x,pos.z,56)){
          this.rangeScorch(this.v.set(pos.x,pos.y+.84,pos.z),element==='scorch');
          this.magicVariant(element,pos.x,pos.y+.84,pos.z,.54,.25);
        }
      }else this.magicVariant(element,pos.x,pos.y+.84,pos.z,.78,.69);
    });
    this.gunFX.clear();
    m.ev.on('paneBreak',p=>this.surfaceHit('glass',p.x,p.y+p.h/2,p.z,Math.sin(p.yaw),0,Math.cos(p.yaw),false));
    this.playerShot = null;
    this.jet=undefined;
    this.flames.count=0;
    m.ev.on('shell',(b:Shell)=>this.collapse(b));
    this.shapes.clear();
    this.terrainH = (x, z) => m.terrain.heightAt(x, z);
    for (let i = 0; i < MAXD; i++) this.dm.setMatrixAt(i, ZERO);
    this.dm.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < MAXB; i++) this.bm.setMatrixAt(i, ZERO);
    this.bm.instanceMatrix.needsUpdate = true;
    // kicked-up ground matches the map: snow, sand or soil
    const pr = MAP.weather.precip;
    this.dirt = pr === 'snow' ? 0xe8eef2 : pr === 'dust' ? 0xd2ba8c : 0xa8946a; this.dirt2 = pr === 'snow' ? 0xcfd8de : pr === 'dust' ? 0xb9a37a : 0x8f8163;
    // Short, local cues share the existing bounded particle batch. Keep the
    // centre clear and never disclose distant events through an effect.
    m.ev.on('revive',({target}:{target:Soldier})=>{
      if(target.team!==m.player.team || this.far(target.pos.x,target.pos.z,24))return;
      const {x,y,z}=target.pos;
      this.magicCue('Healing',x,y+.42,z,1.2,.7);
      this.accent('ring',x,y+.1,z,.77,jade,0,1,0);
      this.accent('star',x,y+.96,z,.55,0xc9ffe0);
      for(let i=0;i<this.n(5);i++){
        const a=i*2.4;
        this.spawn(x+Math.cos(a)*0.52,y+0.4,z+Math.sin(a)*0.52,0,1.1+i*0.14,0,0.62,0.075,0.022,0xf9f0bd,0x91dfaa,0.2,0.8,1.1);
      }
    });
    m.ev.on('bandaged',({target,by}:{target:Soldier;by:Soldier})=>{
      if(target.team!==m.player.team || this.far(target.pos.x,target.pos.z,20))return;
      const {x,y,z}=target.pos;
      this.accent('ring',x,y+.065,z,.58,jade,0,1,0);
      if(!target.isPlayer||target.showBody)this.accent('star',x,y+.68,z,.32,0xc9ffe0);
      if(by===m.player||target===m.player)for(let i=0;i<this.n(3);i++) {
        const angle=i*2.4;
        this.spawn(x+Math.cos(angle)*.4,y+.35,z+Math.sin(angle)*.4,0,.96+i*.22,0,.48,.075,.025,0xe8ffe4,jade,0,.8,1.1);
      }
    });
    m.ev.on('resupply',()=>{
      const {x,y,z}=m.player.pos;
      this.accent('ring',x,y+.06,z,.72,starlight,0,1,0);
    });
    m.ev.on('structDone',(st:{x:number;y:number;z:number;team:number})=>{
      if(this.far(st.x,st.z,48))return;
      if(st.team===m.player.team)this.accent('ring',st.x,st.y+.16,st.z,1.3,ember,0,1,0);
      for(let i=0;i<this.n(5);i++){
        const a=i*2.4,dx=Math.cos(a),dz=Math.sin(a);
        this.spawn(st.x+dx,st.y+0.12,st.z+dz,dx,0.65,dz,0.68,0.18,0.54,this.dirt,this.dirt2,0.42,1.7);
      }
    });
    m.ev.on('wardPulse',({st}:{st:{x:number;y:number;z:number;team:number}})=>{
      if(st.team!==m.player.team||this.far(st.x,st.z,42))return;
      const y=st.y+WARD.height+.08;
      this.accent('ring',st.x,y,st.z,.72,0x7ee9ef);
      this.accent('star',st.x,y,st.z,.40,0xb5ffe9);
    });
    m.ev.on('capture',({team,obj}:{team:number;obj:{def:{x:number;z:number}}})=>{
      const {x,z}=obj.def;
      if(team!==m.player.team || !this.terrainH || this.far(x,z,42))return;
      const y=this.terrainH(x,z)+2.9;
      this.accent('ring',x,y,z,1.36,starlight);
      this.accent('star',x,y+.25,z,1.0,starlight);
      for(let i=0;i<this.n(7);i++){
        const a=i*2.4;
        this.spawn(x,y,z,Math.cos(a)*2.2,1.4+(i%3)*0.65,Math.sin(a)*2.2,1.1,0.09,0.045,0xffe2a3,0xd48b35,4.5,0.9,1.05);
      }
    });
    m.ev.on('smoke', (c: { x: number; y: number; z: number }) => {
      this.magicVariant('smoke',c.x,c.y-.3,c.z,1.8,.68);
      for (let i = 0; i < this.n(10); i++) this.spawn(c.x + rnd(1), c.y - 1, c.z + rnd(1), rnd(3), 1 + Math.random() * 2, rnd(3), 2.5, 1.5, 5, 0xdfe2e0, 0xb9bdbb, -0.1, 1.2);
    });
    m.ev.on('shieldContact',({s,blocked})=>{
      if(this.far(s.pos.x,s.pos.z,38))return;
      const nx=-Math.sin(s.yaw),nz=-Math.cos(s.yaw);
      const x=s.pos.x+nx*.58,y=s.pos.y+s.eye*.68,z=s.pos.z+nz*.58;
      this.sparks(x,y,z,nx,.35,nz,this.reducedMotion()?2:blocked?6:13);
      if(!this.reducedMotion())this.accent('star',x,y,z,blocked?.29:.54,blocked?0xffedbb:0xff9933);
    });
    m.ev.on('swing', (e: Shot & {finisher?:boolean}) => {
      if(e.finisher&&!this.reducedMotion()&&!this.far(e.ex,e.ez,38)){
        this.accent('star',e.ex,e.ey,e.ez,.56,0xffe4b2);
        this.sparks(e.ex,e.ey,e.ez,e.nx,.65,e.nz,9);
      }
      if(!this.far(e.ox,e.oz,42)) {
        const dx=e.ex-e.ox,dy=e.ey-e.oy,dz=e.ez-e.oz,k=.75/Math.max(1,Math.hypot(dx,dy,dz));
        this.accent('slash',e.ox+dx*k,e.oy+dy*k-.17,e.oz+dz*k,.69,0xffdca1);
        if(e.s===m.player&&!e.s.showBody&&e.type!=='none')
          this.magicVariant('melee',e.ex,e.ey,e.ez,.78,.61);
      }
      if (e.type !== 'none' && !this.far(e.ex, e.ez, 32)) this.sparks(e.ex, e.ey, e.ez, e.nx, e.ny, e.nz, 4);
    });
    m.ev.on('shot', (e: Shot) => {
      if(e.def?.id==='emberwake'){
        this.hitFX(e,e.ex,e.ey,e.ez);
        if(!this.far(e.ox,e.oz,42)){
          const origin=new THREE.Vector3(e.ox,e.oy,e.oz);
          if(!e.s.isPlayer||!this.playerMuzzle?.(origin)){
            const dir=new THREE.Vector3(e.ex,e.ey,e.ez).sub(origin);
            origin.addScaledVector(dir,Math.min(1,.65/Math.max(.01,dir.length())));
          }
          this.gunFX.fire('emberwake',origin,e.s.yaw,this.reducedMotion());
        }
        this.jet=e;
        this.jetLife=.15;
        if(e.type==='world' || e.type==='ground')this.sparks(e.ex,e.ey,e.ez,e.nx,e.ny,e.nz,3);
        return;
      }
      // The player's pose is evaluated later in this frame. Keep the simulation hit intact.
      if (e.s === m.player && !e.s.vehicle && !e.cannon) this.playerShot = e;
      else this.onShot(e,!!m.hunt?.guard && !!e.s.ai && e.s.team===m.player.team);
    });
    m.ev.on('explosion', (e: { x: number; y: number; z: number; r: number; big: boolean }) => {
      this.explosion(e.x, e.y, e.z, e.r);
      this.magicVariant('blast',e.x,e.y+.17,e.z,
        Math.min(2.4,e.r*.42),.58);
    });
    m.ev.on('mechDrop',v=>{
      if(this.reducedMotion())return;
      this.boomLight.position.copy(v.pos);
      this.boomLight.position.y+=1.4;
      this.boomLight.intensity=185;
    });
    m.ev.on('hurt', (e: { target: Soldier }) => {
      const t = e.target;
      if (t.isPlayer || this.far(t.pos.x, t.pos.z, 120)) return;
      for (let i = 0; i < 3; i++) this.spawn(t.pos.x, t.pos.y + 1.2, t.pos.z, rnd(1.5), 0.5 + Math.random(), rnd(1.5), 0.35, 0.1, 0.22, 0x7a2f28, 0x4a3a34, 4, 3);
    });
    m.ev.on('repairSpark', (e: { x: number; y: number; z: number }) => {
      if(this.far(e.x,e.z,42))return;
      this.magicCue('Sparks flashing yellow',e.x,e.y,e.z,.48,.7);
      this.accent('star',e.x,e.y,e.z,.35,jade);
      this.sparks(e.x, e.y, e.z, 0, 1, 0, 3);
    });
    m.ev.on('bounce', (g: { pos: THREE.Vector3 }) => { if (!this.far(g.pos.x, g.pos.z, 60)) this.spawn(g.pos.x, g.pos.y, g.pos.z, rnd(0.6), 0.6, rnd(0.6), 0.4, 0.1, 0.3, 0xb5a27c, 0xb5a27c, 1, 3); });
  }

  private far(x: number, z: number, d: number) { const dx = x - this.cam.x, dz = z - this.cam.z; return dx * dx + dz * dz > d * d; }

  magicCue(name:string,x:number,y:number,z:number,size=1,strength=1){
    if(!this.far(x,z,56))this.magic.play(name,x,y,z,size,this.reducedMotion(),strength);
  }

  magicVariant(route:MagicRoute,x:number,y:number,z:number,size=1,strength=1,atViewer=false){
    if(!atViewer&&this.far(x,z,56))return;
    const variants=magicRoutes[route];
    const index=this.magicCursor.get(route)??0;
    this.magicCursor.set(route,(index+1)%variants.length);
    this.magic.play(variants[index],x,y,z,size,this.reducedMotion(),strength);
  }

  /** A single local cue. A zero normal faces the view. */
  accent(kind:CombatShape,x:number,y:number,z:number,size:number,color:number,nx=0,ny=0,nz=0) {
    if(size>0&&!this.far(x,z,145))this.shapes.show(kind,x,y,z,size,color,nx,ny,nz,this.reducedMotion());
  }

  rangeShot(origin:THREE.Vector3,end:THREE.Vector3,hit:boolean,itemId?:string,infusion?:'ember'|'bonus') {
    const item=itemId?arsenalItem(itemId):undefined;
    const arcane=item&&(item.family==='hunt'||item.family==='launcher');
    const color=arcane?item.color:ember;
    this.tracer(origin.x,origin.y,origin.z,end.x,end.y,end.z,arcane?.06:infusion?.044:.032,
      infusion?0xff9b46:arcane?color:starlight);
    if(!itemId||!this.gunFX.fire(itemId,origin.clone(),Math.atan2(origin.x-end.x,origin.z-end.z),this.reducedMotion()))
      this.muzzle(origin.x,origin.y,origin.z,end.x,end.y,end.z,arcane?.37:.295,color,false);
    const bonus=infusion==='bonus';
    if(infusion){
      this.accent('star',origin.x,origin.y,origin.z,.14,0xff8a3e);
      if(hit)this.rangeScorch(this.v.copy(end).addScaledVector(this.d.subVectors(origin,end).normalize(),.07),bonus);
    }
    if(hit) {
      const n=origin.clone().sub(end).normalize();
      this.surfaceHit('metal',end.x,end.y,end.z,n.x,n.y,n.z,false);
      if(!infusion)this.accent('ring',end.x,end.y,end.z,arcane?.60:.42,color);
      this.accent('star',end.x,end.y,end.z,.34,starlight);
      if(arcane)for(let i=0;i<this.n(8);i++) {
        const a=i*2.4;
        this.spawn(end.x,end.y,end.z,Math.cos(a)*2.4,Math.sin(a)*2.4,rnd(.68),.37,.09,.024,0xc5f9ff,color,1.2,1.4,1.5);
      }
      else this.sparks(end.x,end.y,end.z,0,1,0,4);
    }
  }

  private rangeScorch(at:THREE.Vector3,bonus:boolean) {
    const {x,y,z}=at;
    const reduced=this.reducedMotion();
    if(reduced){
      this.accent(bonus?'ring':'star',x,y,z,bonus?.75:.43,bonus?0xffc369:0xff7638);
      return;
    }
    if(this.emberImpacts.length===12)this.emberImpacts.shift();
    this.emberImpacts.push({pos:at.clone(),age:0,bonus});
    const count=this.n(bonus?8:4);
    for(let i=0;i<count;i++){
      const angle=i*2.4;
      const speed=bonus?2.9:.36;
      this.spawn(x,y,z,Math.cos(angle)*speed,1.05+Math.sin(angle)*speed,.42,
        (bonus?.4:.88)+Math.random()*.3,bonus?.12:.11,.021,
        0xffd47b,0xff5020,bonus?3:.35,1.8,1.9,bonus?1.7:1);
    }
  }

  private muzzle(x:number,y:number,z:number,ex:number,ey:number,ez:number,size:number,color:number,firstPerson:boolean) {
    if(this.far(x,z,76))return;
    const dx=ex-x,dy=ey-y,dz=ez-z,dist=Math.max(1e-3,Math.hypot(dx,dy,dz));
    const nx=dx/dist,ny=dy/dist,nz=dz/dist;
    if(!firstPerson) {
      this.accent('star',x,y,z,size,starlight);
      if(this.gr.particleScale>.5&&(!this.reducedMotion()||size>.8)) {
        const d=size*.14;
        this.accent('ring',x+nx*d,y+ny*d,z+nz*d,size*.55,color,nx,ny,nz);
      }
    }
    if(!this.reducedMotion())for(let i=0;i<this.n(size>.8?5:3);i++) {
      const speed=2.4+Math.random()*3*size;
      this.spawn(x,y,z,nx*speed+rnd(2*size),ny*speed+rnd(2*size),nz*speed+rnd(2*size),.21+Math.random()*.14,.043+.038*size,.02,starlight,color,2.6,1.3,1.35);
    }
  }

  spawn(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, s0: number, s1: number, c1: number, c2: number, grav: number, drag: number, glow = 0, stretch = 1) {
    const i = this.pi; this.pi = (this.pi + 1) % MAXP;
    const o = i * STRIDE, p = this.p;
    p[o] = x; p[o + 1] = y; p[o + 2] = z; p[o + 3] = vx; p[o + 4] = vy; p[o + 5] = vz;
    p[o + 6] = life; p[o + 7] = life; p[o + 8] = s0; p[o + 9] = s1;
    this.c.set(c1); p[o + 10] = this.c.r; p[o + 11] = this.c.g; p[o + 12] = this.c.b;
    this.c.set(c2); p[o + 13] = this.c.r; p[o + 14] = this.c.g; p[o + 15] = this.c.b;
    p[o + 16] = grav; p[o + 17] = drag; p[o + 18] = Math.random() * 6; p[o + 19] = (Math.random() - 0.5) * 5; p[o + 20] = glow;
    p[o + 21] = stretch;
    this.alive[i] = 1;
  }

  private n(count: number) { return Math.max(1, Math.round(count * this.gr.particleScale)); }

  /** Splinters, shards and chunks flying off something that just broke. */
  debris(x: number, y: number, z: number, color: number, count: number, size = 0.13) {
    if (this.far(x, z, 160)) return;
    for (let i = 0; i < this.n(count); i++) this.spawn(x + rnd(0.6), y + rnd(0.4), z + rnd(0.6), rnd(3.5), 1 + Math.random() * 3, rnd(3.5), 0.9 + Math.random() * 0.5, size, size * 0.7, color, color, 9, 1.2);
  }

  /** Keep the path readable. Falling debris parts down the middle and dust hugs the edges. */
  fortressOpening({ x, y, z, yaw, w, h, d, kind, raised, color }: Section) {
    if (this.far(x,z,145)) return;
    const c=Math.cos(yaw), s=Math.sin(yaw), gate=kind==='gate', quiet=this.reducedMotion();
    if (!raised) {
      const count=this.n(quiet ? 6 : gate ? 27 : 22);
      for (let i=0;i<count;i++) {
        const side=i%2 ? -1 : 1, u=side*Math.random()*w*.45;
        const vx=side*(1.2+Math.random()*2), vz=rnd(quiet ? .8 : 3.4);
        const size=gate ? .10+rnd(.04) : .36+rnd(.19);
        const tint=i%3 ? color : gate ? 0xc28a52 : 0x756a61;
        this.spawn(x+c*u,y+h*(.55+rnd(.32)),z-s*u,
          c*vx+s*vz,rnd(1.6),-s*vx+c*vz,.95+Math.random()*.25,
          size,size*.75,tint,tint,11,.35,0,gate ? 5 : 1.35);
      }
    }
    for (const side of [-1,1]) {
      const u=side*(raised ? w/2+.5 : w*.43), px=x+c*u, pz=z-s*u;
      for (let i=0;i<this.n(quiet ? 1 : 5);i++) {
        const face=i%2 ? -1 : 1, v=face*(d/2+.2), speed=face*(1.6+Math.random()*2.5);
        this.spawn(px+s*v,y+.58,pz+c*v,s*speed,.8+rnd(.45),c*speed,
          .75+Math.random()*.3,.28,quiet ? .48 : 1.2,this.dirt2,this.dirt,.4,1.7);
      }
      // Two brass winches throw gold sparks as the gate slides up.
      if (raised && !quiet) for (let i=0;i<this.n(6);i++) {
        const v=i%2 ? -1.7 : 1.7;
        this.spawn(px+s*v,y+1.65,pz+c*v,rnd(1.4),4+rnd(2),rnd(1.4),.85,
          .09,.035,starlight,ember,10,.4,1.7);
      }
    }
  }

  /** Light straw hangs in the air while the heavier splinters drop quickly. */
  propImpact(kind: ImpactKind, x: number, y: number, z: number, vx: number, vz: number, broken: boolean) {
    if (this.far(x, z, 90)) return;
    const hay = kind === 'hay', metal = kind === 'barrel', quiet = this.reducedMotion();
    if(broken&&!metal)this.magicVariant('dust',x,y+.16,z,.95,.57);
    const speed = Math.hypot(vx, vz), carry = Math.min(.48, 7 / Math.max(1, speed)) * (quiet ? .55 : 1);
    const scatter = (broken ? 1 : .45) * (quiet ? .5 : 1);
    const count = this.n((!broken ? 4 : hay ? 36 : 12) * (quiet ? .4 : 1));
    // The bumper catches up to slow debris almost immediately. Fan loose straw
    // out to either side, with a few heavier tufts carried along the bonnet.
    const fan = broken && hay ? scatter / Math.max(9,speed) : 0;
    for (let i = 0; i < count; i++) {
      const drift = carry * (.55 + Math.random() * (fan ? 1.15 : .65));
      const side = (i%2 ? -fan : fan);
      const spread = side * (5.5 + Math.random()*4);
      const dx = vx * drift - vz * spread + rnd(3.2 * scatter);
      const dz = vz * drift + vx * spread + rnd(3.2 * scatter);
      if (!broken && (metal || i === 0)) {
        this.spawn(x + rnd(.3), y + .12, z + rnd(.3), dx, .65, dz, .42, .11, .27, this.dirt, this.dirt2, .55, 3);
        continue;
      }
      let size: number, color: number, stretch: number;
      if (hay) {
        const tuft = i % 4 === 0;
        size = tuft ? .18 : .04;
        color = tuft ? 0xd4a64f : 0xffe395;
        stretch = tuft ? 1.6 : 6;
      } else {
        size = metal ? .095 : .07;
        color = metal ? 0x786e63 : i % 2 ? 0xb78048 : 0x845737;
        stretch = metal ? 1.5 : 4;
      }
      this.spawn(x + rnd(.45) - vz*side*.38, y + .66 + rnd(.35), z + rnd(.45) + vx*side*.38,
        dx, (.9 + Math.random() * (fan ? 6.5 : 4.3)) * scatter, dz,
        (hay ? 1.05 : .58) + Math.random() * .28, size, size * .62, color, color,
        hay ? 4 : 10, hay ? 2 : .75, 0, stretch);
    }
  }

  sparks(x: number, y: number, z: number, nx: number, ny: number, nz: number, count: number) {
    for (let i = 0; i < this.n(count); i++) this.spawn(x, y, z, nx * 3 + rnd(4), ny * 3 + rnd(4) + 1.5, nz * 3 + rnd(4), 0.18 + Math.random() * 0.25, 0.07, 0.02, 0xfff1a8, 0xff8a2a, 9, 1, 3);
  }

  private tracer(ox: number, oy: number, oz: number, ex: number, ey: number, ez: number, width: number,color=starlight,cover=false) {
    const dx = ex - ox, dy = ey - oy, dz = ez - oz, dist = Math.hypot(dx, dy, dz);
    if (dist < (cover ? .6 : 3)) return;
    const i = this.ti; this.ti = (this.ti + 1) % MAXT;
    const o = i * TRACER_STRIDE, t = this.tr;
    t[o] = ox; t[o + 1] = oy; t[o + 2] = oz; t[o + 3] = dx / dist; t[o + 4] = dy / dist; t[o + 5] = dz / dist; t[o + 6] = dist; t[o + 7] = 0; t[o + 8] = width;
    // A close companion shot used to travel out of the scene before its
    // first rendered frame. Give the short streak a readable lifetime.
    t[o + 9] = cover ? Math.min(420,(dist+6.5)/.105) : 420;
    this.c.setHex(color).multiplyScalar(this.reducedMotion()?1.05:1.7).toArray(t, o + 10);
    this.tAlive[i] = 1;
  }

  private surfaceHit(surface:Surface,x:number,y:number,z:number,nx:number,ny:number,nz:number,stationary:boolean,pellet=false){
    if(this.far(x,z,85))return;
    const quiet=this.reducedMotion();
    const quality=quiet?.25:Math.min(this.gr.particleScale,pellet||this.far(x,z,38)?.45:1);
    this.gunFX.impact(surface,new THREE.Vector3(x,y,z),new THREE.Vector3(nx,ny,nz),quality,stationary);
    const [color,kind]=surfaces[surface];
    const count=quiet?1:Math.max(2,Math.round((kind==='spark'?10:5)*quality));
    for(let i=0;i<count;i++){
      const bright=kind==='spark',speed=bright?5:kind==='drop'?2.8:1.6;
      this.spawn(x,y,z,nx*speed+rnd(speed),ny*speed+Math.random()*speed,nz*speed+rnd(speed),
        bright?.24:.47,kind==='fiber'?.055:.08,kind==='dust'?.32:.015,
        bright?0xfff6d0:color,color,kind==='dust'?1:8,1,bright?2.4:1);
    }
  }

  private hitFX(e:HitSurface,x:number,y:number,z:number,pellet=false){
    if(this.far(x,z,85))return;
    const surface=shotSurface(e.type,e.mat,x,y,z,e.collider);
    if(surface)this.surfaceHit(surface,x,y,z,e.nx,e.ny,e.nz,e.type==='world'||e.type==='ground',pellet);
  }

  private onShot(e: Shot,cover=false) {
    const s: Soldier = e.s;
    const item = e.def?.id==='shatterbell' ? {family:'launcher',color:0x71e6ff} : e.def && arsenalItem(e.def.id);
    const magic = item && (item.family === 'hunt' || item.family === 'launcher');
    let mx = e.ox, my = e.oy, mz = e.oz;
    const isPlayerFoot = s.isPlayer && !s.vehicle;
    if (isPlayerFoot && this.playerMuzzle?.(this.v)) {
      // If the model overlaps close cover, keep the flash on the near
      // side of the actual hit. Never change the simulation's shot ray.
      if (s.showBody) {
        const reach=Math.hypot(this.v.x-e.ox,this.v.y-e.oy,this.v.z-e.oz);
        const hit=Math.hypot(e.ex-e.ox,e.ey-e.oy,e.ez-e.oz);
        if (reach > hit && hit > .001) {
          this.v.set(e.ex-e.ox,e.ey-e.oy,e.ez-e.oz).multiplyScalar(Math.max(0,1-.06/hit));
          this.v.x+=e.ox; this.v.y+=e.oy; this.v.z+=e.oz;
        }
      }
      mx = this.v.x; my = this.v.y; mz = this.v.z;
      const rx = Math.cos(s.yaw), rz = -Math.sin(s.yaw);
      if (magic) this.spawn(mx, my, mz, 0, .28, 0, .14, .12, .025, 0xfff8cd, item.color, 0, 0, 2);
      else if(s.showBody===false&&!this.gr.viewmodel)this.spawn(mx + Math.sin(s.yaw) * 0.45 + rx * 0.06, my - 0.02, mz + Math.cos(s.yaw) * 0.45 + rz * 0.06, rx * (2 + Math.random()), 1.6 + Math.random(), rz * (2 + Math.random()), 0.7, 0.035, 0.03, 0xd9b45a, 0xa8853a, 12, 0.4);
    } else if (!isPlayerFoot && !e.cannon && !e.mounted) {
      const fx = -Math.sin(s.yaw), fz = -Math.cos(s.yaw);
      const forward = (s.prone ? s.proneReach : 0) + Math.cos(s.pitch)*.95;
      mx = s.pos.x + fx*forward + Math.cos(s.yaw)*.1;
      my = s.pos.y + s.eye - (s.prone?.025:.22) + Math.sin(s.pitch)*.9;
      mz = s.pos.z + fz*forward - Math.sin(s.yaw)*.1;
    }
    if (!e.missile) this.tracer(mx, my, mz, e.ex, e.ey, e.ez, e.cannon ? 0.15 : magic ? .074 : e.mounted ? .06 : cover ? .053 : .039,cover?0xffce69:magic?item.color:starlight,cover);
    if (e.ends) for (const p of e.ends) this.tracer(mx, my, mz, p.x, p.y, p.z, .017);
    const first=isPlayerFoot&&!s.showBody;
    const enhanced=!first&&!this.far(mx,mz,76)&&this.gunFX.fire(e.cannon?'cannon':e.def?.id??'lmg',
      new THREE.Vector3(mx,my,mz),s.yaw,this.reducedMotion(),0,!this.far(mx,mz,30)&&this.gr.particleScale>.45);
    if(!enhanced||e.cannon)this.muzzle(mx,my,mz,e.ex,e.ey,e.ez,e.cannon?1.8:magic?.68:.50,magic?item.color:ember,isPlayerFoot&&!s.showBody);
    const near = !this.far(mx, mz, 220);
    if (near && !isPlayerFoot && (!enhanced||e.cannon)) {
      this.spawn(mx, my, mz, 0, 0, 0, 0.055, e.cannon ? 1.6 : 0.42, e.cannon ? 0.8 : 0.2, 0xfff2b8, 0xffb24a, 0, 0, 3.5);
      if (!e.cannon && Math.random() < 0.5) this.spawn(mx, my, mz, rnd(0.4), 0.5, rnd(0.4), 0.5, 0.12, 0.5, 0x9a968c, 0x77746e, -0.4, 2.5);
      if (e.cannon) for (let i = 0; i < this.n(5); i++) this.spawn(mx, my, mz, rnd(2), 0.5 + Math.random(), rnd(2), 0.8, 0.5, 1.4, 0x9a968c, 0x6f6c66, -0.5, 2);
    }
    if (isPlayerFoot || e.cannon && s.isPlayer || !this.far(mx, mz, 26)) {
      this.muzzleLight.position.set(mx, my + 0.1, mz);
      this.muzzleLight.color.setHex(magic ? item.color : 0xffc880);
      this.muzzleLight.intensity = this.reducedMotion()?0:e.cannon?60:16;
    }
    this.hitFX(e,e.ex,e.ey,e.ez);
    if(e.pellets&&e.ends)for(let i=0;i<e.pellets.length;i++){
      const p=e.ends[i];
      this.hitFX(e.pellets[i],p.x,p.y,p.z,true);
    }
    if (e.type === 'none' || e.cannon || this.far(e.ex, e.ez, 170)) return;
    const x = e.ex + e.nx * 0.05, y = e.ey + e.ny * 0.05, z = e.ez + e.nz * 0.05;
    if (magic) {
      this.accent('ring',x,y+.025,z,e.pulseRadius||.56,item.color,0,1,0);
      this.accent('star',x,y,z,.66,0xfff0bd);
      const n = this.n(e.pulseRadius ? 32 : 7), speed = (e.pulseRadius ?? 0) / .32 || 2.3;
      for (let i = 0; i < n; i++) {
        const a = i * Math.PI * 2 / n;
        this.spawn(x, y, z, Math.cos(a) * speed, e.pulseRadius ? .55 : rnd(2), Math.sin(a) * speed,
          .32, e.pulseRadius ? .24 : .12, .04, 0xfffbd7, item.color, 0, 0, 2.8);
      }
      return;
    }
    if (e.type === 'ground') {
      if(!this.far(x,z,37))this.accent('slash',x,y+.025,z,.30,0xe7c792,e.nx,e.ny,e.nz);
      for (let i = 0; i < this.n(4); i++) this.spawn(x, y, z, rnd(1.6), 1.5 + Math.random() * 2, rnd(1.6), 0.5 + Math.random() * 0.3, 0.12, 0.36, this.dirt, this.dirt2, 5, 2.5);
      this.spawn(x, y, z, rnd(0.4), 0.7, rnd(0.4), 0.9, 0.25, 0.9, this.dirt, this.dirt2, -0.1, 2);
      this.mark(x, y, z, e.nx, e.ny, e.nz, 0.11);
    } else if (e.type === 'water') {
      this.accent('ring',x,WATER_Y+.061,z,.58,0xafedf4,0,1,0);
      for (let i = 0; i < this.n(5); i++) this.spawn(x, WATER_Y + 0.05, z, rnd(1), 3 + Math.random() * 2.5, rnd(1), 0.45, 0.1, 0.22, 0xe6f2f4, 0x9fc4cc, 10, 1);
    } else if (e.type === 'world') {
      this.mark(x, y, z, e.nx, e.ny, e.nz, e.mat === 1 ? 0.05 : 0.07);
      if (e.mat === 2) {
        this.accent('star',x,y,z,.36,starlight);
        this.accent('slash',x+e.nx*.025,y+e.ny*.025,z+e.nz*.025,.32,ember,e.nx,e.ny,e.nz);
        this.sparks(x, y, z, e.nx, e.ny, e.nz, 5);
      }
      else {
        const c = e.mat === 1 ? 0x8a6a45 : e.mat === 3 ? 0xb8a777 : 0xa9a59b;
        for (let i = 0; i < this.n(4); i++) this.spawn(x, y, z, e.nx * 2 + rnd(1.5), e.ny * 2 + rnd(1.5) + 1, e.nz * 2 + rnd(1.5), 0.45 + Math.random() * 0.3, 0.1, 0.3, c, c, 4, 2.5);
        if (e.mat === 0) this.sparks(x, y, z, e.nx, e.ny, e.nz, 1);
      }
    } else if (e.type === 'vehicle') {
      this.accent('star',x,y,z,.48,starlight);
      this.sparks(x, y, z, e.nx, e.ny, e.nz, 6);
    } else if((e.type==='soldier'||e.type==='beast')&&!this.far(x,z,64)) {
      this.accent('star',x,y,z,e.type==='beast'?.65:.34,e.type==='beast'?0xbdeaff:starlight);
    }
  }

  private collapse(b:Shell) {
    const c=Math.cos(b.yaw),s=Math.sin(b.yaw), gone=b.stage===3;
    if(gone){
      // Remove bullet holes on the vanished walls, leaving nearby cover intact.
      for(let i=0;i<MAXB;i++){
        this.bm.getMatrixAt(i,this.m4);
        const p=this.v.setFromMatrixPosition(this.m4),dx=p.x-b.x,dz=p.z-b.z;
        if(p.y>b.y && p.y<b.y+b.h+.5 && Math.abs(dx*c-dz*s)<b.w/2+.5 && Math.abs(dx*s+dz*c)<b.d/2+.5)
          this.bm.setMatrixAt(i,ZERO);
      }
      this.bm.instanceMatrix.needsUpdate=true;
    }
    if(this.far(b.x,b.z,135))return;
    const n=this.n((gone?23:7)*(this.reducedMotion()?.45:1));
    for(let i=0;i<n;i++){
      const u=rnd(b.w*.54),v=rnd(b.d*.54),x=b.x+u*c+v*s,z=b.z+v*c-u*s;
      const y=b.y+(gone?.5:Math.random()*b.h*.8);
      this.spawn(x,y,z,rnd(1.8),Math.random()*2+.4,rnd(1.8),gone?1.45:.62,.23,gone?2.25:.7,0x9d8770,0xbca995,-.15,1.6);
      this.spawn(x,b.y+b.h*(.35+Math.random()*.53),z,rnd(2),rnd(2),rnd(2),.85,.3,.12,i%2?b.wall:b.roof,17,.3,0,1.7);
    }
  }

  /** Anchor the stream to the displayed hand every frame. The centre line
   * and curling outer tongues each terminate at their own simulated hit. */
  private drawJet(dt:number,m:Match|null) {
    const mesh=this.flames,e=this.jet;
    mesh.count=0;
    if(!e || !m || e.s!==m.player || e.s.state!=='alive' || e.s.vehicle ||
        e.s.slot.def.id!=='emberwake' || this.jetLife<=0){this.jet=undefined;return;}
    const muzzle=this.v;
    if(!this.playerMuzzle?.(muzzle))muzzle.set(e.ox,e.oy-.15,e.oz);
    const mx=muzzle.x,my=muzzle.y,mz=muzzle.z;
    const quiet=this.reducedMotion(),clock=m.time*(quiet?3:10);
    const fade=Math.min(1,this.jetLife/.048);
    this.jetLife-=dt;
    const ends=e.ends!, tongues=this.gr.particleScale>.5?5:3;
    for(let j=0;j<tongues;j++){
      const p=ends[(j*3)%ends.length];
      const dx=(j?p.x:e.ex)-mx,dy=(j?p.y:e.ey)-my,dz=(j?p.z:e.ez)-mz;
      const distance=Math.hypot(dx,dy,dz);
      if(distance<.05)continue;
      this.q.setFromUnitVectors(Z,this.d.set(dx,dy,dz).normalize());
      const n=j?9:22;
      for(let i=0;i<n;i++){
        const u=(i+.5)/n, t=j?.24+u*.76:u;
        const wave=clock*2-t*13+j*2.4, swell=.8+.22*Math.sin(wave);
        const r=(.072+Math.min(distance,14)*t*.052)*swell*fade;
        const curl=r*(j?.43:.17);
        this.v.set(mx+t*dx+curl*Math.cos(wave),my+t*dy+curl*Math.sin(wave*.8),mz+t*dz+curl*Math.sin(wave));
        this.m4.compose(this.v,this.q,this.s.set(r,r*1.24,distance/n*(j?.94:1.65)));
        mesh.setMatrixAt(mesh.count,this.m4);
        const color=j ? (swell>.85?0xff7b1f:0xf04112) : (t<.28?0xfff4ad:0xffbc34);
        mesh.setColorAt(mesh.count++,this.c.setHex(color).multiplyScalar(quiet?1.15:1.7));
      }
    }
    mesh.instanceMatrix.needsUpdate=true;
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    if(!quiet){this.muzzleLight.position.set(mx,my,mz); this.muzzleLight.color.setHex(0xff8635);this.muzzleLight.intensity=8*fade;}
  }

  private burn(dt:number,m:Match|null) {
    this.buildingFire.update(m,this.cam,this.reducedMotion());
    this.fireT-=dt;
    if(!m?.destruction || this.fireT>0)return;
    this.fireT=.105;
    const quiet=this.reducedMotion();
    for(const f of m.destruction.fires.values()){
      const {x,y,z,target:b}=f;
      if(this.far(x,z,190))continue;
      const big='solids' in b;
      const size=(big?1.22:.57)*Math.min(1,f.life+.05);
      const count=this.n(quiet?1:big?3:2);
      for(let i=0;i<count;i++){
        const u=x+rnd(size*.6),v=z+rnd(size*.6);
        this.spawn(u,y-.15,v,.38+rnd(.4),1.5+Math.random()*1.6,rnd(.4),.65,size*.76,.12,0xffbe31,0xef3611,-.6,.75,quiet?1.12:1.85,1.5);
        if(!quiet && i<2)this.spawn(u,y,v,rnd(1.3),3+Math.random()*2,rnd(1.3),1.1,.085,.023,0xffec85,0xf45416,-.2,.75,2);
      }
      const crown=big?b.y+b.h+.58:y+.55;
      this.spawn((big?b.x:x)+rnd(.6),crown,(big?b.z:z)+rnd(.6),.84+rnd(.5),2.5,.32,big?3.4:1.25,size*.58,size*2.65,0x423936,0x85807c,-.18,.28);
      if(big){
        const side=Math.sin(b.id*2.4),rx=b.x+Math.cos(b.yaw)*b.w*.28*side,rz=b.z-Math.sin(b.yaw)*b.w*.28*side;
        if(!quiet)this.spawn(rx+rnd(.53),crown,rz+rnd(.53),.43,3.7,.32,1.32,.13,.035,0xffc249,0xf54b13,-.35,.67,1.65,1.8);
      }
    }
  }

  /** Leave a small dark mark where a round struck. Oldest marks are reused. */
  private mark(x: number, y: number, z: number, nx: number, ny: number, nz: number, size: number) {
    if (this.far(x, z, 70)) return;
    const i = this.bi; this.bi = (this.bi + 1) % MAXB;
    this.d.set(nx, ny, nz);
    if (this.d.lengthSq() < 0.5) this.d.set(0, 1, 0);
    this.q.setFromUnitVectors(Z, this.d.normalize());
    const sc = size * (0.8 + Math.random() * 0.5);
    this.m4.compose(this.v.set(x, y, z), this.q, this.s.set(sc, sc * (0.8 + Math.random() * 0.4), 0.012));
    this.bm.setMatrixAt(i, this.m4);
    this.bm.instanceMatrix.needsUpdate = true;
  }

  explosion(x: number, y: number, z: number, r: number) {
    const k = r / 9;
    const quiet=this.reducedMotion();
    if (this.terrainH) {
      const gy = this.terrainH(x, z);
      if (y - gy < 2.5 && gy > 0.1) {
        const i = this.di; this.di = (this.di + 1) % MAXD;
        const sc = r * (0.55 + Math.random() * 0.2);
        this.m4.compose(this.v.set(x, gy + 0.04, z), this.q.setFromAxisAngle(this.d.set(0, 1, 0), Math.random() * 6), this.s.set(sc, 0.02, sc * (0.8 + Math.random() * 0.4)));
        this.dm.setMatrixAt(i, this.m4);
        this.dm.instanceMatrix.needsUpdate = true;
      }
    }
    this.boomLight.position.set(x, y + 1.5, z);
    this.boomLight.intensity = quiet?0:260*k;
    if (this.far(x, z, 320)) return;
    this.accent('star',x,y+.6,z,Math.min(4.1,r*.61),starlight);
    this.accent('ring',x,y+.19,z,Math.min(8,r*.85),ember,0,1,0);
    if(this.gr.particleScale>.5&&!quiet)this.accent('slash',x,y+.9,z,Math.min(4.6,r*.63),0xff9c59);
    this.spawn(x, y + 0.6, z, 0, 0, 0, 0.11, 2.5 * k, (quiet?3.5:8) * k, 0xfffbe0, 0xffc860, 0, 0, quiet?1:5);
    // shock ring racing outwards along the ground
    for (let i = 0; i < this.n(16); i++) { const a = (i / 16) * 6.28; this.spawn(x, y + 0.15, z, Math.cos(a) * 22 * k, 0.2, Math.sin(a) * 22 * k, 0.28, 0.5 * k, 1.5 * k, 0xe9e4d8, 0xb9b2a2, 0, 5); }
    // embers that keep glowing as they fall
    for (let i = 0; i < this.n(14); i++) { const a = Math.random() * 6.28, sp = 3 + Math.random() * 8; this.spawn(x, y + 0.5, z, Math.cos(a) * sp, 5 + Math.random() * 9, Math.sin(a) * sp, 1.1 + Math.random() * 0.9, 0.1, 0.04, 0xffd070, 0xff5a1c, 12, 0.5, 3); }
    // clods of earth thrown up
    for (let i = 0; i < this.n(10); i++) { const a = Math.random() * 6.28, sp = 2 + Math.random() * 6; this.spawn(x, y + 0.2, z, Math.cos(a) * sp, 6 + Math.random() * 7, Math.sin(a) * sp, 1.3 + Math.random() * 0.6, 0.3 * k, 0.22 * k, this.dirt2, this.dirt2, 16, 0.3); }
    for (let i = 0; i < this.n(14); i++) {
      const a = Math.random() * 6.28, sp = 2 + Math.random() * 5 * k;
      this.spawn(x, y + 0.4, z, Math.cos(a) * sp, 2 + Math.random() * 5 * k, Math.sin(a) * sp, 0.35 + Math.random() * 0.35, 1.3 * k, 2.4 * k, 0xffc24a, 0x53301c, 1, 3, 2.6);
    }
    for (let i = 0; i < this.n(18); i++) {
      const a = Math.random() * 6.28, sp = Math.random() * 3 * k;
      this.spawn(x + rnd(1.5), y + 0.8 + Math.random() * 1.5, z + rnd(1.5), Math.cos(a) * sp, 1.5 + Math.random() * 3.5, Math.sin(a) * sp, 1.6 + Math.random() * 2, 1.4 * k, 4.2 * k, 0x4a4641, 0x8a8782, -0.6, 1.3);
    }
    for (let i = 0; i < this.n(18); i++) {
      const a = Math.random() * 6.28, sp = 5 + Math.random() * 11;
      this.spawn(x, y + 0.3, z, Math.cos(a) * sp, 4 + Math.random() * 10, Math.sin(a) * sp, 0.9 + Math.random() * 0.8, 0.16, 0.1, 0x2e2a25, 0x2e2a25, 17, 0.4);
    }
    for (let i = 0; i < this.n(12); i++) {
      const a = (i / 12) * 6.28;
      this.spawn(x, y + 0.2, z, Math.cos(a) * 9 * k, 0.6, Math.sin(a) * 9 * k, 0.8, 0.8 * k, 2.6 * k, 0xb9a882, 0xa5987a, 0, 4);
    }
  }

  stroke(actor:Soldier,hand:number) {
    const {pos:{x,z},yaw,gait}=actor;
    const side=hand?1:-1, c=Math.cos(yaw), s=Math.sin(yaw);
    // Splash events run before rendering, including on simulation ticks
    // with no draw. Reconstruct the entry point from this swimmer's reach.
    const f=FIGURE[CLASS_CHARACTER[actor.cls]], span=f.arm+f.fore;
    const drive=THREE.MathUtils.smoothstep(gait.speed,.14,1.85)*Math.max(0,gait.forward);
    const lane=side*(f.shoulder+span*(.29-.235*drive));
    const reach=.61*span+drive*(.44*f.torso+.36*span);
    const px=x+lane*c-reach*s, pz=z-lane*s-reach*c;
    const handY=actor.pos.y+1.14;
    if(handY<WATER_Y-.16){
      for(let i=0;i<this.n(4);i++){
        const rise=.58+i*.14;
        this.spawn(px+rnd(.08),handY,pz+rnd(.08),rnd(.13),rise,rnd(.13),
          Math.min(1.3,(WATER_Y-handY)/rise),.028,.066,0xd8ffff,0x63bbca,0,.15);
      }
      return;
    }
    if(hand===0&&!this.far(px,pz,16))this.accent('ring',px,WATER_Y+.052,pz,.44,0x90dfe5,0,1,0);
    for(let i=0;i<this.n(3);i++)
      this.spawn(px,WATER_Y+.04,pz,side*.47*c+rnd(.32),1.05+i*.27,-side*.47*s+rnd(.32),
        .34,.055,.115,0xe6f2f4,0x9fc4cc,8,1);
  }

  private drawElements(m:Match|null,cam:THREE.Camera){
    if(!m||m.over||this.reducedMotion()){
      this.statuses.length=0;
      this.elementArt.clear();
      return;
    }
    this.elementArt.begin(cam);
    for(let i=this.statuses.length-1;i>=0;i--){
      const {target,name,start,last,life}=this.statuses[i];
      const frost=name==='Frost',age=m.time-start,since=m.time-last;
      const soldier='spawnCount' in target;
      if(age<0||since>=(name==='Shock'?4:frost?2.4:1.6)||target.hp<=0||elementLife(target)!==life||
          (soldier&&(target.state!=='alive'||target.vehicle))||this.far(target.pos.x,target.pos.z,56)){
        this.statuses.splice(i,1);
        continue;
      }
      const distance=cam.position.distanceTo(target.pos);
      if(distance<1.25)continue;
      const size=soldier?1:'spec' in target?THREE.MathUtils.clamp(target.spec.radius*1.5,1,2.5):2.5;
      const time=frost?(since>=2?since:Math.min(age,1.8)+Math.max(0,since-1.8))
        :Math.min(age,.38)+Math.max(0,since-.38);
      const fade=THREE.MathUtils.smoothstep(distance,1.25,2.7);
      if(name==='Shock'){
        this.elements.draw(name,since,target.pos,.83*size,soldier?target.bodyHeight*.56:size,fade);
        continue;
      }
      // Infantry are tagged, not immobilized. Leave their upper silhouette clear.
      this.elements.draw(name,time,target.pos,(frost?.83:.72)*size,
        (frost?(soldier?.51:.76):.78)*size,fade*.94);
    }
    this.elementArt.finish();
  }

  update(dt: number, cam: THREE.Camera, m: Match | null, fleet=m?.vehicles) {
    this.cam.copy(cam.position);
    this.drawElements(m,cam);
    this.magic.update(dt,cam);
    this.gunFX.update(dt);
    this.fireArt.begin(cam);
    if(this.reducedMotion())this.emberImpacts.length=0;
    for(let i=this.emberImpacts.length-1;i>=0;i--){
      const impact=this.emberImpacts[i];
      this.fireSpells.emberImpact(impact.pos,impact.age,impact.bonus);
      impact.age+=dt;
      if(impact.age>=(impact.bonus?.77:.5))this.emberImpacts.splice(i,1);
    }
    this.missiles.count = 0;
    if (m?.missiles?.length) {
      const reduced = this.reducedMotion(), spacing = reduced ? 2.8 : this.gr.particleScale < .6 ? 1.15 : .74;
      for (const shot of m.missiles) {
        const { pos, dir, range } = shot;
        if (this.far(pos.x, pos.z, 330) || this.missiles.count === this.missiles.instanceMatrix.count) continue;
        this.m4.compose(pos, this.q.setFromUnitVectors(Z, dir), this.s.setScalar(1));
        this.missiles.setMatrixAt(this.missiles.count++, this.m4);
        if(!reduced&&shot.aircraft?.type==='heli'&&this.missiles.count<=12){
          this.fireSpells.flare(pos,dir,m.time,1.15,.94);
        }
        // Space the puffs by distance, so a slow device sees the same connected trail.
        let next = Math.min(this.trailAt.get(shot) ?? range, range + 12);
        while (next >= range) {
          const d = next - range + 1.6;
          this.spawn(pos.x - dir.x*d, pos.y - dir.y*d, pos.z - dir.z*d,
            0, .45, 0, reduced ? .22 : .62, .43, 1.2, 0xffe0ab, 0xb4b7ae, -.16, .3);
          next -= spacing;
        }
        this.trailAt.set(shot, next);
        this.spawn(pos.x - dir.x*.7, pos.y - dir.y*.7, pos.z - dir.z*.7, 0, 0, 0,
          .085, .37, .09, 0xfffbaf, 0xff682a, 0, 0, reduced ? 1 : 3);
      }
      this.missiles.instanceMatrix.needsUpdate = true;
    }
    this.fireArt.finish();
    if (this.playerShot) {
      if (m?.player === this.playerShot.s) this.onShot(this.playerShot);
      this.playerShot = null;
    }
    this.muzzleLight.intensity = Math.max(0, this.muzzleLight.intensity - dt * 320);
    this.boomLight.intensity = Math.max(0, this.boomLight.intensity - dt * 900);
    this.drawJet(dt,m);
    this.burn(dt,m);

    // ambient emitters
    this.ambT -= dt;
    if (this.ambT <= 0) {
      this.ambT = 0.22;
      for (const sm of this.smokers) {
        if (sm.shell?.stage===3) continue;
        if (this.far(sm.x, sm.z, sm.kind === 'steam' ? 700 : 330)) continue;
        if (sm.kind === 'steam') { if (Math.random() < 0.5) this.spawn(sm.x + rnd(6), sm.y, sm.z + rnd(6), 1.2 + rnd(0.5), 2.2, 0.4, 9, 7, 22, 0xe8e8e4, 0xd6d8da, -0.08, 0.2); }
        else if (sm.kind === 'chimney') {
          if (Math.abs(sm.x-cam.position.x)+Math.abs(sm.z-cam.position.z)<195 && this.gr.q.detail) {
            const dark=this.gr.look.night.value>.4;
            const breeze=lab?living.windAt(sm.x,sm.z):0;
            this.spawn(sm.x, sm.y, sm.z, .65+breeze*.57, 1.25, .24+breeze*.14, 4.3, .22, 1.64, dark?0x393647:0xa39a92, dark?0x585575:0xddd3c8, -.03, .14);
          }
        }
        else if (sm.kind === 'stack') this.spawn(sm.x + rnd(0.4), sm.y, sm.z + rnd(0.4), 1.6 + rnd(0.3), 2.6, 0.5, 7, 1.6, 7, 0x6f6c68, 0xb4b6b6, -0.12, 0.25);
        else {
          this.spawn(sm.x + rnd(0.5), sm.y, sm.z + rnd(0.5), 0.9 + rnd(0.3), 1.9, 0.3, 4, 0.7, 3.4, 0x2f2c29, 0x77736e, -0.15, 0.3);
          if (Math.random() < 0.6) this.spawn(sm.x + rnd(0.6), sm.y - 0.5, sm.z + rnd(0.6), 0, 1.3, 0, 0.45, 0.5, 0.15, 0xffb040, 0xd8401c, -1, 0, 2.4);
        }
      }
      if (m) for (const c of m.smokes) {
        if (this.far(c.x, c.z, 260)) continue;
        if(c.closure) {
          if(this.far(c.x,c.z,100)) continue;
          this.spawn(c.x+rnd(0.6),c.y+0.04,c.z+rnd(0.5),0.64,1.8,0,2.3,0.65,1.94,0x50413c,0x989799,-0.09,0.3);
          for(let i=0;i<this.n(3);i++) this.spawn(c.x+rnd(1.1),c.y-0.81,c.z+rnd(1.1),0,1.42,0,0.72,0.75,0.14,0xff9e23,0xef4319,-1,0,1.15);
          continue;
        }
        const k = c.life < 4 ? c.life / 4 : 1;
        for (let i = 0; i < this.n(4); i++) {
          const a = Math.random() * 6.28, rr = Math.random() * c.r * 0.75;
          this.spawn(c.x + Math.cos(a) * rr, c.y - 1.2 + Math.random() * 2.6, c.z + Math.sin(a) * rr, rnd(0.5) + 0.3, 0.25 + Math.random() * 0.4, rnd(0.5), 2.6, 3.2 * k, 6.5 * k, 0xe4e6e3, 0xbfc3c1, -0.05, 0.6);
        }
      }
      if (fleet) for (const v of fleet) {
        if(v.mech && !v.alive)continue;
        if (this.far(v.pos.x, v.pos.z, 200)) continue;
        if (!v.alive || v.hp < v.spec.hp * 0.35) this.spawn(v.pos.x + rnd(0.6), v.pos.y + 1.6, v.pos.z + rnd(0.6), rnd(0.4) + 0.8, 2.2, rnd(0.4), 2.6, 0.6, 2.8, 0x2b2927, 0x6c6965, -0.2, 0.4);
        if (!v.alive && Math.random() < 0.5) this.spawn(v.pos.x + rnd(0.9), v.pos.y + 1.2, v.pos.z + rnd(0.9), 0, 1.5, 0, 0.5, 0.7, 0.2, 0xffb040, 0xd8401c, -1, 0, 2.4);
        // damage shows in stages: thin grey smoke first, black smoke when critical (above)
        if (v.alive && v.hp < v.spec.hp * 0.65 && v.hp >= v.spec.hp * 0.35 && Math.random() < 0.5) this.spawn(v.pos.x + rnd(0.5), v.pos.y + 1.5, v.pos.z + rnd(0.5), rnd(0.3) + 0.5, 1.6, rnd(0.3), 1.8, 0.4, 1.6, 0x8a8782, 0xb4b2ae, -0.2, 0.5);
        const crewed = v.alive && !!v.seats[0];
        if (crewed && v.spec.move === 'ground' && !v.afloat && !this.far(v.pos.x, v.pos.z, 90)) {
          // exhaust from the rear, heavier under throttle
          const ex = v.pos.x + Math.sin(v.yaw) * (v.spec.hz + 0.1) + Math.cos(v.yaw) * 0.6, ez = v.pos.z + Math.cos(v.yaw) * (v.spec.hz + 0.1) - Math.sin(v.yaw) * 0.6;
          if (Math.random() < 0.35 + Math.abs(v.throttle) * 0.5) this.spawn(ex, v.pos.y + 0.7, ez, Math.sin(v.yaw) * 1.5 + rnd(0.3), 0.6, Math.cos(v.yaw) * 1.5 + rnd(0.3), 0.9, 0.15, 0.7 + Math.abs(v.throttle) * 0.5, v.type === 'tank' || v.type === 'apc' ? 0x3a3835 : 0x6f6c68, 0x9a9792, -0.3, 1.5);
        }
        if (v.alive && v.type === 'heli' && v.alt < 9 && v.alt > 0.3 && Math.abs(v.lift) + Math.abs(v.speed) > 0.2 && this.terrainH) {
          // rotor wash: dust or spray pushed out in a ring under a low helicopter
          const gy = this.terrainH(v.pos.x, v.pos.z), wet = gy < WATER_Y + 0.1;
          for (let i = 0; i < this.n(3); i++) { const a = Math.random() * 6.28, rr = 3 + Math.random() * 3; this.spawn(v.pos.x + Math.cos(a) * rr, Math.max(gy, WATER_Y) + 0.2, v.pos.z + Math.sin(a) * rr, Math.cos(a) * 7, 0.6, Math.sin(a) * 7, 0.9, 0.6, 2.2, wet ? 0xe6f2f4 : this.dirt, wet ? 0xa8c8ce : this.dirt2, -0.2, 2); }
        }
        if (v.alive && (v.type === 'boat'||v.afloat) && Math.abs(v.speed) > 2 && !this.far(v.pos.x,v.pos.z,115)) {
          // bow spray and a V-shaped wake
          const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), rx = Math.cos(v.yaw), rz = -Math.sin(v.yaw);
          for (const sd of [-1, 1]) this.spawn(v.pos.x + fx * v.spec.hz * 0.8 + rx * sd * 0.9, WATER_Y + 0.15, v.pos.z + fz * v.spec.hz * 0.8 + rz * sd * 0.9, rx * sd * 3 - fx * 2, 1.6 + Math.random(), rz * sd * 3 - fz * 2, 0.7, 0.3, 0.9, 0xf2f8f9, 0xb6d2d8, 8, 1);
          for (const sd of [-1, 1]) this.spawn(v.pos.x - fx * v.spec.hz + rx * sd * 0.8, WATER_Y + 0.06, v.pos.z - fz * v.spec.hz + rz * sd * 0.8, rx * sd * 1.6, 0.05, rz * sd * 1.6, 1.8, 0.5, 1.6, 0xe6f2f4, 0x9fc4cc, 0, 0.6);
        }
        // Watercraft already emit a wake. Aircraft should never trail ground
        // dust at altitude, and distant wheels don't need a second emitter.
        if (v.alive && v.spec.move==='ground' && !v.afloat && Math.abs(v.speed) > 4 && !this.far(v.pos.x,v.pos.z,85) && !(m && v.seats.includes(m.player))) {
          const wet = v.pos.y < 0.2;
          const bx = v.pos.x + Math.sin(v.yaw) * v.spec.hz, bz = v.pos.z + Math.cos(v.yaw) * v.spec.hz;
          const strength=Math.min(1,Math.abs(v.speed)/14);
          for (let i = 0; i < this.n(2); i++) this.spawn(bx + rnd(1), v.pos.y + 0.24, bz + rnd(1), rnd(1), 0.6 + Math.random()*strength, rnd(1), wet ? 0.5 : 0.95, 0.27, wet ? 0.72 : 0.45+strength, wet ? 0xe6f2f4 : this.dirt, wet ? 0xa8c8ce : this.dirt2, wet ? 9 : -0.1, 1.5);
        }
      }
    }

    // particles
    const p = this.p, amb = Math.max(0.2, this.gr.ambientK);
    let particles = 0;
    for (let i = 0; i < MAXP; i++) {
      if (!this.alive[i]) continue;
      const o = i * STRIDE;
      p[o + 6] -= dt;
      if (p[o + 6] <= 0) { this.alive[i] = 0; continue; }
      const dr = Math.max(0, 1 - p[o + 17] * dt);
      p[o + 3] *= dr; p[o + 4] = p[o + 4] * dr - p[o + 16] * dt; p[o + 5] *= dr;
      p[o] += p[o + 3] * dt; p[o + 1] += p[o + 4] * dt; p[o + 2] += p[o + 5] * dt;
      const t = 1 - p[o + 6] / p[o + 7];
      const sc = (p[o + 8] + (p[o + 9] - p[o + 8]) * t) * (t > 0.7 ? (1 - t) / 0.3 : 1);
      this.q.setFromAxisAngle(AXIS, p[o + 18] + p[o + 19] * t);
      this.m4.compose(this.v.set(p[o], p[o + 1], p[o + 2]), this.q, this.s.set(sc, sc * p[o + 21], sc));
      this.pm.setMatrixAt(particles, this.m4);
      // glowing particles ignore the day/night dimming and exceed white so they bloom
      const gl = p[o + 20] > 0 ? (p[o + 20] * (1 - t * 0.7)) / amb : 1;
      this.pm.setColorAt(particles++, this.c2.setRGB((p[o + 10] + (p[o + 13] - p[o + 10]) * t) * gl, (p[o + 11] + (p[o + 14] - p[o + 11]) * t) * gl, (p[o + 12] + (p[o + 15] - p[o + 12]) * t) * gl));
    }
    submitInstances(this.pm, particles);
    (this.pm.material as THREE.MeshBasicMaterial).color.setScalar(this.gr.ambientK);

    // tracers
    const tr = this.tr;
    let tracers = 0;
    for (let i = 0; i < MAXT; i++) {
      if (!this.tAlive[i]) continue;
      const o = i * TRACER_STRIDE;
      tr[o + 7] += tr[o + 9] * dt;
      const head = Math.min(tr[o + 6], tr[o + 7]), tail = Math.max(0, tr[o + 7] - 6.5);
      if (tail >= tr[o + 6]) { this.tAlive[i] = 0; continue; }
      const mid = (head + tail) / 2;
      this.d.set(tr[o + 3], tr[o + 4], tr[o + 5]);
      this.q.setFromUnitVectors(Z, this.d);
      this.m4.compose(this.v.set(tr[o] + tr[o + 3] * mid, tr[o + 1] + tr[o + 4] * mid, tr[o + 2] + tr[o + 5] * mid), this.q, this.s.set(tr[o + 8], tr[o + 8], Math.max(0.1, head - tail)));
      this.tm.setMatrixAt(tracers, this.m4);
      this.tm.setColorAt(tracers++, this.c.fromArray(tr, o + 10));
    }
    submitInstances(this.tm, tracers);
    this.shapes.update(dt,cam);
  }
}

function rnd(a: number) { return (Math.random() - 0.5) * 2 * a; }
