import type { GeoAcc } from '../../../world/Geo';
import { stitchCount, stitchFilled, stitchStyle, type Stitch } from '../../../core/Stitches';
import { fine, quad, shade, tri, type V3 } from '../Sculpt';
import { inlay, type Surface } from './Inlay';

// Feed the same length to the cut and the spring solver. The smallest
// characters still need enough train below the yoke for the parted hems.
export function trainLength(length:number,style?:string){
  const s=stitchStyle(style);
  if(!s?.style[3])return length;
  return Math.max(.32,length)*(s.style[3]==='short'?(s.id==='S04'?.31:.49):1);
}
export function hemOffset(s:Stitch,u:number,j:number,length:number){
  switch(s.style[3]){
    case 'scallop': return length*(.117*u*u+(j%2?0:.054));
    case 'point': return .151*length*Math.abs(u);
    case 'short': return .126*length*u*u;
    case 'split': return .179*length*Math.abs(Math.abs(u)-.43);
    case 'fork': return .067*length*(1-Math.abs(u));
    default: return 0;
  }
}

// Keep the wheel at the yoke, where the train cannot fold over its own
// embroidery. Index 1 begins at the top, then clockwise round the back.
function wheel(a:GeoAcc,style:string,at:Surface,trim:number,thread:number,fox:boolean){
  for(let i=0;i<40;i++){
    const done=stitchFilled(style,i+1);
    const point=(offset:number,r:number)=>{
      const t=(i+offset)*Math.PI/20;
      return at(Math.sin(t)*r,-Math.cos(t)*r,.048);
    };
    const strip=(start:number,end:number,inner:number,outer:number,dye:number)=>{
      const l=fox?start:end,r=fox?end:start;
      quad(a,point(l,inner),point(l,outer),point(r,outer),point(r,inner),dye);
    };
    if(done)strip(-.277,.277,1.09,1.39,trim);
    else{
      strip(-.331,-.183,1.1,1.39,thread);
      strip(.183,.331,1.1,1.39,thread);
      strip(-.183,.183,1.33,1.39,thread);
    }
  }
  if(stitchCount(style)===40){
    const knot=at(0,.94,.31);
    for(const dir of [-1,1]){
      const upper=at(dir*.285,.835,.107),lower=at(dir*.285,1.078,.113);
      const reverse=(dir<0)!==fox;
      tri(a,knot,reverse?lower:upper,reverse?upper:lower,trim);
      const tip=at(dir*.091,1.133,.117),end=at(dir*.196,.979,.111);
      // The last open loop closes in the trim colour. Keep its two loose
      // ends in the accent thread when there are no empty loops left.
      tri(a,knot,reverse?end:tip,reverse?tip:end,thread);
    }
  }
}

/** Project the thread onto the upper pleats. A shallow backing keeps the
 * smaller strokes outside the folds even at the simplified detail level. */
export function crest(a:GeoAcc,s:Stitch,style:string,out:(x:number,y:number)=>V3,cols:number,rows:number,fox:boolean){
  const [,night,trim,gem]=s.colors,mid=(cols-1)/2;
  const large=s.id==='40',dir=fox?-1:1;
  const center=out(mid,.584*rows);
  const radius=Math.min(large?.108:.142,(out(cols-1,rows*.57)[0]-out(0,rows*.57)[0])*(large?.284:.353));
  const at:Surface=(u,v,h)=>[
    center[0]+u*radius*dir,
    center[1]-v*radius,
    center[2]+.044+radius*h-.023*u*u-.008*v*v
  ];
  const ray=(t:number,r:number,h:number)=>at(r*Math.sin(t),-r*Math.cos(t),h);
  const count=fine()?24:12;
  for(let j=0;j<count;j++){
    const t=j*Math.PI*2/count,b=(j+1)*Math.PI*2/count;
    const left=ray(t,1,0),right=ray(b,1,0);
    const stitch=(p:V3,q:V3,r:V3,l:V3,color:number)=>quad(a,p,fox?q:l,r,fox?l:q,color);
    const lip=large?1.44:1.089;
    stitch(left,ray(t,lip,-.013),ray(b,lip,-.013),right,large?night:j%(count/4)===0?gem:trim);
    stitch(ray(t,lip,-.013),ray(t,lip,-.43),ray(b,lip,-.43),ray(b,lip,-.013),shade(trim,.68));
    tri(a,at(0,0,0),fox?left:right,fox?right:left,night);
  }
  inlay(a,s,(u,v,h)=>at(u,v,h+.058),!fox);
  if(large)wheel(a,style,at,trim,gem,fox);
  else if(s.id==='36'||s.id==='38'||s.id==='33'){
    const num=s.id==='33'?18:12;
    for(let i=0;i<num;i++){
      const t=i*Math.PI*2/num;
      const l=ray(t-.058,1.08,.078),r=ray(t+.058,1.08,.078);
      tri(a,ray(t,1.343,.103),fox?l:r,fox?r:l,s.id==='36'?night:trim);
    }
  }
}

export function hemThread(s:Stitch,column:number,cols:number){
  const [cloth,shadow,trim,gem]=s.colors;
  switch(s.id){
    case '11': return column%2?shadow:trim;
    case '17': case '21': case '27': return column%2?trim:gem;
    case '23': return column%3===1?gem:shadow;
    case '30': return column%2?shadow:trim;
    case '37': return [cloth,gem,0xcc4f73,trim,0x5d8495,0x814885,0xea792d][Math.floor(column*7/cols)];
    default:return trim;
  }
}
