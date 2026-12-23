import { Color } from 'three/webgpu';
import { quad, tri, type V3 } from '../render/creatures/Sculpt';
import { UNIT, type GeoAcc } from './Geo';

const gold=0xfbc861, rim=0xbb752d;

/** The hanging cloth is visible from both sides. Its fold, hem and device
 * are part of the supporting building's batch. Local +Z points outward. */
export function gonfalon(a:GeoAcc,[x,y,z]:V3,yaw:number,width:number,length:number,
  cloth:number,mark:'star'|'sprig'|'spire'|'wheel') {
  const s=Math.sin(yaw), c=Math.cos(yaw);
  const at=(u:number,drop:number,lift=0):V3=>{
    const d=width*(.09*drop+.07*(1-Math.abs(u)*2)+lift);
    return [x+c*u*width+s*d,y-drop*length,z-s*u*width+c*d];
  };
  a.box(x,y,z,width*1.23,width*.085,width*.095,rim,0,yaw);
  for(const side of [-1,1]){
    a.prim(UNIT.ico,...at(side*.61,0),width*.14,width*.14,width*.14,gold);
    const top=at(side*.5,0),low=at(side*.5,.8),tip=at(0,1);
    quad(a,at(0,0),top,low,tip,cloth);
    quad(a,tip,low,top,at(0,0),cloth);
    for(const face of [-1,1]){
      const p=(u:number,h:number)=>at(side*u,h,face*.011);
      const panel=(i:V3,j:V3,k:V3,l:V3)=>side===face?quad(a,l,k,j,i,gold):quad(a,i,j,k,l,gold);
      panel(p(.46,0),p(.49,0),p(.49,.8),p(.46,.78));
      panel(p(.46,.78),p(.49,.8),p(0,.99),p(0,.95));
      const petal=(u:number,h:number,v:number,k:number,scale:number)=>{
        panel(p(u,h),p((u+v)*.5-scale,(h+k)*.5),p(v,k),p((u+v)*.5+scale,(h+k)*.5));
      };
      if(mark==='sprig'){
        panel(p(0,.24),p(.024,.27),p(.024,.72),p(0,.75));
        for(let i=0;i<3;i++)petal(.026,.42+i*.14,.19+i*.06,.21+i*.14,.063);
      } else if(mark==='spire'){
        panel(p(0,.18),p(.089,.39),p(.063,.65),p(0,.78));
        petal(.115,.63,.292,.25,.077);
      } else if(mark==='wheel'){
        for(let t=0;t<4;t++){
          const edge=(i:number,r:number)=>p(Math.sin(i*Math.PI/4)*r,.46-Math.cos(i*Math.PI/4)*r*width/length);
          panel(edge(t,.24),edge(t,.295),edge(t+1,.295),edge(t+1,.24));
          panel(edge(t+.4,.025),edge(t+.4,.24),edge(t+.6,.24),edge(t+.6,.025));
        }
      } else {
        const pts=[[0,.16],[.085,.389],[.338,.456],[.085,.521],[0,.755]];
        for(let i=0;i<4;i++) {
          const [u,h]=pts[i], [v,k]=pts[i+1];
          if(side===face)tri(a,p(0,.456),p(v,k),p(u,h),gold);
          else tri(a,p(0,.456),p(u,h),p(v,k),gold);
        }
      }
    }
  }
}

/** A flared metal bowl with three tongues of amber fire. */
export function brazier(a:GeoAcc,[x,y,z]:V3,k:number){
  const iron=0x443744, amber=new Color(4.2,1.32,.12);
  for(const [h,d,t,c] of [[.09,1.26,.23,iron],[.32,.78,.44,rim],[.51,1.65,.24,iron],[.68,1.83,.14,gold]]) {
    a.prim(UNIT.cyl,x,y+h*k,z,d*k,t*k,d*k,c);
  }
  for(let i=-1;i<=1;i++){
    const length=i===0?1.63:i>0?1.12:.76;
    a.prim(UNIT.cone,x+.36*k*i,y+(.61+length*.5)*k,z,.69*k,length*k,.81*k,
      i?amber:new Color(4.8,2.37,.49),-.19,i,-i*.42);
  }
}
