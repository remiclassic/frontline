import * as THREE from 'three/webgpu';
import { buildCourtyard, type Workshop } from '../../warcamp/Settlement';
import { campDetails, standard, type Frame } from '../../world/CampDetails';
import { UNIT, type GeoAcc } from '../../world/Geo';
import { worldMat } from '../Look';
import { pendant } from '../Wayfarers';

/** Run the same builders as the playable Warcamp in their original metres.
 * The atlas owns its scenery and has no active terrain, physics or nav grid. */
export function campBuildings(scene:THREE.Group, height:(x:number,z:number)=>number,
                              plant:Workshop['plant'], acc:GeoAcc) {
  const hooks:THREE.Matrix4[]=[];
  const pendants:Workshop['world']['pendants']=[];
  const box:Workshop['world']['box']=(x,y,z,w,h,d,yaw,color)=>{
    acc.box(x,y+h/2,z,w,h,d,color,0,yaw);
  };
  function frame(x:number,z:number,yaw:number):Frame {
    const c=Math.cos(yaw),s=Math.sin(yaw),y0=height(x,z);
    const w:Frame['w']=(u,v)=>[x+u*c+v*s,z-u*s+v*c];
    return {
      y0,w,
      hang(u,y,v,drop){
        const [a,b]=w(u,v);
        acc.box(a,y0+y-drop/2,b,.026,drop,.026,0x482b21,0,yaw);
        hooks.push(new THREE.Matrix4().makeRotationY(yaw).setPosition(a,y0+y-drop,b));
      },
      box(u,y,v,width,h,d,color,_solid,_mat,turn=0){
        const [a,b]=w(u,v);
        box(a,y0+y,b,width,h,d,yaw+turn,color);
      },
      cyl(u,y,v,r,h,color){
        const [a,b]=w(u,v);
        acc.prim(UNIT.cyl,a,y0+y+h/2,b,2*r,h,2*r,color);
      },
      prism(u,y,v,width,h,d,color,turn=0){
        const [a,b]=w(u,v);
        acc.prim(UNIT.prism,a,y0+y+h/2,b,width,h,d,color,0,yaw+turn);
      },
      beam(u,y,end,top,v,size,color){
        const [a,b]=w((u+end)/2,v);
        acc.box(a,y0+(y+top)/2,b,Math.hypot(end-u,top-y),size,size,color,0,yaw,Math.atan2(top-y,end-u));
      },
      banner(u,y,v,scale,color){
        const [a,b]=w(u,v);
        standard(acc,a,y0+y,b,yaw,scale,color);
      },
    };
  }
  buildCourtyard({
    miniature:true,frame,plant,acc:()=>acc,paths:[],
    col:{addBox(){},addCyl(){}},
    world:{
      scenery:scene,pendants,smokers:[],grass:[],box,
      tent(x,z,yaw,color,role,banner=0x972f24){
        const f=frame(x,z,yaw);
        const canvas=role==='medic'?0xffefd7:role==='command'?0xbf8e56:color;
        campDetails({...f,groundedBox:f.box},acc,yaw,role,canvas,banner);
      },
    },
  });
  const material=new THREE.MeshLambertMaterial({vertexColors:true});
  const lamps=new THREE.InstancedMesh(pendant(),material,hooks.length);
  hooks.forEach((pose,i)=>lamps.setMatrixAt(i,pose));
  lamps.name='Warcamp lanterns';
  scene.add(lamps);
  // The mill sails normally borrow the game's static material. Keep that
  // material alive when the user closes the atlas and returns to the valley.
  for(const child of scene.children){
    if(child instanceof THREE.Mesh&&child.material===worldMat)child.material=material;
  }
  return pendants.filter(p=>p.fire);
}
