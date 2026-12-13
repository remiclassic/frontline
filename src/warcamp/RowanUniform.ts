import { GeoAcc } from '../world/Geo';
import { finish } from '../render/creatures/Finish';
import { KIT } from '../render/creatures/Fox';
import { boot, breeches, gauntlet, greave } from '../render/creatures/Limbs';
import { fine, LOD, loft, quad, ring, tri, type Paint, type V3 } from '../render/creatures/Sculpt';

const ink=0x24243b, blue=0x464863, steel=0x606282, edge=0x8386a3;
const brass=0x986126, gold=0xefa845, light=0xffda83;
const leather=0x512e22, glove=0x36211c;
const gilt:Paint=(_,n)=>n.y>.35?light:n.y<-.24?brass:gold;
const enamel:Paint=(_,n)=>n.y>.65?edge:n.y>.25?steel:n.y<-.22?ink:blue;

// The pendant and belt keeper have a bevel, a recessed rim and a raised cut stone.
function diamond(a:GeoAcc,y:number,z:number,r:number) {
  const frame=(size:number,d:number)=>ring('z',[0,y,z-r*d],r*size,r*size*1.12,4);
  const border=frame(1,.22);
  loft(a,[frame(.9,-.85),frame(.94,0),border],brass);
  const gem=frame(.68,.29);
  loft(a,[border,frame(.77,.34),gem],gilt);
  const facets=[0xffcb66,0xb87120,0x915326,0xffe18e];
  for(let i=0;i<4;i++)tri(a,gem[i],gem[(i+1)%4],[0,y+.07*r,z-.61*r],facets[i]);
}

function cuirass(a:GeoAcc) {
  const section=(y:number,w:number,d:number)=>ring('y',[0,y,-.009],w,d,16);
  loft(a,[section(-.034,.216,.15),section(.094,.192,.14),section(.2,.212,.162),
    section(.355,.251,.183),section(.468,.258,.164),section(.534,.23,.145),
    section(.626,.128,.104)],enamel,{capStart:true,capEnd:true});

  // A turned standing collar. The V opens around the tuft of mane above the clasp.
  const collar=(y:number,depth:number,w:number,r:number)=>ring('y',[0,y,-.009],w,r,20,{
    lift:(_,t)=>-depth*Math.pow(Math.max(0,Math.cos(t)),5),
  });
  const brim=collar(.585,.165,.231,.201);
  loft(a,[collar(.47,.104,.253,.189),brim],(_,n)=>n.y>.1?steel:blue);
  loft(a,[brim,collar(.606,.166,.234,.204),collar(.60,.166,.209,.18)],gilt);
  const lower=collar(.462,.113,.26,.195);
  loft(a,[lower,collar(.504,.108,.26,.201)],gilt);

  // Gathered velvet. The folds hook over the belt and narrow under the pin.
  const sash:V3[][]=[
    [[.227,.092,-.035],[.223,.052,-.078],[.192,.015,-.128]],
    [[.194,.181,-.107],[.159,.128,-.146],[.108,.065,-.171]],
    [[.126,.256,-.168],[.086,.205,-.198],[.034,.146,-.186]],
    [[.059,.316,-.204],[.035,.287,-.223],[-.009,.251,-.203]],
    [[.013,.357,-.224],[0,.35,-.229],[-.033,.338,-.22]],
  ];
  for(let i=1;i<sash.length;i++){
    const [l,m,r]=sash[i-1], [L,M,R]=sash[i];
    quad(a,l,m,M,L,0xc12636);
    quad(a,m,r,R,M,0x89122c);
    const lining=([x,y,z]:V3):V3=>[.8*x,y,.8*z];
    quad(a,lining(l),l,L,lining(L),0x86172c);
    quad(a,r,lining(r),lining(R),R,0x57102a);
    if(fine()){
      const trim=([x,y,z]:V3):V3=>[x,y-.016,z+.002];
      quad(a,r,trim(r),trim(R),R,gold);
    }
  }
  diamond(a,.351,-.23,.068);
  const top=section(.094,.216,.163),bottom=section(.015,.227,.169);
  loft(a,[bottom,top],leather);
  loft(a,[top,section(.104,.205,.16)],gold);
  loft(a,[section(.004,.222,.162),bottom],brass);
  diamond(a,.052,-.18,.036);
}

// Both arms reuse the same socket geometry. The overlapping shells wrap
// the joint so the gilded edges remain visible through a wave or a point.
function pauldron(a:GeoAcc) {
  const band=(y:number,w:number,d:number,lift=0)=>ring('y',[0,y,0],w,d,12,{
    lift:(_,t)=>lift*Math.cos(2*t),
  });
  loft(a,[band(-.333,.068,.072),band(-.253,.084,.086),band(-.166,.112,.111),
    band(.027,.106,.11)],ink,{capStart:[0,-.36,0],capEnd:true});
  for(const [y,w,d] of [[-.196,.139,.145],[-.112,.164,.168]]){
    const lip=band(y,w,d,.018);
    const underside=band(y-.009,w-.013,d-.013,.018);
    loft(a,[underside,band(y+.024,.085,.085)],ink);
    loft(a,[underside,lip],brass);
    const start=band(y+.021,w,d,.018);
    loft(a,[lip,start],gilt);
    loft(a,[start,band(y+.091,w*.93,d*.92,.01),band(y+.153,w*.64,d*.65)],enamel,{capEnd:true});
  }
  const crown=band(.06,.136,.145);
  loft(a,[band(-.039,.153,.156),band(.019,.153,.158),crown],enamel,{capStart:true});
  loft(a,[crown,band(.063,.147,.154),band(.106,.129,.138),band(.118,.107,.116)],gilt);
  loft(a,[band(.118,.107,.116),band(.131,.062,.069)],blue,{capEnd:[0,.144,0]});
  if(fine())loft(a,[band(-.268,.087,.089),band(-.255,.089,.091)],brass);
}

const tailoring={...KIT,leatherL:0x8a5032,ochreD:blue};
function piece(name:string,make:(a:GeoAcc)=>void){
  const a=new GeoAcc();
  make(a);
  const surface=finish(a,'rowan:'+name);
  // The character shader uses a negative roughness for hammered metal.
  for(let i=0;i<a.vertexCount;i++){
    if(a.col[3*i+2]>a.col[3*i]+.01)surface.setX(i,-.49);
  }
  const geometry=a.build().setAttribute('finish',surface);
  geometry.name='Rowan · '+name;
  return geometry;
}

function uniform(){
  return {
    torso:piece('cuirass',cuirass),
    upperArm:piece('pauldron',pauldron),
    foreArm:piece('gauntlet',a=>{
      gauntlet(a,'stag',tailoring,[glove,blue]);
      for(const [y,w] of [[-.054,.09],[-.24,.073]])
        loft(a,[ring('y',[0,y,0],w,w,8),ring('y',[0,y+.015,0],w+.003,w+.003,8)],gilt);
    }),
    thigh:piece('tassets',a=>breeches(a,'stag',tailoring,[0x322534,blue])),
    shin:piece('greave',a=>greave(a,'stag',tailoring,[leather,brass])),
    boot:piece('boot',a=>boot(a,'stag',[leather])),
  };
}

export function rowanUniform(lod:0|1){
  const previous=LOD.level;
  LOD.level=lod;
  try{return uniform();}
  finally{LOD.level=previous;}
}
