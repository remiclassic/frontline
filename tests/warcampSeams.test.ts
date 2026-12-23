import {expect,test} from 'vitest';
import {Mesh,Raycaster,Vector3} from 'three/webgpu';
import {world} from './harness';
import {site} from '../src/warcamp/Places';
import {CAMP_MAP} from '../src/warcamp/Settlement';

test('shop wall and roof joints stay closed at minimum detail',()=>{
  const {terrain,builder}=world('warcamp',CAMP_MAP);
  function probe(id:Parameters<typeof site>[0],name:string){
    const p=site(id),base=terrain.heightAt(p.x,p.z);
    const mesh=builder.scenery.getObjectByName('Ironwild '+name) as Mesh;
    mesh.updateWorldMatrix(true,false);
    const geo=mesh.geometry;
    // Higher levels append detail to the same structural index range.
    geo.setDrawRange(0,geo.userData.ranges[0]);
    return (x:number,y:number,z:number,dx:number,dz:number)=>{
      const origin=new Vector3(x,y,z).applyAxisAngle(up,p.yaw).add(new Vector3(p.x,base,p.z));
      const delta=new Vector3(dx,0,dz).applyAxisAngle(up,p.yaw);
      const ray=new Raycaster(origin,delta.clone().normalize(),0,delta.length());
      expect(ray.intersectObject(mesh,false).length,name+' joint at '+[x,y,z]).toBeGreaterThan(0);
    };
  }
  const up=new Vector3(0,1,0);
  const inn=probe('tavern','Acorn'),smith=probe('armory','Architecture');
  const barracks=probe('barracks','Barracks');
  for(const s of [-1,1]){
    for(const z of [-8.62,-6.6,-4.23,-2,-.48]){
      inn(4.45*s,4.115,z,s,0);
      inn(5.5*s,4.115,z,-s,0);
    }
    inn(4.45*s,2.32,-.71,s,0);
    smith(4.51*s,1.75,-1.33-5.5*.435,.6*s,0);
    barracks(5.7*s,4.065,-5.1,-1.1*s,0);
  }
  probe('tailor','Tailor')(0,7,-8.74,0,1.7);
  probe('market','Quartermaster')(0,6.45,-8.2,0,1.3);
});
