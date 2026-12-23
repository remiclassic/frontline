import * as T from 'three/webgpu';
import {attribute,mix,positionLocal,positionWorld,smoothstep,texture,vec2,vec3} from 'three/tsl';
import {worldMat} from '../render/Look';
import {chestnutWashV1,falloff,finishRange,ironwildBrushV1,occlusion} from '../warcamp/IronwildBrushV1';
import {type GeoAcc,UNIT} from './Geo';

const brush=ironwildBrushV1;

// Project each board along its longest visible edge before the axle turns.
// Components are face coordinates in metres, grain offset and rim pin mask.
export function paintBoard(a:GeoAcc,data:number[],start:number,w:number,h:number,d:number){
  const dims=[w,h,d],p=UNIT.box.attributes.position,n=UNIT.box.attributes.normal;
  const offset=(start*.037)%1;
  finishRange(a,start,'timber',brush);
  for(let j=0;j<p.count;j++){
    const axis=n.getX(j)?0:n.getY(j)?1:2;
    let u=(axis+1)%3,v=(axis+2)%3;
    if(dims[u]<dims[v])[u,v]=[v,u];
    data.push(p.getComponent(j,u)*dims[u],p.getComponent(j,v)*dims[v],offset,h>w&&axis===2?1:0);
    const i=3*(start+j),radius=Math.hypot(a.pos[i],a.pos[i+1]);
    const shadow=occlusion(brush,.41*falloff(radius,.64),.3*falloff(radius-2.32,.24),0);
    const gain=shadow*(h>w?2.15:1.62)*(.92+.16*offset);
    a.col[i]*=gain;a.col[i+1]*=gain*1.08;a.col[i+2]*=gain*1.13;
  }
}

export function dressWheel(a:GeoAcc,data:number[],hub:number,cap:number){
  for(let j=hub;j<a.vertexCount;j++){
    const i=3*j,metal=j>=cap;
    data.push(0,0,-1,metal?1:0);
    const gain=metal?.8+.42*Math.max(0,a.nor[i+1]+.4*a.nor[i+2]):1.52;
    for(let k=0;k<3;k++)a.col[i+k]*=gain;
  }
  const geometry=a.build();
  geometry.setAttribute('millBoard',new T.Float32BufferAttribute(data,4));
  if(typeof document==='undefined')return new T.Mesh(geometry,worldMat);
  const mat=worldMat.clone(),wash=chestnutWashV1();
  const board=attribute('millBoard','vec4'),wood=smoothstep(-.9,0,board.z);
  const grain=texture(wash,board.xy.mul(vec2(.97,2.1)).add(board.z)).r.sub(.5);
  const base=worldMat.colorNode as T.Node<'vec3'>;
  // Painted brass heads and dark washers sit flat on the existing rim faces.
  const r=vec2(board.x.abs().sub(.285),board.y).length();
  const pin=smoothstep(.032,.041,r).oneMinus().mul(board.w).mul(wood);
  const washer=smoothstep(.044,.064,r).oneMinus().mul(board.w).mul(wood);
  const edge=smoothstep(.092,.126,board.y.abs()).mul(board.w).mul(wood);
  const stain=grain.mul(brush.timber.grain).mul(wood).add(1).add(edge.mul(.48)).sub(washer.mul(.64));
  const brass=vec3(.88,.42,.087).mul(board.y.mul(10).add(.95));
  // A gold band follows the existing octagonal axle face.
  const hubRadius=positionLocal.xy.length();
  const band=smoothstep(.008,.022,hubRadius.sub(.33).abs()).oneMinus()
    .mul(wood.oneMinus()).mul(board.w.oneMinus()).mul(smoothstep(.81,.835,positionLocal.z));
  const pigment=mix(mix(base.mul(stain),brass,pin),vec3(.72,.31,.06),band);
  // Only the waterline stays fixed in world space.
  const wet=smoothstep(.04,1.26,positionWorld.y).oneMinus();
  mat.colorNode=pigment.mul(mix(vec3(1),vec3(.45,.59,.68),wet));
  const metal=wood.oneMinus().mul(board.w).add(pin).add(band);
  mat.roughnessNode=mix((worldMat.roughnessNode as T.Node<'float'>).mul(.92),brush.brass.roughness,metal).sub(wet.mul(.27)).max(.29);
  mat.metalnessNode=metal.mul(.29);
  mat.name='Millrace wheel - chestnut wash';
  geometry.addEventListener('dispose',()=>{wash.dispose();mat.dispose()});
  return new T.Mesh(geometry,mat);
}

// Only visit vertices appended by this millhouse, including across tile seams.
export function shadeMillhouse(a:GeoAcc,start:number,cx:number,base:number,cz:number){
  for(let i=start*3;i<a.pos.length;i+=3){
    if(a.col[i]>1.2)continue;
    const x=a.pos[i]-cx,y=a.pos[i+1]-base,z=a.pos[i+2]-cz,up=a.nor[i+1];
    const side=falloff(x+3.2,.78),sill=side*falloff(z,1.48)*falloff(y-.91,.36);
    const bearing=falloff(x+3.27,1.6)*falloff(z,.89)*falloff(y+base-2.27,1.14);
    const eave=falloff(y-3.58,.75),foot=falloff(y-.02,.59);
    const post=falloff(Math.abs(x)-3.1,.39)*falloff(Math.abs(z)-2.95,.48);
    const shade=occlusion(brush,.46*eave+.35*sill+.31*bearing,.38*foot+.18*post,up);
    const roof=y>3.76,wood=a.col[i]<.34&&a.col[i]>a.col[i+2]*1.5;
    const tint=roof?brush.slate.tint:wood?brush.timber.tint:y<.1?brush.masonry.tint:brush.plaster.tint;
    const light=shade*(roof?1.06:wood?1.37:1)*(.98+.11*up-.06*a.nor[i]);
    for(let j=0;j<3;j++)a.col[i+j]*=light*tint[j];
  }
}
