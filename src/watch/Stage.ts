import {FieldObjects} from './FieldObjects';
import * as T from 'three/webgpu';
import { block, Performer } from './Performer';
import type { CharacterId } from '../sim/CreatureMovement';
import type { Move } from './Road';

export class Stage {
  scene=new T.Scene();
  camera=new T.PerspectiveCamera(33,1,.03,40);
  actor:Performer;
  worksite=new FieldObjects();
  sun=new T.DirectionalLight(0xffdb9d,2.6);
  constructor(id:CharacterId){
    const scene=this.scene;
    this.actor=new Performer(id);scene.add(this.actor.root);
    scene.background=new T.Color(0x385364);
    scene.fog=new T.FogExp2(0x405b66,.081);
    this.sun.position.set(4,7,-3);
    const rim=new T.DirectionalLight(0xff9861,3.3);rim.position.set(-2,4,5);
    scene.add(this.sun,rim,new T.HemisphereLight(0xdcefff,0xcb8b79,1.5));
    block(scene,0x263e39,0,-.19,0,38,.3,38);
    for(let i=-7;i<=7;i++){
      block(scene,i%2?0x83553a:0x785036,0,-.05,i*.33,5,.098,.32);
      for(const x of [-2.24,2.24])block(scene,0x403535,x,0,i*.33,.036,.01,.036);
    }
    const shade=new T.Mesh(new T.CircleGeometry(1,48),new T.MeshBasicMaterial({color:0x19111a,transparent:true,opacity:.42}));
    shade.rotation.x=-Math.PI/2;shade.scale.set(.55,.4,1);shade.position.y=.006;scene.add(shade);
    const pine=new T.ConeGeometry(1,1,7);
    const bark=0x482f24,bronze=0xe2ae64;
    const green=[0x194643,0x275553,0x133834].map(color=>new T.MeshStandardMaterial({color}));
    for(let i=0;i<50;i++){
      const a=i*2.4,r=5+i%8,x=r*Math.sin(a),z=r*Math.cos(a);
      if(x<0&&z<0&&r<7)continue;
      block(scene,bark,x,1,z,.24,2,.24);
      for(let j=0;j<3;j++){
        const crown=new T.Mesh(pine,green[(i+j)%3]);
        crown.scale.set(1.6-j*.29,2.6+i%4*.55,1.6-j*.29);
        crown.position.set(x,1.7+j*1.13,z);scene.add(crown);
      }
    }
    for(const x of [-2.14,2.14]){
      block(scene,bark,x,1,1.9,.16,2,.16);
      block(scene,bronze,x,2,1.9,.32,.09,.32);
      const light=new T.PointLight(0xff9f46,5,3.8);light.position.set(x,1.97,1.5);scene.add(light);
      const glass=block(scene,bronze,x,2.22,1.9,.21,.36,.21);
      glass.material=new T.MeshStandardMaterial({emissive:0xffdd89});
      block(scene,bark,x,2.43,1.9,.32,.09,.32);
      block(scene,0x943635,x*.81,1.28,1.9,.54,1.16,.05);
      block(scene,bronze,x*.81,1.39,1.86,.19,.19,.045).rotation.z=.785;
    }
    scene.add(this.worksite.root);
  }
  pose(key:Move,p:number,dt:number,v:'M'|'F',before=false){
    this.actor.animate(key,p,dt,v,before);
    this.worksite.pose(key,p,false,before);
    if(key==='Sitting_Talking_Loop')this.actor.root.position.y=.43;
    this.camera.position.set(-2.85,1.63,-3.84);
    this.camera.lookAt(0,.99,0);
  }
}
