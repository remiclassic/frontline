import * as T from 'three/webgpu';
import { controlHub } from '../SeatLayout';
import type { Arm } from './Arm';
import type { Socket } from './Poses';

// A closed wrap curves from +13 mm at the knuckle to -51 mm at the
// fingertip. Centre the grip in that opening, not on the wrist origin.
export const wrapOffset=.019;
const sockets=(bar:boolean):Socket[]=>[-1,1].map(side=>({
  at:[side*(controlHub.radius+(bar?0:wrapOffset)),bar?wrapOffset:0,0],angles:[0,0,bar?side*Math.PI/2:0],grip:'wrap'
}));
const wheel=sockets(false),bars=sockets(true);

/** Bring the actual sprung steering pivot into the arm layer. Both cameras
 * use the same lens while driving, so looking away leaves the hands behind. */
export class Controls extends T.Group {
  private zero=new T.Vector3();
  private relative=new T.Matrix4();
  update(control:T.Object3D,camera:T.Camera,arms:Arm[],bar:boolean,enter:number){
    camera.updateWorldMatrix(true,false);
    control.updateWorldMatrix(true,false);
    this.relative.multiplyMatrices(camera.matrixWorldInverse,control.matrixWorld);
    this.relative.decompose(this.position,this.quaternion,this.scale);
    this.updateMatrix();
    for(let i=0;i<arms.length;i++){
      const arm=arms[i];
      arm.solve(this,(bar?bars:wheel)[i],this.zero,1-enter,0,this.zero);
      const p=arm.hand.position;
      arm.group.visible=p.z<-.085&&Math.abs(p.x)<-p.z*1.9;
    }
  }
}
