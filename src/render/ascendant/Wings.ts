import {CatmullRomCurve3,Vector3} from 'three/webgpu';
import {lerp,mulberry32} from '../../core/math';
import {GeoAcc} from '../../world/Geo';
import {tri,type V3} from '../creatures/Sculpt';

// Swept divides connect the curved spines to the outer capes. Each section
// describes a ridge in the chart's coordinates, with height and half-width
// in world units. The tips curl back towards the sea in opposing directions.
const granite=[0x565462,0x757577,0xaaa495,0xe4dcc3];
const basalt=[0x403b4a,0x504f59,0x878383,0xbcb294];
const ochre=[0x713b2b,0x914f33,0xc67e47,0xf4c081];
const whinstone=[0x354547,0x53615a,0x818e73,0xb5b99a];

export function wingDivides(a:GeoAcc){
  const rand=mulberry32(1749);
  const ridge=(colors:number[],sections:number[][])=>{
    const curve=new CatmullRomCurve3(sections.map(([x,z,h])=>new Vector3(x/10,h,z/8)));
    const n=(sections.length-1)*6;
    let last:V3[]|undefined;
    for(let i=0;i<=n;i++){
      const t=i/n,p=curve.getPoint(t),v=curve.getTangent(t);
      const k=Math.min(sections.length-2,Math.floor(i/6));
      const half=lerp(sections[k][3],sections[k+1][3],i/6-k);
      const d=Math.hypot(v.x,v.z)||1;
      const side=(offset:number,f:number,sweep:number):V3=>{
        const u=half*offset*(.85+.32*rand())/d,forward=sweep/d;
        return [p.x-v.z*u+v.x*forward,f,p.z+v.x*u+v.z*forward];
      };
      const h=p.y*(i%3?.81+.13*rand():1.05+.09*rand()),lean=(rand()-.5)*.23;
      const row=[
        side(-1,-.18,0),side(-.61,h*.49,0),side(-.25,h*.74,.19),
        side(lean,h,.38),side(.21,h*.77,.17),side(.56,h*.46,0),side(1,-.18,0),
      ];
      if(last)for(let j=0;j<6;j++){
        const band=Math.min(j,5-j);
        const c=colors[band+(i%3===0||rand()<.23?1:0)];
        tri(a,last[j],last[j+1],row[j],c,.73+.41*rand());
        tri(a,row[j],last[j+1],row[j+1],colors[band],.79+.33*rand());
      }
      last=row;
    }
  };
  // Northborn's glacier divides into three long, tapered western peninsulas.
  ridge(granite,[[740,181,2,.6],[647,149,7,4],[575,139,7.8,4.5],[499,168,6.3,4],[449,208,4.3,2.6],[415,279,.24,.05]]);
  ridge(granite,[[622,160,3.5,1],[555,197,4.7,2.8],[494,206,3.9,2.8],[467,239,2.4,1.4],[461,257,.15,.03]]);
  ridge(granite,[[561,197,2.8,1],[535,227,3.5,2.2],[499,235,2.4,1.6],[478,249,.2,.05]]);
  ridge(ochre,[[696,561,1.7,.2],[596,535,3.3,2.1],[526,568,4,2.4],[489,612,3.9,2.6],[467,668,.16,.04]]);
  ridge(ochre,[[561,549,2.7,.8],[538,589,3.8,2.2],[517,630,3.3,2.1],[488,653,.35,.05]]);
  // In the east the volcanic chain curls down over the wetlands.
  ridge(basalt,[[1306,342,3.7,.8],[1385,338,5.1,3.3],[1457,372,5.6,3.5],[1502,411,4.9,2.5],[1529,468,.3,.07]]);
  ridge(whinstone,[[1164,548,1.3,.35],[1198,578,2.9,2.1],[1279,627,2.7,2.8],[1353,637,2.6,2.5],[1395,668,.21,.07]]);
  ridge(whinstone,[[1347,524,1.8,.35],[1405,510,3.5,3.3],[1472,533,3.7,3],[1513,571,2.6,1.9],[1496,631,.13,.07]]);
  ridge(whinstone,[[1438,524,2.1,.35],[1454,570,3.8,2.4],[1449,601,2.6,1.7],[1424,654,.1,.05]]);
}
