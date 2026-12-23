import {arcade} from './InnArcade';
import * as THREE from 'three/webgpu';
import type { Game } from '../../Game';
import { GeoAcc, release } from '../../world/Geo';
import { InnArt, beam, glass, linen } from './InnArt';
import { FLOOR, INN, ROOMS } from './InnPlan';
import { SuiteShell } from './InnRooms';
import { structure, rooftop } from './InnStructure';
import { contactShade, courtyard, restaurant } from './InnDining';

/** A single collidable landmark in the ordinary camp scene. No separate
 * background map, renderer or transition is needed at the front door. */
export class Inn {
  readonly art:InnArt;
  readonly root=new THREE.Group();
  private readonly common=new THREE.Group();
  private readonly facade:ReturnType<typeof arcade>;
  private readonly shell:THREE.Mesh;
  private readonly tileStart:number;
  private readonly dining:THREE.Mesh;
  private readonly interior:THREE.Mesh;
  private readonly distant:THREE.Mesh;
  private readonly suites=new Map<number,SuiteShell>();
  private cut?:number;
  constructor(private g:Game){
    this.root.name='The Golden Fox Inn & Residences';
    this.root.position.set(INN.x,INN.y,INN.z);
    this.root.add(this.common);
    const b=this.art=new InnArt(g.col);
    const shell=new GeoAcc(),details=new GeoAcc(),tables=new GeoAcc();
    this.facade=arcade(shell);
    this.common.add(this.facade);
    structure(b,shell,details);
    const tiles=new GeoAcc();
    rooftop(b,shell,tiles);
    restaurant(b,tables);
    courtyard(b,shell);
    for(const room of ROOMS){
      const suite=new SuiteShell(room,b,g.col);
      this.suites.set(room.id,suite);
      this.root.add(suite.group);
    }
    this.tileStart=shell.vertexCount;
    for(const attr of ['pos','nor','col'] as const)for(const value of tiles[attr])shell[attr].push(value);
    this.shell=b.mesh(shell,'timber arcade',this.common);
    this.interior=b.mesh(details,'stairs and landings',this.common);
    this.dining=b.mesh(tables,'kitchen and tables',this.common);
    this.dining.add(contactShade());
    b.lettering(this.common);
    const far=new GeoAcc();
    far.box(1,2*FLOOR,-2.5,18,2*FLOOR,9,linen);
    for(const r of ROOMS){
      far.box(r.x,r.y+1.28,2,1.95,2.56,.16,beam);
      for(const x of r.windows)far.box(x,r.y+1.72,-7,1.69,1.69,.1,glass);
    }
    this.distant=b.mesh(far,'distant rooms',this.common);
    this.distant.visible=false;
    g.gr.scene.add(this.root);
  }
  setDoor(id:number,open:boolean){this.suites.get(id)?.setDoor(open);}
  cutaway(id?:number){
    this.cut=id&&this.suites.has(id)?id:undefined;
  }
  finish(id:number,wall:number,floor:number){this.suites.get(id)?.finish(wall,floor);}
  tick(dt:number,x:number,y:number,z:number,night:number){
    this.art.dusk.value=night;
    const distance=Math.hypot(x,z),near=distance<38;
    this.shell.geometry.setDrawRange(0,distance<48?Infinity:this.tileStart);
    const geo=this.facade.geometry;
    geo.setDrawRange(0,geo.userData.ranges[distance<26?2:distance<62?1:0]);
    this.common.visible=!this.cut;
    this.distant.visible=!near;
    this.dining.visible=near&&(y<FLOOR+1||z>6);
    this.interior.visible=near;
    for(const [id,r] of this.suites){
      r.group.visible=this.cut?id===this.cut:near;
      if(r.group.visible)r.view(dt,!!this.cut,this.g.gr.camera.position);
    }
  }
  dispose(){
    this.root.removeFromParent();
    for(const suite of this.suites.values())suite.dispose();
    for(const c of this.art.rests)this.g.col.remove(c);
    this.root.traverse(o=>{
      if(o instanceof THREE.Mesh){
        o.geometry.dispose();
        if(o!==this.facade&&o.material!==this.art.material)o.material.dispose();
      }
    });
    this.art.material.dispose();
    release(this.root);
  }
}
