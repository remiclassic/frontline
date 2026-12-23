import * as T from 'three/webgpu';
import {campDetails,aidSign} from '../src/world/CampDetails';
import {Architecture} from '../src/warcamp/IronwildArchitecture';
import {medicalKit} from '../src/warcamp/IronwildMedical';
import {infirmary} from '../src/warcamp/Infirmary';

export async function studio(){
 const renderer=new T.WebGPURenderer({antialias:true,preserveDrawingBuffer:true});
 await renderer.init();
 document.body.replaceChildren(renderer.domElement);
 document.body.style.margin='0';
 renderer.setSize(1152,648);
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-5,5,2.8125,-2.8125,.1,80);
 scene.background=new T.Color(0xf4f3ee);
 const sun=new T.DirectionalLight(0xfff7e8,2.23);
 sun.position.set(-4,7,4);
 scene.add(sun,new T.HemisphereLight(0xf3f6ff,0x83776e,1.54));
 const clay=new T.MeshStandardMaterial({color:0x98969a,roughness:.94});
 const black=new T.MeshBasicMaterial({color:0x111113});
 const old=new Architecture(),frame=(x,z)=>{
 const box=(u,y,v,l,h,d,c)=>old.box(x+u,y+h/2,z+v,l,h,d,c);
 return {y0:0,w:(u,v)=>[x+u,z+v],box,groundedBox:box,
 beam:(u,y,U,Y,d,k,c)=>old.box(x+(u+U)/2,(y+Y)/2,z+d,Math.hypot(U-u,Y-y),k,k,c,0,0,Math.atan2(Y-y,U-u))};
 };
 campDetails(frame(0,0),old,0,'medic',0xffefd7,0x972f24);
 aidSign(frame(-3.74,4.42),old);
 old.box(0,2.811,4.06,2.612,.61,.16,0x442211);
 const original=old.mesh();
 const group=new T.Group();
 infirmary({paths:[],world:{tent(){},scenery:group},col:{addBox(){}},frame:()=>frame(0,0)},()=>{});
 const current=group.children[0];
 current.position.set(14,0,25.9);
 const props={
 cot:k=>k.cot(0,0),case:k=>k.chest(0,0,0,.941,.555,.788),
 counter:k=>{k.cabinet();k.supplies()},bottles:k=>{for(let j=0;j<3;j++)k.bottle(j*.194,0,0,1+j*.17,0x449966)},
 rolls:k=>k.bandages(0,0,0),linens:k=>{for(let j=0;j<3;j++)k.linen(0,.14*j,0,.75,.146,.54)}
 };
 const items={original,current};
 for(const [name,build] of Object.entries(props)){
   const a=new Architecture();build(medicalKit(a));items[name]=a.mesh();
 }
 let last;
 window.study=(name,mode)=>{
   if(last)scene.remove(last);
   const obj=last=items[name],geo=obj.geometry;
   obj.material=mode==='black'?black:clay;
   scene.add(obj);
   const whole=obj===original||obj===current;
   const center=whole?new T.Vector3(-.48,2.05,0):geo.boundingBox.getCenter(new T.Vector3());
   cam.position.copy(center).add(whole?new T.Vector3(2,2.45,28):new T.Vector3(11,9,19));
   cam.lookAt(center);cam.zoom=1;cam.updateMatrixWorld();
   if(!whole){
     const size=geo.boundingBox.clone().applyMatrix4(cam.matrixWorldInverse).getSize(new T.Vector3());
     cam.zoom=Math.min(8.9/size.x,4.9/size.y);
   }
   cam.updateProjectionMatrix();renderer.render(scene,cam);
   return [geo.index.count,geo.attributes.position.count];
 };
}
