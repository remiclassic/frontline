import type { Game } from '../Game';
import type { TimeOfDay } from '../config';

export class PhotoMode {
  private bar=document.createElement('div');
  private capture=false;
  private held=new Map<number,string>();
  private drag=-1;
  private original;
  private body;
  private visible;
  private light;
  private exposure=1;
  constructor(private game:Game,private time:TimeOfDay,private setLight:(t:TimeOfDay)=>void){
    const cam=game.gr.camera,bar=this.bar;
    this.original={position:cam.position.clone(),rotation:cam.rotation.clone(),fov:cam.fov};
    this.body=game.match!.player.showBody;
    this.visible=game.vm?.root.visible;
    this.light=game.gr.renderer.toneMappingExposure;
    game.match!.player.showBody=true;
    if(game.vm)game.vm.root.visible=false;
    game.ui.setPause(false);game.ui.hud(false);
    cam.rotation.reorder('YXZ');cam.translateZ(3.8);cam.position.y+=0.65;cam.rotation.x-=0.28;
    bar.id='photoMode';
    bar.innerHTML=`<div><button id="photoBack">Back</button>
      <select aria-label="Light">${['morning','afternoon','sunset','night'].map(t=>'<option '+(time===t?'selected':'')+'>'+t+'</option>').join('')}</select>
      <label>Zoom <input type="range" min="15" max="105" value="${cam.fov}"></label>
      <label>Light <input type="range" min="40" max="190" value="100"></label>
      <button id="photoBody" aria-pressed="true">Self</button>
      <button id="photoSave">Save PNG</button></div>
      <footer>${['A','W','S','D','Q','E'].map((k,i)=>'<button data-key="Key'+k+'">'+['←','↑','↓','→','Down','Up'][i]+'</button>').join('')}
      <span>Drag to look · WASD · Q/E · Shift</span></footer>`;
    document.body.append(bar);
    const zoom=bar.querySelectorAll('input')[0],light=bar.querySelectorAll('input')[1];
    zoom.oninput=()=>{game.framePhoto();cam.fov=+zoom.value;cam.updateProjectionMatrix();};
    light.oninput=()=>{this.exposure=+light.value/100;};
    bar.querySelector('select')!.onchange=ev=>{
      game.framePhoto();
      setLight((ev.target as HTMLSelectElement).value as TimeOfDay);
      this.light=game.gr.renderer.toneMappingExposure;
    };
    bar.querySelector<HTMLButtonElement>('#photoBack')!.onclick=()=>game.closePhoto();
    bar.querySelector<HTMLButtonElement>('#photoBody')!.onclick=ev=>{
      const p=game.match!.player;
      p.showBody=!p.showBody;
      (ev.target as HTMLElement).setAttribute('aria-pressed',String(p.showBody));
    };
    bar.querySelector<HTMLButtonElement>('#photoSave')!.onclick=()=>this.capture=true;
    bar.onpointerdown=ev=>{
      const el=ev.target as HTMLElement;
      if(el.dataset.key)this.held.set(ev.pointerId,el.dataset.key);
      else if(el===bar)this.drag=ev.pointerId;
      else return;
      bar.setPointerCapture(ev.pointerId);
    };
    bar.onpointermove=ev=>{
      if(ev.pointerId!==this.drag)return;
      cam.rotation.y-=ev.movementX*0.005;
      cam.rotation.x=Math.max(-1.55,Math.min(1.55,cam.rotation.x-ev.movementY*0.005));
    };
    bar.onlostpointercapture=ev=>{this.held.delete(ev.pointerId);if(ev.pointerId===this.drag)this.drag=-1;};
    bar.onwheel=e=>{zoom.value=String(+zoom.value+Math.sign(e.deltaY)*4);zoom.dispatchEvent(new Event('input'));};
  }
  update(dt:number){
    const g=this.game,cam=g.gr.camera,step=dt*(g.input.down('ShiftLeft')?28:6);
    const key=(code:string)=>g.input.down(code)||[...this.held.values()].includes(code)?step:0;
    cam.translateZ(key('KeyS')-key('KeyW'));cam.translateX(key('KeyD')-key('KeyA'));
    cam.position.y+=key('KeyE')-key('KeyQ');
    cam.position.y=Math.max(cam.position.y,g.terrain.heightAt(cam.position.x,cam.position.z)+0.25);
    g.views?.update(0,cam);
  }
  render(){this.game.gr.renderer.toneMappingExposure=this.light*this.exposure;}
  export(canvas:HTMLCanvasElement){
    if(!this.capture)return;
    this.capture=false;
    canvas.toBlob(blob=>{
      if(!blob){this.bar.querySelector('#photoSave')!.textContent='Retry PNG';return;}
      const a=document.createElement('a');a.href=URL.createObjectURL(blob);
      a.download='Frontline-'+Date.now()+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    });
  }
  close(){
    const g=this.game,cam=g.gr.camera;
    cam.position.copy(this.original.position);cam.rotation.copy(this.original.rotation);
    cam.fov=this.original.fov;cam.updateProjectionMatrix();this.setLight(this.time);
    g.match!.player.showBody=this.body;
    if(g.vm)g.vm.root.visible=!!this.visible;
    g.views?.update(0,cam);this.bar.remove();g.ui.hud(true);g.ui.setPause(true);
  }
}
