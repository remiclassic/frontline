import * as T from 'three/webgpu';
import { GeoAcc, sharedMat, UNIT } from '../world/Geo';
import { loft, quad, shade, tri, type V3 } from '../render/creatures/Sculpt';
import { clamp, damp } from '../core/math';
import { cosmetic, type Look } from '../core/Career';

const gold=0xeeb34b, gleam=0xffdb78, brass=0xb96a24, lining=0x660e1b;
const red=0xac1925;

/** The ribbon and the embroidery are cut on the same cloth coordinates.
 * The yoke stays pinned while the larger folds gather towards the hem. */
function cut(palette?:number[]) {
  const a = new GeoAcc();
  const cloth=palette?.[0]??red,inside=palette?.[1]??lining,trim=palette?.[2]??gold;
  const xs = [0,.025,.043,.097,.18,.266,.35,.42,.51,.6,.68,.76,.84,.904,.953,.975,1];
  const ys = [0,.08,.17,.26,.35,.45,.6,.74,.87,.938,.956,.996,1];
  for(let i=1;i<xs.length;i++)for(let j=1;j<ys.length;j++) {
    const left=xs[i-1],right=xs[i],top=-ys[j-1],bottom=-ys[j];
    const rim=i===1||i===xs.length-1||j===ys.length-2;
    const inner=i===2||i===xs.length-2||j===ys.length-3;
    const dye=rim?trim:inner?inside:shade(cloth,.91+.13*Math.sin(i*1.63));
    quad(a,[left,top,0],[left,bottom,0],[right,bottom,0],[right,top,0],dye);
    quad(a,[left,top,-.009],[right,top,-.009],[right,bottom,-.009],[left,bottom,-.009],rim?brass:inside);
    if(i===1)quad(a,[0,top,0],[0,top,-.009],[0,bottom,-.009],[0,bottom,0],gleam);
    if(i===xs.length-1)quad(a,[1,top,0],[1,bottom,0],[1,bottom,-.009],[1,top,-.009],brass);
    if(j===ys.length-1)quad(a,[left,-1,0],[left,-1,-.009],[right,-1,-.009],[right,-1,0],brass);
  }

  // Two-tone fox mask, a small crown and the two branches of laurel.
  type Point=[number,number];
  for (const side of [-1,1]) {
    const sew=(p:Point,q:Point,r:Point,dye:number,depth=.013)=>{
      const stitch=([x,y]:Point):V3=>[.54+side*x*.432,-.22+y*.206,depth];
      const u=stitch(p),v=stitch(q),w=stitch(r);
      if ((v[0]-u[0])*(w[1]-u[1])>(w[0]-u[0])*(v[1]-u[1])) tri(a,u,v,w,dye);
      else tri(a,u,w,v,dye);
    };
    sew([0,-.53],[0,.21],[.46,.2],side>0?gold:gleam);
    sew([.23,.115],[.59,.45],[.45,.14],gold);
    sew([.045,.035],[.3,.08],[.14,-.075],lining,.018);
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
  // Flat faces don't share indices. Bend each point of the pattern only
  // once, keeping the front, lining and gold stitching on the same fold.
  const lookup=new Map<string,number>(), source=new Uint16Array(rest.length/3);
  for(let i=0;i<rest.length;i+=3) {
    const key=rest[i]+','+rest[i+1];
    const first=lookup.get(key);
    if(first===undefined)lookup.set(key,i);
    source[i/3]=first??i;
  }
  return {geometry,rest,source};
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

export class Mantle {
  private readonly pattern:ReturnType<typeof cut>;
  readonly cloak:T.Mesh<T.BufferGeometry,typeof sharedMat>;
  readonly collar=new T.Mesh(gorget(), sharedMat);
  private turn=0;
  private drag=0;
  private clock=0;
  constructor(spine:T.Group,look?:Look|null) {
    const cape=cosmetic('cape',look?.cape??'standard');
    if(!patterns.has(cape.id))patterns.set(cape.id,cut(cape.colors));
    this.pattern=patterns.get(cape.id)!;
    this.cloak=new T.Mesh(this.pattern.geometry.clone(),sharedMat);
    // The ceremonial over-collar is removable. Revealing the tailored
    // yoke underneath lets individual shoulder and scarf choices show.
    this.collar.visible=(!look?.shoulders||look.shoulders==='standard')&&(!look?.scarf||look.scarf==='standard');
    const g=this.cloak.geometry;
    (g.attributes.position as T.BufferAttribute).setUsage(T.DynamicDrawUsage);
    (g.attributes.normal as T.BufferAttribute).setUsage(T.DynamicDrawUsage);
    g.boundingSphere=new T.Sphere(new T.Vector3(-.3,0,.45),1.6);
    this.cloak.name='Crown mantle';
    this.collar.name='Gilded pauldrons';
    this.cloak.castShadow=this.collar.castShadow=true;
    spine.add(this.cloak,this.collar);
    this.animate(0,0,0,0,0,false);
    g.computeBoundingBox();
  }

  animate(dt:number,move:number,turn:number,lean:number,seated:number,reduced:boolean) {
    // Counter the upper-body pitch so the cloth continues to hang under
    // gravity. Running lifts the train, turning sends it out to the side.
    this.clock+=dt*(reduced?0:1);
    this.turn=damp(this.turn,reduced?0:clamp(turn,-1,1),6,dt);
    this.drag=damp(this.drag,move,4.7,dt);
    const t=this.clock, drag=this.drag, curl=this.turn;
    const wind=.062*Math.sin(2.1*t)+.047*Math.sin(3.56*t+.38);
    const pos=this.cloak.geometry.attributes.position.array, {rest,source}=this.pattern;
    this.cloak.rotation.x=-lean;
    this.cloak.position.z=.52*lean;
    this.collar.rotation.z=.014*Math.sin(3.6*t);
    for(let i=0;i<rest.length;i+=3) {
      const j=source[i/3];
      if(j!==i) {
        pos[i]=pos[j];
        pos[i+1]=pos[j+1];
        pos[i+2]=pos[j+2]+rest[i+2]-rest[j+2];
        continue;
      }
      const u=rest[i], v=-rest[i+1], vv=v*v;
      const wave=Math.sin(3.78*t-5.43*v+u*2.28);
      const fold=Math.sin(u*16.4+.6*v+wave*vv*.74);
      const span=.413+.576*v;
      const edge=(1-u)**3;
      const rise=(.237+.263*edge+.118*fold+.044*wave+.032*wind)*vv;
      const roll=Math.max(0,1-u*6.8)**2*vv;
      const length=v*(1-.54*seated);
      const x=(u-.5)*span-.045-.13*v-(.36-.22*drag+wind+.14*curl)*vv+.1*roll;
      const y=.51-length*(.99-.27*drag*v)+rise*(1-seated);
      const z=.167+.22*v+.135*vv+(.024*wave+.137*fold)*vv+.039*Math.sin(v*4)-.08*roll
        +.47*drag*vv+.09*curl*vv*(u-.5)+rest[i+2];
      pos[i]=x; pos[i+1]=y; pos[i+2]=z;
    }
    this.cloak.geometry.attributes.position.needsUpdate=true;
    this.cloak.geometry.computeVertexNormals();
  }
  dispose(){this.cloak.geometry.dispose();}
}
