import { Matrix4 } from 'three/webgpu';
import { type GeoAcc, UNIT } from '../world/Geo';
import { fin, quad, transformSince, tri, type V3 } from './creatures/Sculpt';

const ink=0x101532, indigo=0x1c3158, teal=0x146475, jade=0x29acaf;
const pearl=0xffe5ae, gold=0xffb94d, blue=0x95ede3, light=0x54fff0;

// Each section goes from the leading edge to the trailing edge. Broad
// shoulders roll up into thin, swept tips. The two skins share their rims.
const span = [
  // z, nose, trailing edge, elevation, thickness radius
  [0,    .826, -.92,  .014, .194],
  [.145, .808, -.79,  .015, .179],
  [.325, .715, -.573, .022, .132],
  [.543, .584, -.449, .046, .092],
  [.805, .393, -.415, .075, .071],
  [1.08, .16,  -.437, .085, .052],
  [1.33,-.106, -.477, .063, .034],
  [1.53,-.393, -.544, .012, .019],
];

function wing(a:GeoAcc) {
  const rows=span.map(([z,x,back,y,r])=>{
    const p=(t:number,h:number):V3=>[x+(back-x)*t,y+h*r,z];
    const front=p(0,-.1), rear=p(1,-.08);
    return {
      above:[front,p(.14,.69),p(.38,1.12),p(.72,.63),rear],
      below:[front,p(.075,-.58),p(.14,-.76),p(.335,-1),p(.53,-.93),
        p(.71,-.69),p(.797,-.51),rear],
    };
  });
  const tip:V3=[-.707,-.073,1.672];
  for(let i=0;i<rows.length;i++){
    const {above,below}=rows[i];
    const top=[i<2?teal:jade,indigo,ink,i>4?jade:teal];
    const under=i<2 ? [ink,blue,pearl,ink,blue,teal,indigo]
      : [ink,light,teal,indigo,ink,i>4?blue:jade,indigo];
    for(let j=0;j<top.length;j++) {
      const p=above[j],q=above[j+1],next=rows[i+1]?.above;
      if(next)quad(a,p,q,next[j+1],next[j],top[j]);
      else tri(a,p,q,tip,j===0?gold:top[j]);
    }
    for(let j=0;j<under.length;j++){
      const p=below[j],q=below[j+1],next=rows[i+1]?.below;
      if(!next){tri(a,q,p,tip,j===0?gold:under[j],j===1?2.4:1);continue;}
      if(i===1 && j===2){
        // Narrow gill bars taper outward across the light throat.
        const cut=(v:V3,w:V3,t:number):V3=>[v[0]+(w[0]-v[0])*t,v[1]+(w[1]-v[1])*t,v[2]];
        let inner=p, outer=next[j];
        for (const [u,v,colour] of [[.23,.42,pearl],[.36,.49,teal],[.57,.77,pearl],
          [.69,.84,teal],[1,1,pearl]]){
          const l=cut(p,q,u),r=cut(next[j],next[j+1],v);
          quad(a,inner,outer,r,l,colour);
          inner=l;outer=r;
        }
        continue;
      }
      // Split the ventral band into a bright heart and a row of paired
      // scales. The markings are faces in the skin so they follow its bend.
      const scale=j===3 && i!==1;
      const inner=scale && !(i%2), outer=scale && i%2;
      const glint=i===3 || i===4 ? gold : light;
      const shine=j===1 && i>=2 ? 2.1 : 1;
      tri(a,q,p,inner?next[j]:next[j+1],inner?glint:under[j],inner?2.6:shine);
      if(inner)tri(a,q,next[j],next[j+1],under[j]);
      else tri(a,p,next[j],next[j+1],outer?glint:under[j],outer?2.6:shine);
    }
  }
}

/** A diamond section keeps the ribbons visible edge-on. The final blades
 * widen slightly and turn to gold before tapering to a point. */
function streamer(a:GeoAcc) {
  const rows=[
    // x, y, z, half-width, half-height
    [-.721, .012, .055, .065, .064],
    [-.974,-.061, .073, .047, .038],
    [-1.26,-.055, .118, .038, .024],
    [-1.53, .052, .185, .032, .018],
    [-1.79, .119, .202, .028, .014],
    [-2.05, .076, .172, .024, .015],
    [-2.29,-.012, .169, .054, .031],
    [-2.49,-.046, .226, .039, .02],
  ].map(([x,y,z,w,h]):V3[]=>[[x,y+h,z],[x,y,z+w],[x,y-h,z],[x,y,z-w]]);
  for(let i=0;i<rows.length;i++)for(let j=0;j<4;j++){
    const p=rows[i][j], k=(j+1)%4, q=rows[i][k], next=rows[i+1];
    if(next) {
      if(j===1){
        tri(a,p,next[j],q,light,2.6);
        tri(a,next[j],next[k],q,light,2.6);
      } else quad(a,p,next[j],next[k],q,j===2 && i>=5 ? gold : j===0 ? teal : indigo);
    } else tri(a,p,[-2.716,.026,.356],q,gold,2);
  }
}

function face(a:GeoAcc) {
  // Two cupped cephalic fins curl up and out on either side of the mouth.
  const rows=[
    [.587,-.022,.236,.088,.089],
    [.783,-.076,.237,.072,.069],
    [.922,-.059,.279,.049,.042],
    [1.014,.008,.308,.025,.023],
  ].map(([x,y,z,w,h]):V3[]=>[[x,y+h,z],[x,y,z+w],[x,y-h,z],[x,y,z-w]]);
  for(let i=0;i<rows.length;i++)for(let j=0;j<4;j++){
    const p=rows[i][j], k=(j+1)%4, q=rows[i][k], next=rows[i+1];
    if(next)quad(a,p,q,next[k],next[j],[teal,ink,pearl,jade][j]);
    else tri(a,p,q,[.997,.096,.32],gold,2);
  }
  a.prim(UNIT.ico,.694,-.042,.328,.133,.112,.133,ink);
  const pupil:V3=[.73,-.09,.373];
  const iris:V3[]=[[.757,-.081,.339],[.74,-.05,.385],[.691,-.081,.391],[.708,-.112,.345]];
  for(let i=0;i<4;i++)tri(a,pupil,iris[i],iris[(i+1)%4],gold,2.8);
}

/** Local +X leads, +Y is dorsal. Mirror the entire half to preserve winding. */
export function skyRay(a:GeoAcc):void {
  fin(a,[-.232,.128,0],[-.65,.029,0],[-.713,.268,0],.069,teal);
  for(const sign of [1,-1]){
    const start=a.vertexCount;
    wing(a);
    streamer(a);
    face(a);
    if(sign<0)transformSince(a,start,new Matrix4().makeScale(1,1,-1));
  }
}
