import * as T from 'three/webgpu';
import {windmill,millWheel} from '../src/world/Settlement';
import {GeoAcc,UNIT} from '../src/world/Geo';
import {installMill} from '../src/warcamp/Windmill';

export async function studio(){
 const renderer=new T.WebGPURenderer({antialias:true,preserveDrawingBuffer:true});
 await renderer.init();
 document.body.replaceChildren(renderer.domElement);
 document.body.style.margin='0';
 renderer.setSize(960,720);
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-10.66,10.66,8,-8,.1,80);
 scene.background=new T.Color(0xf4f3ee);
 const sun=new T.DirectionalLight(0xfff7e8,2.23);
 sun.position.set(-4,7,4);
 scene.add(sun,new T.HemisphereLight(0xf3f6ff,0x83776e,1.54));
 const clay=new T.MeshStandardMaterial({color:0x98969a,roughness:.94});
 const black=new T.MeshBasicMaterial({color:0x111113});
 const old=new GeoAcc(),frame={y0:0,w:(u,v)=>[u,v],
 box:(u,y,v,l,h,d,c)=>old.box(u,y+h/2,v,l,h,d,c),
 beam:(u,y,U,Y,d,k,c)=>old.box((u+U)/2,(y+Y)/2,d,Math.hypot(U-u,Y-y),k,k,c,0,0,Math.atan2(Y-y,U-u))};
 old.prim(UNIT.cyl,0,4.484,0,4.66,8.968,4.66,0xffdd99);
 windmill(frame,old,0);
 const original=new T.Group(),current=new T.Group();
 original.add(new T.Mesh(old.build()),millWheel(0,7.886,3.862,0,false));
 installMill(current,[],0,0,0,0,7.886,3.862);
 scene.add(original,current);
 cam.position.set(-11,10,32);cam.lookAt(0,7,1);
 window.study=(name,mode)=>{
   original.visible=name==='original';current.visible=!original.visible;
   const group=original.visible?original:current;
   group.children[1].rotation.z=.77;
   const result=group.children.map(m=>{
     m.material=mode==='black'?black:clay;
     const g=m.geometry;
     return {tris:(g.index?.count||g.attributes.position.count)/3,lod:g.userData.ranges,
       bytes:[g.index,...Object.values(g.attributes)].reduce((n,a)=>n+(a?.array.byteLength||0),0)};
   });
   renderer.render(scene,cam);return result;
 };
}
