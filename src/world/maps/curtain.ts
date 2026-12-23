import type { Prop } from '../MapDef';

/** Build out from the gate piers, with real stone all the way into the
 * scenery. The inner towers guard the bridge, the outer pair the side roads.
 * A split seal marks a one-hit breach. The opposite wing takes two hits. */
export function curtain(props:Prop[], x:number, z:number, weakSide:number, half:number, bay:number) {
  const yaw=Math.PI/2;
  let sealZ=z;
  props.push({k:'gatehouse',x,z,yaw,curtain:true},{k:'drawbridge',x:x-5,z,yaw});
  for (const side of [-1,1]) {
    props.push({k:'bastion',x,z:z+side*9.2,yaw});
    let edge=13.2;
    for(let i=0; edge<half-side*z; i++) {
      if(i===6) {
        props.push({k:'bastion',x,z:z+side*(edge+4),yaw});
        edge+=8;
      }
      const wall:Prop={k:'rampart',x,z:z+side*(edge+3),yaw,curtain:true};
      if(side===weakSide && i===bay) {
        wall.damage=2;
        sealZ=wall.z;
      }
      if(side!==weakSide && i===4) wall.damage=1;
      props.push(wall);
      edge+=6;
    }
  }
  return sealZ;
}
