import { Float32BufferAttribute } from 'three/webgpu';
import { TAU, hash2, vnoise } from '../core/math';
import type { CellSampler } from '../render/CoverField';
import { shade, tri, type V3 } from '../render/creatures/Sculpt';
import { leafLight, limb, polar } from './Botany';
import { autumnWoods, lobe } from './Forest';
import { FINISH } from './Finishes';
import { GeoAcc } from './Geo';
import { MAP, MAP_HALF, WATER_Y, fieldAt, forestMask, roadDist, trenchDist } from './Layout';
import type { MapDef } from './MapDef';
import type { NavGrid } from './NavGrid';
import type { Terrain } from './Terrain';
import { vergePlant } from './PilgrimVerge';

export type PathBed=[x:number,z:number,halfWidth:number,halfDepth:number];
export function onPath(paths:PathBed[],x:number,z:number) {
  for (const path of paths) if(Math.abs(path[0]-x)<path[2] && Math.abs(path[1]-z)<path[3]) return true;
  return false;
}

/** Deterministic, world-aligned patches. Lush grass follows damp hollows and
 * sheltered shoulders, leaving ruts, cultivated land and interiors clear. */
export function meadow(terrain:Terrain, nav:NavGrid, paths:PathBed[], windMeadow=false):CellSampler {
  const {seed}=MAP.terrain, {tint,grass,forest}=MAP.vegetation;
  const autumn=MAP.season?MAP.season==='Autumn':autumnWoods(MAP.id), density=Math.min(1.1,grass/5300);
  return (x0,z0,size,records)=>{
    if (!grass) return;
    for(let u=x0;u<x0+size;u+=2) for(let v=z0;v<z0+size;v+=2) {
      const x=u+hash2(u,v,seed+8)*2,z=v+hash2(u,v,seed+77)*2;
      if(Math.max(Math.abs(x),Math.abs(z))>MAP_HALF+18) continue;
      const patch=vnoise(x*0.097+z*0.071,z*0.161,seed+384);
      if (!windMeadow && hash2(u,v,seed+2)>density*(1.03*patch+0.17)) continue;
      if (terrain.heightAt(x,z)<WATER_Y+0.48 || fieldAt(x,z)>=0 || trenchDist(x,z)<2.55) continue;
      const rd=roadDist(x,z);
      if (rd<3.92 || nav.isBlocked(x,z)) continue;
      const shade=forestMask(x,z)>forest+0.035;
      const warm=(autumn ? 0.76:0.24)+vnoise(x*0.11,z*0.14,11)*0.85;
      const n=windMeadow ? 4 : 3+Math.floor(6*patch);
      for(let i=0;i<n;i++) {
        const scale=hash2(u,v,i+57), dist=i===0?0:scale*Math.min(rd-3.86,1.44);
        const a=hash2(u,v,i+37)*TAU;
        // Jitter one tuft per square metre to fill gaps without increasing the cell budget.
        const px=windMeadow ? u+(i%2)+.2+.6*hash2(u,v,i+91) : x+Math.cos(a)*dist;
        const pz=windMeadow ? v+(i>>1)+.2+.6*hash2(u,v,i+101) : z+Math.sin(a)*dist*0.71;
        const y=terrain.heightAt(px,pz);
        if(y<WATER_Y+0.36 || y>42 || nav.isBlocked(px,pz) || onPath(paths,px,pz) ||
           Math.abs(terrain.heightAt(px+0.48,pz)-terrain.heightAt(px-0.48,pz))>0.45 ||
           Math.abs(terrain.heightAt(px,pz+0.48)-terrain.heightAt(px,pz-0.48))>0.45) continue;
        const g=(0.68+0.55*hash2(u,v,seed+57+i))*(shade?0.76:1);
        if(windMeadow){
          const light=vnoise(px*.19,pz*.22,seed+401);
          const road=roadDist(px,pz);
          if(road<3.92 || fieldAt(px,pz)>=0 || trenchDist(px,pz)<2.55) continue;
          const edge=Math.min(1,(road-3.86)*.85);
          const value=(.86+.22*scale)*(shade?.78:1);
          // Overlap neighbouring tufts. Grow taller in swathes, tapering at paths.
          const lush=.65*patch+.35*light;
          const size=1.76+.31*scale;
          const height=(.54+.65*lush)*(.88+.22*hash2(u,v,i+121));
          records.push(px,y-.035,pz,size,(.32+edge*(height-.32))*(shade?.87:1),a,
            value*(.53+.75*light),value*(.92+.22*light),value*(1.22-.46*light));
          continue;
        }
        records.push(px,y-0.034,pz,1.16+scale*0.67,0.41+patch*0.47,a,
          g*tint[0]*(shade?0.8:0.79+warm),g*tint[1]*(autumn?0.93:1.1),g*tint[2]*(shade?1.12:0.89));
      }
    }
  };
}

// Linear multipliers on ivory petals. Cohesive swathes of one colour,
// broken up by a smaller population of complementary blooms.
export function flowersOf(map:MapDef) {
  if(map.weather.precip==='dust') return [[2.1,.55,.16],[2.3,1.4,.22],[1.72,.39,.5]];
  if(map.id==='dreadmarsh'||map.id==='hollowlands') return [[.36,1.27,2.8],[1.48,.33,2.65],[1.82,.8,2.12]];
  if(map.vegetation.treeA==='jungle'||map.vegetation.treeB==='jungle') return [[2.2,.32,.21],[2.14,.92,.23],[2.27,.49,1.08]];
  if(map.terrain.coast) return [[.49,.67,2.44],[1.91,1.85,1.99],[2.25,.48,.74]];
  if(map.season==='Autumn'||!map.season&&autumnWoods(map.id)) return [[2.29,1.1,.23],[2.35,.33,.3],[1.88,1.65,.94]];
  return [[2.18,.32,.87],[2.15,1.44,.28],[1.95,1.81,2.1],[.8,.53,2.49]];
}

/** Flowering strips curl across open hills. The coarse grid and sparse
 * clusters are streamed through the existing flower instances. */
export function flowerMeadow(terrain:Terrain, nav:NavGrid, paths:PathBed[]):CellSampler {
  const {seed}=MAP.terrain, {grass,forest}=MAP.vegetation;
  const palette=flowersOf(MAP);
  const density=MAP.weather.precip==='snow'||MAP.season==='Winter'?0:Math.min(1,grass/4600);
  return (x0,z0,size,records)=>{
    if(!density)return;
    for(let u=x0;u<x0+size;u+=4)for(let v=z0;v<z0+size;v+=4){
      const x=u+hash2(u,v,seed+11)*4, z=v+hash2(u,v,seed+12)*4;
      if(Math.max(Math.abs(x),Math.abs(z))>MAP_HALF || hash2(u,v,seed+21)>density)continue;
      const ribbon=vnoise(x*.051+z*.034,z*.122-x*.067,seed+703);
      if(ribbon<.49||forestMask(x,z)>forest+.018||roadDist(x,z)<5.5||trenchDist(x,z)<4.8)continue;
      const tone=Math.floor(vnoise(x*.026,z*.029,seed+434)*palette.length*.999);
      const n=1+Math.floor((ribbon-.49)*12.5);
      for(let i=0;i<n;i++){
        const a=hash2(u,v,i+54)*TAU, r=hash2(u,v,i+73)*2.1;
        const px=x+r*Math.cos(a), pz=z+r*Math.sin(a)*.79, y=terrain.heightAt(px,pz);
        if(y<WATER_Y+.57||y>42||fieldAt(px,pz)>=0||nav.isBlocked(px,pz)||onPath(paths,px,pz)||
          Math.abs(terrain.heightAt(px+.5,pz)-terrain.heightAt(px-.5,pz))>.39||
          Math.abs(terrain.heightAt(px,pz+.5)-terrain.heightAt(px,pz-.5))>.39)continue;
        const c=palette[(tone+(hash2(u,v,i+86)<.18?1:0))%palette.length];
        records.push(px,y-.023,pz,.91+hash2(u,v,i+17)*.44,.91+ribbon*.28,a,c[0],c[1],c[2]);
      }
    }
  };
}

// Both levels share an identical silhouette. Only the curved fill fades out.
export function windMeadowModel(thin:boolean){
  const g=new GeoAcc(), indices:number[]=[], fill:number[]=[];
  const shared=14;
  const face=(a:number,b:number,c:number)=>indices.push(a,b,c,c,b,a);
  for(let i=0;i<(thin?shared:68);i++){
    const a=i*2.4, radius=.52*Math.sqrt(hash2(i,12));
    const [x,,z]=polar(a,radius,0);
    const width=(i<shared ? .066 : .022)+.018*hash2(i,22);
    const h=.21+.22*hash2(i,17), lean=.05+.105*hash2(i,11);
    const hue=hash2(i,34);
    const start=g.pos.length/3;
    const vertex=(t:number,side:number)=>{
      fill.push(i<shared?0:1);
      const [px,,pz]=polar(a,lean*t*t,0,x+.07*t*t,z);
      g.pos.push(...polar(a+1.57,width*side,-.06+(h+.06)*t,px,pz));
      g.nor.push(0,1,0);
      g.col.push((.095+.085*hue)*(.65+1.88*t),
        (.27+.085*hue)*(.57+.91*t),(.08+.022*hue)*(.85+.29*t));
    };
    vertex(0,1); vertex(0,-1);
    if(i>=shared){
      vertex(.58,.59); vertex(.58,-.59);
      face(start,start+1,start+2);
      face(start+1,start+3,start+2);
    }
    vertex(1,0);
    const end=g.pos.length/3-1;
    face(end-2,end-1,end);
  }
  const geometry=g.build();
  geometry.setAttribute('meadowFill',new Float32BufferAttribute(fill,1));
  geometry.setIndex(indices);
  return geometry;
}

function grass(g:GeoAcc,thin:boolean,autumn:boolean) {
  // Young leaves stand upright inside a fan of older blades. Retain the
  // same five main tips on Low and only unfold the creases up close.
  const n=thin?5:10;
  const dry=MAP?.weather.precip==='dust', frost=MAP?.weather.precip==='snow';
  const marsh=MAP?.id==='dreadmarsh'||MAP?.id==='hollowlands';
  const green=dry||autumn?[0xbfa351,0x908244,0xbd923d]:
    frost?[0xb7b78c,0x7e8d7e,0xa7a890]:marsh?[0x94a851,0x408353,0x629747]:
    [0xadaf4d,0x60813e,FINISH.fern[1]];
  const rise=marsh?1.24:frost?.69:dry?.83:1;
  for(let i=0;i<n;i++) {
    const a=i*2.4, tall=i<3, spread=tall?.042:.114;
    const h=rise*((tall?.317:.16)+.18*hash2(i,17));
    const w=(thin?.055:.027)+.013*hash2(i,22);
    const [x,,z]=polar(a,spread,-.04), cross=a+1.32+.73*hash2(i,35);
    const p=polar(cross,w,-.04,x,z), q=polar(cross,-w,-.04,x,z);
    const r=(tall?.095:.19)+hash2(i,11)*.104;
    const tip=polar(a,r,h,x+.055,z), c=green[i%3];
    const start=g.col.length;
    const knee=tall&&!thin?polar(a,r*.12,h*.67,p[0],p[2]):tip;
    tri(g,p,q,knee,c); tri(g,q,p,knee,c,.89);
    if(knee!==tip){
      tri(g,q,tip,knee,c);
      tri(g,knee,tip,q,c,.89);
    }
    for(let k=start;k<g.col.length;k+=3){
      const tint=.33+1.52*(g.pos[k+1]+.04)/(h+.04);
      for(let j=0;j<3;j++) g.col[k+j]*=tint;
    }
  }
  leafLight(g,0);
}

function bracken(g:GeoAcc,thin:boolean,autumn:boolean){
  const giant=MAP?.vegetation.treeA==='jungle'||MAP?.vegetation.treeB==='jungle';
  const swamp=MAP?.id==='dreadmarsh'||MAP?.id==='hollowlands';
  const reach=giant?1.64:swamp?1.07:.88;
  const palette=giant?[0x206549,0x72b740]:swamp?[0x286161,0x61ae6d]:
    autumn?[0x9b3724,0xec8a24]:[0x487033,0x8da83c];
  for(let j=0;j<(thin?5:7);j++){
    const a=j*2.4, len=reach*(.67+hash2(j,15)*.43);
    const height=reach*(.56+hash2(j,10)*.26);
    const spine=(t:number)=>polar(a+.25*t,len*t,height*(3.15*t-(j%2?2.4:2.86)*t*t)-.04);
    for(const side of [-1,1]) {
      const n=thin?1:5;
      for(let i=0;i<n;i++) {
        const t=i/n;
        const mid=spine(t+(.47+side*.16)/n);
        const reach=len*(thin?.29:.18+.1*Math.sin(t*4.4));
        const tip=polar(a+side*(1.17-t*.54),reach,mid[1]-reach*(.36+.31*t),mid[0],mid[2]);
        const base=spine(t), next=spine(t+1/n);
        const c=palette[side>0||t>.55?1:0];
        tri(g,base,next,tip,c,.6+t*.96);
        tri(g,next,base,tip,c,.56+t*.75);
      }
    }
  }
  leafLight(g,0);
  if(giant && !thin){
    // A single scarlet heliconia rises above the green fern whorl.
    const stem:V3=[.18,1.13,0];
    limb(g,[0,-.07,0],stem,.025,.012,0x537024,3);
    for(let j=0;j<4;j++){
      const base:V3=[.13+j*.013,.76+j*.09,0];
      const a=j%2?2.86:-.35;
      const tip=polar(a,.33-.04*j,base[1]+.22,base[0]);
      const lip=polar(a+.34,.21,base[1]+.05,base[0]);
      const c=j===3?0xffb531:0xf53816;
      tri(g,base,lip,tip,c);
      tri(g,lip,base,tip,c,.78);
    }
  }
}

function mushrooms(g:GeoAcc) {
  const marsh=MAP?.id==='dreadmarsh'||MAP?.id==='hollowlands';
  const jungle=MAP?.vegetation.treeA==='jungle'||MAP?.vegetation.treeB==='jungle';
  const height=marsh?.79:jungle?.67:.4;
  lobe(g,[0,-.047,0],height*.84,.15,[0x374030,0x415736,0x62843a,0x798d38],6,2);
  // Lantern caps shade toward the crown, with a luminous ring of gills.
  // The same blue-channel mask as the fig seeds makes them glow at dusk.
  for(let i=0;i<3;i++) {
    const h=height*[1,.57,.71][i], x=height*[.03,.58,-.52][i], z=height*[-.23,.31,.27][i];
    const cap=marsh?0x8678fa:jungle?0x28c1d6:0x37a7cc;
    limb(g,[x*.62,-.056,z*.68],[x,h,z],h*.124,h*.043,0xdec9b1,4);
    const edge=(j:number)=>polar(j*TAU/6,.54*h,h*(.956+.065*Math.sin(j*TAU/6)),x,z);
    for(let j=0;j<6;j++){
      const p=edge(j), q=edge(j+1);
      tri(g,[x,h*1.28,z],q,p,cap,j%2?1.34:1.08);
      // Lift the exposed rim into the glow range as well.
      g.col[g.col.length-4]=g.col[g.col.length-1]=2.08;
      tri(g,[x,h*.77,z],p,q,marsh?0xbd94ff:0x86efff,2.42);
    }
  }
}

function litter(g:GeoAcc,autumn:boolean) {
  limb(g,[-0.48,0.038,-0.05],[0.41,0.045,0.08],0.038,0.007,0x705237,4);
  limb(g,[0.09,0.04,0.03],[0.19,0.073,0.28],0.019,0.004,0x5e432b,3);
  const palette=autumn?[0xf18021,0xac2522,0xffbf2d,0xd0441f]:[0xc35d1e,0xb49529,0xdb8a29,0x996028];
  // Scatter a longer drift along the fallen twig, raising the creases
  // in the middle of the pile and spreading the outer leaves flat.
  for(let i=0;i<(autumn?26:14);i++) {
    const a=i*2.4, x=Math.sin(a)*(autumn?.71:.41), z=Math.cos(1.41*a)*(autumn?.46:.36);
    const color=palette[i%4], w=autumn?.105+.094*hash2(i,8):.13;
    const y=.022+(autumn?.1:.017)*hash2(i,12)*(1-Math.abs(x));
    const p=polar(a,w,y+.013,x,z), q=polar(a,-.73*w,y,x,z);
    tri(g,p,q,polar(a+1.57,.53*w,.014,x,z),color);
    tri(g,q,p,polar(a-1.57,.53*w,.017,x,z),shade(color,0.81));
  }
}

function bush(g:GeoAcc,thin:boolean,autumn:boolean) {
  const green=MAP?.weather.precip==='dust'?[0x483f28,0x656339,0x968749,0xbdaa62]:
    MAP?.weather.precip==='snow'?[0x304743,0x436256,0x739277,0xd0e3e6]:[0x28402a,0x46612e,0x698739,0x93a03f];
  const c=autumn?[0x57291d,0x8a3c21,0xbe6226,0xe69b39]:green;
  const blossom=autumn?0xf69532:MAP?.weather.precip!=='rain'?0:
    MAP.id==='hollowlands'||MAP.id==='dreadmarsh'?0x9d87df:
    MAP.vegetation.treeA==='jungle'?0xed4921:MAP.terrain.coast?0xf08093:0xffdfaa;
  for(let i=0;i<(thin?2:4);i++){
    const p=polar(i*2.4,0.34,0.31+i*0.087);
    lobe(g,p,.58+.11*hash2(i,63),.43+.12*hash2(i,12),c,4+i,thin?2:1);
    if(thin) continue;
    const first=g.nor.length;
    // Replace a few leaf tips on the highest tier with a tight cluster
    // of pale blooms. Their shaded throats sit inside the green rim.
    const flowers=blossom && i===3;
    for(let j=0;j<(flowers?3:7);j++) {
      const a=j*2.4+i;
      const origin=polar(a,.36,p[1]+.1,p[0],p[2]);
      const side=polar(a+.3,.64,p[1]+.23,p[0],p[2]);
      const tip=polar(a,.87,p[1]+.09+.28*hash2(i,j),p[0],p[2]);
      tri(g,origin,side,tip,c[3]);
      tri(g,tip,side,origin,c[2]);
    }
    if(flowers)for(let k=0;k<2;k++) {
      const a=k*.78+1.4;
      const [x,y,z]=polar(a,.47,p[1]+.25-.06*k,p[0],p[2]);
      const base=polar(a,.29,p[1]+.11,p[0],p[2]);
      const petal=(j:number)=>polar(a+j*TAU/4,.165,y+.105+.06*Math.cos(j),x,z);
      for(let j=0;j<4;j++)tri(g,base,petal(j+1),petal(j),blossom,1.24-.12*j);
    }
    leafLight(g,first);
  }
}

function sapling(g:GeoAcc,thin:boolean,autumn:boolean) {
  const colors=autumn?[0x6d331f,0x90471f,0xc48127,0xe4a53f]:[0x314d2e,0x597836,0x819837,0xb8b84b];
  const top:V3=[0.09,1.18,-0.14];
  limb(g,[0,-0.13,0],top,0.046,0.013,0x694733,4);
  for(let i=0;i<(thin?1:3);i++) {
    const p=thin?top:polar(i*2.4,0.26,0.73+i*0.21);
    if(!thin) limb(g,[0,0.39+i*0.19,-0.059],p,0.022,0.008,0x5d5132,3);
    lobe(g,p,thin?0.52:0.38,thin?0.51:0.33,colors,i+51,thin||i===0?2:1);
  }
}

function flowers(g:GeoAcc, thin:boolean) {
  // The lightweight model can appear close to the camera. Keep stems
  // under both heads, and fold the corolla into a visible V in profile.
  for(let i=0;i<(thin?2:4);i++){
    const turn=i*2.4, h=[.5,.425,.331,.281][i], r=.102;
    const tip=polar(turn,.18+i*.046,h), [x,,z]=tip;
    const root=polar(turn,.083,-.051), span=thin?.028:.018;
    const p=polar(turn+1.57,span,root[1],root[0],root[2]);
    const q=polar(turn+1.57,-span,root[1],root[0],root[2]);
    tri(g,p,q,tip,0x447f39);
    tri(g,q,p,tip,0x416733);
    if(thin) {
      for(const side of [-1,1]) {
        const a=turn+side*1.57;
        const left=polar(a-.99,.148,h+.024,x,z),right=polar(a+.99,.148,h+.093,x,z);
        tri(g,tip,right,left,0xffe6d4);
        tri(g,tip,left,right,0xdcbba8);
      }
      continue;
    }
    if(i<2)for(const side of [-1,1]){
      const a=turn+side*1.02;
      const edge=polar(a+.36,.153,.23,root[0],root[2]);
      const end=polar(a,.253,.21,root[0],root[2]);
      tri(g,root,edge,end,0x679436);
      tri(g,root,end,edge,0x476937);
    }
    const n=i<2?5:3;
    for(let j=0;j<n;j++){
      const a=j*TAU/n+turn;
      const half=.397*TAU/n, y=h+.04+.033*Math.sin(a);
      const p=polar(a+half,r*(.91+.16*hash2(i,j)),y+.014,x,z);
      const q=polar(a-half,r*.91,y-.008,x,z);
      tri(g,tip,p,q,j%2?0xe7cebd:0xffe6d4);
      tri(g,tip,q,p,0xcfad9b);
      if(i<2) {
        const u=polar(a+.67,.041,h+.024,x,z), v=polar(a-.67,.041,h+.024,x,z);
        tri(g,[x,h+.075,z],u,v,0xffb636);
      }
    }
  }
}

export function floorModel(type:string,thin:boolean,autumn:boolean){
  const g=new GeoAcc();
  switch(type){
    case 'sedge':
    case 'hartfern': return vergePlant(type,thin);
    case 'grass': grass(g,thin,autumn); break;
    case 'fern': bracken(g,thin,autumn); break;
    case 'flower': flowers(g,thin); break;
    case 'mushroom': mushrooms(g); break;
    case 'litter': litter(g,autumn); break;
    case 'bush': bush(g,thin,autumn); break;
    case 'sapling': sapling(g,thin,autumn); break;
    default: throw Error('Unknown ground cover '+type);
  }
  return g.build();
}
