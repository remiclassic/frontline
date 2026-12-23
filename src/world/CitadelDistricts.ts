import { Color } from 'three/webgpu';
import { quad, tri, type V3 } from '../render/creatures/Sculpt';
import type { DistrictSite } from './District';
import { type GeoAcc, UNIT } from './Geo';
import { brazier, gonfalon } from './WonderCraft';
import { cupola, ward, type Plot } from './WardMasonry';
import { cascade } from './Orchard';
import { palace, plane, lancet } from './Palace';
import { palaceAvenue } from './PalaceAvenue';
import { coronationArc } from './WardCraft';
import { rosette, spires } from './BorderPlants';

const sides=[-1,1], west=-Math.PI/2;
const light=new Color(3.1,1.52,.26);
const gold=0xf2bc53, dark=0x392933;

function gardens(site:DistrictSite, beds:Plot[]){
  const {p,plot}=ward(site);
  for(const [u,v] of beds){
    const lot=plot(u,v,1.28);
    if(!lot)continue;
    const [x,z]=lot,y=site.h(x,z),a=site.acc(x,z);
    for(const [h,w,d,col] of [[-.14,2.53,1.16,p.stone],[.54,2.74,.22,p.cap],[.71,2.45,.13,p.cloth]]){
      a.box(x,y+h,z,w,d,w,col);
    }
    site.solid(x,y-.41,z,2.54,1.16,2.54,0);
    site.reserve(x,z,1.38,1.38,0);
    if(p.volcanic||p.eclipse){
      brazier(a,[x,y+.81,z],.95);
      continue;
    }
    for(let j=0;j<7;j++){
      const t=j*2.4,r=.57+.07*j;
      const X=x+r*Math.sin(t),Z=z+r*Math.cos(t);
      a.prim(UNIT.ico,X,y+1.03,Z,1.04,.85,1.12,p.snow?0xd8e9ff:j%2?0x406634:0x659735,0,t);
      if(j%2)a.prim(UNIT.ico,X,y+1.42,Z,.57,.48,.55,j%3?0xe74d49:0xffbb52,0,t);
    }
    if(site.map.id!=='oakheart')site.plant(p.dune?'palm':p.lagoon?'cypress':'snowpine',x,y+.58,z,
      p.dune?.91:.8,1.06,x*2.4,1,1,1);
  }
}

/** Barracks and sentry walks sit behind each curtain. The split masonry
 * and the movable bridge in front of each objective remain independent. */
function siege(site:DistrictSite){
  const {p,gallery,walk}=ward(site);
  coronationArc(site,p);
  const [gate,second,last]=site.map.props.filter(g=>g.k==='gatehouse');
  const {x,z}=gate;
  for(const side of sides){
    const Z=(d:number)=>z+side*d;
    gallery([[x+15,Z(17)],[x+18,Z(36)],[x+34,Z(41)]],p.snow?14:11,2.81,west);
    gallery([[second.x+17,second.z+side*19],[second.x+17,second.z+side*36]],10,2.49,west,1);
    gallery([[last.x+11,last.z+side*19],[last.x+27,last.z+side*22]],13,2.34,west,1);
    if(p.snow) {
      gallery([[x-14,Z(17)],[x-28,Z(18)]],7.2,1.77,west,1);
    }else if(p.dune) {
      gallery([[x-17,Z(20)],[x-34,Z(20)],[x-47,Z(21)]],8.28,1.83,west,2);
    }else{
      // The facing drums have a ladder on the southern edge. Hang ivy
      // on the opposite quoins and keep both doors and ladders clear.
      const Z0=Z(9.2), Y=site.h(x,Z0);
      const a=site.adorn?.(x,Z0)??site.acc(x,Z0);
      cascade(a,x-4.33,Y+8.72,Z0-3.07,2.19,west,5.41,'apple');
      cascade(a,x-4.31,Y+8.63,Z0+3.49,.92,west,2.94,'lilac');
      a.box(x-4.37,Y+4.24,Z0-2.55,.97,.19,.23,dark);
      a.box(x-4.79,Y+3.91,Z0-2.55,.12,.68,.12,gold);
      a.box(x-4.79,Y+3.36,Z0-2.55,.49,.69,.49,light);
      for(const H of [3,3.73])a.box(x-4.79,Y+H,Z0-2.55,.67,.11,.67,dark);
      a.prim(UNIT.cone4,x-4.79,Y+3.88,Z0-2.55,.94,.33,.94,0x9e4b33,0,Math.PI/4);
    }
  }
  const beds:Plot[]=[];
  for(const s of sides)for(const d of site.map.id==='oakheart'?[13,31]:[14,23,32])beds.push([x-d,z+s*(8.7+.081*d)]);
  gardens(site,beds);
  walk(x-24,z,12.88,24,west,1.38);
  if(p.dune||p.snow)walk(x+18,z,19.04,22,west,1.67);
}

/** Open loggias between the copper clock and the two guild houses.
 * Their piers bear directly on the balustrade above the arch. */
function clockLoggia(site:DistrictSite) {
  const y=site.h(0,0),a=site.acc(0,-16);
  const cream=0xffe9ba, pine=0x175951, terra=0xbf5631;
  a.box(0,y+3.22,-33.91,12.76,6.37,.24,0xd18d59);
  a.box(0,y+.61,-33.71,12.81,1.14,.26,cream);
  for(const k of sides){
    const x=k*8;
    for(const dir of sides){
      const z=-16+dir*2.32;
      for(let j=-1;j<=1;j++) {
        const u=x+j*3.48;
        a.prim(UNIT.cyl,u,y+12.01,z,.59,4.02,.59,cream);
        for(const h of [10.42,13.69])a.box(u,y+h,z,.89,.44,.89,gold);
        if(j===1)continue;
        const p=plane(u+1.74,y,z,dir===1?0:Math.PI);
        const arc=(i:number,r:number,d:number)=>{
          const t=(i-4)*Math.PI/8;
          return p(r*Math.sin(t),12+r*Math.cos(t),d);
        };
        for(let i=0;i<8;i++) {
          const top=(j:number):V3=>[arc(j,1.45,.21)[0],y+14,z+dir*.21];
          quad(a,arc(i,1.45,.21),arc(i+1,1.45,.21),top(i+1),top(i),cream);
          quad(a,arc(i,1.45,.21),arc(i,1.45,-.21),arc(i+1,1.45,-.21),arc(i+1,1.45,.21),0x92604d);
          quad(a,arc(i,1.45,.24),arc(i+1,1.45,.24),arc(i+1,1.61,.24),arc(i,1.61,.24),i%2?gold:pine);
        }
      }
    }
    a.box(x,y+14.09,-16,8.81,.42,6.08,pine);
    a.box(x,y+14.37,-16,8.93,.23,6.21,gold);
    a.prim(UNIT.prism,x,y+15.18,-16,6.21,1.53,8.89,terra,0,Math.PI/2);
    site.solid(x,y+13.96,-16,8.84,1.28,6.1,0);
    // A pair of planted terraces looking through the clock arch.
    const X=k*3.03,Z=-33.76;
    for(const f of [-1,1])lancet(a,plane(X+f*1.31,y+1.33,Z,0),.97,3.46,f===k);
    a.box(X,y+6.35,Z,6.11,.35,1.09,cream);
    cascade(a,X,y+6.46,Z+.52,3.85,0,1.77,'cherry');
    for(const i of [-1,0,1]){
      const s=k*7.5+i*.88, z=-6*k+.46;
      rosette(a,s,y+1.08,z,.82,i);
      spires(a,s,y+1.31,z,.97,i===0?0xffba53:0xe94973);
    }
  }
  // The dial motif repeats in a ring of glazed compass points on the paving.
  for(let i=0;i<32;i++){
    const polar=(j:number,r:number):V3=>[Math.sin(j*Math.PI/16)*r,y+.066,Math.cos(j*Math.PI/16)*r];
    quad(a,polar(i,3),polar(i,4.47),polar(i+1,4.47),polar(i+1,3),i%2?pine:0x28827c);
    tri(a,polar(i+.5,4.36),polar(i+.91,3.11),polar(i+.09,3.11),i%4===0?gold:cream);
  }
}

/** Arch of glowing basalt ribs. Both feet sit on the third terrace
 * beyond the central stairs, leaving the north/south crossing intact. */
function emberArch(site:DistrictSite) {
  const a=site.acc(0,0),y=site.h(0,0),charcoal=0x392834, basalt=0x6c3e3a;
  const heat=new Color(3.4,.54,.077),R=5.43;
  for(const k of sides){
    const x=k*R;
    a.box(x,y+9.2,0,1.5,8.84,1.73,charcoal);
    for(const H of [5.21,7.36,12.62,13.51]){
      a.box(x,y+H,0,2.18,.54,2.11,basalt);
      a.box(x,y+H+.26,0,2.25,.13,2.19,heat);
    }
    for(const s of sides){
      a.box(x,y+10,s*.89,.39,4.92,.09,heat);
      a.box(x,y+9.92,s*.98,.93,.93,.19,gold,0,0,Math.PI*.25);
    }
    site.solid(x,y+4.8,0,1.57,8.88,1.76,0);
    const X=k*9.87;
    for(const s of sides){
      a.box(X,y+2.13,s*9.87,1.64,1.13,1.64,charcoal);
      a.box(X,y+2.7,s*9.87,1.75,.16,1.75,basalt);
      brazier(a,[X,y+2.76,s*9.87],1.03);
      site.solid(X,y+1.59,s*9.87,1.64,1.43,1.64,0);
    }
  }
  const curve=(j:number,b:number,d:number):V3=>{
    const t=(j-8)*Math.PI/16;
    return [(R+b)*Math.sin(t),y+13.72+(R+b)*Math.cos(t),d];
  };
  for(let i=0;i<16;i++){
    const tone=i%2?basalt:charcoal;
    quad(a,curve(i,-.72,.82),curve(i,-.72,-.82),curve(i+1,-.72,-.82),curve(i+1,-.72,.82),tone);
    quad(a,curve(i,.72,.82),curve(i+1,.72,.82),curve(i+1,.72,-.82),curve(i,.72,-.82),tone);
    for(const k of sides){
      const j=i+(k===1?0:1),d=k*.82;
      quad(a,curve(j,-.72,d),curve(j+k,-.72,d),curve(j+k,.72,d),curve(j,.72,d),tone);
      quad(a,curve(j,-.48,1.04*d),curve(j+k,-.48,1.04*d),curve(j+k,-.23,1.04*d),curve(j,-.23,1.04*d),0xff7428);
    }
    if(i%2===0)a.prim(UNIT.ico,...curve(i+.5,0,0),.87,1.23,2.31,heat);
  }
  a.box(0,y+19.2,0,2.77,2.77,1.86,charcoal,0,0,.785);
  a.box(0,y+19.2,0,1.88,1.88,1.97,gold,0,0,.785);
  a.box(0,y+19.2,0,1.24,1.24,2.21,heat,0,0,.785);
  site.solid(0,y+18.34,0,8.6,1.51,1.62,0);
}

function civic(site:DistrictSite){
  const {gallery}=ward(site);
  if(site.map.id==='capital'){
    palace(site);
    palaceAvenue(site);
    return;
  }
  // Sunspire's clock stays the tallest element of the square. The upper
  // aqueduct is beyond the two streets of permanent masonry houses.
  gallery([[-46,-80],[-24,-79],[-8,-78],[11,-78],[27,-79],[45,-80],[65,-80]],23,3.27,0,2);
  clockLoggia(site);
  const y=site.h(0,0), a=site.acc(0,0);
  // A shallow rill rings the existing standard, with low jets falling
  // from its two scalloped bowls. Crossable from every direction.
  for(const [h,d,H,col] of [[.09,5.85,.151,0xa27658],[.17,5.63,.106,0xfad6a1],[.22,5.16,.059,0x42a8b7],
    [.51,.7,.65,0x326066],[.88,1.94,.26,0xffdca7],[1.22,.49,.56,0x346f7a],[1.52,1.07,.12,gold]]){
    a.prim(UNIT.cyl16,0,y+h,0,d,H,d,col);
  }
  for(let i=0;i<10;i++){
    const t=i*Math.PI/5;
    const jet=(j:number,k:number):V3=>{
      const r=.37+j*1.7;
      return [Math.sin(t)*r+k*Math.cos(t),y+1.61+1.3*j-2.7*j*j,Math.cos(t)*r-k*Math.sin(t)];
    };
    for(let j=0;j<6;j++)for(const k of sides)quad(a,jet(j/6,.04*k),jet(j/6,-.04*k),
      jet((j+1)/6,-.04*k),jet((j+1)/6,.04*k),i%2?0x83dbeb:0x5eb1cb);
  }
  for(const side of sides){
    const x=7.5*side,z=-6*side;
    site.plant('olive',x,y+1.17,z,.71,1.07,x,1,1,1);
    cascade(a,side*13.41,y+10.43,-10.69,1.91,0,4.92,'cherry');
    // The existing solid tollhouses get roofed lantern courts.
    const X=21*side;
    for(const sx of sides)for(const sz of sides){
      a.box(X+sx*1.88,y+7.68,sz*4.42,.56,3.89,.56,0xffe4bf);
      a.box(X+sx*1.88,y+9.34,sz*4.42,.92,.52,.92,gold);
    }
    a.box(X,y+9.69,0,5.4,.46,10.64,0xffe4bf);
    for(const j of sides)for(const t of sides){
      a.box(X+j*1.88,y+8.46,t*3.57,.45,2.68,.48,0xffe3bc,-.71*t);
      a.box(X+j*1.88,y+6.25,t*4.42,.89,.29,.89,0xdcc293);
    }
    a.prim(UNIT.prism,X,y+10.97,0,6.23,2.14,11.15,0xb14c37);
    a.box(X,y+10.84,0,4.05,2.3,4.13,0xfcdbac);
    cupola(a,X,y+11.9,0,2.17,0x246e66);
    gonfalon(a,[X-side*2.2,y+9.51,0],side*west,2.86,3.43,0x184d4c,'wheel');
    site.solid(X,y+9.43,0,5.41,1.91,10.67,0);
    site.solid(X,y+11.35,0,3.72,2.36,3.72,0);
  }
}

/** A chain of regional boundary markers on surveyed lots. Keep the
 * roadside silhouettes below player height except the lit guide posts. */
function markers(site:DistrictSite,beds:Plot[]){
  const {p,plot}=ward(site);
  for(const [x0,z0] of beds){
    const parcel=plot(x0,z0,1.22);
    if(!parcel)continue;
    const [x,z]=parcel, y=site.h(x,z), a=site.acc(x,z);
    const chapel=site.map.id==='ravenspike';
    const turn=chapel?west:x0<0?Math.PI/2:west;
    const at=plane(x,y,z,turn);
    const block=(h:number,w:number,H:number,d:number,col:number|Color)=>
      a.box(x,y+h,z,w,H,d,col,0,turn);
    block(.12,2.16,1.04,1.88,p.stone);
    block(.61,2.34,.31,1.93,p.cap);
    let top=1.05;
    if(chapel){
      const h=1.64+.36*Math.sin(z);
      block(h,1.36,(h-.67)*2,.52,p.stone);
      const v=2*h-.67;
      a.prim(UNIT.prism,x,y+v+.29,z,1.69,.68,.78,p.cap,0,turn);
      for(let j=0;j<3;j++)a.box(...at(0,1.17+j*.199,.28),.91-.19*j,.065,.09,dark,0,turn);
      a.box(...at(0,v-.16,.31),.39,.39,.12,gold,0,turn,.785);
      top=v+.29;
      site.plant('bush',...at(-.81,.62,.23),.86,1.32,z,1.1,.23,.29);
      spires(a,...at(.77,.71,.21),.83,0xd45b60);
    }else if(p.dune){
      block(1.51,1.62,1.51,1.32,0x965235);
      block(2.3,1.82,.29,1.56,gold);
      a.prim(UNIT.cone4,x,y+3.14,z,2.39,1.56,2.39,p.cap,0,turn+.785);
      for(const k of sides)a.box(...at(0,1.48,k*.72),.69,.69,.12,p.cap,0,turn,.785);
      top=3.18;
      rosette(a,x-.14,y+.23,z+1,1.33,z);
    }else if(p.volcanic){
      for(const i of [-1,0,1]){
        const H=i?1.86:4.33;
        a.prim(UNIT.cyl6,...at(i*.66,.73+.5*H,0),.84,H,.84,i?p.stone:dark);
        a.prim(UNIT.cyl6,...at(i*.66,.72+H,0),.88,.33,.88,light);
        a.prim(UNIT.cone,...at(i*.66,1.37+H,0),.92,1.04,.92,dark);
      }
      top=5.1;
    }else{
      block(1.25,1.15,1.05,1.16,p.stone);
      block(1.91,1.45,.35,1.41,dark);
      brazier(a,[x,y+2.08,z],.86);
      top=2.26;
      site.plant('snowpine',...at(-.85,.42,-.78),.68,.91,z,1,1,1);
    }
    site.solid(x,y-.39,z,2.16,1.11,1.88,turn);
    site.solid(x,y+.72,z,1.42,top-.72,chapel?.54:1.18,turn);
    site.reserve(x,z,1.37,1.27,turn);
  }
}

function marches(site:DistrictSite){
  const {gallery,walk}=ward(site);
  switch(site.map.id){
    case 'twinfang':
      for(const k of sides){
        for(const side of sides){
          gallery([[k*136,side*21],[k*148,side*22],[k*161,side*29]],13,2.94,-k*Math.PI/2);
          markers(site, [102,116,125].map(d=>[k*d,side*(10.58+.031*d)]));
        }
        walk(k*122,0,11.8,43,west);
      }
      break;
    case 'greywatch':
      // The upper ward straddles the road towards the high eastern fort.
      gallery([[-28,-9],[-8,-14],[12,-12],[26,1]],12.7,2.98,-.63);
      gallery([[53,-16],[72,-6],[78,12],[102,16]],14.4,3.19,-.62);
      gallery([[151,15],[163,4],[181,10]],15,2.87,-.54);
      walk(-4,24,7.6,64,west);
      for(const z of [17,31])markers(site,[-25,-12,9,23,37].map(x=>[x,z]));
      break;
    case 'ravenspike':
      gallery([[20,-35],[27,-19],[27,1],[28,18],[26,33]],14.17,2.65,-1.13);
      gallery([[-24,-38],[-10,-41],[8,-39]],9.2,2.04,-.73);
      for(const k of sides)markers(site,[-30,-20,-13,-6,7,16,25].map(x=>[x,k*(13+Math.cos(x)*1.76)]));
      walk(-13,0,7.71,22,west,1.84);
      break;
    case 'mourning':
      // Bell galleries link the two banks overhead, beyond the waterways.
      // The northern ford and the destructible bridge stay independent.
      gallery([[-53,-29],[-33,-29],[-14,-29],[14,-29],[34,-29],[55,-29]],19.1,3.09,0);
      for(const k of sides) {
        gallery([[k*16,101],[k*16,79],[k*16,62],[k*16,43]],7.7,1.79,0,4);
        walk(k*13.3,56,5.27,84,0);
      }
      break;
    case 'emberfall':
      emberArch(site);
      for(const side of sides){
        gallery([[side*17,-38],[side*33,-32],[side*48,-27],[side*65,-22]],13.82,3.07,0);
        gallery([[side*22,21],[side*28,40],[side*41,52]],11.4,2.31,0);
        gardens(site,[21,33,46].map(z=>[side*8.51,z]));
        markers(site,[17,27,38,49].map(z=>[side*13.82,z]));
      }
      walk(0,33.5,12.71,38,0,1.92);
      break;
  }
}

// A mountainside precinct stands behind the active courts. All ledges,
// ice and silhouettes stay beyond the playable square in a single
// static batch. Coordinates are in the plane of the cliff, +Z facing town.
function heights(site:DistrictSite, a:GeoAcc){
  const {p}=ward(site);
  const scheme:Record<string,[number,number,number,number]>={
    frostwatch:[425,106,west,135], greywatch:[422,-165,-1.12,126],
    ravenspike:[303,-79,-1.31,84], mourning:[24,-301,0,78],
    twinfang:[399,-62,west,97], oakheart:[423,-106,west,153],
  };
  const setup=scheme[site.map.id];
  if(!setup)return;
  const [x,z,yaw,H]=setup;
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const pos=(u:number,h:number,d:number):V3=>[x+u*c+d*s,h,z-u*s+d*c];
  const rock=p.dune?[0x9c5343,0xab5d48,0xbb7451]:p.snow?[0x41527a,0x516694,0x7692b2]:[0x393446,0x514b59,0x585665];
  const stone=p.eclipse?0x463a4c:p.stone;
  const roof=p.snow?0x284264:p.roof;
  for(let i=0;i<14;i++){
    const u=14*i-91, r=14+i%3;
    const h=H-(Math.abs(u)>61?27:0)-(i%3)*2;
    const face=22+Math.cos(i*3)*6;
    const pt=(j:number,h:number,b=1)=>pos(u+r*b*Math.sin(j*Math.PI/3),h,
      face*(b*.86*Math.cos(j*Math.PI/3)-.18));
    for(let j=0;j<6;j++){
      quad(a,pt(j,-20,1.53),pt(j+1,-20,1.53),pt(j+1,h),pt(j,h),rock[(j+i)%3]);
      tri(a,pt(j,h),pt(j+1,h),pos(u,h+3,-face*.18),p.snow?0xe9f3ff:p.dune?p.cap:0x3f6146);
    }
  }
  if(site.map.id==='frostwatch')for(let j=0;j<21;j++){
    const u=j*4-39,d=25+Math.sin(j*1.7)*3;
    const h=H-19-Math.sin(j*8)*6;
    a.prim(UNIT.ico,...pos(u,h-33,d),8,91,16,j%2?0x72b6dd:0x82dfed,0,yaw);
    a.prim(UNIT.ico,...pos(u,H-6,d-6),17,14,22,0xdef1fa,0,yaw);
  }
  const mass=(u:number,v:number,d:number,W:number,Y:number,D:number,color:number|Color)=>
    a.box(...pos(u,v,d),W,Y,D,color,0,yaw);
  mass(0,H+6,-1,109,24,17,stone);
  for(let i=-9;i<=9;i++){
    mass(i*5.81,H+19,6,3.1,4,4,p.cap);
    if(i%2===1)mass(i*5.81,H+8,8,2,9,1,dark);
  }
  const pinnacle=(u:number,h:number,r:number,d:number,crest:number)=>{
    const top=H+h;
    mass(u,H+h*.5-4,d,2*r,h+8,2*r,stone);
    mass(u,top-2,d,2*r+2,4,2*r+2,p.cap);
    for(const sign of sides){
      mass(u+sign*r*.83,top-15,d+r,2,26,3,p.cap);
      mass(u+sign*r*.37,top-12,d+r,2.18,12,1,light);
    }
    if(crest) {
      a.prim(UNIT.cone4,...pos(u,top+crest*.5,d),r*3.36,crest,r*3.36,roof,0,yaw+Math.PI/4);
      if(!p.eclipse){
        mass(u,top+crest+2,d,.92,9,.88,gold);
        const flag=[pos(u,top+crest+7,d),pos(u,top+crest+2,d),pos(u+12,top+crest+.5,d+2)] as const;
        tri(a,...flag,p.cloth);
        tri(a,flag[1],flag[0],flag[2],p.cloth);
      }
    }
  };
  if(p.eclipse){
    mass(-3,H+29,-6,44,56,23,stone);
    a.prim(UNIT.prism,...pos(-3,H+72,-6),47,34,25,roof,0,yaw);
    for(const side of sides){
      pinnacle(21*side-3,59,6,2,47);
      pinnacle(49*side,31,5,-4,23);
    }
    pinnacle(-7,83,8,-14,44);
    a.prim(UNIT.cyl,...pos(-3,H+51,6),14,2,14,light,Math.PI/2,yaw);
  }else if(p.dune){
    // Parted sandstone stacks overlooking the canyon.
    for(const side of sides){
      for(let i=0;i<4;i++){
        const h=19+i*17;
        mass((52-9*i)*side,H+h/2,0,19,h,28,rock[i%3]);
        mass((52-9*i)*side,H+h,0,21,4,29,p.cap);
      }
      pinnacle(26*side,94,8,0,14);
    }
    mass(0,H+37,0,39,12,11,p.stone);
  }else{
    mass(0,H+22,-7,61,52,24,stone);
    a.prim(UNIT.prism,...pos(0,H+58,-7),29,23,65,roof,0,yaw+Math.PI/2);
    for(const sign of sides){
      pinnacle(48*sign,30,8,3,15);
      pinnacle(25*sign,50+sign*8,7,4,28);
    }
    pinnacle(4,71,9,-9,32);
  }
}

export function citadelDistricts(site:DistrictSite, vista:GeoAcc){
  switch(site.map.id){
    case 'oakheart': case 'sunstone': case 'frostwatch': siege(site); break;
    case 'capital': case 'sunspire': civic(site); break;
    case 'twinfang': case 'greywatch': case 'ravenspike': case 'mourning': case 'emberfall': marches(site); break;
    default:return;
  }
  heights(site,vista);
}
