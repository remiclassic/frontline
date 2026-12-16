import { loft, quad, tri, type V3 } from '../render/creatures/Sculpt';
import type { Frame } from '../world/CampDetails';
import { FINISH } from '../world/Finishes';
import { type GeoAcc, UNIT } from '../world/Geo';
import { shopPoint as point } from '../world/Shopfittings';
import type { Inscribe } from './Settlement';

const [cedar,wood,edge]=FINISH.timber, gold=FINISH.gold[1];
const silk=0xad2630, ivory=0xffe4ad, steel=0x677383;
const sides=[-1,1];

/** The same carved crest crowns the shop and its street display. Text
 * stays in the settlement's sign atlas. Only the gilt edges are raised. */
export function tradeMark(f:Frame,a:GeoAcc,y:number,z:number,tailor:boolean,centre=0,width=3.48) {
  const half=width*.5+.023, lip=width*.095-.052;
  const p=(x:number,h:number)=>point(f,x+centre,y+h,z+.096);
  const line=(x:number,h:number,u:number,k:number,r=.042)=>
    f.beam(x+centre,y+h,u+centre,y+k,z+.117,r,gold);
  for(const t of sides) {
    const shoulder=p(t*1.012,lip+.025),peak=p(0,.898),c=p(t*.349,.714);
    if(t>0)quad(a,p(0,lip+.025),shoulder,c,peak,cedar);
    else quad(a,p(0,lip+.025),peak,c,shoulder,cedar);
    line(0,.898,t*.349,.714,.06);
    line(t*.349,.714,t*1.012,lip+.025,.06);
    f.box(centre+t*half,y-lip-.042,z+.066,.094,lip*2+.109,.104,edge,false);
    for(const h of [-lip,lip]){
      f.box(centre+t*half,y+h-.061,z+.109,.159,.136,.085,gold,false);
      a.prim(UNIT.ico,...point(f,centre+t*half,y+h,z+.162),.069,.069,.042,cedar);
    }
    if(tailor) {
      // Open finger loops and two slanting blades of a tailor's shears.
      const loop=(i:number,r:number)=>[t*.174+Math.cos(i*Math.PI/4)*r,.619+Math.sin(i*Math.PI/4)*r];
      for(let i=0;i<8;i++){
        const [x,h]=loop(i,.079),[u,k]=loop(i+1,.079);
        line(x,h,u,k,.039);
      }
      line(t*.118,.58,-t*.239,.396);
    } else {
      line(0,.767,t*.187,.658);
      line(0,.551,t*.187,.658);
      line(t*.187,.658,t*.187,.46);
      line(t*.187,.46,0,.367);
    }
  }
  if(!tailor)line(0,.551,0,.361);
}

/** Cantilevered porches sit on the existing posts. Rows of overlapping
 * clay shingles and a carved bargeboard break up the tent silhouette. */
export function porch(f:Frame,a:GeoAcc,yaw:number,tailor:boolean,inscribe:Inscribe) {
  const roof=tailor?[0x942e39,0xb34246,0xa9333c]:[0x443544,0x603947,0x79444a];
  const slope=.77, angle=Math.atan(slope);
  for(const t of sides) {
    const x=t*1.86;
    f.box(x,0,-1.16,.205,3.814,.21,wood,false);
    for(const y of [.347,1.329,2.433,2.931]){
      f.box(x,y,-1.16,.228,.098,.244,edge,false);
      a.prim(UNIT.ico,...point(f,x,y+.051,-1.03),.057,.057,.051,gold);
    }
    f.box(x,0,-1.16,.327,.365,.329,0x927b70,false);
    f.beam(x,2.203,t*1.099,2.949,-1.128,.134,cedar);
    f.box(x,2.982,-.519,.158,.178,1.575,cedar,false);
    f.box(x,3.024,.226,.182,.119,.156,gold,false);
    f.box(t*1.441,3.063,.07,.109,.667,.147,wood,false);
    f.box(x,1.988,.489,.165,.112,.166,edge,false);
    f.box(x,0,.489,.249,.312,.24,0x958179,false);
    // Sloping knee braces are modelled in YZ instead of the facade plane.
    a.prim(UNIT.box,...point(f,x,2.712,-.683),.114,1.129,.121,wood,.83,yaw);
    a.prim(UNIT.box,...point(f,t*2.186,3.58,-1.28),.145,.184,2.37,cedar,angle,yaw);
  }
  f.box(0,3.029,.06,3.848,.12,.133,cedar,false);
  f.box(0,3.03,-.547,4.916,.179,.23,cedar,false);
  f.box(0,3.167,-.429,4.866,.039,.053,edge,false);
  f.box(0,4.341,-2.08,4.878,.185,.201,cedar,false);
  f.box(0,2.865,-1.149,3.625,.146,.197,wood,false);
  for(let i=0;i<4;i++) {
    const z=-.62-.413*i, y=3.32+.413*i*slope;
    for(let j=0;j<10;j++){
      const x=(j-4.5)*.48;
      a.prim(UNIT.box,...point(f,x,y,z),.471,.091,.609,roof[(j*7+i+Math.floor(j/3))%3],angle,yaw);
    }
  }
  const centre=tailor?.405:-.309,width=tailor?2.681:3.041;
  inscribe(f,tailor?'Tailor':'Quartermaster',centre,3.423,.118,width);
  tradeMark(f,a,3.423,.118,tailor,centre,width);
  f.box(1.474,2.222,.411,.085,.089,.331,cedar,false);
  f.hang?.(1.474,2.273,.301,.446);
}

/** A tailor's fitting dummy. Facets run from the flared skirt through
 * the waist to the folded collar. The outfitter displays a steel doublet. */
export function mannequin(f:Frame,a:GeoAcc,yaw:number,x:number,tailor:boolean) {
  const coat=tailor?silk:steel, z=-.238;
  const p=(u:number,h:number,v:number)=>point(f,x+u,h,z+v);
  const around=(h:number,r:number,d:number)=>{
    const b:V3[]=[];
    for(let i=0;i<8;i++)b.push(p(r*Math.sin(i*Math.PI/4),h,d*Math.cos(i*Math.PI/4)));
    return b;
  };
  f.cyl(x,.91,z,.199,.066,cedar,false);
  f.cyl(x,.967,z,.045,.668,edge,false);
  loft(a,[around(1.061,.243,.183),around(1.398,.158,.114),around(1.738,.276,.16),
          around(1.843,.096,.103)],coat,{capStart:true,capEnd:true});
  loft(a,[around(1.064,.252,.19),around(1.101,.242,.181)],gold);
  loft(a,[around(1.365,.183,.139),around(1.438,.182,.14)],cedar);
  f.box(x,1.355,z+.145,.107,.093,.035,gold,false);
  f.cyl(x,1.8,z,.089,.143,ivory,false);
  f.cyl(x,1.929,z,.052,.06,gold,false);
  for(const t of sides) {
    const u=.236*t;
    if(tailor)a.prim(UNIT.cyl,...p(.297*t,1.527,0),.142,.415,.164,silk,0,yaw,.174*t);
    a.prim(UNIT.ico,...p(u,1.702,0),.241,.198,.293,coat,0,yaw,t*.21);
    a.prim(UNIT.cyl,...p(.263*t,1.66,0),.215,.042,.284,gold,0,yaw,.204*t);
    if(tailor)a.prim(UNIT.cyl,...p(.331*t,1.329,0),.158,.072,.169,gold,0,yaw,.174*t);
    f.beam(x+u*.64,1.805,x,1.565,z+.159,.033,gold);
  }
  tri(a,p(0,1.584,.146),p(.123,1.8,.146),p(-.123,1.8,.146),ivory);
}

/** An open inventory ledger, tied leather parcels and counter runner. */
export function manifest(f:Frame,a:GeoAcc,yaw:number) {
  f.box(0,.917,.029,.721,.041,1.32,silk,false);
  f.banner(0,.951,.703,.688,silk);
  for(const t of sides) {
    const p=(u:number,h:number,v:number)=>point(f,t*u,.969+h+.248*(.626-v),v);
    const leaf=(l:number,r:number,h:number,col:number)=>{
      const x=t===1?l:r,u=t===1?r:l;
      quad(a,p(x,h,.632),p(u,h,.632),p(u,h,.032),p(x,h,.032),col);
    };
    leaf(.001,.437,0,cedar);
    leaf(.016,.404,.028,ivory);
    for(let j=0;j<5;j++) {
      const v=.163+j*.085,x=t>0?.067:.351,u=t>0?.351:.067;
      quad(a,p(x,.032,v+.016),p(u,.032,v+.016),p(u,.032,v),p(x,.032,v),edge);
    }
  }
  for(let j=0;j<3;j++){
    const x=.947+j*.062,y=.915+j*.225,z=-.054;
    f.box(x,y,z,.698,.213,.572,j===1?0xab6335:wood,false);
    for(const t of sides) {
      f.box(x+t*.189,y,z,.044,.219,.587,cedar,false);
      f.box(x+t*.189,y+.094,z+.304,.074,.062,.035,gold,false);
    }
  }
  for(let j=0;j<3;j++)a.prim(UNIT.cyl,...point(f,.832+j*.213,1.003,.462),.153,.392,.153,ivory,Math.PI/2,yaw);
}
