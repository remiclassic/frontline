import * as T from 'three/webgpu';
import {atlasUV} from './FoxAtlas';

const {sin,cos,PI,exp}=Math;
const S=T.MathUtils.smoothstep;
const bell=(x:number,r:number)=>exp(-(x*x)/(r*r));
// The shell is closed at both poles. Front, lip, concha and back share
// vertices, including the two soft ridges growing from the ear floor.
// Dimensions in mm before the ear joint's non-uniform scale.
export function foxEar(level:number,side:number,profile:number,organic=false){
  const [height,width,depth,flare,sweep,cup]=[
    [151,54,52,9,32,39],[161,62,47,24,20,43],[154,58,52,17,28,44]
  ][profile-1];
  const cols=[0,14,20,26,32][level],rows=[0,10,12,15,19][level];
  const points:number[]=[],colors:number[]=[],tags:number[]=[],uv:number[]=[],finish:number[]=[],index:number[]=[];
  const ember=new T.Color(0xe57024),tip=new T.Color(0x3c2624),rose=new T.Color(0xa35444),milk=new T.Color(0xffebc6);
  for(let j=0;j<=rows;j++){
    const f=j/rows;
    const y=-55+(height+55)*(.5-.5*cos(PI*f)+.061*sin(PI*f*2));
    const t=(y+55)/(height+55);
    const w=width*Math.pow(sin(PI*t),.59)*(1.21-.48*t);
    const d=depth*Math.pow(sin(PI*t),.63)*(1.52-1.13*t);
    for(let i=0;i<(j&&j<rows?cols:1);i++){
      const arc=i*2*PI/cols,a=arc-.32*sin(arc),x=sin(a),front=cos(a);
      const u=x+.12*(t-.48)+side*.035;
      const opening=S(t,.23,.51)*(1-S(t,.76,.955))*S(front,.28,.83);
      const recess=opening*(1-S(Math.abs(u),.35,.91));
      const fold=bell(u+.29-.97*(t-.39),.265)*bell(t-.52,.17)
        +.78*bell(u-.28-.83*(t-.5),.19)*bell(t-.55,.125);
      const ridge=fold*S(front,.48,.87);
      const root=organic?bell(t-.34,.14):0;
      const curl=root*bell(x-.66,.39);
      const px=x*w*(1+.09*root)+4*curl+flare*t*t-3*sin(PI*t)+4+front*w*.17+5*sin(PI*t*2);
      const pz=d*(-front+.41*x)*(1+.07*root)+4*curl+sweep*t*t-17*sin(PI*t)-8*sin(PI*t*2)
        +cup*recess-33*ridge-12*opening*bell(Math.abs(u)-.71,.17);
      points.push(side*px*.001,(y-3*curl)*.001,pz*.001);
      const inner=S(front,.54,.78)*(1-S(Math.abs(u),.53,.8))*S(t,.27,.46)*(1-S(t,.83,.96));
      const lip=opening*bell(Math.abs(u)-.73,.16);
      const c=ember.clone().lerp(tip,S(t,.38,.76))
        .lerp(rose,inner)
        .multiplyScalar(1-.48*recess*S(t,.35,.7))
        .lerp(milk,S(ridge,.045,.96)*S(t,.23,.52)*.86)
        .multiplyScalar(1-.09*recess+.41*lip+.18*ridge-.15*S(t,.58,.87));
      if(organic)c.lerp(ember,.58*(1-S(t,.29,.46))).multiplyScalar(1+.09*curl);
      colors.push(c.r,c.g,c.b);tags.push(0,.1*recess,0,.93);finish.push(.81,1);
      // Wrap the front over the center and the rear onto the neutral wings.
      // Fade the rear seam into the chart border.
      const blend=S(front,0,.5);
      uv.push(...atlasUV(2,.5+.49*x,.73*(1-t)*blend+(.79+.19*t)*(1-blend)));
    }
  }
  const at=(j:number,i:number)=>j===0?0:j===rows?points.length/3-1:1+(j-1)*cols+i%cols;
  function tri(a:number,b:number,c:number){
    if(a!==b&&a!==c&&b!==c)index.push(a,side>0?b:c,side>0?c:b);
  }
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    tri(at(j,i),at(j+1,i),at(j,i+1));
    tri(at(j,i+1),at(j+1,i),at(j+1,i+1));
  }
  const g=new T.BufferGeometry();
  for(const [name,data,size] of [['position',points,3],['color',colors,3],['pilotPaint',tags,4],['finish',finish,2],['uv',uv,2]] as const)
    g.setAttribute(name,new T.Float32BufferAttribute(data,size));
  g.setIndex(index);g.computeVertexNormals();
  const n=g.attributes.normal,p=g.attributes.position;
  const nn=new T.Vector3(),skull=new T.Vector3();
  for(let i=0;i<p.count;i++){
    skull.set(side*.067+p.getX(i),.083+p.getY(i),.03+p.getZ(i)).normalize();
    nn.fromBufferAttribute(n,i).lerp(skull,.82*(1-S(p.getY(i),-.014,.051))).normalize();
    n.setXYZ(i,nn.x,nn.y,nn.z);
  }
  g.computeBoundingSphere();
  return g;
}
