import { GeoAcc } from '../world/Geo';

/** Local origin at the eyelet. The same keepsake fits belt and weapon sockets. */
export function brassKey() {
  const a=new GeoAcc(), gold=0xe6a343, edge=0xffdf89, shadow=0x99532d;
  for(let i=0;i<8;i++){
    const t=i*Math.PI/4;
    a.box(.020*Math.sin(t),.020*Math.cos(t)-.023,0,.019,.008,.009,i<3?edge:gold,0,0,-t);
  }
  a.box(0,-.074,0,.011,.068,.01,gold)
    .box(-.004,-.074,.005,.003,.068,.002,edge)
    .box(0,-.052,0,.021,.006,.014,shadow)
    .box(0,-.058,0,.019,.005,.013,edge)
    .box(.011,-.103,0,.023,.011,.011,gold)
    .box(.009,-.088,0,.017,.007,.011,edge)
    .box(0,0,0,.014,.017,.014,shadow)
    .box(0,-.003,.008,.009,.009,.005,0x49c6bb,0,0,.785);
  return a.build();
}
