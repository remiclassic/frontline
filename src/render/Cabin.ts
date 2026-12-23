import * as THREE from 'three/webgpu';
import { GeoAcc, UNIT, sharedMat } from '../world/Geo';
import type { Vehicle } from '../sim/Vehicle';
import { shell } from './Coachwork';

/** A camera-relative binnacle, in the same material and units as the player's hands. */
export class Cabin extends THREE.Group {
  private indicators: THREE.Mesh[]=[];
  constructor(){
    super();
    const a=new GeoAcc(), brass=0xc59349, wood=0x603626;
    shell(a,wood,[[-.085,-.115,.436,.093],[-.05,-.103,.422,.116],[0,-.105,.409,.083]]);
    a.box(0,-.025,0,.698,.016,.014,brass);
    for(const s of [-1,1]){
      const x=s*.097;
      a.prim(UNIT.cyl,x,0,0,.185,.056,.185,0x282221,Math.PI/2)
        .prim(UNIT.cyl,x,0,.029,.17,.011,.17,brass,Math.PI/2)
        .prim(UNIT.cyl,x,0,.036,.148,.008,.148,0x242527,Math.PI/2)
        .prim(UNIT.cyl6,x,0,.049,.028,.012,.028,brass,Math.PI/2);
      for(let i=-5;i<=5;i++){
        const u=i*.46;
        a.box(x+Math.sin(u)*.06,Math.cos(u)*.06,.041,.005,i%2?.015:.01,.003,0xffedc6,0,0,-u);
      }
      const needle=new THREE.Mesh(new GeoAcc().box(0,.025,0,.009,.07,.005,s<0?0xffac57:0xf1e9bd).build(),sharedMat);
      needle.position.set(x,0,.045);this.indicators.push(needle);this.add(needle);
      a.box(.277*s,-.029,0,.172,.061,.035,0x282322);
      for(let i=0;i<3;i++)a.box((.231+i*.041)*s,-.026,.02,.019,.029,.014,brass);
    }
    this.add(new THREE.Mesh(a.build(),sharedMat));
  }
  pose(v:Vehicle){
    // Left is indicated speed, right is remaining hull condition. Keep the centre clear.
    this.indicators[0].rotation.z=2.3-4.6*Math.min(1,Math.abs(v.speed)/v.spec.maxSpeed);
    this.indicators[1].rotation.z=2.3-4.6*Math.max(0,Math.min(1,v.hp/v.spec.hp));
  }
}
