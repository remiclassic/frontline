import {GeoAcc, UNIT} from '../world/Geo';
import {ring,loft,tri,shade,type V3} from '../render/creatures/Sculpt';
import {turned,hewn} from './Heroic';
import {architectureKit,ironwildPalette} from './IronwildKit';
import {finish,cutBlock} from './IronwildArchitecture';

const {oak,heart,ink,iron,brass,gold,red,steel}=ironwildPalette;
const sides=[-1,1],pi=Math.PI;
export const bolts=[0x99243b,0x603281,0x245576,0xd49749,0x267561,0x973568,0xffdeaf];

// The same rolled selvage serves both the live bench and the street display.
export function fabricRoll(a:GeoAcc,x:number,y:number,z:number,r:number,d:number,c:number){
  const end=z+d*.5;
  turned(a,'z',x,y,z,[[-d*.5,r*.93],[-d*.41,r],[d*.425,r*1.04],[d*.5,r*.95]],12,c);
  const coil=(i:number,w:number):V3=>{
    const t=i*pi/6,k=r*(.93-i*.027-w);
    return [x+Math.sin(t)*k,y+Math.cos(t)*k,end+.004];
  };
  for(let j=0;j<30;j++){
    const p=coil(j,0),q=coil(j,.094),u=coil(j+1,0),v=coil(j+1,.094);
    tri(a,p,q,u,shade(c,.39));tri(a,u,q,v,shade(c,.39));
  }
  for(const t of sides)turned(a,'z',x,y,z+t*d*.227,[[-r*.14,r*1.037],[r*.14,r*1.054]],12,t>0?gold:heart);
}

export function atelier(a:GeoAcc,kit:ReturnType<typeof architectureKit>){
  const {b,disc,rod}=kit;
  function shears(x:number,y:number,z:number){
    for(const s of sides){
      const loop=(j:number)=>[x+s*.201+.094*Math.cos(j*pi/6),y+.13+.094*Math.sin(j*pi/6)];
      for(let j=0;j<12;j++){
        const [u,v]=loop(j),[U,V]=loop(j+1);
        rod(u,v,U,V,z,.056,gold);
      }
      rod(x+.153*s,y+.069,x-.191*s,y-.084,z+s*.014,.058,brass);
      const tip:V3=[x-.573*s,y-.198,z];
      const p:V3=[x,y-.025,z+.016],q:V3=[x-.248*s,y-.147,z+.044];
      tri(a,p,q,tip,gold);tri(a,p,tip,q,gold);
    }
    disc(x,y,z+.037,.093,.046,gold);
  }
  function uniform(x:number,y:number,z:number,c:number){
    turned(a,'y',x,y,z,[[0,.327],[.079,.336],[.12,.221],[.161,.124],[.212,.079],[1.48,.061],[1.55,.107],[1.637,.089]],10,oak);
    const seam=(h:number,r:number,d:number)=>ring('y',[x,y+h,z],r,d,10);
    loft(a,[seam(.278,.35,.246),seam(.62,.272,.195),seam(.818,.219,.155),
      seam(1.166,.325,.214),seam(1.307,.364,.194),seam(1.414,.176,.134)],c,{capStart:true,capEnd:true});
    loft(a,[seam(.277,.357,.25),seam(.324,.35,.25)],gold);
    turned(a,'y',x,y+.788,z,[[-.06,.242,.181],[.059,.242,.18]],10,0x452827);
    turned(a,'y',x,y+1.424,z,[[-.045,.17],[.071,.137],[.09,.144]],10,brass);
    b(x,y+.793,z+.188,.149,.114,.045,gold);
    b(x,y+.782,z+.218,.083,.055,.021,heart);
    for(const s of sides){
      const u=x+s*.367;
      b(u,y+1.07,z,.229,.497,.273,c,s*.214,UNIT.cyl,0,finish.cloth);
      b(u+.048*s,y+.858,z,.234,.079,.279,gold,s*.214,UNIT.cyl);
      b(u-.039*s,y+1.28,z,.307,.113,.329,brass,-s*.242,UNIT.cyl);
      rod(x+s*.166,y+1.397,x,y+1.14,z+.208,.055,0xffdeb0);
      rod(x+s*.083,y+.298,x,y+.722,z+.216,.034,gold);
    }
    for(let i=0;i<3;i++)disc(x,y+.912+.104*i,z+.211,.046,.039,gold);
  }
  function folded(x:number,y:number,z:number,c:number){
    b(x,y,z,.716,.123,.528,c,0,cutBlock(c),0,finish.cloth);
    b(x-.21,y,z,.053,.131,.534,gold);
  }
  return {uniform,folded,shears};
}

// Cast enamel frame, brass tension dial, belt wheel, presser foot and thread.
// Leave the moving needle and the selected recipe's embroidery hoop centered.
export function sewingMachine(a:GeoAcc){
  const {b,disc,rod}=architectureKit(()=>a);
  const black=0x29202e;
  b(.855,1.009,-.084,.947,.096,.401,black,0,hewn(0,2,true,true));
  b(.864,1.061,-.088,.884,.02,.356,brass);
  turned(a,'y',1.125,1.07,-.115,[[0,.157],[.061,.167],[.104,.112],[.304,.084],[.408,.127],[.467,.108]],10,black);
  turned(a,'x',.827,1.494,-.115,[[-.385,.099],[-.303,.129],[-.223,.086],[.13,.077],[.278,.117],[.401,.113]],10,black);
  turned(a,'y',.515,1.424,-.115,[[-.155,.064],[-.094,.091],[.097,.116],[.166,.08]],10,iron);
  for(const x of [.518,1.127]){
    disc(x,1.493,.006,.11,.051,gold);
    disc(x,1.492,.041,.048,.032,ink);
    b(x,1.268,-.115,x<1?.122:.208,.038,x<1?.122:.206,brass,0,UNIT.cyl);
  }
  turned(a,'x',1.298,1.474,-.115,[[-.089,.077],[-.05,.191],[.023,.191],[.044,.171]],12,brass);
  b(1.348,1.474,-.115,.297,.035,.297,ink,pi/2,UNIT.cyl);
  b(.512,1.184,-.115,.021,.198,.021,steel);
  b(.506,1.084,-.115,.1,.021,.128,steel);
  b(.938,1.648,-.115,.093,.151,.093,red,0,UNIT.cyl);
  for(const y of [1.574,1.729])b(.938,y,-.115,.127,.027,.127,gold,0,UNIT.cyl);
  rod(.942,1.707,.517,1.583,-.109,.01,0xf5d599);
  rod(.676,1.501,.948,1.501,-.034,.013,gold);
}
