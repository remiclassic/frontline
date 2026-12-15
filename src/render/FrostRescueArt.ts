import * as T from 'three/webgpu';
import {GeoAcc,UNIT} from '../world/Geo';
import type {FrostRescue} from '../sim/FrostRescue';

const leather=0x572b1e,brass=0xe4a54f,ink=0x16293a,ivory=0xffecc2,red=0xc72c19;
const green=new T.Color(.38,4.4,2.89),gold=new T.Color(3.1,1.75,.45);
const sides=[-1,1];

/** The same hurricane lamp travels from the hiding place to the boat.
 * The origin is the top of its handle so it can swing from a mitten. */
function lamp(a:GeoAcc,x:number,y:number,z:number,k:number){
  for(const s of sides){
    a.box(x+s*.069*k,y-.068*k,z,.017*k,.171*k,.019*k,brass,0,0,s*.28);
    a.box(x+s*.102*k,y-.284*k,z,.018*k,.241*k,.022*k,ink);
  }
  a.box(x,y,z,.11*k,.028*k,.026*k,leather);
  a.prim(UNIT.cone,x,y-.113*k,z,.243*k,.124*k,.243*k,brass);
  a.prim(UNIT.cyl,x,y-.282*k,z,.182*k,.23*k,.182*k,green);
  for(const h of [-.171,-.4]){
    a.prim(UNIT.cyl,x,y+h*k,z,.241*k,.037*k,.241*k,ink);
    a.prim(UNIT.cyl,x,y+(h-.021)*k,z,.223*k,.018*k,.223*k,brass);
  }
}
export function rescueLight(){
  const a=new GeoAcc();
  lamp(a,0,0,0,1);
  return a.build();
}

/** A travel case secured to the coat. The pharmacist keeps her medical
 * case with her, the other travellers wear the New Lands sunburst. */
export function rescuePack(a:GeoAcc,medical:boolean){
  const cloth=medical?ivory:0x185450;
  a.box(0,.243,.224,.385,.408,.212,leather);
  a.box(0,.251,.302,.36,.348,.101,cloth);
  for(const s of sides){
    a.box(.139*s,.243,.31,.036,.384,.103,leather);
    a.box(.139*s,.219,.368,.059,.057,.018,brass);
    a.box(.143*s,.337,-.167,.045,.288,.049,leather,0,-s*.42,.18*s);
    a.box(.143*s,.321,-.197,.062,.045,.018,brass,0,-s*.42);
    if(medical)a.box(0,.246,.363,s>0?.179:.052,s>0?.052:.179,.015,0x066e61);
  }
  if(!medical)for(let i=0;i<4;i++)a.box(0,.249,.364,.028,.18,.02,gold,0,0,i*Math.PI/4);
  a.prim(UNIT.cyl,0,.47,.234,.135,.539,.135,red,0,0,Math.PI/2);
  for(const s of sides)a.prim(UNIT.cyl,.144*s,.47,.234,.147,.044,.147,brass,0,0,Math.PI/2);
}

/** Group props tightly against the stair side of the aisle. A second
 * green lamp remains here when the traveller takes the hand lamp. */
export function hideout(q:FrostRescue){
  const a=new GeoAcc();
  const c=q.district==='outer'?0x26625a:q.district==='hollow'?0x8d3624:0x473358;
  // Snow-dusted travelling trunk, belted blanket, brass corner guards.
  a.box(-1.22,.26,-.28,.92,.43,.6,leather);
  a.box(-1.22,.506,-.28,.95,.121,.64,c);
  for(const s of sides){
    a.box(-1.22+.322*s,.306,-.28,.063,.534,.656,ink);
    a.box(-1.22+.322*s,.392,.058,.131,.127,.033,brass);
    for(const y of [.107,.527])a.box(-1.22+.412*s,y,.021,.12,.1,.065,brass);
    a.box(-1.22+.088*s,.279,.053,.033,.061,.081,brass);
  }
  a.box(-1.22,.28,.093,.19,.033,.033,ink);
  a.prim(UNIT.cyl,-1.32,.181,.293,.297,.848,.298,red,0,0,Math.PI/2);
  for(const s of sides){
    a.prim(UNIT.cyl,-1.32+s*.258,.181,.293,.321,.055,.321,leather,0,0,Math.PI/2);
    a.prim(UNIT.cyl,-1.32+s*.342,.181,.293,.3,.019,.3,ivory,0,0,Math.PI/2);
  }
  // A folded map, travel tickets and the smudged photograph left behind.
  for(let i=0;i<6;i++){
    const x=-.82+.067*i,z=.56+.23*Math.sin(i*7.2);
    a.box(x,.077+i*.004,z,.244,.006,.326,ivory,0,i*.8);
    a.box(x,.081+i*.004,z,.198,.004,.166,i%2?ink:c,0,i*.8);
  }
  a.box(-1.226,.83,-.49,.704,.518,.041,brass,-.23);
  a.box(-1.226,.83,-.457,.66,.472,.026,ivory,-.23);
  a.box(-1.226,.833,-.431,.61,.409,.021,c,-.23);
  // Distant ship beneath a rising sun, painted on a cancellation notice.
  a.prim(UNIT.cyl16,-1.25,.903,-.426,.222,.023,.222,gold,Math.PI/2-.23);
  a.box(-1.219,.821,-.404,.369,.111,.021,ink,-.23);
  for(let j=0;j<3;j++)a.box(-1.304+j*.08,.898,-.418,.044,.115,.033,ink,-.23);
  for(let j=0;j<3;j++)a.box(-1.218,.704+j*.029,-.37-j*.006,.471-j*.074,.011,.017,ivory,-.23);
  lamp(a,-.91,1.221,-.094,1.51);
  if(q.district==='outer'){
    for(let i=0;i<3;i++){
      const x=-1.538+.142*i,z=-.179+.072*Math.sin(i*2),h=.18+i*.044;
      a.prim(UNIT.cyl,x,.57+h*.5,z,.128,h,.128,i===2?c:0x974117);
      a.prim(UNIT.cyl,x,.57+h*.54,z,.132,h*.41,.132,ivory);
      a.prim(UNIT.cyl,x,.593+h,z,.092,.046,.092,brass);
    }
  }else if(q.district==='hollow'){
    a.prim(UNIT.dome,-1.4,.601,-.169,.421,.467,.42,0xe5a320);
    a.prim(UNIT.cyl,-1.4,.601,-.131,.461,.049,.471,0xe5a320);
    a.box(-1.4,.77,-.169,.046,.152,.273,brass);
    for(let j=0;j<4;j++)a.prim(UNIT.cyl,-1.82,.09+.055*j,-.3,.324,.059,.324,0xb38146);
  }else{
    a.box(-1.414,.628,-.161,.421,.112,.317,ink);
    for(const s of sides)a.prim(UNIT.cyl,-1.412+.119*s,.747,-.208,.115,.152,.115,brass);
    a.box(-1.41,.733,-.097,.029,.043,.314,brass,-.23);
    a.prim(UNIT.cyl,-1.41,.797,.046,.082,.046,.082,ink);
    for(let j=0;j<5;j++)a.box(-1.278,.655,.02+.022*j,.067,.008,.033,ivory,-.4);
  }
  return a.build();
}

/** Fold-out signal standards sit on the boundary, clear of the actual
 * boarding area. The brass chevrons face inward on the snowy paving. */
function boardingLight(a:GeoAcc,x:number){
  const start=a.pos.length;
  a.prim(UNIT.cyl,0,.138,0,.47,.21,.47,ink);
  a.prim(UNIT.cyl,0,.258,0,.432,.06,.432,brass);
  a.prim(UNIT.cyl,0,.88,0,.089,1.34,.089,ink);
  for(let j=0;j<4;j++)a.prim(UNIT.cyl,0,.36+j*.17,0,.101,.073,.101,ivory);
  for(const s of sides){
    a.box(.208*s,1.063,0,.031,.912,.051,brass);
    a.box(0,1.06,s*.036,.384,.839,.029,0x115957);
    for(const v of sides){
      a.box(0,1.083+v*.275,s*.064,.293,.017,.025,brass);
      a.box(v*.094,1.064,s*.065,.046,.219,.029,green,0,0,v*.84);
    }
  }
  a.prim(UNIT.cyl,0,1.513,0,.472,.119,.472,ink);
  lamp(a,0,2.408,0,1.97);
  for(const s of sides)a.box(.088*s,.159,-.37,.09,.019,.284,green,0,-s*.79);
  a.box(0,2.395,0,.111,.435,.091,brass);
  for(let i=start;i<a.pos.length;i+=3)a.pos[i]+=x;
}

export const postWidth=1.91;
export function boardingArch(){
  const a=new GeoAcc();
  boardingLight(a,-postWidth);boardingLight(a,postWidth);
  a.box(0,3.05,0,4.36,.986,.269,ink);
  for(const s of sides){
    a.box(0,3.05+s*.479,0,4.48,.064,.324,brass);
    a.box(s*2.14,3.05,0,.063,.896,.329,brass);
    a.prim(UNIT.cyl,s*postWidth,3.62,0,.198,.192,.198,brass);
    a.prim(UNIT.ico1,s*postWidth,3.793,0,.172,.228,.172,green);
    for(let i=0;i<13;i++)a.prim(UNIT.ico,(i-6)*.296,2.535,s*.101,.071,.098,.071,gold);
  }
  a.box(0,3.55,0,4.38,.041,.29,ivory);
  return a.build();
}

export function boardingLabel(){
  if(typeof document==='undefined')return;
  const tile=document.createElement('canvas');
  tile.width=768;tile.height=160;
  const c=tile.getContext?.('2d');
  if(!c)return;
  c.fillStyle='#103235';c.fillRect(0,0,768,160);
  c.strokeStyle='#d29c52';c.lineWidth=4;c.strokeRect(6,6,756,148);
  c.textAlign='center';c.textBaseline='middle';
  c.font='900 77px Georgia';c.fillStyle='#fff1bf';c.fillText('NEW LANDS',384,61);
  c.font='700 33px Arial';c.fillStyle='#79ffdb';c.fillText('P A S S E N G E R   G A T E',384,122);
  for(const x of [73,695]){
    c.save();c.translate(x,80);
    c.beginPath();c.arc(0,0,16,0,2*Math.PI);c.fill();
    for(let i=0;i<12;i++){c.rotate(Math.PI/6);c.fillRect(-2,21,4,i%3?15:27);}
    c.restore();
  }
  const tex=new T.CanvasTexture(tile);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const material=new T.MeshBasicMaterial({map:tex,color:new T.Color(1.39,1.45,1.42)});
  const geo=new T.PlaneGeometry(4.2,.876);
  const group=new T.Group();
  for(const s of sides){
    const m=new T.Mesh(geo,material);m.position.set(0,3.05,s*.14);
    m.rotation.y=s>0?0:Math.PI;group.add(m);
  }
  return {group,dispose(){tex.dispose();material.dispose();geo.dispose();}};
}
