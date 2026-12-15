import { ExtrudeGeometry, Group, Mesh, Shape, Vector2, type BufferGeometry } from 'three/webgpu';
import { smoothstep } from '../core/math';
import type { CharacterId } from '../sim/CreatureMovement';
import { FIGURE } from '../render/creatures/Figure';
import { GeoAcc, sharedMat } from '../world/Geo';

// Small, bevelled pieces of confetti. Both sides of the stage see the
// same silhouette even when the player turns the model around.
const motifs:Record<CharacterId,[number,number[]]>={
  fox:[0xffc043,[-5,3,-2,1,0,5,2,1,5,3,4,-4,-4,-4]],
  badger:[0xffd333,[0,5,4,5,1,1,4,1,-3,-6,-1,-1,-4,-1]],
  rabbit:[0xff526b,[0,2,2,4,4,4,5,2,5,0,0,-5,-5,0,-5,2,-4,4,-2,4]],
  otter:[0x52dbff,[0,6,3,1,3,-2,2,-4,0,-5,-2,-4,-3,-2,-3,1]],
  stag:[0xabe362,[4,5,4,1,3,-2,1,-3,-2,-3,-4,-5,-5,-4,-3,-2,-3,1,-1,3]],
  owl:[0xffe797,[0,6,1,2,5,2,2,-1,3,-5,0,-3,-3,-5,-2,-1,-5,2,-1,2]],
  squirrel:[0xffad46,[-1,4,0,6,1,6,1,4,4,3,5,1,4,1,3,-3,0,-5,-3,-3,-4,1,-5,1,-4,3]],
  beaver:[0xff9452,[-5,0,0,5,5,0,0,-5]],
};
const shapes=new Map<CharacterId,BufferGeometry>();
function confetti(id:CharacterId) {
  const cached=shapes.get(id);
  if(cached)return cached;
  const [color,xy]=motifs[id], points:Vector2[]=[];
  for(let i=0;i<xy.length;i+=2)points.push(new Vector2(xy[i]/10,xy[i+1]/10));
  const piece=new ExtrudeGeometry(new Shape(points),{depth:.1,bevelSegments:1,bevelThickness:.04,bevelSize:.025});
  const a=new GeoAcc();
  a.prim(piece,0,0,-.05,1,1,1,color);
  a.prim(piece,0,0,-.036,1.15,1.15,.72,0xffe8a0);
  piece.dispose();
  const geometry=a.build();
  shapes.set(id,geometry);
  return geometry;
}

export class CelebrationFlourish extends Group {
  private readonly shoulder:number;
  constructor(id:CharacterId) {
    super();
    const f=FIGURE[id], geo=confetti(id);
    this.shoulder=f.thigh+f.shin+.47*f.torso;
    for(let i=0;i<4;i++)this.add(new Mesh(geo,sharedMat));
  }
  // The first pair springs out as the paws open. The second pair follows
  // on a shorter arc. Keep both clear of the face and the next VIP.
  play(phase:number) {
    this.visible=phase>.58&&phase<.98;
    if(!this.visible)return;
    for(let i=0;i<4;i++){
      const flake=this.children[i],side=i%2?1:-1,late=i>=2;
      const p=(phase-.58-(late?.1:0))/.3;
      flake.visible=p>0&&p<1;
      if(!flake.visible)continue;
      const x=side*(.24+(late?.46:.39)*(1-(1-p)**2));
      const y=this.shoulder-.08+(late?.28:.53)*p+.21*Math.sin(p*Math.PI);
      flake.position.set(x,y,-.32-.15*p);
      flake.rotation.set(0,side*(p-.5)*1.5,side*(.44-p));
      flake.scale.setScalar((late?.108:.173)*smoothstep(0,.21,p)*smoothstep(0,.37,1-p));
    }
  }
}
