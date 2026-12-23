import { skylineTree } from '../../world/SkylineTree';
import { lobe } from '../../world/Forest';
import * as THREE from 'three/webgpu';
import {GeoAcc, UNIT} from '../../world/Geo';
import {mix, tri, type V3} from '../creatures/Sculpt';
import {lerp, mulberry32, TAU, vnoise} from '../../core/math';
import {ground, margin, type Land} from './Coasts';

export function batch(root:THREE.Group,a:GeoAcc,material:THREE.Material,name:string,shadow=true){
  const mesh=new THREE.Mesh(a.build(),material);
  mesh.name=name;
  mesh.castShadow=mesh.receiveShadow=shadow;
  root.add(mesh);
  return mesh;
}
type Sample={p:V3;d:number};
export function plate(land:Land,compact:boolean,foam:GeoAcc) {
  const a=new GeoAcc(),rand=mulberry32(191+Math.floor(land.site[0]));
  const sky=land.id==='shattered-isles';
  const xs=land.shore.map(p=>p[0]),zs=land.shore.map(p=>p[1]);
  const amber=land.id==='southern-expanse',ice=['frostreach','great-tundra'].includes(land.id);
  // Make one continuous surface from the upland to the outer shoal. All
  // levels are cut from the same signed-distance field, so even at a sharp
  // bend or in a narrow inlet the neighbouring facets share those vertices.
  const rim=-.072,foot=-.24,tide=-.39,crest=-.51,shallow=-.9,shelf=-1.63;
  const firstSurf=foam.pos.length;
  const levels=sky?[0]:[0,rim,foot,tide,crest,shallow,shelf];
  const lip=mix(land.rock,land.tone[1],.49);
  const strata=mix(land.rock,ice?0xddfaff:amber?0xffcd74:0xc2ac95,.36);
  const wet=mix(land.rock,ice?0x297daa:0x17454e,.42);
  const waterline=.088,gradient=.06;
  function sample(x:number,z:number,d:number):Sample{
    let y=waterline;
    if(d>tide){
      const g=ground(land,x,z);
      y=g;
      if(d<0){
        const top=g*(.81+.13*vnoise(x*1.4,z*1.4,26));
        const base=waterline+g*(.1+.28*vnoise(x*.85,z*.85,19));
        if(d>=rim)y=lerp(g,top,d/rim);
        else if(d>=foot)y=lerp(top,base,(d-rim)/(foot-rim));
        else y=lerp(base,waterline,(d-foot)/(tide-foot));
      }
    }else y+=gradient*(d-tide);
    return {p:[x,y,z],d};
  }
  // Shattered Isles hang above sea level. Taper the stone in ledges to a
  // single keel, using the same cut points as the grassy rim above.
  const keel:V3=[land.site[0],2.1,land.site[1]];
  if(sky)a.prim(UNIT.ico,keel[0],keel[1]+.17,keel[2],1.02,2.5,.87,0x70c0da,.09,.18,.1);
  function underside(p:V3,q:V3){
    const layers=([x,y,z]:V3)=>{
      const n=vnoise(x,z,8),m=vnoise(x*.72,z*.72,9);
      const at=(f:number,h:number):V3=>[lerp(x,keel[0],f),h,lerp(z,keel[2],f)];
      return [at(0,y),at(0,y-.21-.2*n),at(.06,7.34+n*.93),
        at(.25,5.77+m*1.14),at(.67,2.44+n*1.59)];
    };
    const aSide=layers(p),bSide=layers(q);
    const palette=[lip,0xb2a396,land.rock,0x514a60];
    for(let i=0;i<palette.length;i++){
      const color=palette[i];
      tri(a,aSide[i],aSide[i+1],bSide[i+1],color,.72+rand()*.36);
      tri(a,aSide[i],bSide[i+1],bSide[i],color,.85+rand()*.42);
    }
    tri(a,aSide[4],keel,bSide[4],0x424052);
    if(Math.hypot(p[0]-q[0],p[2]-q[2])>.54&&rand()<.48){
      const [x,y,z]=aSide[2],r=.57+rand()*.79;
      a.prim(UNIT.ico,x,y,z,r,1.25*r,r,0x938782,.3,rand()*TAU);
      a.prim(UNIT.cone4,x,y-r*.93,z,.72*r,1.89*r,.7*r,
        rand()<.3?0x75cce3:0x635d73,Math.PI,rand()*TAU);
    }
  }
  function tile(p:Sample,q:Sample,r:Sample) {
    const hi=Math.max(p.d,q.d,r.d),lo=Math.min(p.d,q.d,r.d);
    if(hi<levels[levels.length-1])return;
    let rest=[p,q,r];
    for(const level of levels){
      if(hi<level)continue;
      const patch:V3[]=[],outside:Sample[]=[];
      let enter:V3|undefined,exit:V3|undefined;
      for(let i=0;i<rest.length;i++){
        const u=rest[i],v=rest[(i+1)%rest.length];
        if(u.d>=level)patch.push(u.p);else outside.push(u);
        if((u.d>=level)===(v.d>=level))continue;
        // Always interpolate in the same direction on either side of a seam.
        const b=u.d>=level?u:v,c=b===u?v:u;
        const t=(b.d-level)/(b.d-c.d);
        const cut=sample(lerp(b.p[0],c.p[0],t),lerp(b.p[2],c.p[2],t),level);
        patch.push(cut.p);outside.push(cut);
        if(u.d>=level)exit=cut.p;else enter=cut.p;
      }
      if(sky&&enter&&exit)underside(exit,enter);
      const x=patch[0][0],z=patch[0][2];
      const rock=level>=tide;
      let color:number;
      if(level===0){
        const i=Math.floor((vnoise(x*.2,z*.23,77)*.89+rand()*.11)*land.tone.length);
        color=land.tone[i];
      }else if(level===rim)color=lip;
      else if(level===foot)color=vnoise(x*.93,z*.93,47)>.63?strata:land.rock;
      else if(level===tide)color=wet;
      else if(level===crest)color=ice?0xe0fdff:0xb4fafa;
      else if(level===shallow)color=ice?0x73cff5:0x2db5bc;
      else color=ice?0x2d93be:0x138299;
      for(let k=2;k<patch.length;k++)
        tri(rock?a:foam,patch[0],patch[k-1],patch[k],color,.88+rand()*.21);
      if(lo>=level)break;
      rest=outside;
    }
  }
  const step=compact?1.15:.84;
  let last:Sample[]=[];
  const right=Math.max(...xs)+4,bottom=Math.max(...zs)+4;
  for(let z=Math.min(...zs)-4;z<=bottom;z+=step){
    const row:Sample[]=[];
    for(let x=Math.min(...xs)-4;x<=right;x+=step){
      // Keep jitter below half a cell so neither possible diagonal folds.
      const u=x+(rand()-.5)*step*.48,v=z+(rand()-.5)*step*.48;
      let d=margin(land,u,v);
      // Weld near-coincident cuts to the shared grid vertex, avoiding
      // sub-pixel slivers after conversion to float32 on the GPU.
      for(const level of levels)if(Math.abs(d-level)<.002)d=level;
      const p=sample(u,v,d);
      const i=row.length;
      if(i&&last.length){
        if(rand()>.5){tile(last[i-1],row[i-1],last[i]);tile(last[i],row[i-1],p)}
        else{tile(last[i-1],row[i-1],p);tile(last[i-1],p,last[i])}
      }
      row.push(p);
    }
    last=row;
  }
  // The shelf slopes linearly into the sea. Shade each vertex along that
  // slope so the last facets blend into the deep water at any camera angle.
  for(let i=firstSurf;i<foam.pos.length;i+=3){
    const t=(waterline-foam.pos[i+1])/((tide-shelf)*gradient);
    const tint=1-.57*t;
    for(let k=i;k<i+3;k++)foam.col[k]*=tint;
  }
  return a;
}

// Radial sections with alternating buttresses give each mountain a sharp
// silhouette from the sides as well as above. The summit can be an open caldera.
export function mountain(a:GeoAcc,fire:GeoAcc,x:number,z:number,r:number,h:number,
  kind:'alpine'|'black'|'volcano'|'durn'|'mesa'|'glacier',base=0) {
  const rand=mulberry32(Math.floor(x*1011+z*321));
  const count=14,theta=rand()*TAU,volcano=kind==='volcano',mesa=kind==='mesa';
  const hot=volcano||kind==='black',ice=kind==='glacier';
  const stone=hot?[0x231e2a,0x3f3240,0x48333a,0x5c454b]:mesa?[0xb65c31,0xd98448,0xb46637,0xe39552]:
    ice?[0x579ec6,0x84cfea,0xaadfee,0x3889bc]:[0x4e5260,0x736f71,0x494c59,0x88878c];
  const dx=(rand()-.5)*r*.52,dz=(rand()-.5)*r*.4;
  const rings:V3[][]=[[],[],[],[]];
  for(let i=0;i<count;i++){
    const angle=theta+(i+rand()*.4)*TAU/count;
    const ridge=(i%2?.78:1.1)*(.88+.27*rand());
    for(let k=0;k<4;k++){
      const q=[0,.32+rand()*.14,.61+rand()*.16,1][k];
      const rad=(mesa?[1,.79,.66,.55]:volcano?[1,.59,.35,.18]:[1,.61,.26,0])[k];
      const w=r*rad*(k===3?.9+.19*rand():ridge);
      rings[k].push([x+q*dx+w*Math.cos(angle),base+h*q*(k===3&&volcano?1-.08*rand():1),z+q*dz+w*Math.sin(angle)*.89]);
    }
  }
  for(let i=0;i<count;i++){
    const j=(i+1)%count,st=stone[Math.floor(rand()*4)];
    for(let k=0;k<3;k++){
      const lo=rings[k],up=rings[k+1];
      const snow=ice||kind==='alpine'||kind==='durn'&&h>8.6;
      const col=snow&&k===2?(i%3?0xf3faff:0xb9d7ea):st;
      tri(a,lo[i],up[i],lo[j],col,.78+rand()*.32);
      tri(a,lo[j],up[i],up[j],k===1&&snow&&rand()<.48?0xcbdcea:col,.95+rand()*.18);
      if(hot&&(volcano&&i%4===0||k===0&&rand()<.06)){
        const side=(p:V3,q:V3,s:number):V3=>[lerp(p[0],q[0],s),p[1]+.08,lerp(p[2],q[2],s)];
        const a1=side(lo[i],lo[j],.105),b1=side(up[i],up[j],.18);
        tri(fire,lo[i],up[i],a1,0xff4509);
        tri(fire,a1,up[i],b1,0xff9f10);
      }
    }
    if(mesa||volcano)tri(volcano?fire:a,rings[3][i],[x+dx,base+h*(volcano?.925:1),z+dz],rings[3][j],volcano?0xff850c:0xfbc575);
  }
  return new THREE.Vector3(x+dx,base+h,z+dz);
}

export function tree(a:GeoAcc,x:number,y:number,z:number,size:number,style:string,n:number){
  const h=size;
  a.prim(UNIT.cyl6,x,y+.28*h,z,h*.105,h*.72,h*.105,0x513725);
  if(style==='jadewind'||style==='eldren'&&n>.5||style==='valen'&&n>.65){
    const b=style==='jadewind'&&n>.58;
    const colors=b?[0x924155,0xce5793,0xff99bb,0xffc4d3]:[0x215332,0x408129,0x83ae36,0xadcd43];
    lobe(a,[x,y+.66*h,z],h*.44,h*.36,colors,n*617,2);
    lobe(a,[x+.09*h,y+.85*h,z],h*.31,h*.24,colors,n*419,2,1.03,true);
  } else {
    const bog=style==='black-marsh',icy=style==='great-tundra'||style==='frostreach';
    const w=bog?.29:.53;
    skylineTree(a,x,y+h*.16,z,h,h*w*.51,n,bog?0x213c39:n>.46?0x184e38:0x35632a,
      icy?0xdeeff7:bog?0x416534:n>.46?0x3f893f:0x79962a);
  }
}
