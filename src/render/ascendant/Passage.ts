import * as THREE from 'three/webgpu';
import {worldProgress} from '../../core/WorldProgress';
import {GeoAcc,UNIT} from '../../world/Geo';
import type {V3} from '../creatures/Sculpt';
import {destinations} from './Regions';

// One batched standard per recorded field. A new visit lights the glass on
// the post, a completed journey adds a streamer, a win gilds the cloth and
// mastery earns a second fork and the diamond finial.
export function fieldStandards(root:THREE.Object3D,material:THREE.Material,
    anchors:Record<string,V3>,western:Record<string,V3>){
  const ids=[...Object.keys(western),...destinations.map(p=>p.id)];
  let signature='',mesh:THREE.Mesh|undefined;
  return ()=>{
    const records=ids.map(id=>worldProgress(id));
    const next=records.map(p=>p.rank).join(',');
    if(signature===next)return;
    signature=next;
    const a=new GeoAcc();
    records.forEach(({visits,completed,wins,rank},i)=>{
      if(!visits)return;
      const id=ids[i],[u,h,v]=anchors[id];
      const sea=id==='site-great-whirlpool';
      const x=u-(sea?6.5:1.44),z=v+(sea?4.9:1.13);
      const y=h+(id in western?.09:0);
      const mastered=rank==='Mastered',gold=0xffb331;
      a.prim(UNIT.cyl,x,y,z,.5,.55,.5,0x795330);
      a.prim(UNIT.cyl6,x,y+1.38,z,.091,2.79,.091,0x4e321e);
      a.prim(UNIT.cyl6,x,y+2.69,z,.36,.13,.36,gold);
      a.prim(UNIT.ico,x,y+2.94,z,.39,.54,.39,wins?0xfff194:0x73fffc);
      a.prim(UNIT.cone,x,y+3.23,z,.47,.29,.47,0x815334);
      if(!completed)return;
      const cloth=wins?gold:0x0caca5;
      for(let j=0;j<(mastered?2:1);j++){
        const top=y+2.41-j*.57;
        a.box(x+.4,top,z,.82,.46,.064,cloth);
        for(const side of [-1,1])
          a.box(x+.88,top+.136*side,z,.45,.17,.059,cloth,0,0,side*.19);
        a.box(x+.35,top,z,.22,.22,.081,0x492540,0,0,.785);
      }
      if(mastered){
        for(const side of [-1,1])
          a.prim(UNIT.cone4,x,y+3.64+side*.16,z,.51,.34,.51,gold,side<0?Math.PI:0);
      }
    });
    if(!a.vertexCount){if(mesh)mesh.visible=false;return}
    if(!mesh){
      mesh=new THREE.Mesh(a.build(),material);
      mesh.name='Field standards';
      root.add(mesh);
    }else{
      mesh.geometry.dispose();
      mesh.geometry=a.build();
      mesh.visible=true;
    }
  };
}

// Birds turn along the tangent of each route. Wingbeats fall out of phase
// along the V, interrupted by long glides as the flock banks over the coast.
export function passageBirds(root:THREE.Object3D,material:THREE.Material,compact:boolean){
  const routes=[
    // centre x,z, altitude, radii, angular speed
    [48,48,5,9,5,.21],[77,105,6,11,6,-.19],[141,87,6,7,5,.23],
    [117,42,9,8,4,-.15],[95,31,8,11,5,.16],[149,32,13,10,6,-.18],
    [89,79,7,7,5,.2],[64,63,7,8,4,-.21],
  ];
  const size=compact?5:9;
  const body=new GeoAcc(),wing=new GeoAcc();
  body.prim(UNIT.ico,0,0,0,.16,.14,.64,0xfbf5dd);
  body.prim(UNIT.ico,0,.05,.24,.15,.15,.2,0xfff7ed);
  body.prim(UNIT.cone4,0,.04,.38,.09,.18,.095,0xee8f32,Math.PI/2);
  wing.prim(UNIT.ico,.21,0,0,.53,.087,.32,0xf5eedd);
  wing.prim(UNIT.ico,.52,0,-.106,.43,.059,.21,0x293953,0,.44);
  const n=size*routes.length;
  const bodies=new THREE.InstancedMesh(body.build(),material,n);
  const wings=new THREE.InstancedMesh(wing.build(),material,n*2);
  bodies.name='Passage flocks';wings.name='Banking wings';
  for(const m of [bodies,wings]){
    m.frustumCulled=false;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    root.add(m);
  }
  const bird=new THREE.Matrix4(),joint=new THREE.Matrix4(),rotation=new THREE.Euler();
  return (time:number)=>{
    routes.forEach(([x,z,y,rx,rz,speed],index)=>{
      const angle=time*speed+index*2.38,s=Math.sin(angle),c=Math.cos(angle);
      const yaw=Math.atan2(-rx*s*speed,rz*c*speed);
      for(let j=0;j<size;j++){
        const i=index*size+j,phase=j*.8+index;
        const back=Math.ceil(j/2)*.64,lateral=back*(j%2?-1:1);
        bird.makeRotationFromEuler(rotation.set(.05*Math.sin(time+phase),yaw,speed*.73,'YXZ'));
        bird.setPosition(x+rx*c+lateral*Math.cos(yaw)-back*Math.sin(yaw),
          y+.48*Math.sin(2*angle)+.13*Math.sin(time+phase),
          z+rz*s-lateral*Math.sin(yaw)-back*Math.cos(yaw));
        bodies.setMatrixAt(i,bird);
        const flap=.16+.64*Math.sin(8*time+phase)*Math.max(0,Math.cos(time+index));
        wings.setMatrixAt(2*i,joint.makeRotationZ(flap).premultiply(bird));
        wings.setMatrixAt(2*i+1,joint.makeRotationZ(Math.PI-flap).premultiply(bird));
      }
    });
    bodies.instanceMatrix.needsUpdate=wings.instanceMatrix.needsUpdate=true;
  };
}
