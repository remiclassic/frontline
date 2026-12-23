import {topology,mossCount,sourceCount} from './ScreeTopology';
import {BufferGeometry,Color,Float32BufferAttribute,Vector3 as V} from 'three/webgpu';
import {hash2,vnoise} from '../core/math';

export type Formation='mossLive'|'mossOpt'|'moss'|'family'|'V4opt'|'V4'|'A'|'B'|'C';
type Cut=[number,number,number,number];
type Face={n:V,h:number,rim:boolean};
const sat=(a:number)=>Math.max(0,Math.min(1,a));
const {sin,cos,abs,max,min}=Math;

// Local axes are along strike, up and out of the exposed wall. Each row
// defines a cleavage plane. The truncations are deliberate, not radial noise.
const granite:Cut[]=[
 [0,-1,0,.49],[-1,.31,.12,1.04],[1,.46,-.08,1.09],[.09,.19,1,.86],[-.14,.14,-1,.78],
 [-.8,.16,.65,1.02],[.86,.24,.66,1.03],[.72,.25,-.8,1.07],[-.67,.41,-.64,.94],
 [.23,1,.08,1.12],[-.55,.88,.42,1.23],[.11,.74,.78,1.102],
 [.83,.84,.24,1.157],[-.36,.44,.99,1.02],[-.88,.21,.6,1.05],
 [.78,.19,.94,1.054],[-.51,.91,-.38,1.19],[.1,.66,-.79,1.096]
];
const shale:Cut[]=[
 [0,-1,0,.13],[1,.57,.08,1],[-1,.23,.18,1.06],[-.04,.17,1,.84],[.1,.17,-1,.79],
 [-.84,.16,.73,1.02],[.67,.11,.8,.924],[.55,.08,-1,1.02],[-.78,.32,-.66,1.07],
 [-.107,1,.064,.43],[-.39,.97,.33,.691],[.28,.83,.72,.815],[.68,.62,-.22,.852]
];
const old:Cut[]=[
 [0,-1,0,.41],[1,.28,-.16,1.14],[-1,.19,.08,1.06],[.07,.25,1,.84],[-.09,.31,-1,.91],
 [.66,.41,.78,1.04],[-.78,.36,.58,.97],[-.59,.17,-.92,1.04],[.75,.17,-.77,1.08],
 [.35,1,.09,1.06],[-.42,1,-.04,1.14],[-.53,.68,.78,1.041],
 [.04,.69,.94,1.088],[.83,.61,-.05,1.069],[.03,.74,-.86,1.166],[-.89,.59,-.1,1.088]
];

function planes(cuts:Cut[]){
  return cuts.map(([x,y,z,d])=>{
    const n=new V(x,y,z),h=d/n.length();
    return {n:n.normalize(),h,rim:false};
  });
}
// Clip an oriented construction square against the other half spaces.
function polygon(face:Face,all:Face[]){
  const {n,h}=face,p=n.clone().multiplyScalar(h);
  const u=new V(0,1,0);
  if(abs(n.y)>.93)u.set(1,0,0);
  u.cross(n).normalize().multiplyScalar(4);
  const v=n.clone().cross(u);
  let ring=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>p.clone().addScaledVector(u,a).addScaledVector(v,b));
  for(const f of all){
    if(f===face||!ring.length)continue;
    const out:V[]=[];
    for(let k=0;k<ring.length;k++){
      const a=ring[k],b=ring[(k+1)%ring.length],x=a.dot(f.n)-f.h,y=b.dot(f.n)-f.h;
      if(x<=0)out.push(a);
      if((x<0&&y>0)||(x>0&&y<0))out.push(a.clone().lerp(b,x/(x-y)));
    }
    ring=out;
  }
  return ring;
}
function weather(planes:Face[],wear:number){
  const bevels:Face[]=[];
  planes.forEach((a,i)=>{
    const edge=polygon(a,planes);
    for(let j=0;j<i;j++){
      const b=planes[j],angle=a.n.dot(b.n);
      if(angle>.92||angle<-.87)continue;
      if(edge.filter(p=>abs(p.dot(b.n)-b.h)<1e-5).length<2)continue;
      const n=a.n.clone().add(b.n);
      const h=(a.h+b.h)/n.length()-wear*(.42+.94*hash2(i,j,32))*(1-angle);
      bevels.push({n:n.normalize(),h,rim:true});
    }
  });
  return planes.concat(bevels);
}

export function outcrop(id:'tor'|'ledge'|'scree',variant:Formation,far=false,record?:(indices:number[],moss:number,count:number)=>void){
  const pos:number[]=[],rgb:number[]=[],idx:number[]=[],normals:number[]=[];
  const cover:number[]=[],tops:number[]=[];
  const replay=variant==='mossOpt'&&!record;
  if(variant==='mossLive')variant='mossOpt';
  const compactMoss=variant==='mossOpt'&&id==='scree'&&!far;
  if(variant==='mossOpt')variant='moss';
  const fine=variant==='moss'&&id==='scree'&&!far;
  if(variant==='moss')variant='family';
  const lift:V[]=[];
  const support=variant==='family'&&id!=='tor';
  if(variant==='family')variant='V4opt';
  const optimize=variant==='V4opt'&&(id==='tor'||support)&&!far;
  if(variant==='V4opt')variant='V4';
  const rock:number[]=[];
  const refined=variant==='V4'&&id==='tor';
  if(variant==='V4')variant='C';
  const hero=id==='tor',moss=variant==='C'?.245:variant==='A'?.105:.082;
  const sculpted=refined||support;
  const distance=far?1:refined?10:hero?7:id==='ledge'?4:2;
  function add(p:V,n:V,c:Color){
    pos.push(p.z,p.y,-p.x);normals.push(n.z,n.y,-n.x);rgb.push(c.r,c.g,c.b);
    return pos.length/3-1;
  }
  function block(cuts:Cut[],size:V,origin:V,angle:number,seed:number,wear:number,depth=1){
    const source=planes(cuts),faces=far||support&&size.x<.19?source:weather(source,wear);
    const up=new V(0,1,0);
    const local=(q:V)=>q.clone().multiply(size).applyAxisAngle(up,angle).add(origin);
    for(const face of faces){
      const verts=polygon(face,faces);
      if(verts.length<3)continue;
      const center=verts.reduce((a,b)=>a.add(b),new V()).divideScalar(verts.length);
      const normal=face.n.clone().divide(size).normalize().applyAxisAngle(up,angle);
      const facet=.89+.19*hash2(seed,Math.round(91*face.n.z),12);
      function sample(q:V){
        const p=local(q),{x,y,z}=p;
        const l=vnoise(3*x+1.7*z,3.7*y-1.9*z,seed),chip=vnoise(x*16+z*6,17*y-9*z,7);
        const band=sin(38*(y-.11*x+.074*z)+2.45*l+chip);
        const joint=support?abs(q.x-.68*q.y+.39+.024*sin(14*q.y)):refined?abs(q.x-.93*q.y+.69+.018*sin(y*18)):abs(x+.29*y-.113*z+.029*sin(y*11)+.037*sin(z*7)-.232);
        const split=support?(seed===11||seed===12?sat(1-joint/.105):0):hero&&variant!=='B'?sat(1-joint/.069)*sat(3*(z+.22)):0;
        const seam=sat((.12-abs(band+.67))/.12)*sat((l-.27)*3);
        // Local exposure is shared between adjacent faces so raised growth
        // stays continuous across the cut edges.
        const rise=support?sat(q.y+.04):sat((y-.12)*1.38);
        const wet=support?vnoise(q.x*1.84+q.z*.88,q.z*2.1+q.y*1.4,seed+63):vnoise(x*4+z*2.7,z*4.3+y*3.2,67);
        const breakUp=vnoise(29*x+17*z,23*z-11*y,76);
        const exposure=support?sat(q.z*1.5)*sat(1.3-q.y):refined?sat((z-.12)*2.8)*sat((1.15-y)*4)*sat((y-.09)*3.5):0;
        const stipple=sculpted?vnoise(x*54+z*29,y*51-z*42,83):.5;
        const growth=sat((wet*.54+chip*.22+breakUp*.24+(support?.31:.33)*rise+(support?.09:.18)*split-.19*exposure+(stipple-.5)*.13+moss-.948)*8.6)
          *(support?sat(q.y*2+.22):sat(y*3.6+.34))*depth;
        const thickness=growth*(.005+.01*breakUp);
        const erosion=(l-.5)*.035+(chip-.5)*.014-(sculpted?.027:.092)*split-.009*seam;
        p.addScaledVector(new V(q.x*.66,q.y+.27,q.z*.66).normalize(),(erosion+thickness)*min(1,size.x));
        const c=new Color(seed%3===0?0x97875e:0xb9a578).lerp(new Color(0xe1d299),.41*l+.15*chip);
        c.multiplyScalar((.61+.55*sat((y+.06)*2.4))*facet*(face.rim?1.17:1)*(.94+.071*band+.13*chip-.43*split-.11*seam));
        if(refined){
          // Pale freshly cleaved feldspar, dark oxidized return below the lip.
          const light=seed===2?sat((normal.y-.13)*2.7)*sat(normal.z*2.4):0;
          c.lerp(new Color(0xffc47b),light*(.38+.26*l));
          c.multiplyScalar((1+light*(.21+.23*chip+.09*band))*(1-.64*split)*(seed===8?.77:1));
        }
        if(support){
          const glint=sat((normal.y-.07)*2.5)*sat(normal.z*2.2)*sat(1.14-normal.y);
          const shade=seed===12?.79:seed===13?.86:1;
          c.lerp(new Color(0xffc47b),glint*(.44+.26*l));
          c.multiplyScalar((1+.43*glint)*(1-.55*split)*shade*(id==='scree'?1.3:1));
        }
        const bed=new Color(0x506421).lerp(new Color(0xc7c647),sat(.02+breakUp*.97+.13*normal.y));
        if(sculpted)bed.multiplyScalar(.66+.55*stipple+.23*growth);
        const raised=(hero||support)&&!far;
        c.lerp(bed,growth*(sculpted?.49:raised?.29:.89));
        const k=add(p,normal,c);
        if(raised){
          cover[k]=growth;
          if(fine)lift[k]=new V(q.x,q.y+.45,q.z).normalize().multiplyScalar(size.x);
          else if(growth>.39){
            const cushion=sculpted?sat((growth-.39)*2.2)**.65:1;
            const top=p.clone().addScaledVector(new V(q.x,q.y+.45,q.z).normalize(),cushion*(support?size.x:1)*(sculpted?.006+.012*breakUp+.006*stipple:.009+.026*breakUp));
            tops[k]=add(top,normal,bed);
          }
        }
        const fringe=sculpted&&growth>.4&&growth<.72&&normal.y>.15;
        if(!far&&(!support||size.x>.3&&hash2(k,seed,45)>.55)&&(fringe?hash2(k,seed,51)>.67:growth>.76&&normal.y>.43&&hash2(k,seed,51)>.963)){
          const r=fringe?.009+.014*stipple:.023+.036*breakUp;
          for(let j=0;j<4;j++){
            const a=j*2.4+k,side=new V(-sin(a),0,cos(a)),toe=p.clone().addScaledVector(normal,fringe?-.003:-.014);
            const tip=p.clone().add(new V(r*cos(a),r*(1+.29*j),r*sin(a)));
            if(fringe)tip.addScaledVector(normal,.013);
            const b=add(toe.clone().addScaledVector(side,-.012),normal,bed);
            add(tip,normal,bed.clone().multiplyScalar(1.45));
            add(toe.addScaledVector(side,.012),normal,bed);
            idx.push(b,b+1,b+2,b+2,b+1,b);
          }
        }
        return k;
      }
      // Fan tessellation uses identical subdivisions on shared edges.
      const count=support&&!far?(size.x<.13?1:size.x<.3?3:seed===13?3:5):refined&&!far&&seed!==2?7:distance;
      const apex=sample(center);
      for(let j=0;j<verts.length;j++){
        const a=verts[j],b=verts[(j+1)%verts.length];
        // Preserve the source samples for the moss contour and blade seeds.
        // Only the underlying stone uses a coarser radial fan.
        const stride=seed===2&&normal.z>.55&&normal.y>.3&&!face.rim?1:2;
        let row=[apex],inner=row;
        for(let m=1;m<=count;m++){
          const next:number[]=[];
          for(let k=0;k<=m;k++){
            next.push(sample(center.clone().lerp(a.clone().lerp(b,k/m),m/count)));
            if(k>0)idx.push(row[k-1],next[k-1],next[k]);
            if(k>0&&k<m)idx.push(row[k-1],next[k],row[k]);
          }
          if(optimize&&(m===count||m%stride===0&&m<count)){
            // Stitch sparse rings to the full perimeter shared by adjacent faces.
            const outer=m===count?next:next.filter((_,i)=>i%stride===0);
            let i=0,j=0;
            while(i<inner.length-1||j<outer.length-1){
              if(i===inner.length-1||(j+1)*(inner.length-1)<=(i+1)*(outer.length-1)){
                rock.push(inner[i],outer[j],outer[++j]);
              }else{
                rock.push(inner[i],outer[j],inner[++i]);
              }
            }
            inner=outer;
          }
          row=next;
        }
      }
    }
  }
  if(support){
    // The return is stepped down and back along the same dipping joint.
    function cleave(width:number,height:number,length:number,base:number,angle:number){
      const size=new V(width,height,length);
      block([...old,[1,-.68,0,-.402],[-.32,.77,.88,.982]],size,new V(0,base,0),angle,11,.036);
      block([...old,[-1,.68,0,.375]],size,new V(.007,base-height*.061,-length*.075),angle,12,.024);
    }
    if(id==='ledge'){
      block(shale,new V(.63,.68,.58),new V(0,.01,0),.56,13,.05,.85);
      cleave(.53,.426,.485,.218,.85);
    }else{
      cleave(.25,.205,.22,0,.06);
      block([...granite,[-.49,.64,.74,.85]],new V(.165,.156,.15),new V(.292,.004,.069),-.53,14,.036,.71);
      for(const [x,z,r,a] of [[-.34,.07,.117,2.31],[.14,-.22,.083,.62],[-.22,.24,.052,2.92]]){
        block(shale,new V(r,r*.86,r*.86),new V(x,0,z),a,15,.03,.28);
      }
    }
  }else if(id==='ledge'){
    block(shale,new V(.61,.98,.62),new V(0,.02,0),.84,5,.055);
    block(shale,new V(.49,.55,.47),new V(-.035,.38,-.025),.74,7,.04,.76);
  }else if(id==='scree'){
    for(const [k,x,z,r] of [[0,0,0,.257],[1,-.34,.07,.117],[2,.29,.086,.165],[3,.14,-.22,.083],[4,-.22,.24,.052]]){
      block(k%2?shale:granite,new V(r,r*.84,r*.9),new V(x,0,z),k*2.31,k,.047,.4);
    }
  }else if(variant==='A'){
    block([...granite,[1,.29,.05,.355]],new V(1.04,1.03,1),new V(0,0,0),.06,5,.038);
    block([...granite,[-1,-.29,-.05,-.354]],new V(1.03,.94,1),new V(.007,.005,-.015),.06,6,.026);
    block(shale,new V(.45,.88,.47),new V(.69,-.06,.43),-.3,1,.046,.51);
  }else if(variant==='B'){
    block(shale,new V(1.13,1.23,1.07),new V(0,-.06,0),-.13,3,.051);
    block(shale,new V(1.03,.92,.97),new V(-.038,.36,.01),-.09,6,.035);
    block(shale,new V(.84,.96,.79),new V(.076,.682,-.082),.18,1,.064);
  }else if(refined){
    // A sloping break through C. Recess the right cheek to expose the return.
    block([...old,[1,-.93,0,-.696],[-.32,.77,.88,.982],[-.16,.38,1,.883]],new V(1,1.04,1),new V(-.083,.012,0),-.13,2,.035);
    block([...old,[-1,.93,0,.684]],new V(1,1.04,1),new V(-.083,-.015,-.062),-.13,8,.029);
    block(granite,new V(.53,.63,.44),new V(.638,-.034,.34),.3,4,.059);
  }else{
    block(old,new V(1,1.04,1),new V(-.083,.012,0),-.13,2,.068);
    block(granite,new V(.53,.63,.44),new V(.638,-.034,.34),.3,4,.059);
  }
  // Trace the edge of a living mat through the triangular grid. The lip
  // folds into the rock at the moisture contour instead of fading to green.
  if(fine){
    // Refine only long edges in the damp transition zone. Evaluate noise in
    // object space so adjacent faces agree even across a hard normal seam.
    const wetness=cover.slice();
    const midpoints=new Map<number,number>();
    function edge(a:number,b:number){
      const lo=min(wetness[a],wetness[b]),hi=max(wetness[a],wetness[b]);
      if(lo>.72||hi<.115)return 0;
      return (pos[a*3]-pos[b*3])**2+(pos[a*3+1]-pos[b*3+1])**2+(pos[a*3+2]-pos[b*3+2])**2;
    }
    function midpoint(a:number,b:number){
      const key=min(a,b)*1048576+max(a,b);
      const cached=midpoints.get(key);
      if(cached!==undefined)return cached;
      const k=pos.length/3;
      for(const arr of [pos,normals,rgb])for(let j=0;j<3;j++)arr.push((arr[3*a+j]+arr[3*b+j])*.5);
      wetness[k]=(wetness[a]+wetness[b])*.5;
      lift[k]=lift[a].clone().lerp(lift[b],.5);
      midpoints.set(key,k);
      return k;
    }
    function trace(a:number,b:number,c:number){
      const ab=edge(a,b),bc=edge(b,c),ca=edge(c,a);
      const longest=max(ab,bc,ca);
      if(longest<=.025**2){idx.push(a,b,c);return;}
      if(longest===bc)[a,b,c]=[b,c,a];
      else if(longest===ca)[a,b,c]=[c,a,b];
      const m=midpoint(a,b);
      trace(a,m,c);trace(m,b,c);
    }
    // The compact stone fan remains untouched. Only the moss uses these samples.
    idx.length=0;
    for(let i=0;i<rock.length;i+=3)trace(rock[i],rock[i+1],rock[i+2]);
    const end=pos.length/3;
    for(let k=0;k<end;k++){
      if(wetness[k]===undefined)continue;
      // add() converts from local strike coordinates to mesh coordinates.
      const p=new V(-pos[3*k+2],pos[3*k+1],pos[3*k]),{x,y,z}=p;
      const curl=vnoise(45*x+23*y,48*z-31*y,511);
      const fleck=vnoise(119*x-81*z,131*y+77*z,367);
      const g=cover[k]=sat(wetness[k]+.62*(curl-.5)+.32*(fleck-.5)-.025);
      if(g<=.39)continue;
      const n=new V(-normals[3*k+2],normals[3*k+1],normals[3*k]);
      const fullness=sat((g-.39)*2.7)**.62;
      const tint=new Color(0x455921).lerp(new Color(0xb6c34b),sat(.22+.41*curl+.35*fleck+.1*n.y));
      tint.multiplyScalar(.61+.47*fullness+.16*fleck);
      tops[k]=add(p.addScaledVector(lift[k],fullness*(.012+.016*fleck+.008*curl)),n,tint);
    }
  }
  const rimStart=pos.length/3;
  const substrateEnd=idx.length;
  if((hero||support)&&!far){
    const end=idx.length;
    for(let j=0;j<end;j+=3){
      const ring:number[]=[];
      for(let i=0;i<3;i++){
        const a=idx[j+i],b=idx[j+(i+1)%3];
        if(cover[a]===undefined)break;
        const on=cover[a]>.39;
        if(on)ring.push(tops[a]);
        if(on!==(cover[b]>.39)){
          const t=(.39-cover[a])/(cover[b]-cover[a]);
          const k=pos.length/3,ink=3*tops[on?a:b];
          for(let l=0;l<3;l++){
            pos.push(pos[3*a+l]+t*(pos[3*b+l]-pos[3*a+l])-normals[3*a+l]*(fine?.00035:.002));
            normals.push(normals[3*a+l]);rgb.push(rgb[ink+l]*.64);
          }
          ring.push(k);
        }
      }
      for(let i=2;i<ring.length;i++)idx.push(ring[0],ring[i-1],ring[i]);
    }
  }
  let matIndices=idx.length-substrateEnd;
  if(optimize){
    // Keep the original raised mat and tufts, discard the dense substrate.
    for(let i=0;i<idx.length;i+=3){
      if(cover[idx[i]]===undefined)rock.push(idx[i],idx[i+1],idx[i+2]);
    }
    if(compactMoss&&replay&&pos.length/3===sourceCount){
      // Reuse the exact surviving source indices. Vertex positions, normals,
      // colors and moss heights still come from the procedural samples above.
      const bytes=atob(topology);
      rock.length=bytes.length/2;
      for(let i=0;i<rock.length;i++)rock[i]=bytes.charCodeAt(2*i)|(bytes.charCodeAt(2*i+1)<<8);
      matIndices=mossCount;
    }else if(compactMoss){
      const offset=rock.length-matIndices;
      const stone=reduceInterior(rock.slice(0,offset),pos,normals,rgb,1100,cover);
      const mat=reduceInterior(rock.slice(offset),pos,normals,rgb,5018-stone.length/3,undefined,rimStart);
      rock.length=0;
      rock.push(...stone,...mat);
      matIndices=mat.length;
      record?.(rock,matIndices,pos.length/3);
    }
    const remap=new Int32Array(pos.length/3).fill(-1);
    let used=0;
    for(const v of rock)remap[v]=0;
    for(let v=0;v<remap.length;v++){
      if(remap[v]<0)continue;
      remap[v]=used;
      for(const a of [pos,normals,rgb])for(let k=0;k<3;k++)a[used*3+k]=a[v*3+k];
      used++;
    }
    pos.length=normals.length=rgb.length=3*used;
    idx.length=0;
    for(const v of rock)idx.push(remap[v]);
  }
  const g=new BufferGeometry();
  if(sculpted)g.userData.mossIndices=matIndices;
  g.setAttribute('position',new Float32BufferAttribute(pos,3));
  g.setAttribute('normal',new Float32BufferAttribute(normals,3));
  g.setAttribute('color',new Float32BufferAttribute(rgb,3));g.setIndex(idx);
  g.computeBoundingBox();g.computeBoundingSphere();return g;
}

// Weld repeated fan samples within a single face. Open edges include both
// hard stone creases and the raised moss contour and must never move.
function reduceInterior(indices:number[],pos:number[],normals:number[],rgb:number[],target:number,cover?:number[],rimStart=Infinity){
  const weld=new Map<string,number>();
  const points=new Map<number,V>();
  const incident=new Map<number,Set<number>>();
  const faces:number[][]=[];
  function vertex(i:number){
    const key=[...pos.slice(i*3,i*3+3),...normals.slice(i*3,i*3+3)].map(Math.fround).join();
    const known=weld.get(key);
    if(known!==undefined)return known;
    weld.set(key,i);
    points.set(i,new V().fromArray(pos,3*i));
    incident.set(i,new Set());
    return i;
  }
  for(let i=0;i<indices.length;i+=3){
    const tri=indices.slice(i,i+3).map(vertex);
    for(const a of tri)incident.get(a)!.add(faces.length);
    faces.push(tri);
  }
  function neighbors(a:number){
    const ring=new Set<number>();
    for(const f of incident.get(a)!)for(const b of faces[f])if(b!==a)ring.add(b);
    return ring;
  }
  const fixed=new Set<number>();
  for(const [a,fan] of incident){
    const uses=new Map<number,number>();
    for(const f of fan)for(const b of faces[f])if(a!==b)uses.set(b,(uses.get(b)??0)+1);
    if([...uses.values()].some(n=>n!==2))fixed.add(a);
  }
  const normal=([a,b,c]:number[])=>new V().subVectors(points.get(b)!,points.get(a)!)
    .cross(new V().subVectors(points.get(c)!,points.get(a)!));
  const candidates:{a:number,b:number,cost:number}[]=[];
  for(const a of points.keys()){
    // A collapse directly under the fringe can bury its unchanged vertices.
    if(fixed.has(a))continue;
    const contact=cover&&[a,...neighbors(a)].some(i=>cover[i]>.24);
    for(const b of neighbors(a)){
      let cost=points.get(a)!.distanceToSquared(points.get(b)!);
      if(contact){
        const delta=points.get(b)!.clone().sub(points.get(a)!);
        if([...incident.get(a)!].some(f=>abs(normal(faces[f]).normalize().dot(delta))>.0006))continue;
      }
      for(let k=0;k<3;k++)cost+=.001*(rgb[a*3+k]-rgb[b*3+k])**2;
      if(b>=rimStart)cost*=8;
      candidates.push({a,b,cost});
    }
  }
  candidates.sort((x,y)=>x.cost-y.cost);
  let remaining=faces.length;
  for(const {a,b} of candidates){
    if(remaining<=target)break;
    const fan=incident.get(a)!,dest=incident.get(b)!;
    if(!fan.size||!dest.size)continue;
    const ring=neighbors(a);
    if(!ring.has(b)||[...neighbors(b)].filter(v=>ring.has(v)).length!==2)continue;
    const changed=[...fan].filter(f=>!dest.has(f));
    if(changed.length!==fan.size-2)continue;
    // Three lip vertices alone form a triangle underneath the rock.
    if(b>=rimStart&&changed.some(f=>faces[f].every(v=>v===a||v>=rimStart)))continue;
    // Reject folds and large changes to the local surface.
    if(changed.some(f=>{
      const tri=faces[f],before=normal(tri),after=normal(tri.map(v=>v===a?b:v));
      return before.dot(after)<=.76*before.length()*after.length();
    }))continue;
    for(const f of fan){
      const tri=faces[f];
      if(dest.has(f)){
        for(const v of tri)if(v!==a)incident.get(v)!.delete(f);
        faces[f]=[];
      }else{
        tri[tri.indexOf(a)]=b;
        dest.add(f);
      }
    }
    fan.clear();
    remaining-=2;
  }
  return faces.flat();
}
