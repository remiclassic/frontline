import { mulberry32, TAU, vnoise } from '../core/math';
import { MAP, MAP_HALF, ROADS, WATER_Y, roadDist, trenchDist, fieldAt } from './Layout';
import { region } from '../render/Atmosphere';
import { flowersOf } from './ForestFloor';
import { autumnWoods } from './Forest';

type Plant=(type:string,x:number,y:number,z:number,s:number,sy:number,yaw:number,r:number,g:number,b:number)=>void;

// Knots of windfall and bracken edging the clearings on the way up
// to the radio mast. Low hedges trace the orchard and the high pasture.
const clearings:Record<string,number[][]>={
  valley:[[-136,118],[-141,126],[-128,121],[-123,126],[-136,138],[-119,146],
    [-162,112],[-168,107],[-199,127],[-233,-142],[114,68],[127,152],[32,88]],
  'big-valley':[[61,198],[61,205],[62,213],[63,223],[70,231],[82,233],[90,233],[101,223],[101,215],
    [218,-72],[227,-69],[240,-70],[251,-71],[252,-84],[251,-94]],
  'ember-pass':[[-120,126],[-126,127],[-140,125],[-148,119],[-155,105],[-140,92],[-131,90],
    [-159,88],[-163,69],[-170,62],[-181,43],[22,135],[8,126],[34,110],[150,-134]],
};

function windfalls(height:(x:number,z:number)=>number, blocked:(x:number,z:number)=>boolean, plant:Plant) {
  const centres=clearings[MAP.id];
  if(!centres)return;
  const frost=MAP.weather.precip==='snow', hedge=MAP.id==='big-valley';
  const open=(x:number,z:number)=>roadDist(x,z)>5.3 && fieldAt(x,z)<0 && trenchDist(x,z)>4 && !blocked(x,z);
  const random=mulberry32(MAP.terrain.seed+408);
  for(const [index,[x,z]] of centres.entries()){
    const yaw=random()*TAU;
    if(!hedge && index%2===0 && open(x,z)){
      const y=height(x,z), dx=1.5*Math.cos(yaw), dz=-1.5*Math.sin(yaw);
      if(y>WATER_Y+.4 && open(x+dx,z+dz)&&open(x-dx,z-dz) &&
        Math.abs(height(x+dx,z+dz)-height(x-dx,z-dz))<.32)
        plant('log',x,y-.061,z,1.14,1,yaw,.94,.96,1);
    }
    for(let i=0;i<(frost?15:30);i++){
      const angle=random()*TAU, radius=.46+random()**2*3.7;
      const px=x+radius*Math.cos(angle), pz=z+radius*Math.sin(angle), y=height(px,pz);
      if(y<WATER_Y+.5 || !open(px,pz))continue;
      const scale=.77+random()*.66;
      if(i<5){
        if(hedge || i===1)
          plant('bush',px,y-.14,pz,scale*1.14,.75,angle,1.06,.95,.82);
        else plant('pebble',px,y-.1,pz,scale*(i===0?2.05:1.24),.43,angle,
          frost?1.55:.85,frost?1.82:.99,frost?2.17:.91);
      }else if(frost)plant('sedge',px,y-.024,pz,scale,.66,angle,1.33,1.24,1.52);
      else if(i<13)plant('fern',px,y-.05,pz,scale,1.08,angle,.76,.91,.89);
      else plant('flower',px,y-.022,pz,scale,1.54,angle,i%3?1.25:1.91,i%3?.63:1.58,2.35);
    }
  }
}

/** A few low drifts on the outside of each carriageway. These are records
 * for the existing cover cells, with no separate scene objects or colliders. */
export function fieldMargins(height:(x:number,z:number)=>number, blocked:(x:number,z:number)=>boolean, plant:Plant) {
  const area=region(MAP,MAP.weather.precip), {grass,rocks,rockTint=[1,1,1]}=MAP.vegetation;
  if(!grass && !rocks) return;
  windfalls(height,blocked,plant);
  const winter=area==='frost'||MAP.season==='Winter', dry=area==='sand'||area==='cinder';
  const lush=area==='marsh'||area==='forest', urban=area==='city'||!!MAP.buildings.urban;
  const autumn=MAP.season?MAP.season==='Autumn':autumnWoods(MAP.id);
  const flowers=flowersOf(MAP);
  // Bound the number of samples even in a large editor layout with many roads.
  let total=0;
  for(const road of ROADS) for(let i=1;i<road.length;i++) {
    total+=Math.hypot(road[i][0]-road[i-1][0],road[i][1]-road[i-1][1]);
  }
  const spacing=Math.max(urban?3.3:2.25,total/1800);
  for(const [index,road] of ROADS.entries()) {
    const random=mulberry32(MAP.terrain.seed+1993*index+9347);
    const radius=urban?4.5:index===0?3.9:index===1?3.46:3.09;
    let along=random()*spacing;
    for(let i=1;i<road.length;i++) {
      const [ax,az]=road[i-1], dx=road[i][0]-ax, dz=road[i][1]-az, len=Math.hypot(dx,dz);
      if(len<.001) continue;
      const tx=dx/len,tz=dz/len;
      for(;along<len;along+=spacing) for(const side of [-1,1]) {
        const u=along+(random()-.5)*spacing, v=side*(radius+random()**2*2.8);
        const cx=ax+tx*u-tz*v, cz=az+tz*u+tx*v;
        const growth=vnoise(cx*.172,cz*.154,513);
        if(growth<.24 || Math.max(Math.abs(cx),Math.abs(cz))>MAP_HALF-2) continue;
        // The market's stone walls, vehicle bays and planting are hand placed.
        if(MAP.id==='kingsfall' && cx> -248 && cx< -133 && Math.abs(cz-36)<21)continue;
        const bloom=random()<.24, tint=flowers[Math.floor(random()*flowers.length)];
        const n=2+Math.floor(growth*(winter||urban?5:9));
        for(let j=0;j<n;j++) {
          const a=(random()-.5)*3.5, b=(random()-.5)*1.6;
          const x=cx+a*tx-b*tz, z=cz+a*tz+b*tx;
          if(blocked(x,z) || fieldAt(x,z)>=0 || trenchDist(x,z)<3.6)continue;
          const d=roadDist(x,z);
          if(d<radius-.47)continue;
          const y=height(x,z);
          if(y<WATER_Y+.24 || Math.abs(height(x+.36,z)-height(x-.36,z))>.39 ||
             Math.abs(height(x,z+.36)-height(x,z-.36))>.39)continue;
          const yaw=random()*TAU, k=.62+random()*.49;
          if(rocks && (j===0 || !grass || random()<(winter||urban?.38:.12))) {
            const size=.085+random()**2*(winter?.61:.36), value=k*(winter?1.63:dry?1.2:.9);
            plant('pebble',x,y-size*.043,z,size,.36+random()*.38,yaw,
              value*rockTint[0],value*rockTint[1],value*rockTint[2]);
            continue;
          }
          if(!grass)continue;
          const size=(.39+random()*.84)*Math.min(1,.59+.58*(d-radius+.4));
          if(winter || dry) {
            if(random()<(winter?.26:.64))plant('sedge',x,y-.02,z,size,.59,yaw,
              k*1.34,k*.79,k*(winter?1.7:.54));
          } else if(autumn && j===1) {
            plant('litter',x,y-.012,z,size,.7,yaw,k,k,k);
          } else if(bloom && j%2 && !urban) {
            plant('flower',x,y-.018,z,size*.72,1.29,yaw,tint[0],tint[1],tint[2]);
          } else if(j===2 && !urban && d>radius+.54 && random()<(lush?.83:.31)) {
            plant('hartfern',x,y-.025,z,size,1,yaw,k*.72,k,k*.86);
          } else {
            plant('sedge',x,y-.015,z,size,urban?.58:.89,yaw,k*(autumn?1.39:1.16-growth*.56),k,k*.64);
          }
        }
      }
      along-=len;
    }
  }
}
