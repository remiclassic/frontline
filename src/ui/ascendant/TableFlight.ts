import { sceneFrame } from '../../core/Resolution';
import { PerspectiveCamera,Quaternion,Vector3 } from 'three/webgpu';
import type { GameRenderer } from '../../render/Renderer';
import { site } from '../../warcamp/Places';

// Fly a separate camera in the live hall. Keep the walker's chase camera,
// including its collision distance and first-person settings, untouched.
export class TableFlight {
  private canvas:HTMLCanvasElement;
  private anchor=document.createComment('Hall camera');
  private start;
  private lens;
  private overhead=new Quaternion().setFromAxisAngle(new Vector3(1,0,0),-Math.PI/2);
  private centre=site('command');
  private frame=0;
  private progress=0;
  private still?:HTMLCanvasElement;
  private returning=false;
  private fade?:Animation;

  constructor(private gr:GameRenderer,private box:HTMLDialogElement){
    this.canvas=gr.renderer.domElement as HTMLCanvasElement;
    this.start=new PerspectiveCamera().copy(gr.camera,false);
    this.lens=new PerspectiveCamera().copy(gr.camera,false);
    this.lens.clearViewOffset();
    this.takeCanvas();
  }

  private takeCanvas(){
    this.canvas.before(this.anchor);
    this.box.prepend(this.canvas);
  }
  private releaseCanvas(){
    if(this.anchor.parentNode)this.anchor.replaceWith(this.canvas);
  }
  private draw(){
    const t=this.progress*this.progress*(3-2*this.progress);
    const cam=this.lens,from=this.start;
    const {x,z}=this.centre;
    cam.aspect=sceneFrame.aspect;
    cam.position.copy(from.position).lerp(new Vector3(x,12.24,z-3.35),t);
    // Rise above the Captain's crown before crossing the front edge.
    cam.position.y+=Math.min(1.1,Math.max(0,12.75-cam.position.y))*Math.sin(Math.PI*t);
    cam.quaternion.copy(from.quaternion).slerp(this.overhead,t);
    const fov=360/Math.PI*Math.atan(Math.max(1.1,1.88/cam.aspect)/3.34);
    cam.fov=from.fov+(fov-from.fov)*t;
    cam.updateProjectionMatrix();
    this.gr.renderer.info.reset();
    this.gr.renderGameplayScene(this.gr.scene,cam);
  }
  private travel(end:0|1,done:()=>void){
    cancelAnimationFrame(this.frame);
    const begin=this.progress,now=performance.now();
    const step=()=>{
      const delta=(performance.now()-now)/(end?870:750);
      this.progress=end?Math.min(1,begin+delta):Math.max(0,begin-delta);
      this.draw();
      if(this.progress===end)done();
      else this.frame=requestAnimationFrame(step);
    };
    step();
  }
  approach(arrive:()=>void,ready=false){
    this.travel(1,()=>{
      // Carry the last real frame across the renderer hand-off.
      const cover=this.still=document.createElement('canvas');
      cover.width=this.canvas.width;
      cover.height=this.canvas.height;
      cover.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:100;pointer-events:none';
      cover.getContext('2d')!.drawImage(this.canvas,0,0);
      this.releaseCanvas();
      this.box.append(cover);
      if(ready){arrive();return}
      // Let the compositor continue the final push while the main thread
      // builds the atlas. Commit a frame before starting that work.
      cover.animate([{transform:'scale(1)'},{transform:'scale(1.075)'}],
        {duration:1600,easing:'ease-out',fill:'forwards'});
      this.frame=requestAnimationFrame(()=>{
        this.frame=requestAnimationFrame(()=>{if(!this.returning)arrive()});
      });
    });
  }
  reveal(){
    const cover=this.still!;
    this.box.append(cover);
    this.fade=cover.animate([{opacity:1},{opacity:0}],{duration:360,easing:'ease-in-out',fill:'forwards'});
    this.fade.onfinish=()=>cover.remove();
  }
  leave(unmount:()=>void,done:()=>void){
    if(this.returning)return;
    this.returning=true;
    cancelAnimationFrame(this.frame);
    const fly=()=>{
      unmount();
      if(!this.anchor.parentNode)this.takeCanvas();
      this.box.replaceChildren(this.canvas);
      this.travel(0,()=>{this.releaseCanvas();done()});
    };
    const cover=this.still;
    if(!cover){fly();return}
    const opacity=cover.isConnected?getComputedStyle(cover).opacity:'0';
    const transform=cover.isConnected?getComputedStyle(cover).transform:'scale(1.075)';
    this.fade?.cancel();
    this.box.append(cover);
    const fade=cover.animate([{opacity,transform},{opacity:1,transform:'scale(1)'}],
      {duration:310,easing:'ease-in-out',fill:'forwards'});
    fade.onfinish=fly;
  }
}
