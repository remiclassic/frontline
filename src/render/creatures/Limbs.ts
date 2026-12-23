import type { GeoAcc } from '../../world/Geo';
import { FIGURE } from './Figure';
import type { CharacterId, KIT } from './Fox';
import { fine, loft, ring, tri, quad, shade, type V3 } from './Sculpt';
import { stitchStyle } from '../../core/Stitches';
import { seal, vane } from './stitches/Inlay';

/**
 * Pattern pieces. The first three values of each section are widths at
 * anatomical landmarks, not scales applied to a finished limb. They let us
 * change a wrist without changing the glove, or a heel without widening a calf.
 */
interface Cut {
  sleeve: [number,number,number];  // socket, bicep, elbow
  glove: [number,number,number];   // bracer flare, wrist, knuckles
  thigh: [number,number,number];   // seat, quadriceps, knee
  boot: [number,number,number,number]; // calf, heel, toe width, length in front of ankle
  hem: number;
  breeches: number; palm: number; leather: number;
}
export const CUT: Record<CharacterId,Cut> = {
  fox:      {sleeve:[.088,.085,.061], glove:[.073,.048,.058], thigh:[.1,.105,.071], boot:[.076,.065,.077,.182], hem:.172, breeches:0x4c342c,palm:0x41251d,leather:0x482922},
  badger:   {sleeve:[.121,.135,.095], glove:[.116,.08,.087],  thigh:[.135,.149,.11], boot:[.118,.102,.121,.204],hem:.133, breeches:0x3c303a,palm:0x382731,leather:0x3f2a2b},
  rabbit:   {sleeve:[.067,.079,.051], glove:[.059,.039,.047], thigh:[.084,.082,.057],boot:[.059,.051,.066,.187], hem:.239,breeches:0x663638,palm:0x975035,leather:0x6a3931},
  otter:    {sleeve:[.083,.09,.065],  glove:[.078,.056,.06], thigh:[.095,.109,.078],boot:[.078,.066,.085,.179], hem:.138,breeches:0x324468,palm:0x673e27,leather:0x5c3624},
  stag:     {sleeve:[.098,.108,.074], glove:[.086,.058,.071], thigh:[.118,.131,.085],boot:[.091,.077,.093,.199],hem:.176, breeches:0x523926,palm:0x43312a,leather:0x513427},
  owl:      {sleeve:[.086,.081,.06],  glove:[.067,.043,.051], thigh:[.106,.109,.066],boot:[.063,.047,.065,.149],hem:.162, breeches:0xa57c5e,palm:0x52352b,leather:0x593627},
  squirrel: {sleeve:[.062,.067,.05],  glove:[.059,.038,.05],  thigh:[.078,.081,.049],boot:[.056,.048,.065,.148],hem:.119,breeches:0x623625,palm:0x834324,leather:0x693822},
  beaver:   {sleeve:[.119,.127,.094], glove:[.112,.078,.092], thigh:[.14,.152,.108],boot:[.114,.101,.128,.213],hem:.143,breeches:0x593422,palm:0x995227,leather:0x583123},
};

const gold=0xf4b44c, burnished=0xb07536, sole=0x241b21, linen=0xffe8c2, iron=0x49414a;
type Kit = typeof KIT;

/** Restrained raised edge, trough and tongue in the front of a strap. */
function clasp(a:GeoAcc,y:number,z:number,w:number) {
  const face = (r:number,h:number,d:number,c:number,x=0) =>
    quad(a,[x-r,y-h,z-d],[x-r,y+h,z-d],[x+r,y+h,z-d],[x+r,y-h,z-d],c);
  face(w,.71*w,.001,gold); face(.72*w,.46*w,.003,sole); face(.42*w,.09*w,.004,burnished,-.42*w);
}

export function sleeve(a: GeoAcc,id: CharacterId,k:Kit,dye?:number[]) {
  const [cap,bicep,cuff]=CUT[id].sleeve, len=FIGURE[id].arm;
  const rolled=id==='otter'||id==='beaver', puffy=rolled||id==='rabbit'||id==='badger';
  const color = dye?.[0]??(id==='owl'?0xb4855e:id==='squirrel'?0x995632:id==='fox'?0x673727:k.crimson);
  const edge = dye?.[2]??(id==='rabbit'?0x963537:id==='badger'?0x432341:rolled?0xb87139:k.leather);
  const at=(d:number,r:number,tilt=0)=>ring('y',[0,-d*len,.006*d],r,r*.97,8,{
    lift:(_,t)=>tilt*Math.cos(t+.5)
  });
  const folds=[at(-.055,cap),at(puffy?.42:.28,bicep,.014)];
  if(fine()) folds.push(at(.61,bicep*.88,-.023));
  folds.push(at(.755,cuff*1.14,.014));
  loft(a,folds,(_,n)=>n.y<-.44?shade(color,.69):n.z>.38?shade(color,.84):color,{capStart:[0,cap*.73,0]});
  const band=[at(.75,cuff*1.2,.014),at(.89,cuff*1.16,.014)];
  if (fine()) band.splice(1,0,at(.79,cuff*(rolled?1.36:1.26),.014));
  loft(a,band,(_,n)=>n.y>.28?shade(edge,1.25):edge);
  loft(a,[at(.84,cuff*1.09),at(1.04,cuff*.97)],shade(color,.72),{capEnd:[0,-len-cuff*.56,.01]});
  // A spread of primary feathers grows out of Wisp's upper arms.
  if (id==='owl') for(let i=-1;i<=1;i++) {
    const x=i*.047, tip:V3=[x*1.38,-.38+Math.abs(i)*.068,.152];
    const r:V3=[x,-.099,.089], mid:V3=[x,-.208,.122];
    for(const s of [-1,1]) {
      const edge:V3=[x+s*.04,-.184,.084];
      const b=s>0?edge:mid, c=s>0?mid:edge;
      tri(a,r,c,b,0xb88754); tri(a,tip,b,c,linen);
      tri(a,r,b,c,0x70472e); tri(a,tip,c,b,0xba804e);
    }
  }
}

/** A bracer tapering into a turned cuff and a curved fist, with the knuckle
 * line set on the hand target of the two-bone solver. */
export function gauntlet(a:GeoAcc,id:CharacterId,k:Kit,dye?:number[],style?:string) {
  const stitch=stitchStyle(style);
  const p=dye?{...CUT[id],palm:dye[0],leather:dye[1]}:CUT[id], [flare,wrist,width]=p.glove, len=FIGURE[id].fore;
  const heavy=id==='beaver'||id==='badger', wrap=id==='rabbit', light=id==='squirrel';
  const bracer=dye?.[1]??(wrap?0xf2d6ac:id==='badger'?0x8b5632:id==='beaver'?iron:id==='owl'?0x7b5635:p.leather);
  const band=stitch?stitch.colors[2]:style==='graveking'?0x9e2035:style==='dawnwoken'?0x72918f:wrap?0xaa4234:light?k.crimson:id==='beaver'?0xcf873a:id==='owl'?0xd1a361:0x94552a;
  const at=(d:number,w:number,tilt=0)=>ring('y',[0,-len*d,0],w,w*.945,8,{lift:(_,t)=>tilt*Math.cos(t)});
  const form=[at(-.012,flare*.77),at(.192,flare,-.014),at(.773,wrist)];
  if(fine()) form.splice(2,0,at(.384,flare*(heavy?.96:.86),.008));
  loft(a,form,(_,n)=>n.y>.4?shade(bracer,1.12):n.z>.4?shade(bracer,.75):bracer,{capStart:[0,flare*.45,0]});
  loft(a,[at(.62,wrist*1.25,.009),at(.79,wrist*1.18,.009)],band);
  if(stitch){
    const [cloth,night,trim,gem]=stitch.colors;
    const n=stitch.id,cut=stitch.style[2];
    const scallop=n==='01'||n==='10'||n==='27';
    const lip=(d:number,w:number)=>ring('y',[0,-len*d,0],w,w*.97,12,
      {lift:(j,t)=>scallop?(j%2?-.007:.019):n==='04'?.046*Math.abs(Math.sin(t)):.009*Math.cos(t)});
    loft(a,[lip(.154,flare*1.09),lip(.215,flare*1.111)],trim);
    loft(a,[lip(.215,flare*1.111),lip(.596,wrist*1.36)],cut==='harness'?night:cloth);
    const count=n==='34'?7:cut==='braid'?3:cut==='plate'||cut==='scale'||n==='31'?2:1;
    for(let j=0;j<count;j++){
      const t=j/count,h=.268+.33*t,w=(1-t)*flare*1.13+t*wrist*1.42;
      loft(a,[lip(h,w),lip(h+.134/count,w*.976)],n==='07'?gem:trim);
    }
    if(scallop)for(const side of [-1,1]){
      vane(a,[side*flare*.41,-len*.583,-wrist],[side*flare*.89,-len*.19,-flare*.725],
        [.013,0,.007],[0,0,-.016],trim,true);
    }
    if(fine()&&n!=='34')seal(a,stitch,0,-len*.426,-flare*1.03,Math.min(.038,flare*.486));
  }else if(dye&&style==='graveking'){
    // Turned gilt cuff over a serrated, glowing underlayer.
    const point=(d:number,r:number)=>ring('y',[0,-len*d,0],r,r*.945,8,
      {lift:(i)=>len*(i%2?.052:-.063)});
    loft(a,[at(.128,flare*.989),at(.178,flare*1.14),point(.341,flare*1.09)],
      (_,n)=>n.y>.2?0xffe8a3:n.z<-.4?dye[3]:0x925028);
    const upper=point(.341,flare*1.09), lower=point(.397,flare*1.039);
    for(let i=0;i<upper.length;i++){
      const j=(i+1)%upper.length;
      tri(a,upper[i],upper[j],lower[i],dye[2],2.65);
      tri(a,lower[i],upper[j],lower[j],dye[2],2.04);
    }
    loft(a,[lower,at(.577,wrist*1.39)],dye[0]);
    loft(a,[at(.726,wrist*1.276,.009),at(.775,wrist*1.238,.009)],dye[3]);
  }else if(dye&&style==='dawnwoken'){
    for(const d of [.22,.5]){
      const radius=flare*(1-d)+wrist*d+.007;
      loft(a,[at(d,radius,.012),at(d+.053,radius-.001,.012)],dye[2]);
    }
  }else if(dye&&style==='made-forgecuffs'){
    for(const d of [.22,.44]){
      const w=flare*(1.2-d*.46);
      loft(a,[at(d,w),at(d+.072,w*.987)],dye[2]);
    }
  }else if(dye&&style==='made-reedwraps'){
    for(const side of [-1,1]){
      loft(a,[at(.35,flare,.042*side),at(.446,flare,.042*side)],dye[2]);
    }
  }else if(dye&&style==='made-basaltbracers'){
    loft(a,[at(.187,flare*1.12),at(.516,flare*.978)],dye[0]);
    for(let j=-1;j<=1;j++){
      const t=j*.81,x=Math.sin(t)*flare,z=-Math.cos(t)*flare;
      loft(a,[ring('y',[x,-len*.423,z],.018,.021,6),ring('y',[x,-len*.31,z],.023,.026,6)],
        dye[2],{capStart:[x,-len*.489,z],capEnd:[x,-len*.237,z]});
    }
  }
  let claspStart=-1;
  if (fine()&&!stitch) {
    loft(a,[at(.12,flare*.993,-.011),at(.18,flare*1.025,-.012)],heavy?burnished:band);
    if((heavy||wrap)&&style!=='graveking') loft(a,[at(.37,flare*(heavy?1:.91),.007),at(.44,flare*(heavy?.945:.87),.006)],wrap?linen:p.leather);
    claspStart=a.vertexCount;
    clasp(a,-len*.695,-wrist*1.154,wrist*.427);
  }
  // Hero gloves stop under a rounded swivel. The separate weighted hand
  // rotates about its own contact there. Keep a rigid fist for crowds.
  if(fine()){
    loft(a,[at(.758,wrist*.99),at(.888,wrist*.96),at(.975,wrist*.68)],
      p.palm,{capEnd:[0,-len*1.015,0]});
    return claspStart;
  }
  const fist=(u:number,w:number,z:number)=>ring('y',[0,-len+u*width,z*width],w*width,w*width*.817,8);
  const fistColor=(n:number)=>n>.5?shade(p.palm,1.095):p.palm;
  loft(a,[fist(1.43,.8,0),fist(.41,1.095,.012),fist(-.87,.94,-.143)],
    (_,n)=>fistColor(n.y),{capEnd:[0,-len-.97*width,-.52*width]});
}

export function breeches(a:GeoAcc,id:CharacterId,k:Kit,dye?:number[],style?:string) {
  const stitch=stitchStyle(style);
  const p=dye?{...CUT[id],breeches:dye[0]}:CUT[id], [hip,quad,knee]=p.thigh, len=FIGURE[id].thigh;
  const fold=(t:number,w:number,rise=0)=>ring('y',[0,-t*len,.016*Math.sin(Math.PI*t)],w,w*1.09,8,{
    lift:(_,q)=>rise*Math.sin(2*q+.62),
  });
  const leg=[fold(-.04,hip),fold(.45,quad),fold(1.015,knee)];
  if(fine()) leg.splice(2,0,fold(.76,quad*.84,.028));
  loft(a,leg,(_,n)=>n.y<-.28?shade(p.breeches,.69):n.z>.6?shade(p.breeches,.78):p.breeches,
    {capEnd:[0,-len-.034,0]});
  const down=id==='owl', plated=id==='stag'||id==='squirrel';
  if(style==='made-greaves')for(const t of [.61,.79]){
    loft(a,[fold(t,quad*1.034),fold(t+.084,quad*1.069),fold(t+.146,quad*1.044)],
      (_,n)=>n.z<-.27?0x938b82:iron);
  }
  const color=dye?.[1]??(down?0xdabc95:plated?k.leatherL:k.crimson);
  const h=p.hem, r=Math.max(hip,quad);
  const top=ring('y',[0,.027,0],hip*.96,hip*1.06,8);
  const panel=(w:number,y:number)=>ring('y',[0,-h+y,-.006],r*w,r*(w+.195),8,{
    lift:(i,t)=>-.017*Math.sin(t)**2-(i%2?(down?.065:.016):0),
    shape:(i)=>i%2?.946:1,
  });
  const shadow=shade(color,.76);
  const edge=panel(1.22,fine()?.014:0);
  if(dye&&style==='made-checktrews'){
    const rows=fine()?6:4;
    for(let j=0;j<rows;j++){
      const line=(t:number)=>top.map(([x,y,z],i):V3=>[x+(edge[i][0]-x)*t,y+(edge[i][1]-y)*t,z+(edge[i][2]-z)*t]);
      loft(a,[line(j/rows),line((j+1)/rows)],c=>{
        const check=j%2+Number(Math.abs(c.x)<.69*r);
        return check===2?dye[2]:check?color:dye[0];
      });
    }
  }else{
    loft(a,[top,edge],(c,n)=>n.z>.35?shadow:Math.abs(n.x)>.7?shade(color,1.06):color);
  }
  if(dye&&style==='made-tassets'){
    for(const j of [0,1,2]){
      const y=-h+.043-j*.047,z=-r*(1.36-j*.075);
      const sheet=(w:number,v:number,d:number)=>ring('y',[0,v,d],r*w,.024,8);
      loft(a,[sheet(.87,y,z),sheet(.81,y-.056,z-.008)],color,{capStart:true,capEnd:true});
      loft(a,[sheet(.84,y-.046,z-.01),sheet(.82,y-.057,z-.01)],dye[2]);
    }
  }
  if(fine()) {
    const bottom=panel(1.238,0);
    loft(a,[edge,bottom],stitch?stitch.colors[2]:style==='graveking'?0xe4ad57:down?linen:id==='otter'?k.crimsonD:id==='rabbit'?0xd49e67:burnished);
    loft(a,[bottom, panel(1.15,.006)],shadow);
    if(stitch){
      const [cloth,night,trim,gem]=stitch.colors;
      const count=stitch.style[2]==='scale'?3:stitch.style[2]==='braid'?2:1;
      for(let i=0;i<count;i++){
        const x=(i-(count-1)/2)*r*.424;
        const z=-r*(1.41-Math.abs(x/r)*.33);
        vane(a,[x,-h+.087,z+.012],[x,-h-.036,z-.009],[r*.29,0,0],[0,0,-.014],trim,true);
        vane(a,[x,-h+.077,z+.005],[x,-h-.021,z-.018],[r*.205,0,0],[0,0,-.013],i%2?night:cloth,true);
        if(stitch.tier>=4)clasp(a,-h+.007,z-.026,r*.131);
      }
      if(stitch.id==='06'||stitch.id==='29')loft(a,[fold(.54,quad*1.039),fold(.589,quad*1.053)],gem);
    }
  }
}

export function greave(a:GeoAcc,id:CharacterId,k:Kit,dye?:number[],style?:string) {
  const stitch=stitchStyle(style);
  const p=dye?{...CUT[id],leather:dye[0]}:CUT[id], len=FIGURE[id].shin, [calf,heel]=p.boot;
  const heavy=id==='badger'||id==='beaver', talon=id==='owl', wrap=id==='rabbit';
  const high=id==='fox'||id==='stag', gaiter=id==='otter'||id==='squirrel';
  const shaft=(t:number,r:number,slant=0)=>ring('y',[0,-t*len,.012],r,r*1.032,8,{lift:(_,q)=>slant*Math.cos(q)});
  const rim=high?.121:heavy?.287:gaiter?.39:.32, knee=p.thigh[2];
  const calfTop=shaft(rim,calf,.018);
  loft(a,[shaft(-.046,knee),calfTop],talon?0x855337:p.breeches,{capStart:[0,.036,0]});
  // Keep the wide greaves inside the boot as the shin tips forward on
  // downhill landings. The outsole itself stays flat on the slope.
  const upper=[calfTop,shaft(.699,heel*.853),heavy?shaft(.91,heel*.78):shaft(.932,heel*.84)];
  if(fine())upper.splice(1,0,shaft((rim+.65)*.5,calf*.99,.016));
  loft(a,upper,(_,n)=>n.z>.48?shade(p.leather,.7):p.leather);
  const cuff=dye?.[1]??(wrap?linen:gaiter?k.leatherL:heavy?0x733e27:0x965226);
  loft(a,[shaft(rim-.031,calf*1.134,.018),shaft(rim+.089,calf*1.057,.018)],cuff);
  if(stitch){
    loft(a,[shaft(rim-.055,calf*1.145,.018),shaft(rim-.002,calf*1.146,.018)],stitch.colors[2]);
    if(fine())loft(a,[shaft(rim+.071,calf*1.081,.018),shaft(rim+.109,calf*1.072,.018)],stitch.colors[2]);
  }else if(style==='made-fleeceboots'){
    const fur=(h:number,r:number)=>ring('y',[0,-rim*len+h,.012],r*calf,r*calf,12,
      {lift:(i,t)=>.014*Math.cos(t)+.011*(i%2)});
    loft(a,[fur(.035,.88),fur(.01,1.31),fur(-.054,1.25),fur(-.07,.98)],
      (_,n)=>n.y<-.2?shade(cuff,.71):cuff);
  }
  if(fine()){
    const y=heavy?.636:.704,band=heavy?heel*.92:heel;
    loft(a,[shaft(y-.046,band*.985,.009),shaft(y+.051,band*1.008,.009)],heavy?iron:k.leatherL);
    clasp(a,-len*y+.008,.012-band*1.042,band*.462);
    if (wrap||gaiter) for(const off of [-1,1]){
      loft(a,[shaft(.455,calf*1.065,.04*off),shaft(.506,calf*1.051,.04*off)],wrap?0xefceb0:0x81502c);
    }
    if (id==='fox'||id==='badger') {
      // Sewn spine at the front of the riding boot. The heavier gaiter
      // instead uses two short keepers below the knee.
      if(id==='fox'){
        for(const s of [-1,1]){
          const x=s*.024;
          quad(a,[x-.003,-.111,-.064],[x+.003,-.111,-.064],
            [x+.002,-.262,-.05],[x-.002,-.262,-.05],k.leatherL);
        }
      } else {
        loft(a,[shaft(.51,.113),shaft(.56,.109)],iron);
        clasp(a,-len*.53,-.106,.028);
      }
    }
  }
  // Convex repoussé knee shells with a smaller return sitting over a leather backing.
  if(stitch||high||id==='badger'||style==='graveking'){
    const profile = id==='fox'?[[-1,.37],[0,.96],[1,.37],[.81,-.48],[0,-.94],[-.81,-.48]]:
      id==='stag'?[[-.94,.68],[.94,.68],[.84,-.47],[0,-1.04],[-.84,-.47]]:
      [[-.94,.7],[.56,.885],[1,.365],[.89,-.69],[-.62,-.89],[-1,-.32]];
    const shield=(s:number,z:number):V3[]=>profile.map(([x,y])=>[x*s*knee,y*s*knee,knee*(z+.315*Math.abs(x))]);
    const guard=stitch?stitch.colors[0]:style==='graveking'?0x383249:id==='fox'?burnished:id==='stag'?k.ochreD:iron;
    loft(a,[shield(1.13,-.94),shield(.905,-1.185)],(c,n)=>c.z<-knee*1.012?guard:n.y>.1?burnished:0x60361e,
      {capEnd:[0,.01,-1.427*knee]});
    if (fine()) {
      const emboss=shield(.79,-1.24);
      for(let i=0;i<emboss.length;i++){
        const u=emboss[i],v=emboss[(i+1)%emboss.length];
        tri(a,[0,.01,-1.496*knee],u,v,(_c,n)=>n.y>.3?shade(guard,1.16):guard);
      }
      const y=.008,z=-knee*1.5;
      tri(a,[-.014,y,z],[0,y+.019,z],[.014,y,z],stitch?stitch.colors[2]:gold,style==='graveking'?2:1);
      tri(a,[-.014,y,z],[.014,y,z],[0,y-.019,z],stitch?stitch.colors[3]:style==='graveking'?0xff561b:burnished);
    }
  }
}

/** The ankle rotates independently of the greave. Its origin projects to
 * the heel, with the entire weight-bearing surface on the local Y=0 plane. */
export function boot(a:GeoAcc,id:CharacterId,dye?:number[],style?:string) {
  const stitch=stitchStyle(style);
  const p=dye?{...CUT[id],leather:dye[0]}:CUT[id], [,,toe,reach]=p.boot, heel=p.boot[1];
  const heavy=id==='badger'||id==='beaver', talon=id==='owl';
  const footprint=(y:number,r:number,front:number,arch:number)=> {
    const points=fine()?[[-.58,-1],[.58,-1],[1,-.736],[.91,-.27],[.82,.77],[.58,1.04],[-.58,1.04],[-.82,.77],[-.91,-.27],[-1,-.736]]:
      [[-.76,-1],[.76,-1],[1,-.22],[.72,.96],[-.72,.96],[-1,-.22]];
    return points.map(([x,z]):V3=>{
      const d=z*(z>0?heel:front);
      return [x*r*(z>0?heel:toe), y+arch*(1-Math.max(-z,0)),d];
    });
  };
  const base=footprint(0,1,reach,0),welt=footprint(heavy?.035:.023,1.01,reach,0);
  loft(a,[base,welt],sole,{capStart:true});
  if(stitch){
    const h=heavy?.035:.023;
    loft(a,[footprint(h,1.025,reach*1.012,0),footprint(h+.012,1,reach,.002)],stitch.colors[2]);
  }
  if(style==='made-crampons'){
    loft(a,[footprint(.019,1.075,reach*1.06,0),footprint(.04,1.054,reach*1.04,0)],iron);
    for(const s of [-1,1]){
      const root=s*toe*.43;
      loft(a,[ring('z',[root,.028,-reach],.023,.021,5),
        ring('z',[root,.023,-reach-.021],.018,.015,5)],0xcaedff,
        {capEnd:[root,.002,-reach-.057]});
    }
  }
  const vamp=[welt,footprint(.068,.954,reach*.944,.027),footprint(.098,.76,heel,.04)];
  if(!fine())vamp.splice(1,1);
  loft(a,vamp,(c,n)=>c.z<-reach*.62?(id==='beaver'?iron:shade(p.leather,1.086)):n.y>.57?shade(p.leather,1.045):p.leather,{capEnd:true});
  if(dye&&style==='made-sabatons'){
    for(const j of [0,1,2]){
      const z=-reach*(.878-.17*j),y=.045+.018*j;
      const plate=(v:number,w:number)=>ring('y',[0,v,z],w*toe,reach*.184,8);
      loft(a,[plate(y-.02,.967),plate(y+.018,1.009),plate(y+.036,.845)],
        (_,n)=>n.y>.31?dye[2]:dye[1],{capEnd:true});
    }
  }
  if (talon) for(const i of [-1,0,1]){
    const x=i*.046;
    loft(a,[ring('z',[x,.097,-.08],.028,.032,5),ring('z',[x*1.19,.096,-.137],.022,.022,5)],
      (_,n)=>n.y>.2?0xd29340:0x824b25,{capEnd:[x*1.42,.043,-.197+Math.abs(i)*.022]});
  }
}
