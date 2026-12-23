import { sceneFrame } from '../core/Resolution';
import * as T from 'three/webgpu';
import type { Look } from '../core/Career';
import { clamp, damp, smoothstep } from '../core/math';
import type { BlackwakeRun } from '../sim/Blackwake';
import { wakeRay } from '../sim/BlackwakeAim';
import { ViewModel } from './ViewModel';
import { presentation } from './viewmodel/Poses';
import type { CharacterId } from './creatures/Fox';

import type { PlayerController } from '../player/PlayerController';
import type { Settings } from '../core/Settings';

export type BlackwakeView={
  pc?:PlayerController; settings?:Settings;
  yaw:number; pitch:number; third:boolean; right:boolean; ads:boolean;
  fov:number; menu?:boolean; viewFov?:number;
};

/** The same camera ray feeds the simulation and the frame. A failed boom
 * sweep changes to the head lens, including the normal first-person hands.
 * The player never has to toggle the view manually when backing up to cover. */
export function wakeLens(r:BlackwakeRun,v:BlackwakeView){
  const h=r.hero,origin=new T.Vector3(h.x,r.eyeHeight,h.z);
  if(!v.third)return origin;
  const radius=.19,cy=Math.cos(v.yaw),sy=Math.sin(v.yaw);
  const distance=v.ads?2.06:3.48,back=distance*Math.cos(v.pitch);
  const xBound=r.width*.5-.32,zBound=r.depth*.5-.27;
  function sweep(dir:T.Vector3,far:number){
    let stop=wakeRay(origin,dir,r.fixtures,far,radius,(x,z)=>r.floorAt(x,z));
    if(Math.abs(dir.x)>.0001)stop=Math.min(stop,(Math.sign(dir.x)*xBound-origin.x)/dir.x);
    if(Math.abs(dir.z)>.0001)stop=Math.min(stop,(Math.sign(dir.z)*zBound-origin.z)/dir.z);
    return Math.max(0,stop);
  }
  // Withdraw the shoulder before retracting the whole camera in tight corners.
  const side=v.right?1:-1;
  const dir=new T.Vector3(cy*side,0,-sy*side);
  const shoulder=side*Math.min(sweep(dir,1),v.ads?.61:.76);
  dir.set(sy*back+shoulder*cy,(v.ads?.24:.49)-Math.sin(v.pitch)*distance,cy*back-shoulder*sy);
  const far=dir.length(),allowed=sweep(dir.normalize(),far);
  if(allowed<1.39)return origin;
  return origin.addScaledVector(dir,allowed);
}

const zero=new T.Vector3();
/** The Warcamp's existing first-person character, sleeve dyes, equipment
 * model and sockets. This layer has its own depth so nearby masonry can't
 * clip the arms. The world reticle stays on the simulation's camera ray. */
export class WakeHands {
  private readonly vm:ViewModel;
  private readonly offset=new T.Vector3();
  private blend=0;
  private sway=0;
  constructor(camera:T.PerspectiveCamera,character:CharacterId,look:Look,private reduced:boolean){
    this.vm=new ViewModel(camera,0,look,{data:{reducedMotion:reduced,headBob:1}});
    this.vm.setCharacter(character,look);
  }
  render(gr:import('./Renderer').GameRenderer,r:BlackwakeRun,v:BlackwakeView,dt:number,time:number){
    const vm=this.vm;
    if(vm.cur!==r.primary)vm.resetPresentation(r.primary);
    const model=vm.modelFor(r.primary);
    model.mesh.visible=vm.root.visible=true;
    vm.layer.resize(sceneFrame.aspect,v.viewFov);
    const pose=presentation(r.primary),m=vm.mount;
    const reloading=r.reloadCd>0;
    const reload=reloading?Math.sin(Math.PI*clamp(r.reloadCd/r.reloadTime,0,1)):0;
    const aim=Number(v.ads&&!reloading&&!r.sprint);
    this.blend=this.reduced?aim:damp(this.blend,aim,32,dt);
    this.sway=damp(this.sway,!this.reduced&&r.hero.moving?1:0,17,dt);
    const a=this.blend,bob=this.sway*(1-a),kick=this.reduced?0:r.recoil;
    const step=time*(r.sprint?13:9);
    const dip=reload+(r.sprint?.5:0);
    m.position.set(...pose.at).lerp(this.offset.copy(model.sight).multiplyScalar(-pose.scale).setZ(-.56),a);
    m.position.x+=.017*bob*Math.sin(step)-.038*dip;
    m.position.y-=.012*bob*Math.cos(step*2)+.078*dip;
    m.position.z+=kick*.065;
    m.rotation.set(pose.angles[0]*(1-a)+kick*.04-.12*dip,pose.angles[1]*(1-a)+.33*dip,
      pose.angles[2]*(1-a)+.39*reload);
    // Sweep the hands on a close strike, in sync with the third person pose.
    const swing=this.reduced?0:Math.sin(Math.PI*clamp((.68-r.meleeCd)/.35,0,1));
    m.position.x-=swing*.245;m.position.z+=swing*.093;m.rotation.y-=swing*.41;
    m.scale.setScalar(pose.scale);m.updateMatrix();
    for(const arm of vm.arms){
      const socket=arm.side===1?pose.right:pose.left;
      arm.group.visible=!!socket;
      if(socket){
        const reach=arm.side===-1?reload:0;
        this.offset.set(.083*reach,-.134*reach,.17*reach);
        arm.solve(m,socket,this.offset,smoothstep(0,.85,reach),0,zero);
      }
    }
    gr.renderGameplayLayer(vm.layer,a);
  }
  dispose(){this.vm.dispose()}
}
