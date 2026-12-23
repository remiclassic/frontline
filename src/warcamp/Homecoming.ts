import * as THREE from 'three/webgpu';
import { GeoAcc, UNIT, release, sharedMat } from '../world/Geo';
import { projects, type HearthData } from '../core/Hearth';
import { type BeastId } from '../core/Hunts';
import { showSpecimens } from './HuntingLodge';
import { frontierTrophy } from './FrontierTrophy';
import type { FieldId } from '../core/FrontierLedger';
import { site } from './Places';
import { companyWork, festoon } from './CompanyWorks';
import type { Game } from '../Game';

/** Build the party colours in a single draw. The ribbons are suspended
 * overhead, clear of the settlement's walkable surfaces and traffic. */
export class Homecoming {
  private mesh?:THREE.Mesh;
  private key='';
  private ribbons?:THREE.InstancedMesh<THREE.PlaneGeometry,THREE.MeshLambertMaterial>;
  private time=0;
  private basis=new THREE.Object3D();
  constructor(private g:Game){}
  sync(d:HearthData,specimens:readonly BeastId[]=[],trophy:FieldId|null=null) {
    const key=JSON.stringify([d.levels,d.wins>d.feasts,d.members.map(m=>m.completed),Math.min(d.wins,7),specimens,trophy]);
    if(key===this.key)return;
    this.key=key;
    this.dispose();
    const a=new GeoAcc();
    if(specimens.length||trophy){
      const {x,z}=site('lodge');
      const floor=this.g.terrain.heightAt(x,z);
      showSpecimens(a,floor,specimens);
      if(trophy)frontierTrophy(a,floor,trophy);
    }
    const gold=0xffbd4c,cream=0xffefbb;
    const lamp=new THREE.Color(2.65,1.44,.44),terrain=this.g.terrain;
    for(const id of projects)companyWork(a,id,d.levels[id],terrain);
    if(d.wins>d.feasts){
      // Fasten each victory garland to the market lintels, existing lamp
      // posts or lodge gables, beyond the ends of the street signs.
      const arch=(z:number,span:number,h:number)=>festoon(a,0,terrain.heightAt(0,z)+h,z,0,span,2);
      const market=site('market'),postX=market.x+2.596,postZ=market.z+2.199;
      for(const s of [-1,1]){
        const floor=terrain.heightAt(postX*s,postZ);
        a.box(postX*s,floor+4.02,postZ,.094,.52,.095,0x724029);
        a.prim(UNIT.ico,postX*s,floor+4.31,postZ,.18,.254,.18,gold);
      }
      arch(postZ,postX*2,4.221);
      arch(9.5,20.44,3.35);
      arch(site('hall').z,35.4,4.3);
    }
    // One trophy on the gold rail above the Hall for each first victory,
    // with a jewel for every personal story brought to a close.
    const gems=d.members.filter(s=>s.completed).length;
    const rail=Math.max(Math.min(7,d.wins),gems);
    if(rail){
      const hall=site('hall'), x=hall.x+.64,y=this.g.terrain.heightAt(x,hall.z)+3.62;
      a.box(x,y,hall.z,.2,.153,6.4,0x68341e);
      a.box(x-.101,y,hall.z,.036,.055,6.4,gold);
      for(const z of [hall.z-2.6,hall.z+2.6])a.box(x+.34,y-.046,z,.76,.144,.124,0x754732);
      for(let j=0;j<rail;j++){
        const z=hall.z+(j-(rail-1)*.5)*.81;
        a.prim(UNIT.cyl,x,y+.22,z,.097,.36,.097,gold);
        a.prim(UNIT.cone,x,y+.44,z,.466,.42,.466,gold,Math.PI);
        a.prim(UNIT.cyl,x,y+.65,z,.482,.073,.482,cream);
        if(j<gems)
          a.prim(UNIT.ico,x,y+.788,z,.208,.313,.208,lamp);
      }
    }
    if(a.pos.length){
      this.mesh=new THREE.Mesh(a.build(),sharedMat);
      this.mesh.name='Company projects and honours';
      this.mesh.castShadow=this.mesh.receiveShadow=true;
      this.g.gr.scene.add(this.mesh);
    }
  }
  salute(){
    if(this.g.settings.data.reducedMotion)return;
    this.clearRibbons();
    const mesh=this.ribbons=new THREE.InstancedMesh(new THREE.PlaneGeometry(.079,.17),
      new THREE.MeshLambertMaterial({side:THREE.DoubleSide}),108);
    const shades=[0xffdfa0,0xf8b83a,0xd94226,0x47ada2].map(c=>new THREE.Color(c));
    for(let i=0;i<mesh.count;i++)mesh.setColorAt(i,shades[i%4]);
    mesh.frustumCulled=false;
    this.g.gr.scene.add(mesh);
    this.time=0;
    this.tick(0);
  }
  tick(dt:number){
    const mesh=this.ribbons;
    if(!mesh)return;
    const t=this.time+=dt,b=this.basis;
    if(t>5.5){this.clearRibbons();return;}
    for(let i=0;i<mesh.count;i++){
      const age=Math.max(0,t-(i%16)*.105),speed=1.9+.38*Math.cos(i);
      const y=5.2+speed*age-.873*age**2;
      b.position.set(-8+Math.sin(i*6.77)*3.8+.49*Math.cos(3*age+i),4+y,1+3*Math.cos(i*4.81)+.2*age);
      b.rotation.set(i+age*4,age*3.1-i,age*5+i);
      b.scale.setScalar(age>0?Math.min(1,age*4,Math.max(0,y)*2):0);
      b.updateMatrix();
      mesh.setMatrixAt(i,b.matrix);
    }
    mesh.instanceMatrix.needsUpdate=true;
  }
  private clearRibbons(){
    const m=this.ribbons;
    if(!m)return;
    m.removeFromParent();m.geometry.dispose();m.material.dispose();m.dispose();release(m);
    this.ribbons=undefined;
  }
  dispose(){
    this.clearRibbons();
    if(!this.mesh)return;
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    release(this.mesh);
    this.mesh=undefined;
  }
}
