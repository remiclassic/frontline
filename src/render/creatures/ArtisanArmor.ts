import { armorDyes, artisanCosmetic, craftTheme, type ArmorTheme } from '../../core/ArtisanLook';
import { regaliaId } from '../../core/Regalia';
import * as dawn from './regalia/Dawn';
import * as eclipse from './regalia/Eclipse';
import * as wildwood from './regalia/Wildwood';
import { GeoAcc, UNIT } from '../../world/Geo';
import { fin, fine, loft, ring, shade, type V3 } from './Sculpt';

const royal={dawn,eclipse,wildwood};

// A small repeated crest binds each helm to its pair of pauldrons. Built in
// bone space so ears, cape and arms keep their own animation and pivots.
function crest(a:GeoAcc,theme:ArmorTheme,s:number,x:number,y:number,z:number,k:number) {
  const [cloth,shadow,trim,gem]=armorDyes[theme];
  const p=(dx:number,dy:number,dz:number):V3=>[s*(x+dx*k),y+dy*k,z+dz*k];
  const jewel=(offset:number,h:number,r:number,color:number)=>{
    const bands=[ring('y',p(offset,0,0),r*k,r*k,6),
      ring('y',p(offset+.019,h*.61,.018),r*.72*k,r*.85*k,6)];
    loft(a,bands,(_,n)=>shade(color,1+.14*n.x+.2*n.y),{capEnd:p(offset+.038,h,.045)});
  };
  const horn=(dark:boolean)=>{
    const bands=[[0,-.019,0,.034],[.038,.012,-.006,.039],[.068,.061,.003,.026],[.069,.112,.036,.014]];
    loft(a,bands.map(([u,v,d,r])=>ring('y',p(u,v,d),k*r,k*r,8)),
      (c,n)=>shade(dark?shadow:trim,.91+.09*n.z+.11*n.y),{capStart:true,capEnd:p(.044,.14,.071)});
    if(fine())loft(a,[ring('y',p(.04,.018,-.005),k*.04,k*.04,8),
      ring('y',p(.052,.034,-.004),k*.036,k*.036,8)],dark?gem:cloth);
  };
  if(theme==='thornback'){
    horn(false);
    for(const dir of [-1,1])fin(a,p(0,.01,-.015),p(.038,.028,0),p(.054,.061,dir*.083),.024*k,cloth);
  }else if(theme==='frostfang'){
    for(let j=-1;j<=1;j++)jewel(.036*j,.145-.043*Math.abs(j),.032,j?gem:trim);
  }else if(theme==='stonemaw'){
    a.prim(UNIT.ico,...p(0,.023,0),.158*k,.133*k,.153*k,shadow,.43);
    jewel(.012,.151,.047,trim);
    jewel(.07,.093,.033,gem);
  }else if(theme==='tidebreaker'){
    for(let j=0;j<3;j++){
      const d=j*.063;
      fin(a,p(-.025,0,d-.061),p(.022,0,d+.012),p(.055,.063+j*.019,d+.038),k*.037,j===1?cloth:gem);
      fin(a,p(.023,0,d-.033),p(.039,.029,d-.011),p(.058,.068+j*.019,d+.041),k*.011,trim);
    }
  }else if(theme==='emberdrake'){
    horn(true);
    jewel(.003,.09,.027,gem);
    jewel(-.031,.053,.025,trim);
  }else{
    for(let j=0;j<4;j++){
      const u=.022*j;
      fin(a,p(u-.026,0,-.022),p(u+.021,0,.011),p(u+.074,.172-.032*j,.119),.027*k,j%2?gem:trim);
    }
  }
}

export function artisanHelm(a:GeoAcc,y:number,style:string) {
  const id=regaliaId(style);
  if(id){royal[id].helm(a,y);return true;}
  const palette=artisanCosmetic('helmet',style)?.colors;
  if(!palette)return false;
  const [cloth,shadow,trim]=palette;
  const rim=(h:number,w:number,d:number,z=0)=>ring('y',[0,y+h,z],w,d,12,
    {lift:(_,t)=>.017*Math.cos(t*2)});
  if(style==='made-goggles'){
    loft(a,[rim(-.035,.153,.153),rim(-.009,.15,.15)],shadow);
    for(const s of [-1,1]){
      a.prim(UNIT.cyl,s*.06,y-.029,-.146,.121,.046,.121,cloth,Math.PI/2,-s*.26);
      a.prim(UNIT.cyl,s*.065,y-.029,-.166,.09,.049,.09,trim,Math.PI/2,-s*.26);
      a.prim(UNIT.ico,s*.058,y-.012,-.194,.036,.014,.007,0xffffff);
    }
    return true;
  }
  const hood=style==='made-hood';
  loft(a,[rim(-.044,.167,.174),rim(-.014,.165,.172),rim(.046,.144,.147,.016),
    rim(.082,.086,.104,.029)],(c,n)=>n.y>.45?shade(cloth,1.13):n.z>.17?shadow:cloth,
    {capEnd:[0,y+(hood?.147:.108),hood?.148:.032]});
  loft(a,[rim(-.041,.17,.18),rim(-.027,.17,.181)],trim);
  const theme=craftTheme(style);
  for(const s of [-1,1]){
    if(theme)crest(a,theme,s,.109,y+.021,.008,.83);
    fin(a,[.154*s,y,.034],[.138*s,y-.011,-.092],
      [.156*s,y-(hood?.19:.102),.004],.023,shadow);
  }
  a.prim(UNIT.ico,0,y+.006,-.175,.068,.089,.037,trim);
  return true;
}

export function artisanShoulder(a:GeoAcc,style:string|undefined,side:number,width:number) {
  const id=regaliaId(style);
  if(id)return royal[id].shoulder(a,side,width);
  const theme=style==='made-pauldrons'?'thornback':craftTheme(style);
  if(theme)crest(a,theme,side,width-.066,.568,0,1.03);
  if(style==='made-pads')for(let i=0;i<3;i++){
    a.prim(UNIT.ico,side*(width-.048),.571,-.067+i*.069,.116,.065,.11,i===1?0x713e28:0x94a538,0,.15,side*.18);
  }
}

export function artisanChest(a:GeoAcc,style:string|undefined,span:number,depth:number) {
  const id=regaliaId(style);
  if(id)return royal[id].chest(a,span,depth);
  if(!style?.startsWith('made-'))return;
  const colors=artisanCosmetic('uniform',style)?.colors;
  if(!colors)return;
  const [cloth,shadow,trim]=colors;
  const row=(y:number,t:number,width:number)=>ring('y',[0,y,0],span*width,depth*t,12,
    {lift:(_,q)=>-.043*Math.max(0,Math.cos(q))**4});
  for(let i=0;i<3;i++){
    const y=.172+i*.075,w=.88+i*.09,d=1.06+i*.065;
    loft(a,[row(y,d,w),row(y+.024,d+.013,w+.014),row(y+.095,d+.033,w+.053)],
      (p,n)=>p.y<y+.014?shadow:n.z<-.69?cloth:shade(cloth,.83));
    if(fine())loft(a,[row(y,d+.016,w+.009),row(y+.009,d+.018,w+.014)],i===2?trim:shadow);
  }
  if(style!=='made-vest'){
    a.prim(UNIT.ico,0,.326,-depth*1.22,.118,.137,.057,trim);
    a.prim(UNIT.ico,0,.329,-depth*1.32,.068,.086,.053,colors[3]??0xff8421);
  }
}
