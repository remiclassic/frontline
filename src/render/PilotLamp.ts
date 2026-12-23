import { Color } from 'three/webgpu';
import { UNIT, type GeoAcc } from '../world/Geo';

/** The same brass lamp is handed over at the quay and lit at the Inn.
 * Origin at the foot, 32 cm wide and 60 cm tall including the bail. */
export function pilotLamp(a:GeoAcc,on:boolean,paint?:number) {
  const cylinder=paint===undefined?UNIT.cyl16:UNIT.cyl;
  const wire=paint===undefined?UNIT.cyl:UNIT.cyl6;
  const brass=0xe5a540,bronze=0x8c4a24,edge=0xffd373,iron=0x4c2d25;
  const band=(y:number,diameter:number,h:number,finish:number|Color)=>
    a.prim(cylinder,0,y,0,diameter,h,diameter,finish);
  band(.019,.32,.038,iron);
  band(.042,.308,.016,edge);
  band(.076,.286,.054,paint??bronze);
  band(.102,.31,.02,brass);
  band(.12,.27,.022,iron);
  // Four glass courses give the oil flame a soft golden centre.
  const glass=on?new Color(2.2,1.13,.24):new Color(0x87a6aa);
  band(.151,.218,.045,glass);
  band(.196,.222,.052,on?new Color(3.85,1.94,.69):glass);
  band(.248,.221,.061,on?new Color(4.35,2.68,.94):glass);
  band(.304,.216,.057,glass);
  band(.331,.263,.019,iron);
  band(.347,.309,.018,brass);
  band(.359,.289,.009,edge);
  a.prim(UNIT.dome,0,.363,0,.274,.105,.274,bronze);
  band(.418,.146,.043,iron);
  band(.442,.18,.011,edge);
  a.prim(UNIT.cone,0,.46,0,.175,.028,.175,brass);
  for(let i=0;i<8;i++){
    const arc=Math.PI*(i+.5)*.25,x=Math.sin(arc),z=Math.cos(arc);
    if(!(i%2)){
      a.prim(UNIT.cyl6,x*.127,.22,z*.127,.023,.227,.023,brass);
      for(const y of [.133,.309])a.prim(wire,x*.127,y,z*.127,.03,.019,.03,edge);
    }
    a.box(x*.073,.417,z*.073,.02,.039,.009,brass,0,arc);
  }
  // The curved handle doubles as the Captain's hand target.
  for(let i=0;i<12;i++){
    const angle=(i+.5)*Math.PI/12;
    a.prim(wire,Math.cos(angle)*.121,.47+Math.sin(angle)*.121,0,.017,.034,.017,edge,0,0,angle);
  }
  for(const s of [-1,1]){
    a.prim(wire,s*.121,.412,0,.018,.122,.018,brass);
    a.prim(UNIT.ico1,s*.121,.389,0,.033,.033,.038,edge);
  }
  a.prim(wire,0,.591,0,.019,.077,.018,bronze,0,0,Math.PI/2);
  a.prim(cylinder,0,.073,-.147,.052,.017,.052,iron,Math.PI/2);
  a.box(0,.073,-.159,.024,.024,.007,edge,0,0,Math.PI/4);
}
