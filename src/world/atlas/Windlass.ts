import { Color, Mesh, MeshLambertNodeMaterial, type Group } from 'three/webgpu';
import { limb } from '../Botany';
import { MAT_WOOD, type Collider, type ColliderWorld } from '../Colliders';
import type { DynamicWorld } from '../Dynamic';
import { GeoAcc, UNIT } from '../Geo';
import { encodeSculpt, SCULPT_N } from '../Layout';
import { hash2, smoothstep } from '../../core/math';
import { quad, type V3 } from '../../render/creatures/Sculpt';
import type { MapDef } from '../MapDef';
import type { NavGrid } from '../NavGrid';
import type { WonderSite } from '../Wonders';

const brass=0xe5a643,iron=0x403644,timber=0x854836,oak=0xbf8050,red=0x992b34;
const silk=0xffecc7,stone=0x897e7c,sides=[-1,1];
const light=new Color(2.5,1.4,.24);
const altitude=36;
export function windlass(base:MapDef):MapDef{
  // Keep the drop lines and the exact centre of each timber span level.
  // The skirt falls away into the cloud layer beyond the planked routes.
  const heights=new Float32Array(SCULPT_N**2);
  for(let j=0;j<SCULPT_N;j++)for(let i=0;i<SCULPT_N;i++){
    const x=400*Math.abs(i/(SCULPT_N-1)-.5),z=400*Math.abs(j/(SCULPT_N-1)-.5);
    const edge=Math.min(
      Math.hypot(x,z)-12,Math.hypot(x-65,z)-30,Math.hypot(x-32,z-22)-10,
      Math.hypot(Math.max(0,x-70),z)-4.5,
      Math.hypot(Math.max(0,x-38),z-25)-4.5,
      Math.hypot(x,Math.max(0,z-37))-4.5,
      Math.hypot(x-40,Math.max(0,z-24))-6
    );
    heights[j*SCULPT_N+i]=-42*smoothstep(0,5.5,edge);
  }
  return {...base,id:'windlass',name:'Windlass Cay',biome:'Shattered Isles',size:400,
    description:'Watch the gold drum. The north and south loading islands alternate between the low deck and the winch gallery.',
    skyfall:{north:[28,25],south:[28,25],callouts:[['North Hoist',0,-44],['South Hoist',0,44],['Winch Gallery',5,0]]},
    modes:['skyfall','koth','tdm','sandbox'],hq:[{x:-65,z:0},{x:65,z:0}],
    objectives:[{id:'A',name:'Windlass',x:0,z:0,r:12,site:'radio'}],koth:0,
    terrain:{seed:17373,base:40,amp:0,detail:0,freq:.005,border:0,siteMin:40,siteMax:40,sculpt:encodeSculpt(heights)},
    water:{color:0xb7e4fa,opacity:.92},
    roads:[[[-65,0],[65,0]],[[-41,0],[-28,25],[28,25],[41,0]],[[-41,0],[-28,-25],[28,-25],[41,0]]],
    trenches:[],fields:[],props:[],vehicles:[],groves:[],
    vegetation:{...base.vegetation,treeA:'broad',treeB:'pine',forest:0,lone:0,rocks:0,grass:0,bushes:0,hay:false},
    palette:{grassA:0x7eb443,grassB:0x9aca61,dirt:0xc89761,dirtDark:timber,rock:stone,rockHi:0x9a8b86},
    lighting:{sun:0xffecd0,sky:0xb5e5ff,fog:.7,exposure:1.04},
    weather:{allowed:['clear','fog','overcast'],default:'clear',time:'afternoon',precip:'rain'}};
}

const lifts=new WeakMap<ColliderWorld,Collider[]>();
const freight=new WeakMap<ColliderWorld,{deck:Collider;box:Collider}[]>();
export function winding(seconds:number){
  const t=seconds%32,k=Math.max(0,Math.min(1,(Math.min(t,32-t)-6)/10));
  return k*k*(3-2*k);
}
export function stepWindlass(col:ColliderWorld,seconds:number){
  const k=winding(seconds);
  lifts.get(col)?.forEach((c,i)=>{
    c.y1=altitude+4.17+10*(i?k:1-k);c.y0=c.y1-.48;
  });
  freight.get(col)?.forEach(({deck,box})=>{
    box.y0=deck.y1;box.y1=deck.y1+1.34;
  });
}

export function buildWindlass({acc:batch}:Omit<WonderSite,'vista'>,col:ColliderWorld,nav:NavGrid,_dyn:DynamicWorld,group:Group){
  // Geometry is authored relative to the winch bed, with the same vertical
  // offset applied to its colliders, animation and static world batches.
  const pieces:{x:number;z:number;geometry:GeoAcc}[]=[];
  function acc(x:number,z:number){
    const geometry=new GeoAcc();
    pieces.push({x,z,geometry});
    return geometry;
  }
  const mat=new MeshLambertNodeMaterial({vertexColors:true}),floors:Collider[]=[],moving:Mesh[]=[];
  lifts.set(col,floors);
  const cargo:{deck:Collider;box:Collider}[]=[];
  freight.set(col,cargo);
  function solid(x:number,z:number,w:number,d:number,top:number){
    col.addBox(x,z,w/2,d/2,0,altitude+3.6,altitude+top,MAT_WOOD);
    nav.blockRect(x,z,w/2,d/2,0);
  }
  const hub=acc(6,0),drum=new GeoAcc(),rotor=new GeoAcc();
  // A round transfer deck breaks up the long top bridge and makes the
  // two loading islands legible from the centre before committing to a lift.
  hub.prim(UNIT.cyl16,0,13.71,0,15,.89,15,stone)
    .prim(UNIT.cyl16,0,13.88,0,15.17,.38,15,brass)
    .prim(UNIT.cyl16,0,14.13,0,14.61,.19,14.61,timber)
    .prim(UNIT.cyl16,0,14.24,0,10.32,.14,10.32,brass)
    .prim(UNIT.cyl16,0,14.33,0,9.74,.11,9.74,stone);
  col.addCyl(0,0,7.35,49.29,50.23,MAT_WOOD);
  col.addCyl(0,0,5,50.16,50.39,MAT_WOOD);
  for(let j=0;j<16;j++){
    const t=j*Math.PI/8,c=Math.cos(t),s=Math.sin(t);
    hub.box(3.65*c,14.39,3.65*s,j%4===0?2.57:1.16,.045,.16,brass,0,-t);
    hub.box(6.1*c,14.245,6.1*s,1.73,.063,2.34,j%2?stone:0xafa390,0,-t)
      .box(7.41*c,13.76,7.41*s,.39,.73,.53,iron,0,-t)
      .box(7.62*c,13.76,7.62*s,.21,.34,.34,brass,0,-t);
    if(Math.abs(c)<.48||c>0||j===8)continue;
    hub.box(7*c,14.89,7*s,.65,1.84,.63,iron)
      .box(7*c,15.88,7*s,.76,.19,.78,brass);
    col.addBox(7*c,7*s,.32,.32,0,50,51.97,MAT_WOOD);
    if(j===6||j===10)limb(hub,[7*c,15.54,7*s],[7*Math.cos(t-.3927),15.54,7*Math.sin(t-.3927)],.13,.13,timber);
  }
  // A fixed, narrow flight reaches the hub while both hoists are in motion.
  // Its first half occupies only the centre strip of the lower causeway.
  for(let j=0;j<36;j++){
    const x=-27+j*.56,y=4.175+10.055*(j+1)/36;
    hub.box(x,y-.12,0,.551,.24,2.93,j%3?oak:timber)
      .box(x-.21,y-.035,0,.11,.09,3.05,brass);
    col.addBox(x,0,.28,1.46,0,altitude+y-.24,altitude+y,MAT_WOOD);
    for(const s of sides){
      const v=s*1.43;
      hub.prim(UNIT.cyl,x,y+.02,v,.093,.06,.093,iron);
      if(j%5!==0)continue;
      hub.box(x,y+.47,v,.17,1.42,.17,timber).box(x,y+1.19,v,.27,.23,.28,brass);
      if(j<35)limb(hub,[x,y+1.13,v],[x+2.8,y+2.53,v],.069,.069,oak);
      if(j%10===0)hub.prim(UNIT.cyl,x,y+1.51,v,.34,.46,.34,light);
    }
  }
  for(const s of sides){
    const v=s*1.37;
    limb(hub,[-27,3.89,v],[-7,13.85,v],.21,.21,timber);
    for(let j=0;j<3;j++){
      const u=-22+j*6.17,y=6.29+j*3.07;
      hub.box(u,(y+4)/2,v,.51,y-4,.45,timber).box(u,y-.37,v,.66,.22,.58,brass);
      solid(u,v,.51,.45,y);
      limb(hub,[u,4,v],[u+2.42,y+.72,v],.15,.15,oak);
    }
  }
  // Four open arches keep the two crossing paths unobstructed under the winch.
  for(const s of sides)for(const t of sides){
    const u=s*4.36,v=t*4.36;
    solid(u,v,1.32,1.32,13.67);
    for(let j=0;j<12;j++){
      const w=j%5===0?1.57:1.34;
      hub.box(u,4.31+j*.78,v,w,.76,w,j%3?stone:0xa49c95);
    }
    for(let k=0;k<7;k++){
      const a=(k+.5)*Math.PI/14,p=3.96*Math.cos(a),y=9+3.96*Math.sin(a);
      hub.box(u,y,t*p,1.26,1.01,.89,k%2?stone:0xb7ac9e,-a*t)
        .box(s*p,y,v,.89,1.01,1.26,k%2?stone:0xb7ac9e,0,0,-s*a);
    }
    hub.box(u,10.41,v,1.63,.27,1.63,brass)
      .box(u+s*.83,8.48,v,.39,1.23,.51,light)
      .box(u+s*.83,9.11,v,.64,.29,.74,iron);
    for(let i=0;i<7;i++){
      const x=s*(7+i*.61),z=t*(5.69+hash2(i,t)*2);
      hub.prim(UNIT.ico,x,3.59,z,3.21,1.44,3.2,stone)
        .prim(UNIT.ico,x,4.23,z,2.37,1.02,2.31,i%2?0x769432:0x577a38);
      for(let j=0;j<5;j++)hub.prim(UNIT.ico,x+Math.sin(j),4.56,z+Math.cos(j),.48,.71,.55,j%2?0x86af35:0xaac149,.27,j);
    }
  }
  for(const z of [-25,0,25]){
    const a=acc(0,z),r=z===0?35:23;
    for(let i=-r;i<=r;i++)a.box(i,4,z,.975,.35,7.4,i%3?oak:timber);
    col.addBox(0,z,r+.5,3.7,0,39.82,40.175,MAT_WOOD);
    for(const side of sides){
      const v=z+side*3.55;
      for(let i=-r;i<=r;i+=4){
        if(Math.abs(i)<10)continue;
        a.box(i,4.81,v,.33,1.59,.36,timber).box(i,5.57,v,.43,.22,.46,brass);
        if(i+4<=r&&Math.abs(i+4)>=10)limb(a,[i,5.17,v],[i+4,5.17,v],.105,.105,iron);
        if((i+r)%12===0)a.prim(UNIT.cyl,i,5.92,v,.44,.51,.44,light);
        solid(i,v,.32,.33,5.6);
      }
    }
  }
  for(let i=0;i<18;i++){
    const t=i*Math.PI/9;
    hub.box(7,9.14+3.5*Math.cos(t),3.5*Math.sin(t),3.8,.82,.72,brass,t);
  }
  hub.prim(UNIT.cyl16,7,9.14,0,6.53,3.4,6.53,iron,0,0,Math.PI/2)
    .prim(UNIT.cyl16,7,9.14,0,5.55,3.55,5.55,brass,0,0,Math.PI/2)
    .prim(UNIT.cyl16,7,9.14,0,4.8,3.74,4.8,iron,0,0,Math.PI/2)
    .prim(UNIT.cyl,7,9.14,0,2.16,4.08,2.16,brass,0,0,Math.PI/2);
  col.addBox(7,0,2,3.6,0,altitude+5.23,altitude+13,MAT_WOOD);
  drum.prim(UNIT.cyl16,0,0,0,5,10,5,timber,Math.PI/2);
  for(let i=-12;i<=12;i++)drum.prim(UNIT.cyl16,0,0,i*.38,5.24,.32,5.24,oak,Math.PI/2);
  for(const s of sides){
    const v=s*43;
    // Join the lower station to the cross-deck with a continuous planked path.
    for(let j=0;j<22;j++){
      const q=s*(4.1+j*.8);
      hub.box(0,4,q,6,.34,.787,j%3?oak:timber);
      for(const t of sides)hub.prim(UNIT.cyl,t*2.54,4.19,q,.13,.045,.13,iron);
    }
    col.addBox(0,12.5*s,3,8.8,0,39.83,40.17,MAT_WOOD);
    for(const t of sides){
      const u=t*3.14;
      for(let j=0;j<5;j++){
        const q=s*(7+3*j);
        hub.box(u,4.61,q,.33,1.91,.33,timber).box(u,5.62,q,.38,.15,.39,brass);
        solid(u,q,.33,.33,5.69);
        if(j===4)continue;
        limb(hub,[u,5.34,q],[u,5.02,q+s*1.5],.07,.07,oak);
        limb(hub,[u,5.02,q+s*1.5],[u,5.34,q+s*3],.07,.07,oak);
      }
    }
    hub.prim(UNIT.cyl16,1,23.8,v,3.4,2,3.4,brass,0,0,Math.PI/2)
      .prim(UNIT.cyl16,1,23.8,v,2.88,2.16,2.88,iron,0,0,Math.PI/2)
      .prim(UNIT.cyl16,1,23.8,v,1.39,2.35,1.39,brass,0,0,Math.PI/2);
    for(let i=0;i<8;i++){
      const angle=i*Math.PI/4;
      hub.box(1,23.8+.91*Math.cos(angle),v+.91*Math.sin(angle),2.32,1.08,.23,brass,angle);
    }
    for(const side of sides){
      const t=side*8;
      hub.box(t,3.55,s*50,2.73,1.66,2.73,iron)
        .box(t,9,s*50,1.21,.63,1.21,brass)
        .box(t,16,s*50,1.21,.63,1.21,brass);
      limb(hub,[t,17,s*50],[1,24,s*43],.31,.31,oak);
      limb(hub,[t,3,s*50],[0,3,s*38],.53,.53,iron);
      limb(hub,[t,3,s*50],[0,-4,s*37],.36,.36,timber);
    }
    drum.prim(UNIT.cyl16,0,0,s*5,7.2,.66,7.2,brass,Math.PI/2)
      .prim(UNIT.cyl16,0,0,s*5.4,5.9,.42,5.9,iron,Math.PI/2);
    for(let j=0;j<12;j++){
      const t=Math.PI*j/6;
      drum.box(3.77*Math.cos(t),3.77*Math.sin(t),s*5,.88,.84,.98,brass,0,0,t);
      drum.box(1.75*Math.cos(t),1.75*Math.sin(t),s*5.68,2.7,.26,.21,brass,0,0,t);
    }
    hub.box(7,13,s*6.5,3.26,19,1.6,iron).box(7,23,s*6.5,3.72,.6,2.1,brass);
    for(let j=-2;j<=2;j++){
      hub.box(7+j*.61,13,s*7.36,.58,18.46,.21,j%2?timber:oak);
      for(let k=0;k<4;k++)hub.box(7+j*.61,4.35+k*4.6,s*7.5,.16,.16,.19,brass);
    }
    hub.box(7,18.59,s*7.62,2.91,5.8,.13,red)
      .box(7,21.58,s*7.62,3.92,.26,.33,brass)
      .box(7,18.79,s*7.62,1.85,1.85,.18,brass,0,0,.785)
      .box(7,18.79,s*7.62,1.21,1.21,.2,red,0,0,.785);
    for(const level of [4.7,6,12.9,15.6,19.2,21.8]){
      hub.box(7,level,s*6.5,3.83,.46,2.2,brass).box(7,level+.32,s*6.5,3.61,.17,2.09,timber);
    }
    hub.box(5.28,9.64,s*6.5,.22,5.7,1.61,red).box(5.13,10.35,s*6.5,.13,1.04,1.04,brass,Math.PI/4)
      .box(5.04,10.35,s*6.5,.08,.66,.66,red,Math.PI/4);
    limb(hub,[7,20,s*6.5],[7,23,s*11],.3,.3,oak);
    for(const t of sides){
      limb(hub,[7,11,s*6.5],[7+t*3,5,s*6.5],.23,.23,timber);
    }
    for(let i=0;i<18;i++){
      const f=i/18,p=(i+1)/18;
      const y=(k:number)=>17.5+6*k-6*Math.sin(k*Math.PI);
      limb(hub,[7-6*f,y(f),s*(7+37*f)],[7-6*p,y(p),s*(7+37*p)],.19,.19,iron);
      hub.prim(UNIT.cyl,7-6*f,y(f),s*(7+37*f),.69,.48,.69,i%3?iron:brass,Math.PI/2);
    }
    solid(7,s*6.5,3.4,1.6,23);
    limb(hub,[7,18,s*6.5],[1,24,s*44],.18,.18,iron);
    limb(hub,[1,24,s*44],[1,24,s*56],.28,.28,iron);
    for(const x of [-8,8]){
      hub.box(x,14,s*50,.82,20,.82,timber).box(x,24,s*50,1.21,.52,1.21,brass);
      solid(x,s*50,.82,.82,24);
      limb(hub,[x,24,s*50],[1,24,s*50],.32,.32,iron);
    }
    const car=new GeoAcc();
    car.box(0,-.32,0,15,.44,16,iron)
      .prim(UNIT.ico,0,-3.3,0,17,8,17,stone)
      .prim(UNIT.cone,0,-6.3,0,11,8,11,0x584959,Math.PI);
    for(let i=-10;i<=10;i++)car.box(i*.71,-.1,0,.693,.2,16,i%2?oak:timber);
    const deck=col.addBox(0,s*50,7.5,8,0,39.7,40.17,MAT_WOOD);
    floors.push(deck);
    for(let j=0;j<18;j++){
      const t=j*Math.PI/9,x=7.36*Math.cos(t),z=7.65*Math.sin(t);
      car.prim(UNIT.ico,x,-2.66,z,3.6,4.69+hash2(j,s),3.81,j%3?stone:0x695d60,.27,t)
        .prim(UNIT.ico,x,-.74,z,3.51,1.14,3.55,j%2?0x779634:0x587837);
      for(let k=0;k<4;k++){
        const u=x+Math.cos(t)*1.13+.38*k,v=z+Math.sin(t)*1.16;
        limb(car,[u,-.66,v],[u+.11,-1.6-2.1*hash2(j,k),v],.16,.04,0x668539);
      }
    }
    for(const t of sides){
      for(const p of sides){
        const bx=t*6.1,bz=p*6.4;
        cargo.push({deck,box:col.addBox(bx,s*50+bz,.64,.64,0,40.17,41.51,MAT_WOOD)});
        car.box(bx,.67,bz,1.28,1.34,1.28,timber)
          .box(bx,.72,bz,1.39,.13,1.4,brass)
          .box(bx,.68,bz,.16,1.41,1.41,iron);
      }
      car.box(t*7.51,-2.11,0,.18,3.52,2.54,red)
        .box(t*7.62,-2.1,0,.14,1.15,1.15,brass,Math.PI/4);
      car.box(7.24*t,.54,0,.16,1.06,16,brass);
      for(const p of sides)car.box(7.24*t,1.24,p*7.6,.48,.61,.48,light);
      limb(hub,[7.24*t,4,s*50],[7.24*t,24,s*50],.12,.12,iron);
    }
    const mesh=new Mesh(car.build(),mat);
    mesh.position.z=s*50;
    group.add(mesh);moving.push(mesh);
    // Mirrored upper bridges end flush against each moving loading island.
    hub.box(0,3.89,s*34,6,.54,16,iron);
    for(let i=0;i<16;i++)hub.box(0,4.08,s*(26.5+i),6,.18,.95,i%2?timber:oak);
    col.addBox(0,s*34,3,8,0,39.62,40.17,MAT_WOOD);
    hub.box(0,13.87,s*26,5.8,.6,32,timber).box(0,13.45,s*26,6,.23,32,brass);
    col.addBox(0,s*26,2.9,16,0,49.57,50.17,MAT_WOOD);
    for(let i=10;i<42;i++){
      hub.box(0,14.08,s*i,5.9,.2,.92,i%2?oak:timber);
      if(i%4===0)for(const t of sides){
        hub.box(t*2.76,14.82,s*i,.29,1.58,.29,timber)
          .box(t*2.76,15.61,s*i,.34,.19,.34,brass);
        for(let k=0;k<4;k++)hub.prim(UNIT.cyl,t*2.76,15.31-k*.079,s*i,.47,.066,.47,0xead194);
        for(let k=0;k<4;k++)for(const y of [14.93,15.41]){
          limb(hub,[t*2.76,y-.25*Math.sin(k*.785),s*(i-k)],[t*2.76,y-.25*Math.sin((k+1)*.785),s*(i-k-1)],.068,.068,0xd8b075);
        }
      }
    }
    for(const t of sides){
      for(let j=0;j<16;j++){
        const u=j/16,p=(j+1)/16,y=(k:number)=>13.38-4.51*Math.sin(k*Math.PI);
        limb(hub,[t*2.7,y(u),s*(5+37*u)],[t*2.7,y(p),s*(5+37*p)],.15,.15,iron);
        if(j%2===0)limb(hub,[t*2.7,y(u),s*(5+37*u)],[t*2.7,13.5,s*(5+37*u)],.087,.087,timber);
      }
      hub.box(2.96*t,11.67,s*18,.15,3.31,2.17,red)
        .box(3.07*t,11.67,s*18,.11,1.17,1.17,brass,Math.PI/4);
    }
    for(const x of [-44,44]){
      const a=acc(x,s*15),z=s*15;
      a.box(x,5.66,z,7,3.45,5.6,timber).prim(UNIT.prism,x,8.48,z,8.7,2.31,7.3,red)
        .box(x,9.7,z,.24,.28,7.7,brass);
      solid(x,z,7,5.6,9.3);
      a.box(x,7.45,z,8.78,.23,7.4,timber).box(x-1.86,9,z,.84,3.43,.91,stone)
        .box(x-1.86,10.8,z,1.13,.25,1.19,iron);
      for(const t of sides){
        a.box(x+t*3.5,5.63,z,.25,1.92,3.31,silk).box(x+t*3.54,5.63,z,.32,1.57,2.96,light)
         .box(x+t*3.61,5.63,z,.24,1.68,.12,timber);
        for(const v of sides)a.box(x+t*3.39,5.71,z+v*2.77,.32,3.68,.32,iron);
      }
      for(let j=-2;j<=2;j++){
        a.box(x+j*1.26,5.87,z,.81,1.4,5.78,light).box(x+j*1.26,5.87,z,.13,1.43,5.84,iron);
      }
    }
    for(const t of sides){
      const x=t*55,z=s*80,a=acc(x,z);
      a.prim(UNIT.ico,x,24,z,41,18,41,stone).prim(UNIT.cyl,x,31,z,32,3,32,0x6d9b3b)
        .prim(UNIT.cone,x,17,z,25,28,25,stone,Math.PI)
        .box(x,36,z,7,8,9,silk).prim(UNIT.prism,x,42,z,9,5,11,red);
      for(let j=0;j<12;j++){
        const angle=j*Math.PI/6,u=x+12*Math.cos(angle),v=z+12*Math.sin(angle);
        a.prim(UNIT.ico,u,26-j%4,v,11,14+j%3,10,j%3?stone:0x695866,.21,j);
        a.prim(UNIT.ico,u,32,v,5,3,5,j%2?0x729c35:0x91b342,0,j);
        if(j%3===0)a.prim(UNIT.cone,u,35,v,4.5,8,4.5,0x306347);
      }
      for(const v of sides){
        a.box(x+v*3.5,36,z,.38,7.9,1.7,timber).box(x,36,z+v*4.56,4.8,3,.24,timber)
          .box(x,36,z+v*4.71,4.36,2.63,.15,light);
      }
      // A cable runs from the outer service hut to the winch fork.
      limb(a,[x,32,z],[7,18,s*6],.19,.19,iron);
      for(let i=0;i<14;i++){
        const u=x+t*(i-7)*2;
        a.box(u,33.72,z-9*s,.22,2.41,.24,oak);
        if(i<13)a.box(u+t,34.3,z-9*s,2.06,.28,.21,timber);
      }
      a.box(x+7*t,37,z-4*s,1.07,9,1.1,timber)
        .box(x+7*t,41,z-4*s,1.38,.47,1.36,brass);
      limb(a,[x+7*t,38,z-4*s],[x+7*t,44,z-s*14],.51,.51,timber);
      limb(a,[x+7*t,44,z-14*s],[x+7*t,37,z-s*14],.087,.087,iron);
      a.box(x+7*t,36,z-s*14,2.21,2.37,2.16,oak).box(x+7*t,36,z-s*14,2.31,.19,2.28,iron);
      for(let i=-5;i<=5;i++)a.prim(UNIT.ico,x+16*i,-16,z+7*i,58,16,54,0xecf3ff);
    }
  }
  hub.box(0,13.87,0,5.8,.6,20,timber).box(7,24,0,3,3,15,iron);
  for(const s of sides){
    for(const t of sides){
      const x=t*25,z=25*s,a=acc(x,z);
      for(let i=0;i<20;i++){
        const theta=i*Math.PI/10;
        if(Math.abs(Math.sin(theta))<.5)continue;
        const u=x+7.6*Math.cos(theta),v=z+8.7*Math.sin(theta);
        a.prim(UNIT.ico,u,-2,v,6,10+hash2(i,t)*4,6,stone,.27,i)
         .prim(UNIT.ico,u,3.66,v,5,.92,5,0x7d9f38);
        for(let k=0;k<9;k++){
          const p=u+Math.sin(k)*1.85,q=v+Math.cos(k)*1.85;
          a.prim(UNIT.ico,p,4.16,q,1.29,.78,1.45,k%2?0x638730:0x91b432,.2,k);
          if(k%3===1)a.prim(UNIT.ico,p,4.65,q,.36,.31,.34,k===1?0xffcb56:silk);
        }
      }
      const arch=x-1.5*t;
      for(const p of sides){
        const q=z+p*5.41;
        a.box(arch,8.24,q,.29,4.32,.3,timber)
          .box(arch,10.33,q,.3,.22,2.37,brass)
          .box(arch,8.2,q,.14,4,1.74,red)
          .box(arch,8.2,q,.19,1.12,1.12,silk,.785)
          .box(arch,8.2,q,.21,.72,.72,red,.785);
      }
      for(const d of sides){
        const v=z+d*3.94;
        for(let k=0;k<6;k++)a.box(arch,4.32+.79*k,v,1.36,.76,1.31,k===5?brass:stone);
        solid(arch,v,1.36,1.31,8.7);
      }
      for(let i=0;i<15;i++){
        const theta=(i+.5)*Math.PI/15;
        a.box(arch,8.6+3.94*Math.sin(theta),z+3.94*Math.cos(theta),1.45,i===7?1.64:1.18,.82,i===7?brass:i%2?stone:0xac9a93,-theta);
      }
      a.prim(UNIT.ico,x,1,z,12,7,14,stone).prim(UNIT.ico,x,3,z,10,2,11,0x76a233);
      for(let j=0;j<5;j++)a.prim(UNIT.ico,x+j*t,.5,z-6*s,3.6,9,4,stone,0,j);
      const q=z+6*s;
      a.box(x,7.44,q,.31,7.2,.33,timber)
        .box(x,10.84,q,3.4,.24,.25,brass)
        .box(x,9.06,q,2.43,3.36,.13,red)
        .box(x,9.21,q,1.16,1.16,.18,brass,0,0,Math.PI/4);
      solid(x,q,.33,.33,11);
    }
  }
  col.addBox(0,0,2.9,10,0,49.57,50.17,MAT_WOOD);
  for(let i=0;i<6;i++){
    const t=i*Math.PI/3;
    function blade(r:number,u:number):V3{
      return [-u*.36,r*Math.cos(t)-u*Math.sin(t),r*Math.sin(t)+u*Math.cos(t)];
    }
    limb(rotor,blade(1,0),blade(11.9,0),.22,.12,timber);
    for(let j=0;j<6;j++){
      const r=2.3+j*1.51,next=r+1.51;
      const a=blade(r,0),b=blade(next,0),c=blade(next,.29*next),d=blade(r,.29*r);
      quad(rotor,a,b,c,d,j===3?red:silk);
      quad(rotor,d,c,b,a,j===3?red:silk);
      limb(rotor,c,d,.08,.08,oak);
      limb(rotor,a,d,.065,.065,oak);
    }
    limb(rotor,blade(11.41,0),blade(11.41,3.3),.11,.11,oak);
  }
  rotor.prim(UNIT.cyl16,0,0,0,3.5,2.1,3.5,brass,0,0,Math.PI/2)
    .prim(UNIT.cyl16,0,0,0,2.52,2.42,2.52,iron,0,0,Math.PI/2)
    .prim(UNIT.cyl16,0,0,0,1.53,2.91,1.53,brass,0,0,Math.PI/2);
  const gear=new Mesh(drum.build(),mat),fan=new Mesh(rotor.build(),mat);
  gear.position.set(7,altitude+17,0);fan.position.set(4.9,altitude+26,0);
  for(const {x,z,geometry:g} of pieces){
    const a=batch(x,z);
    for(let i=0;i<g.pos.length;i+=3){
      a.pos.push(g.pos[i],g.pos[i+1]+altitude,g.pos[i+2]);
      a.nor.push(g.nor[i],g.nor[i+1],g.nor[i+2]);
      a.col.push(g.col[i],g.col[i+1],g.col[i+2]);
    }
  }
  group.add(gear,fan);
  const animate=(seconds:number)=>{
    const k=winding(seconds);
    gear.rotation.z=k*4;
    fan.rotation.x=seconds*.37;
    moving.forEach((mesh,i)=>mesh.position.y=altitude+4.17+10*(i?k:1-k));
  };
  stepWindlass(col,0);animate(0);return animate;
}
