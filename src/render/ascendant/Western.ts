import * as THREE from 'three/webgpu';
import { hash2, lerp, mulberry32, polyDist, smoothstep, vnoise } from '../../core/math';
import { GeoAcc, UNIT } from '../../world/Geo';
import { loft, mix, quad, ring, shade, tri, type V3 } from '../creatures/Sculpt';
import { lands, margin } from './Coasts';
import { village } from './Landmarks';
import { buildCamp, campCut, campFloor, campMetre } from './Warcamp';
import { settlements, westernMesh } from './WesternTowns';

// Keep the original road and building survey in local units. The terrain,
// site anchors and pick targets use a single transform into the archipelago.
const valen=lands.find(l=>l.id==='valen')!;
const west=48.5,north=-5.63,unit=.61,rise=.88;
const inWorld=([x,y,z]:V3):V3=>[west+x*unit,y*rise,north+z*unit];
const localSites:Record<string,V3>={
  oakheart:[12.6,1.08,72.625], frost:[28.1,1.35,69.125], frostwatch:[41.2,1.38,73.375],
  valley:[11.4,.87,84.875], iron:[26.2,.85,82.375], alpine:[41.5,1.1,85.625],
  coast:[11.4,.67,97.125], dust:[27,.79,98.5], sunstone:[42.6,.95,98.25],
};
export const westernSites:Record<string,V3>=Object.fromEntries(
  Object.entries(localSites).map(([id,pt])=>[id,inWorld(pt)]));
const camp:V3=[(valen.site[0]-west)/unit,valen.height/rise,(valen.site[1]-north)/unit];
const centres=[...Object.values(localSites),camp];
const rivers=[
  [[31,60],[33,63],[36,66],[34.5,69],[31,71.7],[27.8,73.3],[24.8,75.7],[23.9,77.3],[24.4,78.4],[27.5,79.1],[30,80.9],[32,83.4],[29.1,86.5],[25,88.7],[22.3,89],[18.7,90.9],[17.9,92.4],[18.5,94.8],[17.5,97.6],[14,99.9],[13.3,102.8],[12,104],[11,106]],
  [[41.3,81.2],[38.1,81.7],[35.4,82.7],[32,83.4]],
  [[-1,86.4],[3,86.4],[6,87.1],[10.9,88.4],[15.3,88.6],[18.7,90.9]],
];
// The twelve roads follow the adjacency graph and cross the actual channels.
const roads=[
  [[12.6,72.6],[16,72.2],[21,70.2],[24,69.8],[28.1,69.1],[32,70.7],[37,71.3],[41.2,73.4]],
  [[11.4,84.9],[15,84.5],[20,82.6],[23.2,83.1],[26.2,82.4],[30.8,82.5],[34,84.7],[37,84.5],[41.5,85.6]],
  [[11.4,97.1],[16,97.6],[20.5,96.9],[23,97.8],[27,98.5],[31,98.3],[35.4,96.7],[39,97.1],[42.6,98.2]],
  [[12.6,72.6],[12,77.1],[12.9,80.1],[11.4,84.9],[10.6,88],[10.9,91.8],[12,94],[11.4,97.1]],
  [[28.1,69.1],[27.6,74.3],[26.3,77.8],[26.2,82.4],[24.8,87.1],[25,91.3],[26.7,94.7],[27,98.5]],
  [[41.2,73.4],[40.4,77.4],[40.9,80.5],[41.5,85.6],[41.5,89.6],[43.5,93.5],[42.6,98.2]],
];
const peaks=[
  [17.9,67.9,2.26,3.2],[20.6,66.8,2.52,4.12],[23.5,67.5,2.33,3.1],[26.3,65.9,1.69,2.23],
  [30.3,66.1,1.96,2.65],[33.2,67.1,2.74,4.28],[37.2,67.1,2.77,5.18],[40,68.3,2.42,3.35],
  [44.4,68.7,2.65,3.63],[46.1,71.7,1.87,2.66],[45.8,76.9,1.76,2.96],[44.6,80.6,2.18,3.5],
  [36.3,79.3,2.14,3.16],[34.1,80,1.5,1.79],[16,77.1,1.39,2.04],[19.1,77.5,1.24,1.84],
];
// One shoreline for the terrain, ocean shelf and map picking.
function coast(x:number,z:number) {
  return margin(valen,west+x*unit,north+z*unit)/unit;
}

function stream(x:number,z:number) {
  const lake=Math.hypot(x-38.9,(z-81.4)*1.44)-2.23;
  return Math.min(lake,polyDist(rivers,x,z)-.52-.39*smoothstep(84,100,z));
}

function ground(x:number,z:number) {
  const h=.74+.43*smoothstep(86,71,z)+.4*(vnoise(x*.22,z*.23,73)-.43);
  for (const [u,y,v] of centres){
    const d=Math.hypot(x-u,z-v);
    if(d<4.2)return y+(h-y)*smoothstep(2.87,4.2,d);
  }
  return h;
}

function region(x:number,z:number) {
  if(x<4)return mix(0x44642f,0x91a255,vnoise(x*.38,z*.3,3));
  if(z>104)return mix(0x9d6c37,0xecc475,vnoise(x*.27,z*.32,9));
  const a=vnoise(x/6,z/6,2), b=vnoise(x/4,z/4,33);
  const u=x+2.4*(a-.5),v=z+2.32*(b-.5);
  if(u<18.7) return v>93?mix(0x768e9b,0xabbfc0,b):v>78?mix(0x95b448,0xc6d86f,a):mix(0x538936,0x9cbe46,b);
  if(v<77||u>32.4&&v<81.4)return mix(0xa0bad0,0xf3ffff,b);
  if(u>32.4&&v<92.7)return mix(0x869b51,0xc5cb70,a);
  if(u<32.4&&v<92.7)return mix(0xb6724b,0xedb479,b);
  return mix(0xdb8d42,0xffda89,a);
}

/** The isobaths follow Valen’s coastline and river bed, even where the
 * channel doubles back under a road or broadens into the mountain lake. */
function province(a:GeoAcc, compact:boolean) {
  const step=compact?.49:.345;
  const left=(Math.min(...valen.shore.map(p=>p[0]))-west)/unit-3;
  const right=(Math.max(...valen.shore.map(p=>p[0]))-west)/unit+3;
  const topEdge=(Math.min(...valen.shore.map(p=>p[1]))-north)/unit-3;
  const bottom=(Math.max(...valen.shore.map(p=>p[1]))-north)/unit+3;
  type Node={p:V3;shore:number;river:number};
  const rows:Node[][]=[];
  const random=mulberry32(928);
  const surface=(p:Node,q:Node,r:Node,level:number,field:'river'|'shore',color:number,y:number)=>{
    const tile=[p,q,r], loop:V3[]=[];
    for(let k=0;k<3;k++){
      const u=tile[k],v=tile[(k+1)%3],sign=field==='shore'?-1:1;
      const d=(u[field]-level)*sign,e=(v[field]-level)*sign;
      const height=(n:Node)=>field==='shore'?y:y*smoothstep(-.1,.67,n.shore);
      if(d<=0)loop.push([u.p[0],height(u),u.p[2]]);
      if((d>0)===(e>0))continue;
      const t=d/(d-e);
      loop.push([lerp(u.p[0],v.p[0],t),lerp(height(u),height(v),t),lerp(u.p[2],v.p[2],t)]);
    }
    for(let k=2;k<loop.length;k++)tri(a,loop[0],loop[k-1],loop[k],color,.92+random()*.13);
  };
  const face=(p:Node,q:Node,r:Node)=>{
    const hi=Math.max(p.shore,q.shore,r.shore);
    if(hi>-1.44&&Math.min(p.shore,q.shore,r.shore)<.34){
      surface(p,q,r,-1.44,'shore',0x125162,.016);
      if(hi>-.85)surface(p,q,r,-.85,'shore',0x146f79,.043);
      if(hi>-.48)surface(p,q,r,-.48,'shore',0x299894,.07);
      if(hi>-.119)surface(p,q,r,-.119,'shore',0x9de1d2,.098);
    }
    if(hi<-.2)return;
    const x=(p.p[0]+q.p[0]+r.p[0])/3,z=(p.p[2]+q.p[2]+r.p[2])/3;
    const d=(p.shore+q.shore+r.shore)/3, s=(p.river+q.river+r.river)/3;
    let color=region(x,z);
    if(d<.52)color=z>92&&x>16?0xaf6333:z<78?0x647594:0x76695b;
    else if(s<.24)color=s<.12?0xa79166:0xd3bc87;
    else {
      const rd=polyDist(roads,x,z);
      if(rd<.9)color=mix(color,0xdac18e,.55*(1-smoothstep(.25,.9,rd)));
      for(const [u,,v] of centres) {
        const h=Math.hypot(x-u,z-v);
        if(h<3.64)color=mix(color,z<78&&x>18?0xa0b4bd:0xbd854e,.51*(1-smoothstep(2,3.64,h)));
      }
    }
    tri(a,p.p,q.p,r.p,color,.88+random()*.21);
    if(Math.min(p.river,q.river,r.river)<.15) {
      surface(p,q,r,.15,'river',0x70d8ce,.297);
      surface(p,q,r,-.015,'river',mix(0x1f9dc2,0x116891,smoothstep(-.1,-.82,s)),.349);
    }
  };
  for(let j=0;j<=Math.ceil((bottom-topEdge)/step);j++){
    const row:Node[]=[];
    for(let i=0;i<=Math.ceil((right-left)/step);i++){
      const x=left+(i+random()*.54)*step, z=topEdge+(j+random()*.54)*step;
      const d=coast(x,z),s=d<-.85?10:stream(x,z);
      // Bed the high valley into the province. The raised forest rim
      // overlaps this slope so the two levels never share a flat surface.
      const cut=campCut((x-camp[0])*unit/campMetre,(z-camp[2])*unit/campMetre);
      const top=ground(x,z)+.032*(hash2(i,j,81)-.5)-.15*cut;
      const riverBed=.105+(top-.105)*smoothstep(.055,.41,s);
      const y=-.62+(riverBed+.62)*smoothstep(-.32,.52,d);
      const n={p:[x,y,z] as V3,shore:d,river:s};
      if(i&&j) {
        const prev=rows[j-1],l=row[i-1];
        if(random()<.5){face(prev[i-1],l,prev[i]);face(prev[i],l,n)}
        else{face(prev[i-1],l,n);face(prev[i-1],n,prev[i])}
      }
      row.push(n);
    }
    rows.push(row);
  }
}

function highways(a:GeoAcc) {
  for(const line of roads){
    let k=0;
    for(let i=1;i<line.length;i++){
      const [x,z]=line[i-1], dx=line[i][0]-x,dz=line[i][1]-z;
      const dist=Math.hypot(dx,dz), n=Math.ceil(dist/.36),u=dx/dist,v=dz/dist;
      if(i>1 && stream(x,z)>.84) {
        const y=ground(x,z)+.052;
        const hub=ring('y',[x,y,z],.31,.31,10);
        for(let j=0;j<10;j++)tri(a,hub[(j+1)%10],hub[j],[x,y,z],0xffe5a0);
      }
      const offset=(s:number,b:number,h:number):V3=>{
        const X=x+u*s-v*b,Z=z+v*s+u*b;
        return [X,ground(X,Z)+h,Z];
      };
      for(let j=0;j<n;j++,k++){
        const s=dist*(j+.5)/n, L=dist/n, [X,Y,Z]=offset(s,0,0);
        const bridge=stream(X,Z)<.83;
        if(bridge) {
          const yaw=Math.atan2(u,v);
          a.box(X,Y+.042,Z,1.02,.188,L*1.05,k%2?0x995129:0xb66d38,0,yaw);
          for(const side of [-1,1]) {
            const [bx,by,bz]=offset(s,side*.48,0);
            a.box(bx,by+.37,bz,.084,.083,L+.051,0x713629,0,yaw);
            if(k%3===0)a.box(bx,by-.093,bz,.125,1.12,.125,0x754028);
          }
        } else {
          const strip=(r:number,rear:number,front:number,y:number,c:number)=>
            quad(a,offset(rear,-r,y),offset(rear,r,y),offset(front,r,y),offset(front,-r,y),c);
          strip(.31,s-L*.53,s+L*.53,.053,0xffe5a0);
          if(k%2===0)strip(.104,s-L*.48,s+L*.48,.077,0x61391f);
        }
      }
    }
  }
}

// Covered carts on the surveyed roads. Sample the same deck height as
// highways so the wheels clear the planks at the river crossings.
function caravans(parent:THREE.Group,material:THREE.Material){
  const a=new GeoAcc();
  a.box(0,.2,0,.47,.17,.71,0x8a4224);
  a.prim(UNIT.cyl,0,.37,0,.5,.68,.45,0xffe6ad,Math.PI/2);
  a.box(0,.38,-.346,.28,.22,.02,0x502c21);
  for(const s of [-1,1]){
    for(const z of [-.22,.22])
      a.prim(UNIT.cyl,s*.24,.13,z,.26,.074,.26,0x452d21,0,0,Math.PI/2);
    a.box(s*.16,.222,.61,.04,.04,.72,0x93532a);
    a.prim(UNIT.cyl,0,.37,s*.21,.519,.048,.466,0x994832,Math.PI/2);
    for(const z of [.61,.88])a.box(s*.087,.153,z,.068,.295,.07,0x462f25);
  }
  a.prim(UNIT.ico1,0,.32,.74,.31,.34,.61,0x935328);
  a.prim(UNIT.ico,0,.51,.97,.22,.27,.33,0x61351e);
  const tracks=[roads[1],roads[3],roads[5]].map(line=>{
    const path=new THREE.CurvePath<THREE.Vector2>();
    for(let i=1;i<line.length;i++)
      path.add(new THREE.LineCurve(new THREE.Vector2(...line[i-1]),new THREE.Vector2(...line[i])));
    return path;
  });
  const carts=new THREE.InstancedMesh(a.build(),material,tracks.length*2);
  carts.name='Western provision carts';
  carts.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  carts.frustumCulled=false;
  parent.add(carts);
  const m=new THREE.Matrix4(),scale=new THREE.Vector3();
  return (time:number,local:number)=>{
    carts.visible=local<.1;
    if(!carts.visible)return;
    tracks.forEach((path,i)=>{
      const length=path.getLength();
      for(let j=0;j<2;j++){
        const t=(time*.76/length+i*.28+j*1.79/length+.22)%1;
        const {x,y:z}=path.getPoint(t),dir=path.getTangent(t);
        // Hide the turnaround inside the town gates.
        let clearance=Math.min(t,1-t)*length;
        for(const [u,,v] of centres)clearance=Math.min(clearance,Math.hypot(x-u,z-v));
        const size=smoothstep(1.1,2.6,clearance);
        m.makeRotationY(Math.atan2(dir.x,dir.y)).scale(scale.setScalar(size));
        m.setPosition(x,ground(x,z)+(stream(x,z)<.83?.14:.08),z);
        carts.setMatrixAt(i*2+j,m);
      }
    });
    carts.instanceMatrix.needsUpdate=true;
  };
}

const fields=[[10,79.5,.25,6],[15.8,81,-.29,8],[34.35,94.32,.3,5],[45.88,94.82,.26,6]];
function farms(a:GeoAcc) {
  // Rows of cut grain above the mill and bands of saffron in the Sun terraces.
  for(const [x,z,theta,n] of fields) {
    const crop=(u:number,v:number):V3=>{
      const X=x+Math.cos(theta)*u-Math.sin(theta)*v,Z=z+Math.sin(theta)*u+Math.cos(theta)*v;
      return [X,ground(X,Z)+.048,Z];
    };
    for(let i=0;i<n;i++)for(let j=0;j<6;j++) {
      const u=(i-n/2)*.33,v=(j-3)*.38;
      const color=x<20?(i%2?0xe7b13f:0xefce56):(i%2?0x956740:0xa15338);
      quad(a,crop(u,v),crop(u,v+.38),crop(u+.32,v+.38),crop(u+.32,v),color);
      const [X,Y,Z]=crop(u+.16,v+.19);
      a.prim(UNIT.ico,X,Y+.06,Z,.25,.31,.4,x<20?0xffde7a:0xb85467,0,-theta);
    }
    for(const v of [-1.26,1.26]) {
      for(const u of [-1,0,1])a.box(...crop(u,v),.104,.87,.104,0x89512e);
      for(const u of [-.5,.5]) {
        const [X,Y,Z]=crop(u,v);
        a.box(X,Y+.23,Z,1.09,.09,.09,0xb67837,0,-theta);
      }
    }
  }
}

function ranges(a:GeoAcc) {
  let seed=6;
  const peak=(x:number,z:number,r:number,h:number)=>{
    const y=.68, n=9, k=++seed;
    const tilt=(hash2(k,1)-.48)*r*.79;
    const profile=(f:number,w:number,lift:number)=>
      ring('y',[x+f*tilt,y+h*f,z],r*w,r*.81*w,n,{jitter:.21,seed:k,rot:k*.8,
        lift:i=>(hash2(i,k+2)-.55)*lift*h});
    const foot=profile(0,1.13,.04),stone=profile(.35,.7,.18),ridge=profile(.59,.418,.31),ice=profile(.82,.19,.09);
    loft(a,[foot,stone,ridge],(_,normal)=>normal.y>.76?0x9aafbf:normal.z>.04?0x607994:0x455070);
    loft(a,[ridge,ice],(_,normal)=>normal.y>.68?0xf0fdff:0xb9d4ed,{capEnd:[x+tilt,y+h,z-.1]});
  };
  for(const [x,z,r,h] of peaks) {
    peak(x,z,r,h);
    peak(x-.48*r,z+.43*r,r*.53,h*.67);
    peak(x+.58*r,z+.36*r,r*.61,h*.72);
  }
  for(const [x,z,r,h] of [[21.1,102,1.19,1.62],[23.3,102.7,1.7,2.28],[32,101.7,1.7,2.1],[33.9,101,1.2,1.67],[37.8,94.4,.92,1.35],[45,101.8,1.08,1.58]]) {
    const band=(f:number,w:number)=>ring('y',[x,.63+f*h,z],r*w,.69*r*w,7,{jitter:.18,seed:x});
    loft(a,[band(0,1.28),band(.32,.94),band(.75,.75)],0xbe5c2b);
    loft(a,[band(.75,.75),band(.82,.81),band(1,.77)],0xffb259,{capEnd:true});
  }
}

function groves(a:GeoAcc, compact:boolean) {
  const rnd=mulberry32(353);
  const pine=(x:number,y:number,z:number,h:number,snow:boolean)=>{
    const hue=mix(0x1d5035,0x54852a,rnd());
    a.box(x,y+.14,z,.107,.48,.107,0x60361e);
    for(let k=0;k<3;k++) {
      const r=h*(.25-k*.035);
      const base=ring('y',[x,y+h*(.11+.19*k),z],r,r,5,{rot:k*.58});
      for(let i=0;i<5;i++)tri(a,base[(i+1)%5],base[i],[x,y+h*(.65+k*.203),z],
        k===2&&snow?0xdaedf9:shade(hue,.8+k*.18));
    }
  };
  for(const [u,v,r,count] of [
    [-7.6,83.7,4.4,45],[-1,80,3.3,22],[3,77,3.3,24],[27,108,4,34],[32,107,3,18],
    [7,70,3,38],[9,75,3,27],[14,67.9,3.1,34],[16.6,76,2.6,27],[7.5,80,2.8,23],
    [21,80,2.4,20],[34.6,76.4,2,17],[37.8,74.7,1.52,12],[46.1,85.5,2.3,25],
    [16.3,86,2.2,17],[15.2,92.6,2.6,19],[7.5,91.4,1.8,12],[36,90.2,2.8,35],
    [31.2,93.1,1.58,11],[38.1,88.4,1.4,14],[45.8,89.8,2.1,26],[19.6,99.8,1.44,11],
    [31,74.1,1.46,10],[22.1,72.6,1.5,14],[37.1,77.6,1.3,11],[8.2,94.9,.56,6],
  ]){
    for(let i=0;i<count*(compact?.68:1);i++) {
      const theta=rnd()*6.28, d=r*Math.sqrt(rnd()), x=u+Math.cos(theta)*d, z=v+Math.sin(theta)*d;
      if(coast(x,z)<.89||stream(x,z)<.84||polyDist(roads,x,z)<.94||centres.some(([a,,b])=>Math.hypot(a-x,b-z)<3))continue;
      if(fields.some(([a,b])=>Math.hypot(a-x,b-z)<2.1))continue;
      pine(x,ground(x,z)-.045,z,.86+rnd()*1.37,x>18&&z<81);
    }
  }
  for(let j=0;j<3;j++)for(let i=0;i<4;i++){
    const x=6.76+i*.89,z=82.5+j*1.24,y=ground(x,z);
    a.box(x,y+.35,z,.15,.86,.15,0x663b1e);
    for(let k=0;k<3;k++)a.prim(UNIT.ico,x+(rnd()-.5)*.51,y+.69+rnd()*.37,z+rnd()*.57,.95,.83,.89,
      mix(0x4d8d28,0xadbc28,rnd()),rnd(),rnd());
    for(let k=0;k<4;k++)a.prim(UNIT.ico,x+(rnd()-.5)*.82,y+.83+rnd()*.34,z+.53,.129,.121,.123,0xea3922);
  }
  for(let i=0;i<850;i++){
    const x=-19+rnd()*70,z=60+rnd()*54;
    const d=coast(x,z);
    if(Math.abs(d)>.81||stream(x,z)<.4||polyDist(roads,x,z)<.94)continue;
    const r=.34+rnd();
    a.prim(UNIT.ico,x,.03,z,r,r*1.51,r*1.09,z<80?0x8995a3:z>94&&x>20?0xad5b33:0x7d786d,rnd(),rnd()*6);
  }
}

export function buildWestern(root:THREE.Group, material:THREE.Material, compact:boolean) {
  const valley=new THREE.Group();
  valley.name='valen';
  valley.position.set(west,0,north);
  valley.scale.set(unit,rise,unit);
  root.add(valley);
  const land=new GeoAcc();
  province(land,compact);
  const groundMesh=westernMesh(land,material);
  valley.add(groundMesh);
  const scenery=new GeoAcc();
  highways(scenery);
  ranges(scenery);
  groves(scenery,compact);
  farms(scenery);
  const warcamp=buildCamp(material,compact);
  warcamp.mesh.position.set(camp[0],camp[1]-campFloor*campMetre/rise,camp[2]);
  warcamp.mesh.scale.set(campMetre/unit,campMetre/rise,campMetre/unit);
  valley.add(warcamp.mesh);
  for(const [x,z] of [[7.6,77.7],[13,87.4],[18,91.6],[36.4,88.1],[36.5,100],[30,106],[22,94],[31.2,78.7],[-3,82.3]]){
    if(coast(x,z)>1.6&&stream(x,z)>1)village(scenery,x,ground(x,z)-.05,z,.86);
  }
  const relief=westernMesh(scenery,material);
  const symbols=new THREE.Group();
  valley.add(relief,symbols);
  const towns=settlements(symbols,material,localSites);
  const wagons=caravans(valley,material);
  const markers=symbols.children.filter(o=>o.name in localSites);
  function update(time:number,lens:number,local:number){
    towns(time);
    wagons(time,local);
    warcamp.update(time,lens*campMetre);
    // Ease the exaggerated relief into the land as the valley paths and
    // trees take over. The ground stays intact even at a grazing angle.
    relief.scale.y=1-.98*local;
    relief.position.y=(camp[1]-.52)*local;
    for(const town of markers)town.scale.setScalar(1-.89*local);
  }
  return {update,dispose:warcamp.dispose};
}
