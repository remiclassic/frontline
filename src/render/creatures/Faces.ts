import { eyes, silks, traits, type Style } from '../../core/Captain';
import { adorn, earDetail, faceDetail, jewelry, onSide, paintSkull, scarLines } from './CaptainArt';
import * as THREE from 'three/webgpu';
import type { UndeadSkin } from '../../core/HollowNight';
import type { GeoAcc } from '../../world/Geo';
import { fine, loft, quad, ring, shade, transformSince, tri, type V3 } from './Sculpt';
import type { CharacterId, FOX } from './Fox';
import { lab } from '../LivingWorld';

/** Sculpting coordinates are millimetres in the skull's local space. The paired
 * mask, lip and mandible edges belong to the skull itself, so markings follow
 * the expression through every viewing angle without intersecting decals. */
type Fur = typeof FOX;
type Pair = (a: GeoAcc, half: () => void) => void;
type Section = [depth: number, crown: number, cheek: number, mask: number, lip: number, jaw: number];
type Eye = [x: number, y: number, z: number, w: number, h: number, yaw: number, pitch: number, slope: number, amber: number];
type Portrait = {
  rows: Section[];
  eye: Eye;
  nose: [width: number, height: number, colour: number];
  neck: number;
};
const faces: Record<CharacterId, Portrait> = {
  fox: {
    rows: [
      [113,227,67,161,121,97], [63,272,115,164,108,69], [5,282,128,165,106,67],
      [-49,258,119,151,106,69], [-88,220,94,141,124,73], [-120,183,75,139,108,78],
      [-160,162,56,136,104,83], [-195,149,38,134,107,88], [-209,142,19,129,112,97],
    ],
    eye: [79,191,-88,32,15,-.74,.32,.13,0xe1942a], nose: [24,16,0x1e1314], neck: 72,
  },
  badger: {
    rows: [
      [122,219,78,148,102,89], [78,253,129,153,108,67], [13,269,149,165,105,69],
      [-47,249,135,148,106,74], [-96,217,101,137,115,74], [-135,182,78,143,105,79],
      [-174,164,63,142,101,80], [-196,147,39,135,109,93],
    ],
    eye: [83,184,-96,27,14,-.72,.35,.14,0xcc8938], nose: [36,22,0x231b20], neck: 88,
  },
  rabbit: {
    rows: [
      [105,231,71,159,112,96], [64,273,113,161,119,82], [4,287,120,161,121,74],
      [-56,273,116,154,119,76], [-98,244,97,153,120,80], [-129,201,76,148,112,86],
      [-151,171,52,149,108,91], [-166,151,23,137,117,97],
    ],
    eye: [79,198,-98,26,24,-.79,.25,-.06,0x8a5036], nose: [15,10,0x86473d], neck: 54,
  },
  otter: {
    rows: [
      [110,206,73,152,119,94], [61,232,118,158,117,78], [4,246,132,157,113,69],
      [-62,237,124,149,110,65], [-106,202,103,149,119,74], [-139,168,86,147,100,76],
      [-163,153,65,141,99,80], [-176,145,35,132,105,86],
    ],
    eye: [85,177,-109,24,18,-.76,.25,.05,0xa66432], nose: [29,17,0x221517], neck: 63,
  },
  stag: {
    rows: [
      [99,229,67,158,108,84], [51,274,98,159,112,71], [-10,282,112,153,114,67],
      [-62,251,100,145,106,67], [-110,213,76,135,101,68], [-155,189,61,133,114,75],
      [-202,167,54,137,104,78], [-245,161,46,136,107,83], [-262,145,29,132,110,90],
    ],
    eye: [82,197,-77,31,16,-.91,.26,.11,0xd69b36], nose: [30,18,0x34211c], neck: 79,
  },
  owl: {
    rows: [
      [119,225,77,172,134,109], [52,288,128,179,134,89], [-29,289,132,168,126,75],
      [-84,270,104,169,128,86], [-109,220,42,168,135,110],
    ],
    eye: [50,190,-120,40,40,-.21,.06,.12,0xf5a124], nose: [0,0,0], neck: 86,
  },
  squirrel: {
    rows: [
      [102,229,71,167,111,87], [53,275,110,171,119,83], [3,287,125,171,115,77],
      [-48,260,122,160,109,71], [-93,226,97,143,119,75], [-121,184,72,144,104,78],
      [-143,163,50,142,105,87], [-157,146,25,136,113,96],
    ],
    eye: [79,192,-90,29,24,-.79,.29,.07,0xc07734], nose: [18,12,0x34201b], neck: 58,
  },
  beaver: {
    rows: [
      [119,239,89,146,107,75], [74,266,135,155,107,65], [0,278,152,154,104,60],
      [-55,261,145,158,119,60], [-104,230,125,156,115,61], [-141,190,108,159,99,66],
      [-169,165,83,148,96,71], [-185,152,43,140,103,85],
    ],
    eye: [101,195,-111,25,18,-.78,.30,.08,0xa95b26], nose: [37,24,0x301c18], neck: 96,
  },
};
const metres = new THREE.Matrix4().makeScale(.001,.001,.001);
export const eyePivot = (id: CharacterId) => ({ y: faces[id].eye[1]/1000, h: faces[id].eye[4]/1000 });

/** The two eye normals meet on this axis. Rotate around it to keep the
 * pupils flush even on the flatter owl face. */
export function gazeAxis(id:CharacterId){
  const [x,,z,,,yaw]=faces[id].eye;
  const radius=x/Math.tan(-yaw);
  return {z:(z+radius)/1000,gain:Math.min(1,88/radius)};
}

// Record the authored ranges before mirroring. The headwear builder only
// appends vertices. Portraits and distant figures retain the complete head.
interface EyeParts { from:number; pupil:number; end:number; brow:number; count:number }
const ranges=new Map<CharacterId,EyeParts>();
const animated=new WeakMap<THREE.BufferGeometry,{skull:THREE.BufferGeometry;expression:THREE.BufferGeometry}>();

/** Separate the existing pupils, glints and brows as one rigid part. Preserve
 * every attribute including per-vertex material finish and all triangle counts. */
export function expressiveHead(id:CharacterId,head:THREE.BufferGeometry){
  const hit=animated.get(head);
  if(hit)return hit;
  const {from,pupil,end,brow,count}=ranges.get(id)!;
  const parts={skull:new THREE.BufferGeometry(),expression:new THREE.BufferGeometry()};
  const n=head.attributes.position.count;
  const selected=new Uint8Array(n);
  for(const offset of [0,count]){
    selected.fill(1,pupil+offset,end+offset);
    selected.fill(1,brow+offset,from+count+offset);
  }
  const moving=selected.reduce((a,b)=>a+b,0);
  for(const [name,attr] of Object.entries(head.attributes)){
    const stride=attr.itemSize,base=new Float32Array((n-moving)*stride),feature=new Float32Array(moving*stride);
    let fixed=0,live=0;
    for(let i=0;i<n;i++)for(let j=0;j<stride;j++){
      const value=attr.array[i*stride+j];
      if(selected[i])feature[live++]=value;
      else base[fixed++]=value;
    }
    parts.skull.setAttribute(name,new THREE.BufferAttribute(base,stride));
    parts.expression.setAttribute(name,new THREE.BufferAttribute(feature,stride));
  }
  animated.set(head,parts);
  return parts;
}
const ink = 0x201417;

// Record the actual sculpt landmarks. Every triangle incident on one of
// these points has the same weight, including the mirrored cheek.
const jawWeights=new Map<CharacterId,Map<number,number>>();
const jawKey=(x:number,y:number,z:number)=>
  Math.round(Math.abs(x)*10)+4096*(Math.round(y*10)+4096*Math.round(z*10));
const speechHeads=new WeakMap<THREE.BufferGeometry,THREE.BufferGeometry>();
/** Camp close-ups can move the lower lip without adding a draw or changing
 * the batched battlefield mesh. Only the displacement field is new. */
export function speakingHead(id:CharacterId,skull:THREE.BufferGeometry) {
  const shared=speechHeads.get(skull);
  if(shared)return shared;
  const weights=jawWeights.get(id)!;
  const head=new THREE.BufferGeometry(),p=skull.attributes.position;
  // Three bakes the morph texture width into the vertex shader. In the
  // lab a new species walking into view could synchronously compile an
  // entire ink pipeline on WebGL. Share one width across the camp cast.
  // Only the position and jaw buffers need padding. Never draw the tail
  // or change the original shared skull / battlefield attributes.
  const width=lab && p.count<2048 ? 2048 : p.count;
  for(const [name,attr] of Object.entries(skull.attributes))head.setAttribute(name,attr);
  if(width!==p.count) {
    const padded=new Float32Array(width*3);
    padded.set(p.array);
    for(let i=p.count;i<width;i++)padded.copyWithin(i*3,0,3);
    head.setAttribute('position',new THREE.BufferAttribute(padded,3));
    head.setDrawRange(0,p.count);
  }
  const shift=new Float32Array(width*3);
  for(let i=0;i<p.count;i++) {
    const k=weights.get(jawKey(p.getX(i)*1000,p.getY(i)*1000,p.getZ(i)*1000));
    if(!k)continue;
    shift[i*3+1]=-.031*k;
    shift[i*3+2]=.006*k;
  }
  head.morphTargetsRelative=true;
  head.morphAttributes.position=[new THREE.BufferAttribute(shift,3)];
  head.morphAttributes.position[0].name='Jaw';
  head.computeBoundingSphere();
  speechHeads.set(skull,head);
  return head;
}

function skull(a: GeoAcc, id: CharacterId, F: Fur, pair: Pair) {
  const { rows, nose: [nw,nh,pad], neck } = faces[id];
  const owl = id === 'owl', stag = id === 'stag', badger = id === 'badger';
  const end = rows.length - 1, [z,,,y] = rows[end];
  const long = id === 'fox' || stag;
  const jaw=fine()?new Map<number,number>():undefined;
  if(jaw){
    jawWeights.set(id,jaw);
    if(owl)jaw.set(jawKey(0,118,-148),.39);
  }
  const blaze=badger?F.style?.blaze:undefined;
  const blazeWidth=blaze==='broad'?.62:blaze==='narrow'?.16:blaze==='split'?.54:.37;
  const stripes = [badger ? F.white : F.furL, F.fur, badger ? F.furD : F.fur, F.white, F.white, F.whiteD, F.whiteD];
  pair(a, () => {
    let prev: V3[] = [];
    rows.forEach(([d,c,w,m,s,b],i) => {
      const front = i >= end - 3;
      const crease = !owl && front ? i === end - 3 ? 1 : 4 : 0;
      const section: V3[] = [
        [0,c,d], [w*(badger ? blazeWidth : .45),c-(c-m)*.12,d], [w*.83,m+(c-m)*.55,d],
        [w,m,d], [w*(front ? .91 : .94),s,d], [w*(front ? .91 : .94),s-crease,d], [w*.61,b+(s-b)*.24,d], [0,b,d],
      ];
      if(jaw&&crease){
        const hinge=[1,.66,.28,.04][end-i];
        jaw.set(jawKey(...section[5]),hinge*.74);
        jaw.set(jawKey(...section[6]),hinge*.9);
        jaw.set(jawKey(...section[7]),hinge);
      }
      // Keep the top of Bramble's blaze continuous to the pad, and spread
      // the upper lip into a velvety cushion beneath the shorter noses.
      if (front && (!long || i > end - 2)) section[2][1] += 4;
      // Hollow the brow plane to receive the bevel of the socket.
      if (!owl) section[2][0] -= 11*Math.max(0,1-Math.abs(d-faces[id].eye[2])/52);
      const order = fine() ? [0,1,2,3,4,5,6,7] : [0,badger ? 1 : 2,3,7];
      for (let j=1; j<order.length; j++) {
        const l=order[j-1], r=order[j], A=section[l], B=section[r];
        let colour = stripes[l];
        if (badger && l===1 && i>=end-1) colour=F.white;
        if (l===2 && i>=end-1 && !long) colour=F.white;
        if (l>=3 && i<2 && !owl) colour=F.furD;
        if (l===4 && crease && i>end-3) colour=ink;
        if (!i) tri(a,[0,m,d+22],B,A,F.furD);
        else quad(a,prev[l],prev[r],B,A,colour);
        if (i===end) {
          // The two planes of the upper lip meet under the nose. Place
          // a small rise at the centre of the smile, then round the chin.
          const mid:V3=[0,s+5,d-6], pad:V3=[w*.57,m-10,d-11];
          if (fine() && !owl && l<4) {
            tri(a,pad,A,B,F.white);
            if (!l) tri(a,mid,A,pad,F.white);
            if (r===4) tri(a,mid,pad,B,F.white);
          } else if(jaw&&!owl){
            // Distinct upper/lower lip centres keep the mouth lined when
            // the jaw opens. The upper muzzle, whiskers and teeth stay put.
            const lower:V3=[0,s+4,d-6];
            jaw.set(jawKey(...lower),1);
            if(l===4)quad(a,mid,A,B,lower,ink);
            else tri(a,lower,A,B,F.white);
          } else tri(a,mid,A,B,l===4 ? ink : F.white);
        }
      }
      prev=section;
    });
  });
  const height = stag ? 138 : 113;
  loft(a,[ring('y',[0,-34,21],neck*1.09,neck,8),ring('y',[0,height,stag ? 35 : 20],neck,neck*1.18,8)],
    (_,normal)=>normal.z<-.6 ? F.whiteD : F.fur);
  const furEnd=a.vertexCount;
  if (owl) return furEnd;
  // Planed nose leather with a shallow central cleft, broad at the bridge.
  const nose = (d:number, k:number): V3[] => [[0,y+nh*k,d], [nw*.78*k,y+nh*k*.69,d], [nw*k,y,d],
    [0,y-nh*k,d], [-nw*k,y,d], [-nw*.78*k,y+nh*k*.69,d]];
  loft(a, [nose(z+10,1),nose(z-15,.87)], (_,n)=>n.y>.5 ? shade(pad,1.14) : pad, {capEnd:[0,y-1,z-18]});
  if (!fine()) return furEnd;
  pair(a,()=>{
    // Rimmed nostril.
    tri(a,[nw*.21,y+.15*nh,z-18],[nw*.49,y+.43*nh,z-17],[nw*.75,y,z-16],0x100d0c);
    const [, , , ,smile]=rows[end];
    tri(a,[0,smile+5,z-7],[0,y,z-8],[2,y,z-9],ink);
    // Tapering locks with wide roots buried inside the cheek planes.
    const lock = (w:number, t:number, v:number, tip:V3, colour:number) => {
      const root: V3[]=[[w*.63,t+v,-64],[w,t+v*.6,-18],[w,t-v*.45,0],[w*.62,t-v,7],[w*.58,t,61]];
      for(let j=0; j<root.length; j++) tri(a,root[j],tip,root[(j+1)%root.length],colour);
    };
    const w=rows[2][2];
    if (id==='fox' || badger || id==='squirrel') {
      lock(w,155,33,[w*(badger?1.06:1.29),166,66],F.fur);
      lock(w,134,37,[w*(badger?1.12:1.36),139,56],F.white);
      lock(w,111,30,[w*(badger?1.04:1.20),105,66],F.whiteD);
    } else if (id==='rabbit') {
      lock(w,141,29,[w*1.16,138,52],F.white);
      lock(w,120,26,[w*1.11,107,53],F.whiteD);
    } else if (stag) {
      lock(w,107,34,[82,39,65],F.furD);
    }
    if (id==='rabbit' || id==='squirrel' || id==='otter' || id==='beaver') {
      const [, ,w,m]=rows[end-1];
      const len = id==='otter' ? 88 : 54;
      for (const k of [-1,1]) {
        // Sink the whisker roots into the pad where the muzzle tapers.
        const x=w*.65, h=m-18+k*6;
        const A:V3=[x,h-1.4,z+10], B:V3=[x,h+1.4,z+10], T:V3=[w*.83+len,h+k*17,z+4];
        tri(a,A,B,T,F.white); tri(a,A,T,B,F.whiteD);
      }
    }
  });
  return furEnd;
}

/** Eye rims slope back into the skull. The pupil and lid share one local basis,
 * including the roll of the outer corner, so the lid covers the coloured iris. */
function orbit(a: GeoAcc,id: CharacterId,F: Fur,pair: Pair,closed=false,start=0,undead?:UndeadSkin) {
  const [x,y,z,w,h,ry,rx,rz,iris] = faces[id].eye;
  const molten=undead==='graveking';
  const owl=id==='owl', soft=id==='rabbit'||id==='squirrel'||id==='otter';
  const side = soft || owl ? .71 : .53;
  const lens = (sx:number,sy:number,d:number,off=0):V3[] => [
    [sx+off,0,d], [side*sx+off,sy*.79,d], [off,sy,d], [-side*sx+off,sy*.71,d],
    [-sx+off,0,d], [-side*sx+off,-sy*.72,d], [off,-sy*.94,d], [side*sx+off,-sy*.68,d],
  ];
  const eyeStart=a.vertexCount;
  let irisStart=0;
  pair(a,()=>{
    const from=a.pos.length/3;
    const disc=(p:V3[],colour:number,light?:number,gain=1)=>{
      const c:V3=[(p[0][0]+p[4][0])/2,0,p[0][2]];
      for(let i=0;i<8;i++) tri(a,c,p[(i+1)%8],p[i],i<4 || !light ? colour : light,gain);
    };
    const socket=(i:number)=>undead?0x0a121c:i<4?F.furD:owl&&fine()?F.white:F.fur;
    const rim=lens(w,h,0);
    if(closed) {
      disc(lens(w*1.09,h*1.12,-4),owl ? F.furD : F.fur);
    } else if (fine()) {
      const inset=lens(w*1.44,h*1.61,19);
      for(let i=0;i<8;i++){
        const j=(i+1)%8;
        quad(a,rim[i],rim[j],inset[j],inset[i],socket(i));
      }
      disc(rim,ink);
      const r=Math.min(w,h)*(owl ? .84 : .94);
      const offset=owl ? 0 : -.11*w;
      irisStart=a.vertexCount;
      if(molten)disc(lens(w*.94,h*.89,-.9,offset),0xeb2e13,0xff6a12,2.6);
      else if(undead)disc(lens(w*.86,h*.86,-.9,offset),0x0ab9a1,0x51ffe1,2.25);
      else disc(lens(r*(soft||owl?1.05:1.24),r,-.9,offset),shade(iris,.58),iris);
      const pupil=a.vertexCount;
      if(molten)disc(lens(r*.31,h*.89,-1.9,offset),0xffea92,0xffa326,4.3);
      else if(undead)disc(lens(r*.4,r*.87,-1.9,offset),0xcdfff4,0x78ffd3,3.9);
      else disc(lens(r*.73,r*.85,-1.9,offset),0x130f12,0x180f10);
      const X=offset+r*.29, Y=h*.36, s=r*.23;
      quad(a,[X-s,Y,-3],[X,Y+s,-3],[X+s,Y,-3],[X,Y-s,-3],0xfff8ec);
      tri(a,[offset-.57*r,-.41*h,-3],[offset-.26*r,-.41*h,-3],[offset-.49*r,-.6*h,-3],undead&&!molten?0xdafff7:0xffd793);
      const end=a.vertexCount;
      // A folded upper lid, thickest at the temple. Shorter animals have
      // a rounded arch while the scout's and leader's sweep up and out.
      const face=F.style&&!undead?traits(F.style).face:'classic';
      const swept=face==='soft',bold=face==='defined';
      const peak = (owl ? 1.69 : soft ? .58 : 1.06)+(swept?.35:bold?-.14:0);
      const brow: V3[]=[[w*(swept?1.49:1.32),h*peak,15],[w*.60,h*(bold?1.43:1.27),-5],[0,h*(bold?1.37:1.21),-5],[-w*.61,h*(swept?1.09:.93),-5],[-w*1.02,h*.12,10]];
      for(let i=0;i<4;i++){
        quad(a,rim[i],rim[i+1],brow[i+1],brow[i],ink);
        quad(a,brow[i],brow[i+1],inset[i+1],inset[i],owl ? F.white : id==='fox' ? F.fur : F.furL);
      }
      const archFrom=a.vertexCount;
      if(!owl) {
        const b=soft ? 1.39 : 1.77;
        const arch=soft ? F.furD : id==='badger' ? F.whiteD : shade(F.furD,.68);
        const A:V3=[-w*.69,h*(swept?1.37:bold?.88:1.07),0], B:V3=[w*(swept?.32:.08),h*(b+(swept?.41:.26)),0];
        const C:V3=[w*1.20,h*(b+(swept?.14:0)),14], D:V3=[w*(swept?.31:.07),h*(b+(swept?.18:bold?-.34:-.08)),-2];
        quad(a,A,B,C,D,arch);
        tri(a,A,D,[0,h*1.05,10],F.furD);
        tri(a,D,C,[0,h*1.05,10],F.furD);
        tri(a,B,A,[0,h*1.96,23],F.furL);
        tri(a,C,B,[0,h*1.96,23],F.furL);
      }
      ranges.set(id,{from:from-start,pupil:pupil-start,end:end-start,brow:archFrom-start,count:a.vertexCount-from});
    } else {
      // A narrow bridge under each near-LOD eye prevents the disc from
      // detaching in profile even though the brow and lid were culled.
      const inset=lens(w*1.32,h*1.45,21);
      const sample = [0,1,2,3,4,5,6,7];
      for (let k=0; k<sample.length; k++) {
        const i=sample[k], j=sample[(k+1)%sample.length];
        quad(a,rim[i],rim[j],inset[j],inset[i],socket(i));
        tri(a,[0,0,0],rim[j],rim[i],molten?0xeb2e13:undead?0x108f83:i>=4 ? iris : ink);
      }
      if(molten)disc(lens(w*.68,h*.87,-1),0xff6816,0xffbb4f,3.4);
      else if(undead)disc(lens(w*.71,h*.83,-1),0x6effdb,0xaeffef,3);
      else disc(lens(w*.58,h*.72,-1),ink);
      tri(a,[0,h*.21,-2],[w*.23,h*.62,-2],[w*.42,h*.23,-2],0xfff6df);
    }
    transformSince(a,from,new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')).setPosition(x,closed ? 0 : y,z));
  });
  if(!closed&&!undead&&F.style){
    const p=F.style,half=(a.vertexCount-eyeStart)/2;
    const colours=[p.right==='match'?p.left:p.right,p.left];
    for(let i=0;i<2;i++){
      const hex=eyes[colours[i]];
      if(!hex)continue;
      const color=new THREE.Color(hex);
      if(fine()){
        for(let j=0;j<24;j++)color.set(hex).multiplyScalar(j<12?.62:1.5).toArray(a.col,3*(irisStart+i*half+j));
      }else for(let j=0;j<8;j++)for(let k=6;k<9;k++)color.toArray(a.col,3*(eyeStart+i*half+j*9+k));
    }
  }
}

export function sculptLids(a: GeoAcc,id: CharacterId,F: Fur,pair: Pair) {
  orbit(a,id,F,pair,true);
  transformSince(a,0,metres);
}

/** A curved outside edge rolls into a recessed, brightly lit inner ear. */
export function sculptEar(a: GeoAcc,id: CharacterId,F: Fur,sx: 1|-1) {
  const start=a.vertexCount;
  const rabbit=id==='rabbit', stag=id==='stag', fox=id==='fox', pointed=fox || id==='squirrel';
  const [w,h,d]=rabbit ? [54,304,23] : stag ? [48,159,21] : fox ? [56,162,26] :
    pointed ? [34,119,16] : id==='badger' ? [44,65,20] : id==='otter' ? [30,42,16] : [38,58,18];
  const u=pointed ? .39 : rabbit || stag ? .65 : .73;
  const contour: V3[]=[
    [-.67,-.13,-.1],[-1,pointed ? .25 : .49,-.92],[-u,.82,-.65],[.12,1,pointed ? -.31 : .12],
    [u+.12,.81,-.67],[1,pointed ? .26 : .54,-.84],[.68,-.08,-.1],[0,-.18,.05],
  ];
  const tips=rabbit?F.style?.earTips:undefined;
  if(tips==='folded'){
    contour[2][1]=contour[4][1]=.72;
    contour[3][1]=.82;
  }
  const edge=contour.map(([x,y,z]):V3=>[x*w,y*h,z*d]);
  // Cut the rim opposite the jewellery. Use the same profile on the back
  // and lining so the missing wedge remains open through an ear flick.
  const notch=F.style?.notch;
  const cut=F.style&&notch!=='none'&&onSide(F.style.notchSide,sx);
  if(cut){
    const [x0,y0,z0]=edge[4],[x1,y1,z1]=edge[5];
    const at=(t:number,depth=0):V3=>[x0+t*(x1-x0)-w*depth,y0+t*(y1-y0),z0+t*(z1-z0)];
    edge.splice(5,0,...(notch==='double'?
      [at(.05),at(.2,.39),at(.32),at(.48),at(.62,.33),at(.77)]:
      [at(.08),at(.34,.44),at(.53)]));
  }
  const fold=edge.map(([x,y,z]):V3=>[x*.73,y*.8+.1*h,z-2]);
  const inner = rabbit ? 0xd88976 : stag ? 0x825339 : fox ? 0x4d2c25 : pointed ? 0x643620 : F.furD;
  const mid:V3=[0,h*.38,d*.03], back:V3=[0,h*.36,d*1.12];
  for(let i=0;i<edge.length;i++){
    const j=(i+1)%edge.length;
    const dark=pointed&&i>=1&&i<=edge.length-4||tips==='dipped'&&(i===2||i===3);
    const rim = dark ? F.dark : id==='badger' || stag ? F.white : F.furL;
    if(fine()) {
      quad(a,edge[i],edge[j],fold[j],fold[i],rim);
      tri(a,fold[i],fold[j],mid,i>2 ? shade(inner,1.18) : inner);
    } else tri(a,edge[i],edge[j],mid,rim);
    tri(a,edge[j],edge[i],back,dark ? F.dark : F.fur);
  }
  if (pointed && fine()) {
    tri(a,[-w*.54,9,-d*.69],[-w*.38,h*.50,-d*.73],[w*.28,0,-d*.24],F.white);
    tri(a,[-w*.27,9,-d*.57],[w*.19,h*.39,-d*.56],[w*.44,3,-d*.64],F.whiteD);
  }
  if(F.style)earDetail(a,F.style,F,h);
  const covered=F.style?.hood==='hood'&&(id==='otter'||id==='badger'||id==='beaver');
  if(!covered&&F.style&&onSide(F.style.earringSide,sx))jewelry(a,F.style,w*.86,h*(rabbit?.44:.48),-d*.91);
  transformSince(a,start,new THREE.Matrix4().makeScale(.001*sx,.001,.001));
}

function antlers(a: GeoAcc,pair: Pair,mid: boolean,sovereign: boolean,style?:Style) {
  const shape=style?traits(style).antlers:'full';
  if(shape==='none')return;
  const tone=style?.antlerTone;
  const tipY=shape==='spike'?360:shape==='forked'?411:490;
  const paint=(y:number,up:number)=>sovereign
    ? y>459?0xe4ad57:up>.3?0x925028:0x191724
    : tone==='ivory'?y>tipY?0xfff9dd:up>0?0xe5cf9f:0xb09975
    : tone==='ebony'?y>tipY?0x817066:up>0?0x41343a:0x241d25
    : tone==='velvet'?y>tipY?0xce8e73:up>0?0x955546:0x5b3232
    : y>tipY?0xd6975a:up>0?0x9c6038:0x60321f;
  const hero=fine()&&!mid;
  pair(a,()=>{
    // Sweep the beams outwards and back before curling the polished tips
    // forward. Each section's plane bisects the adjoining segments.
    const tine = (pts:[number,number,number,number][],n=hero?5:3) => {
      const ribs = pts.slice(0,-1).map(([x,y,z,r],i)=>{
        const p=pts[Math.max(0,i-1)], q=pts[i+1];
        const theta=Math.atan2(q[1]-p[1],q[0]-p[0]);
        return Array.from({length:n},(_,k):V3=>{
          const phase=k*Math.PI*2/n, h=r*Math.cos(phase);
          return [x-h*Math.sin(theta),y+h*Math.cos(theta),z+r*Math.sin(phase)];
        });
      });
      const [x,y,z]=pts[pts.length-1];
      loft(a,ribs,(c,n)=>paint(c.y,n.y),{capEnd:[x,y,z]});
    };
    if(shape==='spike'){
      tine([[46,241,12,29],[68,306,21,23],[91,366,29,14],[84,420,5,0]]);
      return;
    }
    if(shape==='forked'){
      tine([[46,241,12,30],[85,312,26,24],[161,362,62,20],[224,397,75,13],[247,470,44,0]]);
      tine([[151,353,55,17],[155,407,36,13],[131,466,5,0]]);
      return;
    }
    if(shape==='lyre'){
      tine([[46,241,12,30],[81,305,30,26],[182,355,75,21],[227,430,86,18],
        [213,498,72,14],[149,546,24,9],[89,567,-18,0]]);
      tine([[83,310,28,16],[99,371,-8,11],[72,429,-40,0]]);
      tine([[222,430,82,13],[277,466,79,9],[301,515,56,0]]);
      return;
    }
    if(shape==='palm'){
      tine([[46,241,12,32],[102,321,39,25],[218,368,83,24],[313,409,105,0]]);
      // A flattened, fluted fan with points growing out of its upper rim.
      const fan=(x:number,y:number,z:number,w:number,d:number)=>ring('y',[x,y,z],w,d,hero?10:4);
      loft(a,[fan(201,358,74,48,18),fan(239,400,87,106,29),fan(259,449,94,99,19)],
        (c,n)=>paint(c.y,n.z),{capStart:true,capEnd:[260,470,89]});
      for(let j=-2;j<=2;j++){
        const x=256+j*42;
        tine([[x,430,93,20],[x+j*9,465,89,15],[x+j*29,536-Math.abs(j)*20,52,0]]);
      }
      tine([[106,325,41,14],[99,381,20,9],[75,409,-11,0]]);
      return;
    }
    if(!hero){
      tine([[48,251,8,30],[159,337,62,24],[316,374,138,19],[358,452,147,13],[344,539,126,0]]);
      tine([[253,358,117,18],[275,449,91,11],[218,521,61,0]]);
      if(!mid) tine([[164,335,61,15],[148,387,24,12],[134,445,-30,0]]);
      return;
    }
    tine([[46,241,12,32],[85,307,29,27],[153,343,62,24],[257,353,116,22],
      [321,381,136,17],[358,440,140,12],[361,487,116,8],[344,538,86,0]]);
    tine([[242,353,109,19],[276,409,107,16],[270,456,84,12],[215,503,43,7],[184,549,27,0]]);
    tine([[125,327,47,16],[151,370,13,12],[147,411,-26,7],[126,447,-43,0]],4);
    tine([[271,437,99,12],[309,484,80,8],[315,539,62,0]],4);
    tine([[173,342,73,13],[213,386,82,9],[207,437,61,0]],4);
  });
}

export function goggles(a:GeoAcc,beaver:boolean,pair:Pair,undead=false,teeth:Style['teeth']='classic'){
  const start=a.vertexCount;
  const y=beaver ? 262 : 239;
  // The strap follows the temples, turns down behind each ear, and closes
  // around the occiput. Both edges are rolled back into the coat.
  pair(a,()=>{
    const path:V3[]=beaver ?
      [[72,241,-104],[119,222,-63],[139,207,-13],[133,193,51],[101,177,103],[53,175,133],[0,174,146]]:
      [[68,217,-104],[109,201,-63],[123,188,-13],[116,175,55],[83,169,103],[40,168,126],[0,168,133]];
    const strip=path.map(([x,y,z]):V3[]=>{
      const high:V3=[x*.94,y+21,z*.96];
      const low:V3=[x,y,z];
      const inside=([u,v,w]:V3):V3=>[u*.81,v-5,w*.81];
      return fine() ? [inside(low),low,high,inside(high)] : [low,high];
    });
    for(let i=1;i<strip.length;i++) {
      const p=strip[i-1],q=strip[i];
      for(let j=1;j<p.length;j++)
        quad(a,p[j-1],p[j],q[j],q[j-1],!fine()||j===2 ? 0x523020 : j===3 ? 0x8e5933 : 0x40231b);
    }
  });
  pair(a,()=>{
    const start=a.pos.length/3;
    const r=beaver?31:34;
    const rim=(z:number,R:number)=>ring('z',[0,0,z],R,R*.93,10);
    const blue=beaver?0x446675:0x2c5887;
    loft(a,[rim(36,r+4),rim(0,r)],(_,n)=>n.y > 0 ? 0xffcb66 : 0x986126);
    if(fine()){
      loft(a,[rim(0,r),rim(-2,r-7)],(_,n)=>n.y<0?0xffe18e:0xb87120);
      const edge=rim(-2,r-7);
      for(let j=0;j<10;j++)tri(a,edge[j],edge[(j+1)%10],[0,0,-3],j<3 ? 0x75afca : blue);
      tri(a,[-21,9,-4],[-13,17,-4],[8,14,-4],0xd9f5fc);
    } else {
      const edge=rim(-1,r*.76);
      for(let j=0;j<edge.length;j++) tri(a,edge[j],edge[(j+1)%edge.length],[0,0,-2],blue);
    }
    transformSince(a,start,new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(.58,-.24,0,'YXZ'))
      .setPosition(beaver ? 51 : 45,y,-119));
  });
  if(fine()) loft(a,[ring('x',[-33,y-5,-106],6,9,4),ring('x',[33,y-5,-106],6,9,4)],0xc89036);
  // Tuck the spectacles into the circlet lining. Keeping the topology
  // identical preserves the common portrait expression ranges.
  if(undead)transformSince(a,start,new THREE.Matrix4().makeScale(.73,.68,.58).setPosition(0,75,0));
  if(beaver)incisors(a,pair,teeth);
}

function incisors(a:GeoAcc,pair:Pair,teeth:Style['teeth']){
  pair(a,()=>{
    const length=teeth==='long'?17:teeth==='short'?-16:0;
    const chip=teeth==='chipped'?18:0;
    const tooth = (d:number,top:number,bottom:number,w:number):V3[]=>[
      [1,top,d],[w,top,d],[w-3,bottom+3-length+chip,d],[2,bottom-length,d],
    ];
    loft(a,[tooth(-179,106,67,24),tooth(-193,105,65,21)],(_,n)=>n.z<-.7?0xffe3bb:0xbe9667,{capEnd:true});
  });
}

export function hood(a: GeoAcc,mid: boolean,undead?:UndeadSkin,style?:Style) {
  // Fold the opening back onto a shadowed lining. The pointed brow is
  // part of the hood's continuous rim, including its dark underside.
  const edge: V3[]=style&&style.species!=='owl'?
    [[0,303,-110],[69,316,-98],[124,302,-71],[159,259,-62],
     [176,179,-58],[168,113,-48],[132,57,-49],[77,27,-51],[0,21,-61]]:
    [[0,264,-156],[55,293,-134],[102,312,-119],[128,251,-124],
    [158,174,-108],[142,117,-101],[110,53,-85],[68,42,-84],[0,32,-81]];
  const reduced=!fine()||mid;
  const half = reduced ? [edge[0],edge[2],edge[4],edge[6],edge[8]] : edge;
  const contour:V3[]=[...half,...half.slice(1,-1).reverse().map(([x,y,z]):V3=>[-x,y,z])];
  const lining=contour.map(([x,y,z]):V3=>[.89*x,170+(y-170)*.91,z+4]);
  const rise=style?.species==='owl'?1.48:1.13;
  const waist=contour.map(([x,y]):V3=>[x*1.09,170+(y-170)*(y>200?rise:1.13),17]);
  const rear=contour.map(([x,y]):V3=>[x*.76,185+(y-170)*(style?.species==='owl'&&y>200?1.1:.91),148]);
  const royal=undead==='graveking';
  const dye=style?silks[style.silk]:undefined;
  const cloth=royal?0x41172b:undead?0x174656:dye?.[0]??0x4b602e;
  const seam=royal?0xff561b:undead?0x75dfc9:dye?.[2]??0x8d934e, inside=undead?0x111827:dye?.[1]??0x303821;
  if(mid){
    loft(a,[contour,rear],cloth,{capEnd:true}); return;
  }
  const fold=contour.map(([x,y,z],i):V3=>[
    x*(i%2 ? 1.04 : 1.10),170+(y-170)*(i%2 ? 1.12 : 1.08),z+35,
  ]);
  loft(a,reduced ? [contour,waist,rear] : [contour,fold,waist,rear],
    (_,n)=>dye?(n.y>.36?shade(cloth,1.22):n.y<-.22?inside:cloth):n.y>.36 ? royal?0x9e2035:undead?0x285967:0x6c783e : n.y<-.22 ? undead?inside:0x404d29 : cloth,{capEnd:[0,248,191]});
  for(let i=0;i<contour.length;i++){
    const j=(i+1)%contour.length;
    if(reduced) quad(a,contour[i],contour[j],lining[j],lining[i],seam);
    else {
      const piping=([x,y,z]:V3):V3=>[x*.978,170+(y-170)*.98,z-2];
      const p=piping(contour[i]), q=piping(contour[j]);
      quad(a,contour[i],contour[j],q,p,0xd7a955);
      quad(a,p,q,lining[j],lining[i],seam);
    }
    tri(a,lining[i],lining[j],[0,169,85],inside);
  }
}

function plumage(a:GeoAcc,F:Fur,pair:Pair) {
  const start=a.vertexCount;
  pair(a,()=>{
    const disc: V3[]=[[0,194,-122],[38,242,-132],[93,249,-108],[119,191,-91],
      [101,139,-107],[64,108,-113],[29,103,-109],[0,121,-120]];
    const centre: V3=[49,188,-114];
    for(let j=1;j<disc.length;j++) {
      tri(a,disc[j-1],disc[j],centre,j<3 ? F.furD : F.white);
      const [x,y,z]=disc[j-1], [u,v,w]=disc[j];
      quad(a,disc[j],disc[j-1],[x*1.06,y,z+43],[u*1.06,v,w+43],F.furD);
      if(j>=4 && fine()){
        tri(a,disc[j],disc[j-1],[(x+u)*.54,Math.min(y,v)-19,(z+w)/2+7],F.whiteD);
      }
    }
    tri(a,[0,192,-127],[67,259,-125],[110,248,-110],F.whiteD);
    tri(a,[0,192,-127],[110,248,-110],[37,218,-127],F.furD);
  });
  const end=a.vertexCount;
  loft(a,[ring('z',[0,162,-102],24,19,6),ring('z',[0,155,-141],15,18,6)],
    (_,n)=>n.y>.15 ? 0xb67a35 : 0x4b3025,{capEnd:[0,118,-148]});
  return {start,end};
}

export function sculptHead(a:GeoAcc,id:CharacterId,F:Fur,pair:Pair,mid=false,undead?:UndeadSkin) {
  const start=a.pos.length/3;
  let paintStart=start,paintEnd=start;
  if(mid){
    const {rows}=faces[id];
    const stripe=F.style?.blaze;
    const blazeWidth=stripe==='broad'?60:stripe==='narrow'?13:stripe==='split'?55:30;
    const filtered=rows.filter((_,j)=>j===0 || j===2 || j===4 || j===rows.length-1);
    loft(a,filtered.map(([d,c,w,m,,b])=>ring('z',[0,m,d],w,c-m,6,{below:m-b})),
      (p,n)=>id!=='owl' && p.z<=rows[rows.length-1][0]+.01 ? faces[id].nose[2] :
        id==='badger' && Math.abs(p.x)<blazeWidth ? F.white : n.y>-.18?F.fur:F.white,
      {capStart:true,capEnd:true});
    paintEnd=a.vertexCount;
    // Four triangles per side preserve the eye line at the swing-limb handoff.
    // The corner vertices turn into the coarse cheek instead of facing the camera.
    const [x,y,z,w,h,,, ,iris]=faces[id].eye;
    pair(a,()=>{
      const centre:V3=[x,y,z-8], inner:V3=[x-w,y,z-14], outer:V3=[x+w*.83,y+3,z+26];
      const upper:V3=[x*.9,y+h,z+8], lower:V3=[x*.9,y-h,z-3];
      tri(a,inner,upper,centre,ink); tri(a,centre,upper,outer,ink);
      tri(a,inner,centre,lower,ink); tri(a,lower,centre,outer,id==='owl'?iris:ink);
    });
    if(id==='beaver'&&F.style&&F.style.teeth!=='classic')incisors(a,pair,F.style.teeth);
  } else {
    paintEnd=skull(a,id,F,pair);
    if(id==='owl'){
      const face=plumage(a,F,pair);
      paintStart=F.style?.hood==='none'?start:face.start;
      paintEnd=face.end;
    }
    if(id==='beaver'||id==='otter')goggles(a,id==='beaver',pair,!!undead,undead?undefined:F.style?.teeth);
    orbit(a,id,F,pair,false,start,undead);
    // Append the fangs after the expression ranges. Normal and undead
    // faces can share the same moving brow and pupil indices.
    if(undead&&id!=='owl')pair(a,()=>{
      const {rows}=faces[id];
      for(let i=1;i<=(fine()?2:1);i++){
        const [z,,w,,lip]=rows[rows.length-1-i];
        const x=w*.86,y=lip+2;
        loft(a,[ring('y',[x,y,z],10,10,6),ring('y',[x+2,y-14,z],8,7,6)],
          (_,n)=>n.x<-.1?F.whiteD:0xfff8dd,{capEnd:[x-1,y-(i===1?44:31),z+6]});
      }
    });
    if(undead==='graveking'&&fine())pair(a,()=>{
      // Branching fissures start at the lower socket, step out over the
      // cheek and taper away before the animated lip.
      const {eye:[x,y,z,,h],rows}=faces[id];
      const [d,,w,m,lip]=rows[4], owl=id==='owl';
      const start:V3=[x+3,y-h*.94,z-2];
      const split:V3=owl?[65,138,-119]:[w*.976,m+7,d-7];
      const bend:V3=owl?[56,129,-119]:[w*.93,m-6,d-13];
      const tip:V3=owl?[76,112,-111]:[w*.945,lip+2,d-4];
      const crack=(p:V3,q:V3,width:number)=>{
        const [u,v,d]=p;
        tri(a,[u-width,v,d-width],p,q,0x331824);
        tri(a,p,[u+width,v,d+width],q,0xff4515,1.6);
      };
      crack(start,split,6); crack(split,bend,4); crack(bend,tip,3);
      crack(split,[split[0]+13,split[1]-8,split[2]+16],3);
    });
  }
  // Keep optional headgear after the eye ranges, including Wisp's uniform.
  const style=F.style;
  if(style&&!undead?style.hood==='hood':id==='owl')hood(a,mid,undead,undead?undefined:style);
  if(style&&!undead){
    const face=faces[id],top=face.rows[2][1];
    if(style.scar!=='none')scarLines(a,paintStart,paintEnd,style,face.eye);
    if(style.pattern!=='plain'||style.marking!=='none'||style.cheeks!=='classic'||id==='badger'&&style.blaze==='split')
      paintSkull(a,paintStart,paintEnd,style,face.eye,top,F.fur);
    if(id==='fox'||id==='owl'||id==='otter')pair(a,()=>faceDetail(a,style,F));
    if(!mid)adorn(a,style,face.eye,top,F.fur);
  }
  if(id==='stag'){
    const from=a.vertexCount;
    antlers(a,pair,mid,undead==='graveking',undead?undefined:style);
    // Preserve ear-driven proportions on the original rack. New shapes
    // have their own outline independent of the ear pose.
    if(style&&traits(style).antlers==='full')for(let i=from*3;i<a.pos.length;i+=3){
      const t=Math.max(0,a.pos[i+1]-260);
      a.pos[i]+=Math.sign(a.pos[i])*t*(style.ears==='flared'?.36:style.ears==='tilted'?-.31:0);
      a.pos[i+1]+=t*(style.ears==='long'?.17:style.ears==='short'?-.38:0);
    }
  }
  transformSince(a,start,metres);
}
