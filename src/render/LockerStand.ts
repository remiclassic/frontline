import * as T from 'three/webgpu';
import { equipmentMaterial } from './viewmodel/Surfaces';
import { lockerModel, disposeLockerModel } from './LockerModel';
import type { Item } from '../loot/Types';

/** One lazy preview context per open locker. Redraw on input and resize
 * only. Changing the selected item disposes the previous geometry. */
export class LockerStand {
  private canvas=document.createElement('canvas');
  private renderer=new T.WebGPURenderer({canvas:this.canvas,alpha:true,antialias:true,forceWebGL:true});
  private ready=this.renderer.init();
  private camera=new T.OrthographicCamera(-1,1,1,-1,.01,20);
  private scene=new T.Scene();
  private group=new T.Group();
  private mesh?:T.Mesh;
  private craft=equipmentMaterial();
  private material=new T.MeshStandardMaterial({vertexColors:true,roughness:.63,metalness:.13});
  private zoom=1;
  private yaw=.36;
  private tilt=.21;
  private radius=1;
  private frame=0;
  private disposed=false;
  private observer=new ResizeObserver(()=>this.refresh());
  private controls?:HTMLElement;

  constructor(){
    this.renderer.setClearColor(0x000000,0);
    this.camera.position.z=6;
    const key=new T.DirectionalLight(0xffedce,2.35),rim=new T.DirectionalLight(0x94d6ff,2.9);
    key.position.set(3,5,4);rim.position.set(-4,3,-3);
    this.scene.add(this.group,key,rim,new T.HemisphereLight(0xddefff,0xffd0ae,1.62));
    let x=0,y=0;
    this.canvas.onpointerdown=e=>{
      this.canvas.setPointerCapture(e.pointerId);x=e.clientX;y=e.clientY;
    };
    this.canvas.onpointermove=e=>{
      if(!this.canvas.hasPointerCapture(e.pointerId))return;
      this.yaw+=(e.clientX-x)*.015;
      this.tilt=Math.min(1.5,Math.max(-1.5,this.tilt+(e.clientY-y)*.015));
      x=e.clientX;y=e.clientY;this.refresh();
    };
  }
  private refresh(){
    if(this.disposed||this.frame||!this.mesh||!this.canvas.isConnected)return;
    this.frame=requestAnimationFrame(()=>{
      this.frame=0;
      const {clientWidth:w,clientHeight:h}=this.canvas;
      if(!w||!h)return;
      const size=this.radius/(this.zoom*Math.min(w,h*1.54));
      const c=this.camera;
      c.left=-w*size;c.right=w*size;c.bottom=-h*size;c.top=h*size;
      c.updateProjectionMatrix();
      const dpr=Math.min(devicePixelRatio,2);
      const width=Math.round(dpr*w),height=Math.round(dpr*h);
      if(this.canvas.width!==width||this.canvas.height!==height)this.renderer.setSize(width,height,false);
      this.group.rotation.set(this.tilt,this.yaw,0);
      this.renderer.render(this.scene,c);
    });
  }
  hide(){
    this.observer.disconnect();
    if(this.controls)this.controls.onclick=null;
    this.controls=undefined;
    this.canvas.remove();
    if(this.mesh)disposeLockerModel(this.mesh);
    this.mesh=undefined;
  }
  async show(host:HTMLElement,item:Item,mods:string[],element?:import('../loot/Definitions').Element){
    this.hide();
    await this.ready;
    if(this.disposed||!host.isConnected)return;
    const mesh=this.mesh=lockerModel(item,mods,item.kind==='weapon'?this.craft:this.material,element);
    const box=new T.Box3().setFromObject(mesh,true), size=box.getSize(new T.Vector3());
    const scale=1/Math.max(size.x,size.y,size.z);
    mesh.position.copy(box.getCenter(new T.Vector3())).multiplyScalar(-scale);
    mesh.scale.setScalar(scale);
    this.group.add(mesh);
    this.radius=Math.max(.435,Math.min(1.13,(size.y+.2*size.z)*scale*.95));
    const reset=()=>{this.zoom=1;this.yaw=item.kind==='weapon'?.23:-.37;this.tilt=.22;};
    reset();
    this.controls=host;
    host.onclick=e=>{
      const action=(e.target as Element).closest('button')?.dataset.turn;
      if(!action)return;
      if(action==='reset')reset();
      else if(action==='left'||action==='right')this.yaw+=action==='left'?-.47:.47;
      else this.zoom=Math.min(2.4,Math.max(.7,this.zoom+(action==='in'?.16:-.16)));
      this.refresh();
    };
    this.canvas.setAttribute('aria-label','3D model of '+item.name);
    host.querySelector('[data-stage]')!.replaceChildren(this.canvas);
    this.observer.observe(this.canvas);
    this.refresh();
  }
  dispose(){
    this.disposed=true;this.hide();cancelAnimationFrame(this.frame);
    this.craft.dispose();this.material.dispose();
    void this.ready.then(()=>this.renderer.dispose(),()=>{});
  }
}
