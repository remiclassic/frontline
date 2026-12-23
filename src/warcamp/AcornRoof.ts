import {ExtrudeGeometry,Shape} from 'three/webgpu';
import {shingle,ferrule} from './IronwildArtisan';
import {UNIT} from '../world/Geo';
import {hash2} from '../core/math';
import {architectureKit,ironwildPalette} from './IronwildKit';
import {hewn} from './Heroic';
import {reliefs} from './IronwildReliefs';
import {finish} from './IronwildArchitecture';

const {heart,iron,brass,gold}=ironwildPalette;
const garnet=[0x62152d,0x751b36,0x44122c,0x711331,0x841f32];

const height=(x:number)=>7.953-1.012*x+.059*x*x+.228*Math.max(0,x-4.86)**2;
export const flareStart=-2.82;
export function roofScale(z:number){
  return .907+.29*Math.min(1,Math.max(0,1-z/flareStart));
}

// Fit both end panels under the curved deck. A straight triangular gable
// breaks through the narrow rear slope and falls short of the flared front.
export function acornGable(front:boolean){
  const scale=roofScale(front?(-.513-.691)/(1-.691/flareStart):-9.29);
  const shape=new Shape();
  const bottom=4.02,half=5.11;
  shape.moveTo(-.5,-.5);
  shape.lineTo(.5,-.5);
  const courses=Math.ceil(half/scale/.74);
  for(let i=courses;i>=-courses;i--){
    const x=Math.min(Math.abs(i)*.74,half/scale);
    shape.lineTo(Math.sign(i)*x*scale/(2*half),(height(x)-bottom)/4-.5);
  }
  shape.closePath();
  return new ExtrudeGeometry(shape,{depth:1,bevelEnabled:false}).translate(0,0,-.5);
}

// Each course has its own pitch. The last courses kick out under the gable.
export function acornRoof({b,disc,rod}:ReturnType<typeof architectureKit>,lip?:(x:number,y:number,z:number,l:number,r:number)=>void){

  const front=.084,back=-10.073;
  for(const s of [-1,1]){
    for(let i=0;i<8;i++){
      const u=i*.74,x=u+.37,y=(height(u)+height(u+.74))/2;
      const r=s*Math.atan2(height(u+.74)-height(u),.74),l=.74/Math.cos(r);
      // Split at the flare so the long deck follows the same width as the
      // shorter shingles. Overlap the ends to keep both LODs watertight.
      for(const [lo,hi] of [[-10.111,flareStart+.018],[flareStart-.018,.125]]){
        b(s*x,y,(lo+hi)/2,l+.052,.355,hi-lo,0x361126,r,UNIT.box,0,finish.roof,0);
      // Coarse courses remain when the individual pieces drop out.
        b(s*x,y+.152,(lo+hi)/2,l+.073,.142,hi-lo,garnet[i%5],r+s*.079,UNIT.box,0,finish.roof,0);
      }
      for(let j=0;j<11+i%2;j++){
        const k=hash2(i+9,s*j,56),a=Math.max(0,j-i%2*.5),z=Math.min(11,j+1-i%2*.5);
        b(x*s,y+.322+.039*k,front-(a+z)*.462,l+.239,.274+.047*k,(z-a)*.924-.041,
          garnet[Math.floor(k*4.99)],r+s*(.084+k*.039),shingle(i===7?2:j===0?4:(i+j)%2,s),.03*(k-.5),finish.roof,1);
      }
      for(const z of [front,back]){
        b(x*s,y-.122,z,l+.054,.624,.598,0x452626,r,hewn(0,i,false,z===back),0,finish.timber,0);
        b(x*s,y-.264,z+.271,l+.05,.236,.245,heart,r,UNIT.box,0,finish.timber,0);
        b(x*s,y+.296,z+.103,l+.193,.365,.871,garnet[(i+2)%5],r+.071*s,shingle(i===7?2:5,s),0,finish.roof,0);
        if(lip)lip(x*s,y+.401,z+.55,l-.049,r+.071*s);
        else b(x*s,y+.401,z+.55,l-.049,.052,.064,0xd95c56,r+.071*s,UNIT.box,0,finish.roof,1);
      }
      if(i===3||i===7){
        b(s*x,y-.023,.441,.714,.907,.858,brass,r,ferrule(),0,finish.brass,0);
        disc(x*s,y,.931,.218,.128,iron);
      }
    }
    b(5.41*s,3.756,-5,.355,.392,10.182,heart);
    for(let j=0;j<10;j++)b(5.232*s,3.846,-.375-j*1.019,1.053,.253,.224,heart,-.32*s);
    rod(0,7.521,2.421*s,5.456,-.694,.256,heart);
    rod(2.39*s,5.268,5.298*s,3.866,-.694,.274,heart);
  }
  for(let i=0;i<12;i++){
    const z=.07-i*.874;
    b(0,8.169,z,.769,.527,1.064,i%3?0x751f37:brass,0,shingle(3),.112,i%3?finish.roof:finish.brass,0);
  }
  b(0,8.118,.433,.858,.876,.839,gold,0,reliefs.crown,0,finish.brass,0);
  b(0,7.82,.554,.661,.724,.512,brass,0,reliefs.socket);
}

// Cross roof built in its own frame, running perpendicular to the main ridge.
export function crossRoof({b}:ReturnType<typeof architectureKit>){
  for(const s of [-1,1]){
    b(1.396*s,-.664,0,3.182,.369,9.287,0x482331,-.44*s,UNIT.box,0,finish.roof,0);
    for(let j=0;j<4;j++)for(let i=0;i<10;i++){
      b((j+.51)*.706*s,.147-.33*j,4.221-i*.938,1.008,.286,.902,garnet[(i+j)%5],
        -.342*s,shingle(j===3?2:i===0?4:(i+j)%2,s),0,finish.roof,1);
    }
    b(2.809*s,-1.436,0,.403,.389,9.608,heart);
    for(const t of [-1,1]){
      b(1.394*s,-.65,t*4.711,3.279,.412,.345,0x761f32,-.44*s,hewn(0,3),0,finish.roof,0);
      b(2.735*s,-1.281,t*4.712,.417,.501,.459,brass,-.44*s,reliefs.socket);
    }
  }
  b(0,.193,0,.549,.432,9.756,brass);
  for(const s of [-1,1]){
    b(0,.273,4.593*s,.617,.566,.377,brass,0,ferrule(),0,finish.brass,0);
    b(0,.597,4.593*s,.41,.243,.361,gold,0,reliefs.socket,0,finish.brass,0);
  }
}
