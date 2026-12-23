import * as THREE from 'three/webgpu';
import { coachFinish } from '../core/ArtisanLook';
import { loadWorks, type Works } from '../core/Economy';
import { VehicleView } from '../render/Views';
import { Vehicle } from '../sim/Vehicle';
import { GeoAcc, UNIT, release, sharedMat } from '../world/Geo';
import type { Terrain } from '../world/Terrain';
import type { Smoker } from '../world/WorldBuilder';
import { buildGuilds } from './GuildWorks';
export { buildGuilds } from './GuildWorks';

const brass=0xe4a544, iron=0x393842, oak=0x723923, stone=0x958070;

/** One batch for permanent improvements. Rebuild only if the outfit in the
 * motor pool or the architectural tiers changed since the previous visit. */
export class WorksView {
  private root=new THREE.Group();
  private signature='';
  private coach?:VehicleView;
  private upgrades?:THREE.Mesh;
  private moving:THREE.Mesh[]=[];
  private vents:Smoker[]=[];
  constructor(scene:THREE.Scene,private terrain:Terrain,private smokers?:Smoker[]){
    this.root.name='Guild improvements';
    scene.add(this.root);
  }
  refresh(w:Pick<Works,'buildings'|'vehicle'>=loadWorks()){
    const signature=JSON.stringify([w.buildings,w.vehicle]);
    if(signature===this.signature)return;
    this.clear();
    this.signature=signature;
    const batch=buildGuilds(w.buildings,this.terrain,this.moving,this.vents);
    this.smokers?.push(...this.vents);
    for(const mesh of this.moving)this.root.add(mesh);
    const finish=coachFinish('made-'+w.vehicle);
    if(finish){
      const x=43,z=3,y=this.terrain.heightAt(x,z);
      const coach=this.coach=new VehicleView(new Vehicle(810,{x,z,team:0,type:'rover',yaw:0}),finish);
      coach.root.scale.setScalar(.56);
      coach.root.position.set(x,y+.662,z);
      coach.root.rotation.y=1.09;
      for(let k=0;k<4;k++)batch.prim(UNIT.cyl16,x,y+.105+k*.162,z,3.58-k*.14,.164,3.58-k*.14,[stone,iron,brass,oak][k]);
      this.root.add(coach.root);
    }
    if(batch.vertexCount){
      const mesh=this.upgrades=new THREE.Mesh(batch.build(),sharedMat);
      mesh.castShadow=mesh.receiveShadow=true;
      this.root.add(mesh);
    }
  }
  tick(dt:number){
    for(const m of this.moving)m.rotation.z+=dt*m.userData.spinSpeed;
  }
  private clear(){
    if(this.smokers)for(const vent of this.vents){
      const index=this.smokers.indexOf(vent);
      if(index>=0)this.smokers.splice(index,1);
    }
    this.vents.length=0;
    for(const mesh of this.moving)mesh.geometry.dispose();
    this.moving.length=0;
    this.upgrades?.geometry.dispose();
    this.upgrades=undefined;
    // Wheels and materials belong to the common vehicle cache.
    this.coach?.body.geometry.dispose();
    this.coach?.lamps?.geometry.dispose();
    this.coach=undefined;
    for(const child of this.root.children)release(child);
    this.root.clear();
  }
  dispose(){
    this.clear();
    this.root.removeFromParent();
  }
}
