import type { ArsenalItem } from '../../core/Arsenal';
import { GeoAcc, UNIT } from '../../world/Geo';
import { fine, loft, mix, ring, shade, type V3 } from '../creatures/Sculpt';
import { closed } from './Tailoring';
import { markInlay } from './Surfaces';

const palettes={
  crown:[0x80392e,0x8e4931,0xf0bc5d], royal:[0x244777,0x75452f,0xefbc67],
  sea:[0x237579,0x674733,0xf2c16e], pearl:[0x538ca6,0x483e42,0xffe1a5],
  pine:[0x415e39,0x734029,0xe1ae5a], leaf:[0x628353,0x905123,0xf3c669],
  dusk:[0x633751,0x57363b,0xe6ccaa], ash:[0x3e4652,0x5a4039,0xc0bca7],
  frost:[0x50749b,0x423742,0xc6e6ed], ice:[0x679da3,0x524749,0xeae5d6],
  sun:[0xb35428,0x6c322b,0xecaf4e], stone:[0x804038,0x52453a,0xdd9954],
  dune:[0xa97636,0x80502f,0xffda7c], night:[0x34345b,0x423349,0xd1a259],
};
type Style='fox'|'feather'|'leaf'|'split'|'peak'|'arch'|'wave'|'scale'|'wheel'|'sun'|'horn'|'fin'|'bloom'|'tower'|'pine'|'fan'|'coil'|'wing'|'shell'|'fang'|'snow';
type Design=[Style,keyof typeof palettes,number,number,number,number];
const designs:Record<string,Design>={
  rifle:['fox','crown',13,47,79,3],
  vanguard:['split','royal',40,59,46,4],
  ashguard:['leaf','ash',20,68,90,5],
  suncrest:['sun','sun',33,52,37,7],
  northstar:['snow','frost',27,48,94,4],
  redoubt:['tower','stone',62,35,64,3],
  kingtide:['wave','sea',52,42,34,3],
  foxglove:['bloom','dusk',28,51,69,5],
  tamarack:['pine','ice',32,48,80,6],
  sandlark:['wing','dune',16,60,58,3],
  jetty:['arch','pearl',32,33,86,6],
  brassrook:['tower','sun',16,62,74,4],
  ironwood:['arch','pine',35,54,103,5],
  cairn:['scale','stone',40,45,76,3],
  highpass:['peak','ice',20,36,85,3],
  mariner:['wave','pearl',23,57,74,6],
  oathkeeper:['split','crown',54,36,96,4],
  dunestag:['horn','dune',30,32,68,6],
  carbine:['coil','crown',19,43,71,4],
  thornstrike:['fang','leaf',25,51,52,5],
  blackthorn:['coil','dusk',43,40,39,4],
  skiff:['wave','sea',15,37,54,3],
  cloudpine:['pine','ice',37,50,91,5],
  swift:['split','dune',15,57,77,4],
  smr:['feather','sun',33,43,69,5],
  pdw:['arch','royal',18,40,57,3],
  foxfire:['coil','pine',12,32,38,5],
  pipit:['fan','frost',30,61,46,3],
  brine:['fin','sea',52,33,88,5],
  tunnelrat:['tower','stone',38,45,56,4],
  dmr:['feather','sea',30,59,78,3],
  longwatch:['tower','royal',49,40,102,4],
  frostline:['split','ice',28,54,37,5],
  treeline:['pine','pine',52,40,69,6],
  bellspire:['arch','stone',19,49,95,3],
  sunhawk:['wing','sun',55,51,96,7],
  warden:['peak','ash',62,48,69,5],
  snowblind:['snow','ice',18,59,93,6],
  whisper:['leaf','pine',12,38,43,4],
  sundial:['sun','dune',51,35,104,6],
  belfry:['tower','stone',22,45,65,4],
  seaglass:['scale','pearl',30,62,42,5],
  lmg:['scale','royal',47,52,78,3],
  oakhammer:['wheel','pine',42,42,64,7],
  foghorn:['shell','sea',15,47,76,6],
  mountaincat:['peak','frost',27,39,108,3],
  locust:['wing','dune',30,54,55,4],
  riveter:['tower','ash',43,38,96,5],
  ironfang:['fang','stone',57,39,86,4],
  oxcart:['wheel','crown',52,60,99,6],
  grandfir:['pine','pine',26,55,103,5],
  breakwater:['wave','pearl',61,54,79,4],
  avalanche:['peak','ice',23,62,48,6],
  sandstorm:['coil','sun',12,41,69,6],
  thunderbark:['split','pine',20,48,95,3],
  downpour:['scale','sea',56,45,72,6],
  boarbell:['horn','stone',23,35,78,3],
  drift:['snow','ice',22,42,51,6],
  doorkeeper:['arch','crown',53,52,89,4],
  dustdevil:['coil','dune',46,57,100,3],
};
export interface Pattern {
  style:Style; lacquer:number; wood:number; trim:number; arc:[number,number,number]; petals:number;
}
export function carving(item:ArsenalItem):Pattern{
  const recipe=designs[item.id];
  if(!recipe)return {style:'arch',lacquer:mix(item.color,0x221d32,.38),wood:0x674038,
    trim:0xf2c675,arc:[28,38,52],petals:5};
  const [style,palette,h,u,d,petals]=recipe, [lacquer,wood,trim]=palettes[palette];
  return {style,lacquer,wood,trim,arc:[h,u,d],petals};
}

// The broad planes of the design taper into a bright ridge and a shadow edge.
// u runs from the neck of the carving to its heel, y is in model units.
export function marquetry(a:GeoAcc,p:Pattern,end:number,tint:number){
  const {style,trim,petals:n,arc:[low,high,tail]}=p;
  const shadow=shade(p.wood,.48),lit=shade(trim,1.2);
  const z=(u:number)=>74+u*(end-77);
  type Stroke=[number,number,number][];
  for(const s of [-1,1]){
    const relief=(stroke:Stroke,c:number,x=26,thick=4)=>{
      const rings=stroke.map(([u,y,w],i)=>{
        const b=stroke[Math.max(i-1,0)],e=stroke[Math.min(i+1,stroke.length-1)];
        const dz=z(e[0])-z(b[0]),dy=e[1]-b[1],k=w/Math.max(1,Math.hypot(dz,dy));
        const pt=(r:number,h:number):V3=>[s*(x+h*thick),y+r*dz*k,z(u)-r*dy*k];
        return [pt(-.72,-1.4),pt(-1,0),pt(-.8,.6),pt(0,1),pt(.8,.6),pt(1,0),pt(.72,-1.4)];
      });
      const start=a.pos.length;
      loft(a,rings,(_,normal)=>normal.x*s<.1?shadow:normal.y>.48?shade(c,1.31):normal.y<-.43?shade(c,.66):c,closed);
      if(c===trim)markInlay(a,start,thick<=2.5?.84:.42);
    };
    const disk=(u:number,y:number,r:number,c:number,x=30,k=1)=>{
      const hoop=(d:number,b:number)=>ring('x',[s*(x+d),y,z(u)],r*b*k,r*b,fine()?10:6);
      const start=a.pos.length;
      loft(a,[hoop(-6,1),hoop(1,1),hoop(3,.8)],(_,v)=>s*v.x>.97?c:v.y>0?lit:trim,closed);
      markInlay(a,start,.86);
    };
    const leaf=(u:number,y:number,t:number,v:number,w:number,c:number,x=29)=>{
      relief([[u,y,.7],[u*.6+t*.4,y*.6+v*.4+4,w],[t,v,.5]],c,x);
    };
    relief([[0,5,8],[.22,9,15],[.45,(high-low)*.35,Math.min(32,(high+low)*.46)],[.79,0,31],[.88,-3,12]],tint,22,5);
    relief([[.03,18,1],[.24,23,2],[.46,high*.77,2],[.8,33,2],[.89,22,1]],trim,26,2.5);
    if(fine())relief([[.08,-5,1],[.22,-8,1.6],[.45,-low*.75,1.5],[.75,-tail*.67,2],[.87,-tail*.78,1]],trim,26,2);
    switch(style){
      case 'fox':
        relief([[.04,10,3],[.24,27,5],[.49,34,8],[.78,25,10],[.91,7,3]],0x642531,27);
        for(let i=0;i<3;i++)leaf(.44+i*.135,8,.41+i*.17,i===1?59:45,9,trim);
        disk(.57,8,12,0x851e2c,34);
        for(let j=0;j<4;j++)leaf(.27+j*.12,-4-j*5,.37+j*.12,-9-j*j*4,4,0xe1ac57);
        break;
      case 'split':
      case 'wing':
      case 'fin':
      case 'feather':{
        const sweep=style==='split'?1.4:style==='wing'?1.15:style==='feather'?.87:.64;
        for(let j=0;j<(style==='split'?2:4);j++){
          const v=style==='split'?(j?-tail-16:high+19):59*sweep-j*32;
          leaf(.09,6-j*4,1-j*.055,v,18-j,j%2?trim:tint,27+j*2);
          if(fine())leaf(.24,6-j*3,.93-j*.055,v*.85,2,j%2?tint:trim,33+j*2);
        }
        break;
      }
      case 'leaf': case 'pine':
        for(let j=0;j<4;j++) {
          const u=.1+j*.18;
          const t=style==='pine'?64-j*6:(j%2?60:34);
          leaf(u,-12,u+.19,t,12,j%2?tint:mix(tint,lit,.34),27+j);
          leaf(u,3,u+.22,-t-16,13,j%2?trim:tint,27+j);
        }
        relief([[.06,13,1],[.45,3,4],[.91,-14,1]],trim,34);break;
      case 'horn':case 'fang':
        for(let j=0;j<2;j++){
          const u=.19+j*.35, h=style==='fang'?-1:1;
          relief([[u,0,13],[u+.04,32*h,19],[u+.17,57*h,9],[u+.31,(j?92:73)*h,.3]],j?0xffdfab:trim,29);
          if(style==='horn')leaf(u+.05,36,u,67,6,0xffe9b6,29);
        }
        break;
      case 'tower':case 'peak':
        for(let j=0;j<3;j++){
          const u=.23+j*.24,v=(j===1?high*.82:high+18+j*7);
          if(style==='tower'){
            relief([[u,-low-10,13],[u,10,18],[u,v-16,14],[u,v,19]],j===1?trim:tint,29);
            relief([[u,0,3],[u,v-18,4],[u,v-10,.3]],shadow,33,2);
          }else{
            leaf(u-.15,-20,u+.03,v,23,j===1?trim:tint,28+j);
            leaf(u+.12,-15,u+.03,v,11,shade(tint,.69),28+j);
          }
        }
        break;
      case 'coil':case 'wave':case 'shell':{
        const q=style==='coil'?-1:1;
        relief([[.07,-9,1],[.26,-30*q,11],[.5,-39*q,18],[.76,-18*q,15],[.83,21*q,17],[.7,(high+16)*q,14],
          [.51,37*q,11],[.49,16*q,6],[.62,18*q,.5]],trim,27);
        relief([[.13,-7,1],[.29,-21*q,7],[.5,-32*q,12],[.72,-15*q,11],[.79,20*q,10],[.68,47*q,.4]],tint,32);
        if(style==='shell')for(let j=0;j<4;j++)leaf(.37,0,.29+j*.14,-87+j*9,10,j%2?trim:tint,30);
        else leaf(.03,3,.42,high+19,9,lit,27);
        disk(.6,17*q,10,lit,34);break;
      }
      case 'scale':case 'arch':
        for(let j=0;j<3;j++){
          const u=.2+j*.235;
          if(style==='scale'){
            relief([[u,-64+j*14,.2],[u,-28,20],[u,8,23],[u,44+j*10,14]],j===1?trim:tint,26+j*2);
            leaf(u,-27,u,31,4,j===1?shadow:trim,32+j*2);
          }else{
            const h=j%2?73:53;
            relief([[u-.14,-33,4],[u-.12,h-27,8],[u,h,11],[u+.12,h-27,8],[u+.14,-33,4]],j===1?trim:tint,27+j);
            disk(u,1,9,trim,31);
          }
        }
        break;
      case 'fan':case 'sun':case 'wheel':case 'snow':case 'bloom':{
        const count=style==='sun'?11:style==='wheel'?8:style==='fan'?5:style==='snow'?6:n;
        const h=style==='wheel'?-35:style==='fan'?0:7;
        const r=style==='wheel'?51:style==='bloom'?54:68;
        if(style==='wheel')disk(.48,h,r,shadow,27);
        for(let j=0;j<count;j++){
          const t=j*Math.PI*(style==='fan'?1/(count-1):2/count);
          const u=.48+Math.cos(t)*.37,y=h+Math.sin(t)*(r-(j%2)*12);
          leaf(.48,h,u,y,style==='bloom'?16:style==='snow'?5:10,j%2?trim:mix(lit,tint,.33),31);
          if(style==='snow')for(const dir of [-1,1])leaf(.48+(u-.48)*.59,h+(y-h)*.59,u*.8+.096+dir*.08*Math.sin(t),h+(y-h)*.8-dir*17*Math.cos(t),4,lit,32);
        }
        disk(.48,h,21,tint,36);disk(.48,h,9,lit,39);
        break;
      }
    }
    if(fine())for(const u of [.12,.84])a.prim(UNIT.ico,s*29,12,z(u),8,9,9,lit);
  }
}
