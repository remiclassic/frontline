import * as T from 'three/webgpu';

// Authored silhouettes in front elevation. Depth stations are independent
// of the outline so a socket can have a shoulder and a blade a central ridge.
type XY=[number,number];
type Pt=[number,number,number];
function relief(path:XY[],sections:[number,number][],peak?:Pt){
  const outline=path.map(([x,y])=>new T.Vector2(x,y));
  if(T.ShapeUtils.isClockWise(outline))outline.reverse();
  const rings=sections.map(([z,scale])=>outline.map(({x,y}):Pt=>[x*scale,y*scale,z]));
  const vertices:number[]=[];
  const first=rings[0],last=rings[rings.length-1];
  for(const [i,j,k] of T.ShapeUtils.triangulateShape(outline,[])){
    vertices.push(...first[k],...first[j],...first[i]);
    if(!peak)vertices.push(...last[i],...last[j],...last[k]);
  }
  for(let i=0;i<outline.length;i++){
    const j=(i+1)%outline.length;
    for(let r=1;r<rings.length;r++){
      const a=rings[r-1],b=rings[r];
      vertices.push(...a[i],...a[j],...b[i],...b[i],...a[j],...b[j]);
    }
    if(peak)vertices.push(...last[i],...last[j],...peak);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.computeVertexNormals();
  return g;
}
const rim:[number,number][]=[[-.5,.94],[.19,1],[.5,.83]];
const crown=relief([[0,.5],[.47,.022],[.323,-.067],[.188,-.43],[0,-.5],[-.21,-.42],[-.346,-.062],[-.475,.015]],
  [[-.5,.73],[-.08,1]],[0,.014,.5]);
const socket=relief([[-.49,.17],[-.301,.47],[.293,.47],[.49,.17],[.372,-.302],[0,-.5],[-.372,-.302]],rim);
const buckle=relief([[-.49,.347],[-.294,.5],[.32,.5],[.493,.321],[.436,-.29],[.268,-.5],[-.32,-.5],[-.489,-.35]],rim);
const escutcheon=relief([[-.5,.272],[-.351,.5],[.347,.5],[.5,.325],[.416,.07],[.492,-.27],[.343,-.5],[-.356,-.5],[-.5,-.32],[-.426,.02]],rim);
const blade=relief([[0,.5],[.493,.237],[.352,-.396],[.47,-.5],[-.47,-.5],[-.352,-.396],[-.493,.237]],
  [[-.5,.89],[0,1]],[0,-.26,.5]);
const guard=relief([[-.5,.44],[-.325,.29],[0,.12],[.311,.29],[.5,.44],[.435,-.213],[.16,-.287],[0,-.483],[-.162,-.285],[-.44,-.216]],rim);
const shoe=relief([[-.49,.49],[.5,.49],[.5,.147],[.302,.126],[.071,-.026],[-.16,-.342],[-.18,-.493],[-.465,-.493]],rim);
const slates:XY[][]=[
 [[-.5,.5],[.49,.5],[.5,-.346],[.38,-.49],[.225,-.443],[.152,-.32],[.092,-.472],[-.34,-.489],[-.482,-.392]],
 [[-.49,.5],[.48,.5],[.486,-.42],[.32,-.463],[-.12,-.499],[-.24,-.405],[-.36,-.47],[-.498,-.35]],
 [[-.5,.5],[.5,.5],[.5,-.301],[.342,-.475],[-.284,-.46],[-.5,-.246]]
];
// Local +Y is the weather face and +Z is the lower edge.
const shakes=slates.map(p=>relief(p,[[-.5,.98],[.237,1],[.5,.91]]).rotateX(-Math.PI/2));
// Forge waist cut from a side elevation. The heel overhangs the rear foot.
const anvil=relief([[-.49,.492],[.497,.492],[.477,.249],[.324,.173],[.223,.019],[.203,-.138],
  [.275,-.234],[.449,-.311],[.478,-.496],[-.473,-.496],[-.437,-.31],[-.286,-.228],
  [-.197,-.116],[-.252,.103],[-.439,.226]], [[-.5,.856],[-.347,1],[.315,1],[.5,.847]]);
const cuirass=relief([[0,.321],[.34,.5],[.495,.304],[.434,-.093],[.29,-.31],[0,-.498],
  [-.29,-.31],[-.434,-.093],[-.495,.304],[-.34,.5]], [[-.5,.887],[.066,1]],[0,.033,.5]);
const visor=relief([[0,.48],[.387,.34],[.499,.096],[.436,-.401],[.188,-.496],
  [.229,-.024],[0,-.118],[-.229,-.024],[-.188,-.496],[-.436,-.401],[-.499,.096],[-.387,.34]],rim);
const oppositeShoe=shoe.clone().scale(-1,1,1);
// A reflected triangle changes winding, so reverse each triangle and rebuild normals.
const p=oppositeShoe.getAttribute('position');
for(let i=0;i<p.count;i+=3){
  const v=new T.Vector3().fromBufferAttribute(p,i);
  p.setXYZ(i,p.getX(i+1),p.getY(i+1),p.getZ(i+1));
  p.setXYZ(i+1,v.x,v.y,v.z);
}
oppositeShoe.computeVertexNormals();
export const reliefs={anvil,cuirass,visor,oppositeShoe,crown,socket,buckle,escutcheon,blade,guard,shoe,shakes};

