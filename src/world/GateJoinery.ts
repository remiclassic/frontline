import { GeoAcc, UNIT } from './Geo';
import { CULTURE } from '../render/creatures/Culture';

/** A unit leaf. The render batch scales and swings the entire joinery around its hinge. */
export function doorPanel() {
  const a=new GeoAcc();
  a.box(0,0,0,1,1,.69,0x4b3025);
  for(let j=0;j<6;j++)a.box((j-2.5)/6,0,0,.158,.994,.98,[0x94603e,0x805334,0x8b5436][j%3]);
  for(const t of [-1,1]) {
    a.box(0,t*.348,0,.96,.081,1.548,0x553424);
    a.box(-.193,t*.35,0,.61,.029,1.714,0x2f3033);
    a.box(.336,.006,t*.678,.091,.147,.487,0x3b352f);
    a.box(.341,.012,t*1.146,.082,.047,.494,0xe4aa57);
    for(const u of [-.431,-.089])a.box(u,t*.35,0,.024,.016,1.87,0xe0af67);
  }
  return a.build();
}

/** The hinge runs along X. The decoration is on the underside when the bridge is down. */
export function drawbridgeDeck(precip:string) {
  const a=new GeoAcc();
  const {primary,trim}=precip==='snow'?CULTURE.aurora:precip==='dust'?CULTURE.karst:CULTURE.nwc;
  for(let j=0;j<14;j++){
    a.box(0,0,-.27-j*.54,7.5,.2,.531,[0x9f673d,0x825130,0x906340,0x8d5b33][j%4]);
  }
  const iron=0x3b3640;
  for(const t of [-1,1]) {
    a.box(t*2.928,-.173,-3.78,.354,.195,7.56,0x503324);
    a.box(t*3.56,-.119,-3.78,.278,.216,7.56,iron);
    for(let i=0;i<3;i++) {
      const z=-.45-i*3.27;
      a.box(t*1.831,-.293,z,3.754,.093,.246,iron);
      for(const u of [3.53,2.954,.586])a.box(u*t,-.371,z,.115,.094,.128,0xde9b50);
    }
    for(const j of [-1,1]) {
      a.box(t*1.758,-.172,-3.78+j*1.624,.263,.121,4.173,0x60432e,0,t*j*.679);
    }
    a.box(t*.156,-.213,-3.78,.153,.161,7.56,0x483122);
  }
  a.box(0,-.395,-3.78,1.856,.202,1.856,trim,0,Math.PI/4);
  a.box(0,-.496,-3.78,1.682,.149,1.682,primary,0,Math.PI/4);
  a.prim(UNIT.ico,0,-.571,-3.78,1.011,.273,1.67,trim);
  return a.build();
}


/** End truss follows the destructible rear roof bay. Coordinates use a unit gable. */
export function rearTruss() {
  const a=new GeoAcc();
  a.box(0,-.468,.507,1.021,.057,.077,0x553322);
  a.box(0,.0,.523,.023,1.013,.074,0x744529);
  for(const t of [-1,1]) {
    a.box(t*.25,0,.538,.022,1.156,.08,0x533021,0,0,t*Math.atan(.5));
    a.box(t*.201,-.223,.558,.017,.569,.049,0x734323);
    a.box(t*.271,-.324,.557,.014,.381,.063,0x734323,0,0,t*.461);
    a.box(t*.062,-.092,.583,.072,.183,.089,0xffcb65);
    a.box(t*.062,-.007,.607,.009,.141,.035,0x49291b);
  }
  a.box(0,-.232,.614,.256,.067,.141,0x4d3020);
  return a.build();
}
