import * as T from 'three/webgpu';
import { damp } from '../../core/math';
import type { Vehicle } from '../../sim/Vehicle';
import { GeoAcc, UNIT } from '../../world/Geo';
import type { Arm } from './Arm';
import type { Socket } from './Poses';

const grips:Socket[]=[-1,1].map(side=>({
  at:[side*.194,.036,0],angles:[-.06,-side*.06,0],grip:'wrap'
}));

/** Both grips and the two paw sockets share the pivot below the viewport.
 * A passenger has a fixed handrail. Driver controls follow resolved steering. */
export class Controls extends T.Group {
  private angle=0;
  private zero=new T.Vector3();
  constructor(material:T.Material){
    super();
    const rail=new GeoAcc();
    rail.box(0,-.052,0,.332,.029,.038,0x493127);
    for(const side of [-1,1]){
      rail.box(side*.164,-.038,0,.069,.032,.039,0x966338,0,0,side*.61);
      rail.prim(UNIT.cyl,side*.176,.028,0,.038,.141,.038,0x513729);
      for(const y of [-.029,.087]){
        rail.prim(UNIT.cyl,side*.176,y,0,.046,.012,.046,0xce9853);
      }
    }
    this.add(new T.Mesh(rail.build(),material));
  }
  reset(){this.angle=0;}
  update(dt:number,v:Vehicle,driver:boolean,arms:Arm[],height:number,enter:number,motion:number){
    const steering=driver&&!v.railLength?v.steer:0;
    this.angle=damp(this.angle,steering,16,dt);
    this.rotation.z=this.angle*(v.spec.move==='air'?.19:.32)*motion;
    this.position.set(0,-height*(.79+.58*(1-enter)**2),-.54);
    this.scale.setScalar(T.MathUtils.clamp(height/.275,.83,1.19));
    this.updateMatrix();
    for(let i=0;i<2;i++){
      const arm=arms[i];
      arm.group.visible=true;
      arm.solve(this,grips[i],this.zero,1-enter,0,this.zero);
    }
  }
}
