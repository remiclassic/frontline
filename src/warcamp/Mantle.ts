import { ClothFollow } from '../render/ClothFollow';
import * as T from 'three/webgpu';
import { GeoAcc, sharedMat, UNIT } from '../world/Geo';
import { loft, quad, shade, tri, type V3 } from '../render/creatures/Sculpt';
import { tailSections } from '../render/creatures/Tails';
import { clamp, damp, lerp, smoothstep } from '../core/math';
import { cosmetic, type Look } from '../core/Career';
import { REGALIA, regaliaId, type RegaliaId } from '../core/Regalia';

const gold=0xeeb34b, gleam=0xffdb78, brass=0xb96a24, lining=0x660e1b;
const red=0xac1925;
const necklineY=.512, necklineZ=.176;
const clothSections=6;

function stitchTriangle(a:GeoAcc, p:V3, q:V3, r:V3, dye:number) {
  const lengthSq=(u:V3,v:V3)=>(u[0]-v[0])**2+(u[1]-v[1])**2;
  const pq=lengthSq(p,q),qr=lengthSq(q,r),rp=lengthSq(r,p);
  const span=Math.max(pq,qr,rp);
  if(span<=.061**2) {
    tri(a,p,q,r,dye);
    return;
  }
  // Bisect only the longest edge. Thin feathers and antlers need very few
  // extra knots when the cloth bends along their length.
  if(span===qr)[p,q,r]=[q,r,p];
  else if(span===rp)[p,q,r]=[r,p,q];
  const mid:V3=[(p[0]+q[0])*.5,(p[1]+q[1])*.5,p[2]];
  stitchTriangle(a,p,mid,r,dye);
  stitchTriangle(a,mid,q,r,dye);
}

type Point=[number,number];

function embroidery(a:GeoAcc,point:(p:Point,depth:number)=>V3) {
  return (p:Point,q:Point,r:Point,dye:number,depth=.007)=>{
    const u=point(p,depth),v=point(q,depth),w=point(r,depth);
    if ((v[0]-u[0])*(w[1]-u[1])>(w[0]-u[0])*(v[1]-u[1])) stitchTriangle(a,u,v,w,dye);
    else stitchTriangle(a,u,w,v,dye);
  };
}

// Work in the shop shields' 100-unit frame, reflecting the left half at x=50.
// The emblems are stitched into the cloth mesh so even the gem follows a fold.
function royalCrest(a:GeoAcc,id:RegaliaId) {
  const [,,trim,gem]=REGALIA[id].dyes;
  const light=shade(trim,1.52);
  const dark=id==='dawn'?0xab4a1b:id==='eclipse'?0x8f9bd7:0xb77227;
  for (const side of [-1,1]) {
    const sew=embroidery(a,([x,y],depth)=>[.53+side*(50-x)*.0088,-.108-y*.004,depth]);
    const facet=(p:Point,q:Point,r:Point,s:Point,face:number=trim,edge:number=dark)=>{
      sew(p,q,r,face);
      sew(p,r,s,edge);
    };
    const stone=(y:number)=>{
      const top:Point=[50,y-14],base:Point=[50,y+14],corner:Point=[41,y];
      const centre:Point=[50,y];
      sew(top,[39,y],base,light,.009);
      sew(top,corner,centre,side<0?shade(gem,1.6):gem,.011);
      sew(centre,corner,base,side<0?gem:shade(gem,.53),.011);
    };
    if(id==='wildwood') {
      // Forked antler beams with a pair of leaves at the base.
      facet([38,58],[24,49],[44,53],[49,71],trim,light);
      facet([24,49],[15,31],[17,17],[22,32],dark,light);
      facet([24,49],[22,32],[31,38],[31,46]);
      sew([24,49],[31,46],[44,53],light);
      sew([31,38],[36,43],[31,46],dark);
      facet([31,38],[28,22],[34,9],[35,28],light,trim);
      facet([31,38],[35,28],[40,37],[36,43]);
      facet([40,37],[43,19],[43,39],[36,43],light,trim);
      facet([43,72],[24,70],[16,52],[36,56],trim,light);
      facet([47,77],[31,84],[20,70],[35,72],dark,trim);
      sew([50,14],[44,32],[50,41],side<0?light:trim);
      stone(56);
    } else if(id==='dawn') {
      // Sweep the feathers inwards, using bronze thread against ivory cloth.
      facet([41,57],[31,44],[6,29],[13,45]);
      facet([42,61],[31,53],[10,48],[18,59]);
      facet([44,65],[32,60],[18,63],[28,71]);
      facet([49,68],[39,67],[29,76],[38,79]);
      facet([34,45],[25,26],[40,37],[46,37]);
      sew([39,18],[40,37],[48,35],dark);
      sew([50,4],[44,29],[50,35],side<0?trim:dark);
      sew([50,69],[43,79],[50,90],side<0?trim:dark);
      const rim=(i:number):Point=>[50-17*Math.sin(i*Math.PI/8),51-17*Math.cos(i*Math.PI/8)];
      for(let i=0;i<8;i++) sew([50,51],rim(i),rim(i+1),i<4?trim:dark,.008);
      stone(51);
    } else {
      const outer:Point[]=[[50,80],[35,76],[24,67],[18,55],[16,43],[18,31],[23,21],[31,14]];
      const inner:Point[]=[[50,69],[39,65],[31,58],[26,50],[24,40],[24,32],[27,22],[31,14]];
      for(let i=1;i<outer.length;i++) {
        facet(outer[i-1],outer[i],inner[i],inner[i-1],i<3?trim:light,i<4?dark:trim);
      }
      facet([36,81],[19,72],[14,69],[23,70],dark,trim);
      facet([23,70],[11,62],[8,54],[15,55],trim,light);
      sew([15,55],[8,54],[6,35],trim);
      sew([50,37],[45,31],[50,7],light);
      facet([50,37],[45,31],[28,37],[45,43],light,trim);
      sew([50,37],[45,43],[50,61],dark);
      sew([50,78],[44,85],[50,93],side<0?light:trim,.009);
      stone(37);
    }
  }
}

function benchCrest(a:GeoAcc,style:string,trim:number) {
  const light=shade(trim,1.51), shadow=shade(trim,.68);
  for(const side of [-1,1]){
    const sew=embroidery(a,([x,y],depth)=>[.52+side*x,-.32+y,depth]);
    if(style==='made-rowancape'){
      sew([0,-.18],[.013,-.16],[0,.17],shadow);
      for(let j=0;j<4;j++){
        const y=-.084+.055*j,w=.26-.042*j;
        sew([0,y],[w*.56,y+.053],[w,y+.063],light);
        sew([0,y],[w*.59,y+.015],[w,y+.063],side>0?trim:shadow);
      }
      sew([0,.101],[.048,.153],[0,.204],side>0?light:trim);
      for(const x of [.064,.155]){
        const y=-.162+x*.29;
        sew([x-.038,y],[x,y+.034],[x+.038,y],light);
        sew([x-.038,y],[x,y-.034],[x+.038,y],trim);
      }
    }else if(style==='made-duskcape'){
      sew([0,.21],[.061,.034],[0,0],light);
      sew([0,0],[.061,.034],[.32,0],trim);
      sew([0,0],[.053,-.044],[.32,0],shadow);
      sew([0,0],[.053,-.044],[0,-.21],side>0?trim:light);
      for(const sign of [-1,1]){
        sew([.037,.036*sign],[.177,.12*sign],[.096,.034*sign],trim);
      }
    }else for(let j=0;j<3;j++){
      const y=.034-.083*j;
      sew([0,y-.026],[0,y+.023],[.3,y+.128],side>0?trim:light);
      sew([0,y-.026],[.3,y+.128],[.233,y+.048],shadow);
    }
  }
}

/** The ribbon and the embroidery are cut on the same cloth coordinates.
 * The yoke stays pinned while the larger folds gather towards the hem. */
function cut(style:string,palette?:number[]) {
  const a = new GeoAcc();
  const cloth=palette?.[0]??red,inside=palette?.[1]??lining,trim=palette?.[2]??gold;
  const xs = [0,.025,.043,.097,.18,.266,.35,.42,.51,.6,.68,.76,.84,.904,.953,.975,1];
  const ys = [0,.065,.13,.2,.27,.35,.44,.53,.62,.71,.8,.88,.938,.956,.996,1];
  for(let i=1;i<xs.length;i++)for(let j=1;j<ys.length;j++) {
    const left=xs[i-1],right=xs[i],top=-ys[j-1],bottom=-ys[j];
    const rim=i===1||i===xs.length-1||j===ys.length-2;
    const inner=i===2||i===xs.length-2||j===ys.length-3;
    const dye=rim?trim:inner?shade(cloth,.74):shade(cloth,.96+.045*Math.cos((left+right)*7.3));
    quad(a,[left,top,0],[left,bottom,0],[right,bottom,0],[right,top,0],dye);
    quad(a,[left,top,-.006],[right,top,-.006],[right,bottom,-.006],[left,bottom,-.006],rim?shade(trim,.62):inside);
    if(i===1)quad(a,[0,top,0],[0,top,-.006],[0,bottom,-.006],[0,bottom,0],shade(trim,1.13));
    if(i===xs.length-1)quad(a,[1,top,0],[1,bottom,0],[1,bottom,-.006],[1,top,-.006],shade(trim,.73));
    if(j===ys.length-1)quad(a,[left,-1,0],[left,-1,-.006],[right,-1,-.006],[right,-1,0],shade(trim,.73));
  }

  const royal=regaliaId(style);
  if(royal) royalCrest(a,royal);
  else if(style==='made-rowancape'||style==='made-duskcape'||style==='made-chaincloak')benchCrest(a,style,trim);
  else for (const side of [-1,1]) {
    // Two-tone fox mask, a small crown and the two branches of laurel.
    const sew=embroidery(a,([x,y],depth)=>[.54+side*x*.432,-.22+y*.206,depth]);
    sew([0,-.53],[0,.21],[.46,.2],side>0?gold:gleam);
    sew([.23,.115],[.59,.45],[.45,.14],gold);
    sew([.045,.035],[.3,.08],[.14,-.075],lining,.01);
    sew([0,.24],[0,.49],[.095,.25],gleam);
    sew([0,.24],[.18,.25],[.21,.41],gold);
    let x=0,y=-.96;
    for(let i=1;i<=7;i++) {
      const angle=i*.192, nx=.78*Math.sin(angle),ny=-.96*Math.cos(angle);
      sew([x,y],[x,y+.037],[nx,ny],gold);
      sew([x,y+.037],[nx,ny+.037],[nx,ny],gold);
      for (const sign of [-1,1]) {
        const ax=(nx-x)*.98 + .077*Math.sin(angle)*sign;
        const ay=(ny-y)*.98 - .102*Math.cos(angle)*sign;
        const t:Point=[x+ax*1.2,y+ay*1.2];
        sew([x,y],[x+ax*.57-ay*.22,y+ay*.57+ax*.22],t,gleam);
        sew([x,y],[x+ax*.55+ay*.21,y+ay*.55-ax*.21],t,side>0?gold:brass);
      }
      x=nx; y=ny;
    }
  }
  const geometry=a.build();
  const rest=geometry.attributes.position.array as Float32Array;
  // Face, lining and thread share the same surface frame at each point.
  const knots=new Map<string,{u:number; v:number; vertices:number[]}>();
  for(let i=0;i<rest.length;i+=3) {
    const u=rest[i], v=-rest[i+1], key=u+','+v;
    let knot=knots.get(key);
    if(!knot) knots.set(key,knot={u,v,vertices:[]});
    knot.vertices.push(i/3);
  }
  return {geometry,rest,knots:[...knots.values()]};
}

const patterns=new Map<string,ReturnType<typeof cut>>();
let parade: T.BufferGeometry | undefined;
let ruff:T.BufferGeometry|undefined;

/** Sweep the cheek fur round to the nape where it catches the sunset. */
export function brushFur() {
  if(ruff)return ruff;
  const a=new GeoAcc();
  for(const s of [-1,1]) {
    const tuft=(y:number,height:number,x:number,tip:number,dye:number,tipZ:number)=>{
      const root:V3[]=[
        [s*.058,y+height,.072],[s*.112,y+.45*height,.049],[s*.113,y-height,.027],
        [s*.056,y-height,.093],[s*.062,y-height*.27,.124]
      ];
      const end:V3=[s*x,tip,tipZ];
      for(let j=0;j<root.length;j++) {
        const p=root[j],q=root[(j+1)%root.length];
        tri(a,p,s>0?end:q,s>0?q:end,shade(dye,[1.13,.93,.85,.84,1][j]));
      }
    };
    tuft(.099,.032,.135,.081,0xd7a26f,.088);
    tuft(.14,.041,.167,.122,0xf6c895,.097);
    tuft(.171,.053,.174,.152,0xd35920,.107);
    tuft(.193,.037,.129,.172,0xe36c24,.126);
  }
  return ruff=a.build();
}

function gorget() {
  if (parade) return parade;
  const a=new GeoAcc();
  for(const side of [-1,1]) {
    const arch = (x:number,y:number,d:number):V3[]=>[
      [side*x,y-.087,-d],[side*x,y-.007,-d*.85],[side*x,y+.038,-.042],
      [side*x,y+.043,.045],[side*x,y+.01,d],[side*x,y-.063,d*1.07],
      [side*x,y-.08,d*.85],[side*x,y-.072,0],
    ];
    loft(a,[arch(.13,.535,.118),arch(.228,.576,.156),arch(.316,.549,.159),arch(.369,.509,.142)],
      (c,n)=>n.y<-.4?0x34212a:n.y>.68?0x555560:0x383342,{capEnd:true});
    loft(a,[arch(.293,.566,.166),arch(.309,.562,.169)],brass);
    loft(a,[arch(.352,.538,.155),arch(.367,.524,.15)],gold);
    // Polished border and hammer-set roundels on the rear of each lame.
    a.box(side*.255,.477,.171,.209,.016,.019,gold,0,0,-side*.062);
    for(const x of [.21,.285,.33])a.prim(UNIT.ico,x*side,.513,.17,.024,.024,.017,gleam);
  }
  // Several overlapping turns of the folded scarf trailing over the cape.
  const pleat=(w:number,y:number,sag:number,d:number):V3[]=>{
    const out:V3[]=[];
    for(let i=-4;i<=4;i++){
      const u=i/4,k=1-Math.abs(u);
      out.push([u*w,y-k*sag + u*.017,d+.047*k-u*u*.057]);
    }
    return out;
  };
  const rows = [pleat(.194,.516,.102,.19),pleat(.237,.562,.091,.196),pleat(.222,.596,.087,.18),
    pleat(.205,.6,.043,.201),pleat(.185,.628,.045,.17),pleat(.16,.627,.041,.116)];
  for(let i=1;i<rows.length;i++) for(let j=1;j<rows[i].length;j++)
    quad(a,rows[i-1][j-1],rows[i-1][j],rows[i][j],rows[i][j-1],[red,0x730f1b,red,0x730f1b,0xc22728,0xd64127][i]);
  return parade=a.build();
}

interface MantlePose {
  move?:number;
  turn?:number;
  lean?:number;
  seated?:number;
  reduced?:boolean;
  stride?:number;
  lift?:number;
  acceleration?:number;
  lateral?:number;
}

const brushSections=[0,1,2].map(part=>tailSections('fox',part));

/** In the cloak's space, sweep the tail's authored cross-sections as capsules.
 * The fabric rides over their rear surface as the brush crosses the hem. */
class TailClearance {
  private readonly toSpine=new T.Matrix4();
  private readonly points=brushSections.map(sections=>sections.map(()=>new T.Vector3()));

  constructor(private readonly tail:T.Object3D) {}

  update(spine:T.Object3D) {
    spine.updateWorldMatrix(true,false);
    this.toSpine.copy(spine.matrixWorld).invert();
    this.tail.updateWorldMatrix(true,true);
    let joint=this.tail;
    for(let part=0;part<brushSections.length;part++) {
      for(const [i,[y,z]] of brushSections[part].entries()) {
        this.points[part][i].set(0,y,z).applyMatrix4(joint.matrixWorld).applyMatrix4(this.toSpine);
      }
      joint=joint.children[0];
    }
  }

  lift(point:T.Vector3) {
    let push=0;
    for(let part=0;part<this.points.length;part++) {
      const section=this.points[part], profile=brushSections[part];
      for(let i=1;i<section.length;i++) {
        const a=section[i-1], b=section[i], dx=b.x-a.x, dy=b.y-a.y;
        const span=dx*dx+dy*dy;
        const t=span>1e-6 ? clamp(((point.x-a.x)*dx+(point.y-a.y)*dy)/span,0,1) : Number(b.z>a.z);
        const x=point.x-a.x-dx*t, y=point.y-a.y-dy*t, distanceSq=x*x+y*y;
        const radius=lerp(profile[i-1][2],profile[i][2],t), reach=radius+.095;
        if(distanceSq>=reach*reach)continue;
        const depth=lerp(a.z,b.z,t)+radius*(1-.67*distanceSq/(reach*reach))+.025;
        const falloff=1-smoothstep(radius*.93,reach,Math.sqrt(distanceSq));
        push=Math.max(push,(depth-point.z)*falloff);
      }
    }
    return push;
  }
}

export class Mantle {
  private readonly pattern:ReturnType<typeof cut>;
  readonly cloak:T.Mesh<T.BufferGeometry,typeof sharedMat>;
  readonly collar=new T.Mesh(gorget(), sharedMat);
  private readonly upper=new ClothFollow();
  private readonly middle=new ClothFollow();
  private readonly hem=new ClothFollow();
  private readonly drape=new T.CatmullRomCurve3(Array.from({length:clothSections+1},()=>new T.Vector3()),false,'catmullrom');
  private readonly target=new T.Vector3();
  private readonly point=new T.Vector3();
  private readonly across=new T.Vector3();
  private readonly down=new T.Vector3();
  private readonly normal=new T.Vector3();
  private readonly tailClearance?:TailClearance;
  private clock=0;
  private air=1;
  private lean=0;
  private seated=0;
  constructor(private readonly spine:T.Group,look?:Look|null,tail?:T.Object3D) {
    const cape=cosmetic('cape',look?.cape??'standard');
    if(!patterns.has(cape.id))patterns.set(cape.id,cut(cape.id,cape.colors));
    this.pattern=patterns.get(cape.id)!;
    this.cloak=new T.Mesh(this.pattern.geometry.clone(),sharedMat);
    if(tail)this.tailClearance=new TailClearance(tail);
    // The ceremonial over-collar is removable. Revealing the tailored
    // yoke underneath lets individual shoulder and scarf choices show.
    this.collar.visible=(!look?.shoulders||look.shoulders==='standard')&&(!look?.scarf||look.scarf==='standard');
    const g=this.cloak.geometry;
    (g.attributes.position as T.BufferAttribute).setUsage(T.DynamicDrawUsage);
    (g.attributes.normal as T.BufferAttribute).setUsage(T.DynamicDrawUsage);
    g.boundingSphere=new T.Sphere(new T.Vector3(0,0,.45),1.6);
    this.cloak.name='Crown mantle';
    this.collar.name='Gilded pauldrons';
    this.cloak.castShadow=this.collar.castShadow=true;
    spine.add(this.cloak,this.collar);
    this.animate(0);
    g.computeBoundingBox();
  }

  animate(dt:number, {move=0,turn=0,lean=0,seated=0,reduced=false,stride=0,lift=0,acceleration=0,lateral=0}:MantlePose={}) {
    this.clock+=reduced?0:dt;
    this.air=reduced?0:damp(this.air,1,10,dt);
    this.lean=clamp(lean,-.66,.66);
    this.seated=seated;
    const free=(1-seated)*(reduced?0:1);
    this.target.set(
      clamp(-turn*.7-lateral*.48,-1,1)*free,
      clamp(lift+stride*.55,-1,1)*free,
      clamp(move*(reduced?.56:1)+acceleration*.23*free,-.18,1.18)*(1-seated)
    );
    this.upper.step(this.target,dt,13,.78);
    this.middle.step(this.target,dt,8.4,.65);
    this.hem.step(this.target,dt,5.5,.56);
    this.shapeDrape();
    this.tailClearance?.update(this.spine);

    const pos=this.cloak.geometry.getAttribute('position') as T.BufferAttribute;
    const normals=this.cloak.geometry.getAttribute('normal') as T.BufferAttribute;
    const {geometry,rest,knots}=this.pattern, patternNormals=geometry.getAttribute('normal');
    const {point,across,down,normal}=this;
    const delta=.002;
    for(const {u,v,vertices} of knots) {
      const downStep=v>1-delta?-delta:delta;
      this.surface(u,v,point);
      this.surface(u+delta,v,across).sub(point);
      this.surface(u,v+downStep,down).sub(point).multiplyScalar(Math.sign(downStep));
      normal.crossVectors(down,across).normalize();
      across.normalize();
      down.crossVectors(across,normal);
      for(const i of vertices) {
        const depth=rest[3*i+2];
        const nx=patternNormals.getX(i), ny=-patternNormals.getY(i), nz=patternNormals.getZ(i);
        pos.setXYZ(i,point.x+depth*normal.x,point.y+depth*normal.y,point.z+depth*normal.z);
        normals.setXYZ(i,nx*across.x+ny*down.x+nz*normal.x,
          nx*across.y+ny*down.y+nz*normal.y,nx*across.z+ny*down.z+nz*normal.z);
      }
    }
    pos.needsUpdate=normals.needsUpdate=true;
  }

  private shapeDrape() {
    const points=this.drape.points;
    points[0].set(-.032,necklineY,necklineZ);
    const free=1-this.seated, sectionLength=.962/clothSections;
    const {upper,middle,hem}=this;
    // Each section keeps its length. The yoke bends out over the pack, while
    // the train falls beneath it and lags in both directions during turns.
    for(let i=1;i<=clothSections;i++) {
      const v=(i-.5)/clothSections;
      const from=v<.5?upper.value:middle.value, to=v<.5?middle.value:hem.value;
      const lag=smoothstep(0,1,(v*2)%1);
      const sweep=lerp(from.x,to.x,lag), lift=lerp(from.y,to.y,lag), drag=lerp(from.z,to.z,lag);
      const loose=smoothstep(.09,.74,v), wave=Math.sin(this.clock*4.2-8.4*v);
      const spread=.69*Math.exp(-5.2*v)+.18;
      const pitch=clamp(spread+loose*(.43*drag+.25*lift+.061*wave*this.air+.74*this.lean*free),-.35,1.02);
      const swing=loose*free*(.94*sweep+.072*wave*this.air);
      const length=sectionLength*(1-.69*this.seated*smoothstep(.10,.42,v));
      const drop=length*Math.cos(swing);
      const previous=points[i-1];
      points[i].set(previous.x+length*Math.sin(swing),previous.y-drop*Math.cos(pitch),previous.z+drop*Math.sin(pitch));
    }
  }

  private surface(u:number,v:number,out:T.Vector3) {
    this.drape.getPoint(v,out);
    const side=2*u-1, edge=side*side, loose=smoothstep(.10,1,v);
    const release=1-this.seated, t=this.clock;
    const drive=lerp(this.middle.value.z,this.hem.value.z,loose);
    const twist=loose*release*(.65*this.middle.value.x-.31*this.hem.value.x);
    const wave=Math.sin(4.2*t-8.4*v+side*2.9)+.44*Math.sin(6.7*t-12.1*v-side*2.3);
    const ripple=wave*this.air*release*loose;
    const fold=Math.sin(u*14.6+1.8*v+.65*ripple)*(.006+.049*loose);
    const span=.407+.263*smoothstep(0,.93,v)-(.105*drive+.13*this.seated)*loose;
    const width=side*span*.5;
    out.x+=width*Math.cos(twist)+.021*ripple*edge;
    out.y+=edge*(.035+.022*loose)-width*twist*.53+fold*.51+.043*ripple;
    out.z+=width*Math.sin(twist)-edge*(.024+.036*loose)+fold+.028*ripple;
    if(this.tailClearance&&v>.24) {
      const clearance=smoothstep(.24,.48,v), push=this.tailClearance.lift(out)*clearance;
      if(push>0) {
        // Gather the lower fabric up as it rides over the brush, then check
        // the new position so the gold hem curls with the rest of the cloth.
        out.y+=push*.49*smoothstep(.38,.93,v);
        out.z+=Math.max(push,this.tailClearance.lift(out)*clearance);
      }
    }
    return out;
  }

  dispose(){this.cloak.geometry.dispose();}
}
