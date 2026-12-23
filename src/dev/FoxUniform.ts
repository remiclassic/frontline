import type {Chart} from './FoxAtlas';
import {Vector3 as V, Color} from 'three/webgpu';
import {CLOTH,METAL,LEATHER} from './FoxSculpt';
const {sin,cos,PI,abs,max}=Math, tau=2*PI;
type Surface=(u:number,v:number)=>V;
type Emit=(p:V,n:V,c:Color,k:number,chart:Chart)=>void;

// Millimetres in the bind space of the spine. Derive normals from the
// continuous surface so both sides of a swept seam share the same light.
export function uniform84(level:number,emit:Emit,part="body",cut=0,sculptWrap=false,refined=false,balance=false,wrist=false){
  const detail=(cut===2?[0,.19,.36,.55,.71]:[0,.19,.36,.61,.89])[level];
  function patch(w:number,h:number,point:Surface,out:Surface,kind:number,tone:number,dye=(u:number,v:number)=>1,chart?:(u:number,v:number)=>Chart){
    const cols=max(2,Math.round(w*detail)),rows=max(1,Math.round(h*detail));
    const grid:{p:V;n:V;c:Color;chart:Chart}[]=[];
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const u=i/cols,v=j/rows,p=point(u,v),e=.0001;
      const n=point(u+e,v).sub(point(u-e,v)).cross(point(u,v+e).sub(point(u,v-e))).normalize();
      if(n.lengthSq()<.1)n.copy(out(u,v)).normalize();
      if(n.dot(out(u,v))<0)n.negate();
      const tile=kind===METAL?7:part==='boot'?14:kind===CLOTH?15:12;
      grid.push({chart:chart?chart(u,v):[tile,u,1-v],p:p.multiplyScalar(.001),n,c:new Color(tone).multiplyScalar(dye(u,v))});
    }
    function tri(i:number,j:number,k:number){
      const a=grid[i],b=grid[j],c=grid[k];
      const flip=b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p)).dot(a.n)<0;
      for(const x of [a,flip?c:b,flip?b:c])emit(x.p,x.n,x.c,kind,x.chart);
    }
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const a=j*(cols+1)+i,b=a+cols+1;
      tri(a,a+1,b);tri(b,a+1,b+1);
    }
  }
  const radial=(u:number)=>new V(sin(tau*u),0,-cos(tau*u));
  const front=()=>new V(0,0,-1);
  const gold=0xe99938;
  // Undercut each roll into the previous fold. The left knot pulls the
  // folds upward and the free end of the top roll crosses the throat.
  function wrap(u:number,t:number,r:number){
    const a=u*tau,x=sin(a),z=cos(a),f=max(0,z);
    const w=286-151*t+26*t*t,d=184-53*t;
    const sag=(122-79*t)*f**2;
    // Keep the rear rise monotonic where the collar compresses.
    const tension=balance?.29+.71*f:1;
    const y=505+116*t-sag+tension*(24*x*sin(7*t+.5)+13*sin(3*a+5*t))+9*x;
    const back=cut?max(0,-z)**2:0;
    return new V((w+r)*x,y+back*(8-(balance?4:11)*sin(3*a+5*t)),4-(d+r+6*sin(3*a+7*t)+back*12)*z);
  }
  if(part==="body")for(let i=0;i<4;i++){
    const fold=(u:number,v:number)=>{
      const t=(i+v*1.23)/4+.065*sin(tau*u+i*1.8)*sin(PI*i/4);
      if(cut){
        const bias=sin(u*tau+1.4*i);
        const pleat=sin(v*PI)**2*(6+3*bias)+2*sin(2*v*PI);
        if(sculptWrap){
          // Shared boundary curve keeps all four rolls closed at the side.
          const h=(i+v)*.25;
          const seam=h+.047*sin(tau*u+h*5)*sin(PI*h);
          const roll=sin(PI*v);
          if(balance){
            const pull=cos(tau*u-.6+h*2.7);
            const gather=sin(tau*2*u+3*h);
            return wrap(u,seam+.044*pull*sin(PI*h)+.014*bias*roll,
              8+4*gather+roll*(11+5*pull+4*bias+6*cos(PI*v)));
          }
          return wrap(u,seam+.018*bias*roll,8+roll*(10+4*bias+3*cos(PI*v))+3*sin(3*u*tau+4*h));
        }
        return wrap(u,t+.043*bias*sin(PI*v),10+pleat+4*cos(PI*v)+3*sin(5*u*tau+i));
      }
      return wrap(u,t,7+sin(v*PI)*16+5*cos(v*PI)+3*sin(5*u*tau+i));
    };
    patch(56,8,fold,radial,CLOTH,0x7b0b1c,(u,v)=>balance?.49+.42*sin(PI*v**.78)+.1*cos(tau*u+2*i+v):sculptWrap?.56+.39*sin(PI*v)+.06*sin(8*u+v*4):cut?.32+.55*sin(PI*(v*.74+.025))+.1*sin(tau*2*u+v*3):.17+.83*sin(PI*(v*.87+.035))+.08*cos(tau*3*u+v),(u,v)=>[8,1-Math.abs(2*u-1),(4-i-v)/4]);
    if(!i)patch(56,4,(u,v)=>{
      if(!balance)return wrap(u,.036*v,15+sin(v*PI)*6+3*sin(5*u*tau));
      // Bind the trim to the fold's actual hem. A separate wrap intersected
      // the pleats and left bits of brass visible through the back.
      const drop=(1-v)*(1+Math.max(0,-cos(u*tau))*.5);
      const edge=fold(u,0).addScaledVector(radial(u),3*sin(PI*v)-drop);
      edge.y-=drop*10;
      return edge;
    },radial,METAL,gold,(_,v)=>.56+.72*v);
    if(i===3)patch(56,5,(u,v)=>fold(u,1).lerp(new V(95*sin(u*tau),589,-79*cos(u*tau)),v).add(new V(0,10*sin(v*PI),0)),()=>new V(0,1,0),CLOTH,0x681022);
  }
  function stud(p:V,r:number){
    patch(14,5,(u,v)=>p.clone().add(new V(r*cos(u*tau)*cos(v*1.55),r*sin(u*tau)*cos(v*1.55),-r*sin(v*1.55))),front,METAL,gold,(_,v)=>.55+v);
  }
  function hardware(){
  // Keep each reinforced section in its own joint's coordinate frame.
  if(part==='boot'){
    const section=(u:number,y:number,w:number,reach:number,heel:number)=>{
      const a=u*tau,f=cos(a),x=sin(a);
      if(refined){
        const toe=max(0,f),upper=Math.min(1,y/45),ankle=max(0,1-abs(y-109)/28);
        const sole=y<28?1.035:1;
        return new V(w*sole*x*(1+.19*f+.08*toe**2-.045*ankle),
          y+toe**6*(8-13*upper)+ankle*(3*sin(3*a)+4*f),
          -(reach-heel)*.5-(reach+heel)*.5*f+ankle*4*cos(2*a)+toe**4*upper*4);
      }
      return new V(w*x*(.97+.14*f+(cut?.054*max(f,0):0)),y+max(0,1-abs(y-80)/50)*(cut?11:7)*f,-(reach-heel)*.5-(reach+heel)*.5*f);
    };
    const rows=[[0,.01,62,-61.98],[0,73,188,64],[5,77,192,68],[22,77,192,68],[26,75,190,66],
      [28,75,190,66],[32,77,191,67],[36,74,187,65],[57,73,184,64],[70,71,176,62],[81,68,158,60],
      [88,66,129,60],[95,64,100,60],[103,62,91,60],[109,60,82,59],[116,61,81,60],[132,60,69,61],[143,50,50,53],[146,.01,.01,.01]];
    for(let i=1;i<rows.length;i++){
      const row=(u:number,k:number)=>{const [y,w,f,b]=rows[k];return section(u,y,w,f,b)};
      patch(32,1,(u,v)=>row(u,i-1).lerp(row(u,i),v),u=>radial(u).add(new V(0,i===1?-10:i>8?.68:0,0)),LEATHER,
        i<=4?0x2c1818:i===6?0x985427:i===7?0x422016:i<12?0x552c20:0x3e211d,
        u=>.8+(refined?.025:.09)*cos(u*9)+(i===14?.16:0),(u,v)=>[14,u,1-(i-1+v)/(rows.length-1)]);
    }
    for(const z of [136,104,85]){
      patch(24,6,(u,v)=>{
        const a=(u-.5)*2.86;
        return new V(68*sin(a),31+(z===136?61:z===104?71:78)*cos(a)+3*sin(PI*v),-z+12*v+15*sin(a)**2);
      },u=>new V(sin((u-.5)*2.86),1,-.3),LEATHER,0x824526,(_,v)=>.45+.71*sin(PI*v));
    }
    return;
  }
  if(part==='glove'||part==='knee'||part==='shoulder'||part==='leg'){
    const arm=part==='glove',shin=part==='knee';
    const fitted=arm&&balance&&wrist;
    if(fitted){
      // Recess the swivel behind a rolled binding so the palm can rotate
      // without exposing the stock bracer end or its buried buckle.
      patch(32,10,(u,v)=>{
        const a=tau*u,r=49-26*v-12*v*v+2*sin(PI*v);
        return new V(r*sin(a),-221-62*v,-r*cos(a));
      },radial,LEATHER,0x3e221e,(_,v)=>.74+.34*sin(PI*v));
      patch(32,3,(u,v)=>new V(11*(1-v)*sin(u*tau),-283-3*v,-11*(1-v)*cos(u*tau)),
        ()=>new V(0,-1,0),LEATHER,0x371c17);
    }
    const bands=arm?refined?[[48,77,36],[227,62,66]]:[[57,76,27],[210,62,50]]:shin?[[78,83,47]]:part==='shoulder'?[[226,72,22]]:[];
    for(const [y,r,h] of bands){
      const band=(u:number,v:number)=>{
        const a=tau*u,w=r+(2-v)*2+2*sin(v*PI)+1.4*cos(v*PI*4)
          -(refined&&arm&&y>200?6*(1-v)**2:0);
        return new V(w*sin(a),-y+(v-.5)*h+(fitted&&y>200?5:9)*cos(a+.6),(shin?12:0)-w*cos(a));
      };
      patch(fitted?38:26,9,band,radial,LEATHER,arm||shin?0x894225:0x552a20,(_,v)=>.48+.43*sin(PI*v)+.24*cos(PI*4*v)**6);
      for(const v of [0,1])patch(fitted?38:26,2,(u,t)=>band(u,v).addScaledVector(radial(u),-t*(fitted&&y>200&&v===0?34:17)),()=>new V(0,v?1:-1,0),LEATHER,0x4d261a);
      if(fitted&&y>200){
        for(const v of [.12,.88]){
          patch(38,3,(u,t)=>band(u,v+.042*(t-.5)).addScaledVector(radial(u),.8+sin(PI*t)),
            radial,LEATHER,0xba7044,(_,t)=>.69+.5*sin(PI*t));
        }
        for(const u of [.96,.04])stud(band(u,.51),6);
      }else if(arm)stud(band(.06,.5),5);
    }
    if(shin&&level>1){
      const outline=[[-1,.37],[0,.96],[1,.37],[.81,-.48],[0,-.94],[-.81,-.48]];
      for(let i=0;i<6;i++){
        const [x,y]=outline[i],[X,Y]=outline[(i+1)%6];
        const border=(u:number,v:number)=>{
          const a=x+(X-x)*u,b=y+(Y-y)*u;
          return new V(a*(70-7*v),b*(70-7*v),-89+23*abs(a)-6*sin(v*PI)-5*v);
        };
        patch(6,4,border,front,METAL,0xd58c3b,(_,v)=>.55+.75*sin(v*PI));
        if(i===0||i===2)stud(border(.5,.6),4);
      }
    }
    if(arm||shin){
      const seam=(u:number,v:number)=>{
        const r=arm?73-14*u:82-23*u;
        const a=v*.061+.25;
        return new V(r*sin(a),arm?-58-u*145:-86-u*237,(shin?12:0)-r*cos(a));
      };
      patch(14,3,seam,front,LEATHER,0x321718);
      if(level>1)for(let i=0;i<14;i++)patch(2,1,(u,v)=>seam((i+.64*u)/14,.25+.5*v).add(new V(0,0,-1)),front,LEATHER,0xca7b3d);
    }
    return;
  }
  // Convex pouch lids and turned-down edges. Preserve the original bag mount.
  for(const side of [-1,1]){
    const w=side>0?66:50;
    const bag=(x:number,y:number,z:number)=>new V(x,y,z).applyAxisAngle(new V(0,0,1),-side*.043)
      .applyAxisAngle(new V(0,1,0),-side*.65).add(new V(118*side,5,-97));
    const flap=(u:number,v:number)=>{
      const x=2*u-1;
      return bag(w*x*(1-.095*(1-v)**6),-18+15*x*x+v*(86-15*x*x),-79+7*x*x+15*v**8+6*(1-v)**9);
    };
    patch(18,12,flap,front,LEATHER,sculptWrap?0xa15c32:0x813f20,(u,v)=>.54+.39*sin(v*2.9)+.12*cos(u*17),(u,v)=>[11,u,1-v]);
    for(let i=0;i<12;i++)patch(2,1,(u,v)=>flap((i+.2+.58*u)/12,.07+.023*v).add(new V(side,0,-1)),front,LEATHER,0xda8746);
    patch(6,8,(u,v)=>bag(24*u-12,122*v-65,-82+6*cos(v*PI)),front,LEATHER,0x482017);
    patch(24,4,(u,v)=>{
      const x=cos(u*tau),y=sin(u*tau);
      return bag((17-5*v)*Math.sign(x)*abs(x)**.34,-12+(16-5*v)*Math.sign(y)*abs(y)**.34,-89-2*sin(v*PI));
    },front,METAL,gold);
    stud(bag(0,38,-85),5);
    // Shoulder harness keepers.
    patch(24,4,(u,v)=>{
      const x=cos(u*tau),y=sin(u*tau);
      return new V(side*(90+(22-v*5)*Math.sign(x)*abs(x)**.36+7*y),355+(19-v*5)*Math.sign(y)*abs(y)**.36-7*x,-182-3*sin(PI*v)+4*y);
    },front,METAL,gold);
  }
  patch(16,8,(u,v)=>new V(10*sin(u*tau),202+56*v,-201+16*v-10*cos(u*tau)),radial,METAL,0xb06928,(_,v)=>.61+.52*cos(PI*3*v)**4);
  }
  if(part!=="body"){hardware();return;}
  hardware();
  for(const s of [-1,1])for(let layer=0;layer<2;layer++){
    const plate=(u:number,v:number,r=0)=>{
      const a=(u-.5)*3.17,x=layer?148+163*v:185+169*v;
      const radius=(layer?143:133)+14*sin(PI*v)-27*v**4+r;
      const top=(layer?594:541)+15*sin(v*PI)-v*v*65;
      return new V(s*(x-9*v**3*sin(a)**2),top-104+(104+r)*cos(a)+9*v*v*abs(sin(a)),radius*sin(a));
    };
    const out=(u:number,v:number)=>new V(s*(v*.75-.1),cos((u-.5)*3.17),sin((u-.5)*3.17));
    patch(26,12,plate,out,CLOTH,layer?0x78202f:0x611625,(u,v)=>.52+.55*sin(v*2.5)+.08*sin(u*19),(u,v)=>[10,u,v]);
    patch(26,4,(u,v)=>plate(u,1,1-22*v),()=>new V(s,0,0),LEATHER,0x48211c);
    patch(26,4,(u,v)=>plate(u,1-v*.38,-21), (u,v)=>out(u,1-v*.38).negate(),LEATHER,0x431c19);
    patch(26,6,(u,v)=>plate(u,cut?.84+.16*v:.885+.115*v,cut?1+5*Math.min(1,v*5,(1-v)*5):1+6*sin(v*PI)),out,METAL,gold,(_,v)=>.6+.8*sin(v*PI));
    for(const edge of [0,1]){
      patch(12,5,(u,v)=>plate(edge?1-.044*v:.044*v,balance?.85*u:u,
        balance?2+(1-u**8)*4*sin(PI*v):2+5*sin(PI*v)),(u,v)=>out(edge,u),METAL,gold);
      patch(12,2,(u,v)=>plate(edge,u,2-23*v),()=>new V(0,-1,0),LEATHER,0x391921);
    }
    for(const v of [.39,.73]){
      // Seat the rivets on the outer shell, clear of the overlapping lip.
      if(!balance)stud(plate(.14,v,1),8);
      else if(layer)stud(plate(.14,v,2),8);
    }
  }
  // Lathed enamel boss and raised oak sprig.
  const badge=(x:number,y:number,d:number)=>new V(112+x,498+y,-187+.27*x+.18*y-d);
  const rows=[[.01,3],[45,4],[46,10],[49,13],[54,13],[58,8],[58,-8],[47,-32]];
  for(let i=1;i<rows.length;i++){
    const [r,d]=rows[i-1],[R,D]=rows[i];
    patch(44,1,(u,v)=>badge((r+(R-r)*v)*cos(tau*u),(r+(R-r)*v)*sin(tau*u),d+(D-d)*v),
      u=>new V((d-D)*cos(tau*u),(d-D)*sin(tau*u),r-R),i===1?CLOTH:METAL,[0,0x871628,0x93501a,0xe49b42,0xffce74,0xdf8936,0x9c501e,0x57311c][i]);
  }
  function leaf(x:number,y:number,X:number,Y:number,w:number){
    patch(9,5,(u,v)=>badge(x+(X-x)*u+(2*v-1)*w*sin(PI*u),y+(Y-y)*u-(2*v-1)*w*sin(PI*u)*Math.sign(X),6+4*sin(v*PI)),front,METAL,0xffc365);
  }
  for(const s of [-1,1])for(const y of [-18,2])leaf(0,y,s*28,y+19,5);
  leaf(0,10,0,36,8);
  patch(4,2,(u,v)=>badge(4*u-2,50*v-29,7+3*sin(PI*u)),front,METAL,0xffcf79);
}
