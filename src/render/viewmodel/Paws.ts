import * as T from 'three/webgpu';
import { GeoAcc } from '../../world/Geo';
import { loft, ring, shade, tri, type V3 } from '../creatures/Sculpt';
import type { CharacterId } from '../creatures/Fox';
import { closed, metres, wardrobe } from './Tailoring';
import type { Grip } from './Poses';
import type { UndeadSkin } from '../../core/HollowNight';
import { grave } from './GraveBracer';

type Path = V3[];
const across = new T.Vector3(0,1,0), along = new T.Vector3(0,0,1);

// Parallel cross-sections perpendicular to each joint's bisecting tangent.
// Fixed topology lets the GPU interpolate the authored finger poses.
function digit(a: GeoAcc, path: Path, axis:T.Vector3, r:number, hide:number, tip:number, heavy:boolean, undead?:UndeadSkin,rows?:number[]) {
  const points=path.map(p=>new T.Vector3(...p));
  const gilded=undead==='graveking';
  const radii=gilded?[1.1,1.04,.91,1.04,.92,1.05,.9,.95,.61]:[1.1,1.09,.96,.94,1,.97,1.01,.94,.67];
  const sections=points.map((p,i)=>{
    const t=new T.Vector3().subVectors(points[Math.min(i+1,8)],points[Math.max(i-1,0)]).normalize();
    const v=new T.Vector3().crossVectors(t,axis).normalize();
    const u=new T.Vector3().crossVectors(v,t);
    return Array.from({length:8},(_,j)=>{
      const angle=(j+.5)*Math.PI/4, radius=radii[i]*r;
      return p.clone().addScaledVector(u,Math.cos(angle)*radius).addScaledVector(v,Math.sin(angle)*radius*1.09).toArray() as V3;
    });
  });
  const palette=gilded?[hide,grave.gold,grave.fire,grave.light,grave.fire,grave.gold,grave.bronze,tip]:
    undead?[hide,0x9aafa5,0x2e7a75,0xd8d9bc,0x73ffdd,0xb9cbb5,0x619993,tip]:
    [shade(hide,1.11),hide,shade(hide,.63),heavy?shade(hide,1.13):hide,shade(hide,.66),shade(hide,1.1),shade(tip,.78),tip];
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){
    const k=(j+1)%8,p=sections[i],q=sections[i+1],c=palette[i];
    tri(a,p[j],p[k],q[j],c);tri(a,p[k],q[k],q[j],c);
    rows?.push(i,i,i+1,i,i+1,i+1);
    if(i===0)tri(a,p[k],p[j],path[0],hide);
    if(i===0)rows?.push(0,0,0);
    if(i===7){
      const end=points[8].clone().sub(points[7]).setLength(r*.28).add(points[8]);
      tri(a,q[j],q[k],end.toArray() as V3,shade(tip,.95));
      rows?.push(8,8,8);
    }
  }
  // Raised binding at the end of each leather finger and a small inset
  // nail on the distal pad. The same local frame travels with the joint.
  const t=points[8].clone().sub(points[6]).normalize();
  const v=new T.Vector3().crossVectors(t,axis).normalize();
  const u=new T.Vector3().crossVectors(v,t);
  const band=(f:number,scale:number)=>sections[6].map(p=>new T.Vector3(...p)
    .sub(points[6]).multiplyScalar(scale).add(points[6]).addScaledVector(t,r*f).toArray() as V3);
  loft(a,[band(-.25,1.03),band(-.12,1.08),band(.075,1.07),band(.12,.98)],gilded?grave.iron:shade(hide,.78));
  const center=points[7].clone().lerp(points[8],.39);
  const nail=(h:number,scale:number)=>Array.from({length:8},(_,i)=>{
    const rad=(i+.5)*Math.PI/4;
    return center.clone().addScaledVector(v,r*h).addScaledVector(u,Math.sin(rad)*scale*r*.53)
      .addScaledVector(t,Math.cos(rad)*scale*r*.59).toArray() as V3;
  });
  loft(a,[nail(.68,1),nail(.99,1),nail(1.04,.86)],shade(tip,.65),{capEnd:false});
  loft(a,[nail(1.04,.86),nail(1.07,.74)],gilded?grave.fire:shade(tip,1.1),{capEnd:true});
  if(rows)while(rows.length<a.vertexCount)rows.push(8);
}

export interface Paw {
  geometry:T.BufferGeometry; wrist:T.Vector3; restWrist:T.Vector3;
  joints:T.Vector3[]; openJoints:T.Vector3[]; targets:T.Vector3[][];
}
export function paw(id: CharacterId, grip:Grip,leather?:number,reach?:Paw,undead?:UndeadSkin,coat?:number):Paw {
  const gilded=undead==='graveking';
  const w=wardrobe[id],hide=leather??(gilded?grave.leather:w.hide),size=w.paw, heavy=size>1.02;
  const upright=grip==='wrap'||grip==='small'||grip==='cup';
  const cup=grip==='cup',small=grip==='small',brace=grip==='brace';
  const tip=gilded?grave.light:undead?0x94ffdd:coat??(id==='owl'?w.lining:id==='badger'?0xbf6d3e:id==='rabbit'?0xd19273:w.fur);
  // The underside grip crosses the stock. Bring the heel back under the
  // thumb so a broadside presentation doesn't point the cuff at the grip.
  const under=brace||grip==='barrel';
  const wrist:V3=upright?[-4,-17,cup?78:73]:under?[43,-37,57]:[26,-29,77];
  const palm=new GeoAcc(), dark=shade(hide,.64), raised=shade(hide,1.12);
  const section=(x:number,y:number,z:number,rx:number,ry:number)=>ring('z',[x,y,z],rx*size,ry*size,10);
  const palmSections=upright?
    [section(13,-1,-14,11,33),section(16,0,1,17,44),section(18,0,23,20,44),section(9,-6,39,26,39),section(-4,-10,56,31,34),section(...wrist,30,31),section(-4,-16,wrist[2]+12,22,22)]:
    [section(9,6,-46,12,17),section(12,3,-31,17,26),section(14,4,-5,20,31),section(15,1,22,22,31),
      under?section(29,-15,39,28,34):section(18,-9,44,24,32),section(...wrist,30,31),
      section(wrist[0],wrist[1],wrist[2]+9,20,24)];
  loft(palm,palmSections,(_,n)=>n.x<-.2?dark:n.y>.48?raised:hide,closed);
  // Saddle leather laid over the back of the paw. The gusset bridges
  // the metacarpals, leaving four separate knuckles visible at the edge.
  const panel=(offset:number,color:number)=>{
    const pts:V3[]=upright?[[27,-18,-7],[28,21,-8],[34,33,9],[37,21,29],[36,-8,45],[33,-30,14]]:
      [[26,-8,-32],[26,19,-29],[29,30,-8],[32,24,17],[35,1,39],[32,-17,18]];
    const edge=pts.map(([x,y,z]):V3=>[x*size+offset,y*size,z]);
    const top:V3=[(heavy?43:40)*size+offset,6,7];
    loft(palm,[edge.map(([x,y,z])=>[x-10,y,z]),edge],dark);
    for(let i=0;i<edge.length;i++){
      const p=edge[i],q=edge[(i+1)%edge.length];
      const sub=(k:number,h:number):V3=>[p[0]+(q[0]-p[0])*k+h,p[1]+(q[1]-p[1])*k,p[2]+(q[2]-p[2])*k];
      tri(palm,p,q,top,color);
      for(let j=0;j<3;j++){
        const k=j/3+.04;
        loft(palm,[ring('z',sub(k,1),.68,1,4),ring('z',sub(k+.17,1),.68,1,4)],gilded?grave.bronze:shade(hide,1.32),closed);
      }
    }
  };
  panel(1,gilded?grave.iron:heavy?raised:hide);
  if(gilded){
    // Four gold ribs fan over the back of the paw into the knuckle plate.
    // They have identical topology on vertical and horizontal grips.
    for(const y of [-21,-7,7,21]){
      const rib=(x:number,f:number,z:number,r:number)=>ring('z',[x*size,y*f*size+3,z],r,r,5);
      loft(palm,[rib(32,1,upright?-5:-20,4),rib(40,.85,3,5),rib(42,.64,13,3),
        rib(38,.48,28,4)],(_,n)=>n.x>.7?grave.light:grave.gold,closed);
    }
    const seal=(x:number,r:number)=>ring('x',[x*size,4,13],r*size,r*1.35,4);
    loft(palm,[seal(37,13),seal(46,11)],grave.bronze,{capEnd:true});
    loft(palm,[seal(46,9),seal(48,7)],grave.fire,{capEnd:[51*size,4,13]});
  }else if(heavy||id==='fox'||id==='otter'){
    loft(palm,[ring('x',[37*size,6,7],11,16,4),ring('x',[43*size,6,7],9,14,4)],undead?tip:w.metal,{capEnd:[48*size,6,7]});
  }
  const a=new GeoAcc(), b=new GeoAcc(), releasing=new GeoAcc();
  const rows:number[]=[];
  const twirl=small?[new GeoAcc(),new GeoAcc()]:undefined;
  const spinJoints=twirl?.map(()=>[] as T.Vector3[]);
  const joints:T.Vector3[]=[], openJoints:T.Vector3[]=[], releaseJoints:T.Vector3[]=[];
  // All sockets share each hand's two water shapes. Both meet the same
  // cuff, even when the item used a perpendicular supporting palm.
  const water=reach?[]:[new GeoAcc(),new GeoAcc()];
  const waterJoints=water.map(()=>[] as T.Vector3[]);
  const trace=(p:Path,q:Path,axis:T.Vector3,r:number)=>{
    // The index leads a release. The ring and little fingers close first
    // on return. Keep a bent intermediate knuckle around the outside of
    // the load instead of taking a straight chord through the palm.
    const finger=joints.length/5;
    const amount=[.74,.6,.44,.28,.65][finger];
    const mid:Path=p.map(([x,y,z],i)=>{
      const [u,v,w]=q[i], k=amount*(.77+.23*i/8);
      const bow=11*Math.sin(Math.PI*Math.max(0,i-1)/7);
      return [x+(u-x)*k,y+(v-y)*k-(upright?0:bow),z+(w-z)*k-(upright?bow:0)];
    });
    for(const i of [0,2,4,6,8]){
      joints.push(new T.Vector3(...p[i]).multiplyScalar(.001));openJoints.push(new T.Vector3(...q[i]).multiplyScalar(.001));
      releaseJoints.push(new T.Vector3(...mid[i]).multiplyScalar(.001));
    }
    digit(a,p,axis,r*size,hide,tip,heavy,undead,rows);digit(b,q,axis,r*size,hide,tip,heavy,undead);
    digit(releasing,mid,axis,r*size,hide,tip,heavy,undead);
    if(twirl&&spinJoints){
      // The knuckle stays attached to the palm. The last two sections
      // run down the spin axis. Fan the other digits clear of the slide.
      const path:Path=finger===0?
        [p[0],p[1],[9,37,-26],[0,38,-39],[-17,39,-50],[-36,39,-54],[-58,39,-54],[-67,39,-54],[-74,39,-54]]:
        q.map(([x,y,z],j)=>[x+(finger===4?0:1.8*j),y-(finger===4?0:j*(finger-1)*.9),z]);
      // Clear opposite edges of the grip before the palm travels sideways.
      // Unroll the tips sideways first. Clamping their depth to a line
      // flipped the last joint through itself between the grip and fan.
      // Drop the lower three fingers together as they pass the guard.
      const base=p[0][1],y=base-(finger===0?0:12),short=finger===3?5:finger===2?2:0;
      const clear:Path=finger===4?
        [[17,4,36],[10,14,41],[0,21,46],[-8,24,50],[-18,27,55],[-28,29,58],[-37,31,59],[-45,33,57],[-52,34,53]]:
        [p[0],p[1],[9,base*.75+y*.25,-28],[3,(base+y)*.5,-39],[-8,y,-46],[-21,y,-51],[-36,y,-53],
          [-49+short*.5,y,-52],[-61+short,y-2,-49]];
      [clear,path].forEach((curve,k)=>{
        for(const j of [0,2,4,6,8])spinJoints[k].push(new T.Vector3(...curve[j]).multiplyScalar(.001));
        digit(twirl[k],curve,axis,r*size,hide,tip,heavy,undead);
      });
    }
    water.forEach((shape,loose)=>{
      // A shallow scoop for pulling, then a progressive curl from index
      // to little finger on recovery. Keep the thumb alongside the palm.
      const path:Path=q.map(([x,y,z],j)=>{
        if(j<2)return [x,y,z];
        const u=(j-1)/7,bend=u*u;
        if(finger===4)return [x-(7+9*loose)*u,y-(12+4*loose)*bend,z-(15-5*loose)*bend];
        const curl=9+finger*2+loose*(14+3.5*finger);
        return [x-curl*bend,q[0][1]+(1.5-finger)*u*(3+4*loose),z+curl*curl*bend*u/132];
      });
      for(const j of [0,2,4,6,8])waterJoints[loose].push(new T.Vector3(...path[j]).multiplyScalar(.001));
      digit(shape,path,axis,r*size,hide,tip,heavy,undead);
    });
  };
  for(let i=0;i<4;i++){
    const short=i===3?7:i===2?2:0;
    if(upright){
      const y=(1.5-i)*21*size+(i===0&&!cup?4:0), z=cup?42:small?32:34;
      const x=cup?63:small?44:49, f=z+(i===0&&!cup?12:0);
      const depth=i===0?42:i===3?43:48;
      const p:Path=cup?
        [[14,y,1],[12,y,-11],[6,y,-depth*.55],[1,y,-depth*.73],[-11,y,-depth*.86],[-23,y,-depth],[-39,y,-depth],[-54,y,-depth*.94],[-64+short,y,-depth*.81]]:
        [[14,y,1],[13,y,-13],[10,y,-f+9],[6,y,-f+4],[-4,y,-f],[-x*.53,y,-f-1],[-x+5,y,-f+5],[-x-2,y,-f+17],[-x+2,y-2,-f+37-short]];
      const q:Path=p.map(([u,v,l],j)=>[j<2?u:13-j*.42,v+(1.5-i)*j*1.1,j<2?l:-11-(j-1)*(12-short*.26)]);
      trace(p,q,across,i===3?10:11.35);
    } else {
      const z=(i-1.5)*22*size, d=grip==='carry'?55:grip==='pinch'?42:brace?71:70;
      const lift=grip==='carry'||grip==='pinch'?0:brace?16:31;
      const p:Path=[[12,8,z],[8,-3,z],[0,-10,z],[-5,-11,z],[-19,-12,z],[-d+19,-12,z],[-d+7,-12+lift*.06,z],[-d,-11+lift*.45,z],[-d+short*.42,-9+lift,z]];
      const q:Path=p.map(([u,v,l],j)=>[j<2?u:7-(j-1)*(12-short*.24),j<2?v:-4-j*1.75,l+(i-1.5)*j*1.2]);
      trace(p,q,along,i===3?10:11.4);
    }
  }
  if(upright){
    const z=cup?62:36;
    trace([[17,4,z],[10,14,z+4],[0,22,z+6],[-6,25,z+6],[-19,29,z+5],[-31,32,z+2],[-40,33,z-2],[-45,32,z-10],[-46,30,z-21]],
      [[17,4,z],[10,14,z+4],[5,24,z+4],[3,30,z+3],[1,41,z],[0,51,z-5],[-1,62,z-11],[-2,66,z-17],[-2,69,z-23]],across,13.6);
  }else{
    const h=brace?43:grip==='pinch'?35:49;
    trace([[19,3,29],[19,15,22],[17,h*.62,13],[16,h*.72,8],[14,h*.9,0],[13,h,-12],[11,h+2,-24],[10,h+4,-33],[9,h+4,-40]],
      [[19,3,29],[19,15,22],[18,26,10],[17,29,4],[17,34,-9],[16,39,-22],[15,41,-34],[14,41,-44],[13,40,-51]],across,13.8);
  }
  if(a.vertexCount!==b.vertexCount||a.vertexCount!==releasing.vertexCount)throw Error('Incompatible paw targets');
  const from=palm.vertexCount*3;
  palm.pos.push(...a.pos);palm.nor.push(...a.nor);palm.col.push(...a.col);
  const geometry=metres(palm);
  // Duplicate vertices on opposite sides of a seam share a section weight.
  const indices=new Uint16Array(palm.vertexCount*4), weights=new Float32Array(indices.length);
  const bend=[0,.78,1,1.06,1.5,1.94,2.5,3,3],span=rows.length/5;
  for(let i=0;i<palm.vertexCount;i++){
    const v=i-from/3, digit=Math.floor(v/span);
    const k=v<0?0:bend[rows[v]],lower=Math.floor(k);
    indices[i*4]=lower?digit*3+lower:0;
    indices[i*4+1]=v<0?0:digit*3+Math.min(3,lower+1);
    weights[i*4]=1-(k-lower);
    weights[i*4+1]=k-lower;
  }
  geometry.setAttribute('skinIndex',new T.BufferAttribute(indices,4));
  geometry.setAttribute('skinWeight',new T.BufferAttribute(weights,4));
  const targets=[openJoints,releaseJoints];
  if(reach)targets.push(reach.joints,reach.openJoints,...(spinJoints??[]),...reach.targets.slice(-2));
  else targets.push(...waterJoints);
  for(const attr of ['position','normal'] as const){
    const morph=(target:GeoAcc)=>{
      const data=new Float32Array(geometry.getAttribute(attr).array);
      data.set(attr==='position'?target.pos:target.nor,from);
      if(attr==='position')for(let j=from;j<data.length;j++)data[j]*=.001;
      return new T.BufferAttribute(data,3);
    };
    const attributes=[b,releasing,...water].map(morph);
    if(reach){
      const closed=reach.geometry.getAttribute(attr) as T.BufferAttribute;
      if(closed.count!==attributes[0].count)throw Error('Incompatible palm topology');
      const shapes=reach.geometry.morphAttributes[attr] as T.BufferAttribute[];
      attributes.push(closed,shapes[0]);
      if(twirl)attributes.push(...twirl.map(morph));
      attributes.push(...shapes.slice(-2));
    }
    geometry.morphAttributes[attr]=attributes;
  }
  // Reflection belongs to the mesh transform so winding and morphs stay paired.
  const restWrist=new T.Vector3(...wrist).multiplyScalar(.001);
  return {geometry,wrist:restWrist.clone(),restWrist,joints,openJoints,targets};
}
