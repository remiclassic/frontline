import { ShapeUtils, Vector2 } from 'three/webgpu';
import { crestInlays } from '../core/FrontierInlays';
import type { FieldId } from '../core/FrontierLedger';
import { fin, quad, tri, type V3 } from '../render/creatures/Sculpt';
import { UNIT, type GeoAcc } from '../world/Geo';
import { site } from './Places';

/** A gilt oak roundel on the rear wall, clear of the three Beast Hunt stands.
 * Its enamel faces are baked into the existing Homecoming draw on selection. */
export function frontierTrophy(a:GeoAcc,floor:number,id:FieldId) {
  const {x,z,yaw}=site('lodge'),c=Math.cos(yaw),s=Math.sin(yaw);
  const at=(u:number,v:number,d:number):V3=>[x+c*u+s*(d-9.16),floor+2.83+v,z-s*u+c*(d-9.16)];
  const oak=0x512920,gilt=0xe6ac48;
  for(const side of [-1,1]){
    const stem=(t:number,v:number,d=.04)=>at(t*side,v,d);
    // Paired sprays of laurel, with the stalk tenoned behind the rim.
    a.box(...stem(1.26,.02),1.28,.055,.06,gilt,0,yaw,.32*side);
    for(let j=0;j<4;j++){
      const u=.93+j*.248,h=.32*(u-1.26)+.02;
      for(const dir of [-1,1]){
        fin(a,stem(u,h),stem(u+.2,h+.07),stem(u+.31-dir*.06,h+.1+dir*(.29-j*.03)),.025,
          j%2?0xf3ce7f:0xb57938);
      }
    }
  }
  const disk=(diam:number,d:number,depth:number,color:number)=>
    a.prim(UNIT.cyl16,...at(0,0,d),diam,depth,diam,color,Math.PI/2,yaw);
  disk(1.91,.045,.098,oak);
  disk(1.81,.09,.056,gilt);
  disk(1.67,.112,.036,0x19342e);
  for(let i=0;i<8;i++){
    const angle=(i+.5)*Math.PI/4;
    a.prim(UNIT.ico,...at(Math.sin(angle)*.85,Math.cos(angle)*.85,.123),.069,.069,.042,0xffeca7,0,yaw);
  }

  // Use concave outlines intact. Each successive piece overlaps the previous
  // one along the normal so tiny details remain legible from the doorway.
  let d=.135;
  for(const [color,xy] of crestInlays[id]){
    d+=.003;
    for(const side of [-1,1]){
      const pts:Vector2[]=[];
      for(let i=0;i<xy.length;i+=2)pts.push(new Vector2(side*(50-xy[i])*.014,(50-xy[i+1])*.014));
      if(ShapeUtils.isClockWise(pts))pts.reverse();
      const faces=ShapeUtils.triangulateShape(pts,[]);
      const front=pts.map(p=>at(p.x,p.y,d)),back=pts.map(p=>at(p.x,p.y,.129));
      for(const [i,j,k] of faces)tri(a,front[i],front[j],front[k],color,1.35);
      for(let i=0;i<pts.length;i++){
        const j=(i+1)%pts.length;
        if(!pts[i].x&&!pts[j].x)continue;
        quad(a,front[j],front[i],back[i],back[j],color);
      }
    }
  }
}
