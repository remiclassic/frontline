import * as THREE from 'three/webgpu';
import { clamp, hash2 } from '../core/math';
import { worldMat } from '../render/Look';
import { MAT_METAL, MAT_STONE, type Collider, type ColliderWorld } from './Colliders';
import { GeoAcc, UNIT } from './Geo';
import type { NavGrid } from './NavGrid';

export type ReachWork = 'bridge' | 'city' | 'gate';
const brass = 0xcd934a, iron = 0x353847, black = 0x272634, rust = 0x834733;
const light = new THREE.Color(3.1,1.43,.34);
const halfTurn = Math.PI/2;

/** One reusable split deck and two collapsible obstacles. Displacement is
 * driven by contact with the creature. Rubble continues under gravity after
 * the strike and settles outside the newly opened infantry lane. */
export class ReachWorks {
  private view = new THREE.Group();
  private opened = new Set<ReachWork>();
  private bodies: Collider[] = [];
  private blockers = new Map<ReachWork, {body?:Collider, cells:number[]}>();
  private leaves: THREE.Mesh[] = [];
  private partialDeck: Collider[] = [];
  private extension = 0;
  private fragments: {
    mesh: THREE.Mesh, home: THREE.Vector3, key: 'city'|'gate',
    landing: THREE.Vector3, tilt:number, delay:number, speed:number, lift:number
  }[] = [];
  private falls = new Map<'city'|'gate',number>();

  constructor(parent:THREE.Group, private col:ColliderWorld, private nav:NavGrid) {
    this.view.name='Titan’s Reach · engineering works';
    parent.add(this.view);
    this.deck();
    this.gate();
    this.roadblock();
    this.reset();
  }
  private mesh(a:GeoAcc, x:number, y:number, z:number) {
    const mesh=new THREE.Mesh(a.build(),worldMat);
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.position.set(x,y,z);
    this.view.add(mesh);
    return mesh;
  }

  private deck() {
    for(const s of [-1,1]) {
      const a=new GeoAcc();
      // Ribbed plates telescope from both stone abutments. Their outer
      // edges are already flush with the surveyed ground before deployment.
      a.box(15*s,-.56,0,30,.96,14,iron);
      for(let i=0;i<12;i++) {
        const x=(i+.5)*2.5*s;
        a.box(x,-.084,0,2.445,.168,13.6,i%2?0x67646a:0x777478);
        for(const side of [-1,1]) {
          a.box(x,-.89,side*6.64,2.477,1.5,.9,iron);
          a.box(x,.013,side*5.87,2.21,.037,.15,brass);
          if (i%2) a.box(x,.56,side*6.84,.36,1.36,.35,brass)
            .box(x,1.25,side*6.84,.41,.2,.41,light);
          a.box(x,-.89,side*7.13,.28,.26,.083,light);
        }
      }
      for(const side of [-1,1]) {
        a.box(15*s,1.13,side*6.84,30,.21,.24,iron);
        a.box(15*s,.39,side*6.84,30,.105,.14,rust);
        a.prim(UNIT.cyl,15*s,-1.17,side*4.8,1.25,30,1.25,brass,0,0,halfTurn);
      }
      this.leaves.push(this.mesh(a,-205-s*30,32.2,0));
    }
  }
  private fragment(key:'city'|'gate', a:GeoAcc, x:number, y:number, z:number, side:number, lift=0) {
    const i=this.fragments.length, mesh=this.mesh(a,x,y,z);
    const scatter=hash2(i,17,10);
    const landing=new THREE.Vector3(
      x+3+scatter*9, (key==='city'?32:59)+.4+hash2(i,31,2)*1.4,
      (key==='city'?24:0)+side*(10+hash2(i,5,1)*3));
    // The long pieces roll lengthwise along the pile, clear of the open road.
    if(lift) landing.set(8,33.7,24+side*11.5);
    this.fragments.push({key,mesh,home:mesh.position.clone(),landing,lift,tilt:side*(.9+scatter),
      delay:.21*hash2(i,7,3),speed:2+4*scatter});
  }
  private gate() {
    // Separate bronze-clad sections split about the centre seam. The lock
    // on each face rides with the adjacent leaf instead of hanging in space.
    for (const s of [-1,1]) for(let i=0;i<4;i++) for(let j=0;j<2;j++) {
      const a=new GeoAcc(), y=59+3.25+i*6.5, z=s*(3+6*j);
      a.box(0,0,0,2.92,6.46,5.94,black);
      for(const face of [-1,1]) {
        for(let k=-2;k<=2;k++) a.box(face*1.5,0,k*1.16,.23,6.1,1.11,k%2?0x604034:0x744e38);
        for (const d of [-1,1]) {
          a.box(1.66*face,0,d*2.73,.33,6.48,.49,iron);
          a.box(1.67*face,d*2.89,0,.42,.68,6,iron);
          a.box(1.9*face,d*2.82,0,.08,.11,5.91,brass);
          for(const k of [-1,1]) a.prim(UNIT.cyl,face*1.94,d*2.82,k*2.33,.35,.12,.35,brass,0,0,halfTurn);
        }
        a.box(face*1.72,0,0,.3,.55,7.15,brass,s*(i%2?-.765:.765));
        if(j===0 && i===1) a.prim(UNIT.cyl16,face*1.99,0,-s*1.17,3.82,.53,3.82,iron,0,0,halfTurn)
          .prim(UNIT.cyl,face*2.29,0,-s*1.17,3.1,.19,3.1,brass,0,0,halfTurn)
          .box(face*2.42,0,-s*1.17,.21,1.52,1.52,light,.785);
      }
      this.fragment('gate',a,380,y,z,s);
    }
  }
  private roadblock() {
    for (const s of [-1,1]) {
      for(let j=0;j<5;j++) {
        const a=new GeoAcc();
        for(let i=0;i<4;i++)a.box(hash2(j,i,2)-.5,(i-1.5)*.91,0,4.7,.92,4.1,
          [0x736d69,0xae9181,0x635962,0x938270][i],.11*s,hash2(j,i,5)*.29);
        this.fragment('city',a,.85*(j%2),33.75+(j>2?3.2:0),24+s*(1.93+(j%3)*3.94),s);
      }
      const pine=new GeoAcc();
      pine.prim(UNIT.cyl,-.2,0,0,.83,12,.88,0x543829,1.44);
      for(const d of [-1,1])pine.prim(UNIT.cyl,-.2,d*.783,d*5.96,.73,.04,.75,0xcf995b,1.44);
      for(let k=-1;k<=1;k++)pine.prim(UNIT.cyl,0,.49,k*3,.3,2.1,.26,0x654233,.77,.4)
        .prim(UNIT.cyl,0,1.25,k*3+.735,.25,.04,.22,0xe4b678,.77,.4);
      this.fragment('city',pine,-2.74,33.32,24+s*6,s,.74);
    }
    const wreck=new GeoAcc();
    wreck.box(0,0,0,2.6,1.44,5.44,0x525641,.12).box(.1,.96,-1,2.3,1.36,2.29,rust,.12)
      .box(.1,1.07,-1,2.34,.85,2.31,black,.12);
    for(const s of [-1,1]){
      // Broken cargo rails and a bent cab frame silhouette the wreck against the masonry.
      wreck.box(s*1.26,.72,1.42,.16,.2,2.41,0x986040,.12)
        .box(s*1.26,1.09,1.1,.16,.21,1.82,0xbc894d,-.19)
        .box(.1+s*1.17,1.06,-1,.09,.97,.12,iron,.41)
        .box(s*1.34,.64,-2.43,.14,.22,.27,light);
      for(const d of [-1,1]){
        wreck.box(s*1.34,.8,1.44+d*.98,.13,1.06,.14,iron,.12)
          .prim(UNIT.cyl,1.26*s,-.58,1.62*d,1.38,.51,1.38,black,0,0,halfTurn)
          .prim(UNIT.cyl,s*1.52,-.58,1.62*d,.86,.06,.86,iron,0,0,halfTurn)
          .prim(UNIT.cyl,s*1.55,-.58,1.62*d,.32,.05,.32,brass,0,0,halfTurn);
      }
    }
    this.fragment('city',wreck,-1.6,36.55,24,1,1.35);
  }

  isOpen(key:ReachWork) {return this.opened.has(key);}
  progress(key:ReachWork,fraction:number) {
    if(this.isOpen(key))return;
    const p=clamp(fraction,0,1);
    if(key==='bridge') {
      // Concurrent requests share the same irreversible extension. Keep
      // the support under the rendered edge, without per-tick grid rebakes.
      const length=Math.max(this.extension,p*30);
      for(const leaf of this.leaves) {leaf.visible=length>0;leaf.scale.x=Math.max(.001,length/30);}
      if(length-this.extension>=.25 || length>=30) {
        this.extension=length;
        for (const c of this.partialDeck)this.col.remove(c);
        this.partialDeck.length=0;
        for (const side of [-1,1]) {
          this.partialDeck.push(this.col.addBox(-205+side*(30-length/2),0,length/2,7,0,31.1,32.2,MAT_METAL));
        }
      }
    } else for(const f of this.fragments) if(f.key===key) {
      const side=Math.sign(f.tilt);
      f.mesh.position.copy(f.home);
      f.mesh.position.x+=p*(key==='gate'?.37:1.2);
      f.mesh.position.y+=p*f.lift;
      f.mesh.position.z+=p*side*(key==='gate'?.48:1.1);
      f.mesh.rotation.set(p*side*.036,0,p*.04);
    }
  }
  open(key:ReachWork) {
    if(this.isOpen(key))return;
    this.progress(key,1);
    this.opened.add(key);
    const b=this.blockers.get(key)!;
    this.nav.removeDynamic(b.cells);
    if(b.body)this.col.remove(b.body);
    this.blockers.delete(key);
    if(key==='bridge'){
      for(const c of this.partialDeck)this.col.remove(c);
      this.partialDeck.length=0;
      this.bodies.push(this.col.addBox(-205,0,30,7,0,31.1,32.2,MAT_METAL));
      for(const s of [-1,1])this.bodies.push(this.col.addBox(-205,s*6.84,30,.15,0,32.15,33.46,MAT_METAL));
    } else {
      // The same side piles that remain visible provide real cover.
      const x=key==='gate'?388:8, y=key==='gate'?59:32, z=key==='gate'?0:24;
      for(const s of [-1,1]) {
        this.bodies.push(this.col.addBox(x,z+s*11.5,4.5,2.27,0,y-.3,y+2.28,MAT_STONE));
        this.rubble.push(this.nav.addDynamic(x,z+s*11.5,4.5,2.27,0));
      }
      this.falls.set(key,0);
    }
  }
  private rubble:number[][]=[];
  update(dt:number) {
    for(const [key,t] of this.falls) {
      let done=true;
      for(const f of this.fragments) if(f.key===key) {
        const elapsed=Math.max(0,t+dt-f.delay);
        const startY=f.home.y+f.lift;
        const duration=(f.speed+Math.sqrt(f.speed**2+19.62*(startY-f.landing.y)))/9.81;
        const p=Math.min(1,elapsed/duration);
        const side=Math.sign(f.tilt),gate=key==='gate';
        const pos=f.mesh.position.copy(f.home).lerp(f.landing,p);
        pos.x+=(1-p)*(gate?.37:1.2);
        pos.z+=(1-p)*side*(gate?.48:1.1);
        const bounce=Math.max(0,elapsed-duration);
        pos.y=p<1 ? startY+elapsed*(f.speed-4.905*elapsed) :
          f.landing.y+Math.abs(Math.sin(bounce*11))*Math.exp(-5*bounce)*.93;
        f.mesh.rotation.set((1-p)*side*.036+(f.lift?0:p*f.tilt),p*(f.lift?side*halfTurn:f.speed),(1-p)*.04+p*1.52);
        if(bounce<.88)done=false;
      }
      if(done)this.falls.delete(key);else this.falls.set(key,t+dt);
    }
  }
  reset() {
    this.opened.clear();
    this.falls.clear();
    this.extension=0;
    for(const c of this.partialDeck)this.col.remove(c);
    this.partialDeck.length=0;
    for(const c of this.bodies)this.col.remove(c);
    this.bodies.length=0;
    for(const cells of this.rubble)this.nav.removeDynamic(cells);
    this.rubble.length=0;
    for(const b of this.blockers.values()){
      if(b.body)this.col.remove(b.body);
      this.nav.removeDynamic(b.cells);
    }
    this.blockers.clear();
    this.blockers.set('bridge',{cells:this.nav.addDynamic(-205,0,29,8,0)});
    this.blockers.set('gate',{cells:this.nav.addDynamic(380,0,2,12,0),body:this.col.addBox(380,0,2,12,0,58.8,85,MAT_METAL)});
    this.blockers.set('city',{cells:this.nav.addDynamic(0,24,3,12,0),body:this.col.addBox(0,24,3,12,0,31.8,38.5,MAT_STONE)});
    for(const key of this.blockers.keys())this.progress(key,0);
  }
}
