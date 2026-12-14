import * as THREE from 'three/webgpu';
import { GeoAcc, UNIT, release, sharedMat } from '../world/Geo';
import { projects, type HearthData } from '../core/Hearth';
import { type BeastId } from '../core/Hunts';
import { showSpecimens } from './HuntingLodge';
import { frontierTrophy } from './FrontierTrophy';
import type { FieldId } from '../core/FrontierLedger';
import { site } from './Places';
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
    const gold=0xffbd4c,cream=0xffefbb,ruby=0xab2925,blue=0x37887c;
    const lamp=new THREE.Color(2.65,1.44,.44);
    const festoon=(x:number,z:number,yaw:number,span:number,tier:number,height:number,braces=false)=>{
      const c=Math.cos(yaw),s=Math.sin(yaw),y=this.g.terrain.heightAt(x,z)+height;
      const count=Math.round(span*1.65);
      if(braces)for(const side of [-1,1]){
        // Tie the ends back to the lintel, outside the shop's signboard.
        const u=x+side*span*c/2,v=z-side*span*s/2;
        a.box(u-1.2*s,y,v-1.2*c,.075,.086,2.52,0x724029,0,yaw);
        a.prim(UNIT.ico,u,y,v,.16,.205,.16,gold);
      }
      for(let j=0;j<count;j++){
        const t=(j+.5)/count-.5;
        const h=y+2.4*t*t-.6;
        const u=x+c*span*t,v=z-s*span*t;
        a.box(u,h,v,span/count+.05,.04,.047,0x6a4026,0,yaw,Math.atan(4.8*t/span));
        const cloth=j%2?gold:tier>1?blue:ruby;
        a.box(u,h-.18,v,.356,.38,.044,cloth,0,yaw);
        a.box(u,h-.37,v,.25,.25,.039,cloth,0,yaw,Math.PI/4);
        if(tier>1||j%3===0){
          a.prim(UNIT.ico,u,h-.204,v,.155,.215,.102,tier>1?lamp:cream,0,yaw);
        }
      }
    };
    for(const id of projects){
      if(!d.levels[id])continue;
      const {x,z,yaw}=site(id);
      if(id==='fire')festoon(-10.22,0,Math.PI/2,19,d.levels[id],3.34);
      else festoon(x,z,yaw,6,d.levels[id],id==='market'?3.48:3.97,true);
    }
    if(d.wins>d.feasts){
      // The stalls, twin lodges and lamp posts support successive arches.
      festoon(0,19,0,33,2,3.3);
      festoon(0,9.5,0,20.44,2,3.35);
      festoon(0,site('hall').z,0,38,2,4.3);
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
