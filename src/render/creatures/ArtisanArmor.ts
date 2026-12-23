import { armorDyes, artisanCosmetic, craftTheme, type ArmorTheme } from '../../core/ArtisanLook';
import { regaliaId } from '../../core/Regalia';
import { stitchStyle } from '../../core/Stitches';
import { helm as stitchHelm } from './stitches/Helm';
import { shoulders as stitchShoulders } from './stitches/Shoulders';
import { chest as stitchChest } from './stitches/Plate';
import type { CharacterId } from './Fox';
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

export function artisanHelm(a:GeoAcc,y:number,style:string,character:CharacterId='fox') {
  const stitch=stitchStyle(style);
  if(stitch?.style[0]){stitchHelm(a,stitch,character,y);return true;}
  const id=regaliaId(style);
  if(id){royal[id].helm(a,y);return true;}
  const palette=artisanCosmetic('helmet',style)?.colors;
  if(!palette)return false;
  const [cloth,shadow,trim]=palette;
  const rim=(h:number,w:number,d:number,z=0)=>ring('y',[0,y+h,z],w,d,12,
    {lift:(_,t)=>.017*Math.cos(t*2)});
  if(style==='made-marshhat'){
    loft(a,[rim(-.036,.256,.254),rim(-.019,.257,.253),rim(.009,.15,.15),
      rim(.087,.118,.114)],(_,n)=>n.y<0?shadow:cloth,{capStart:true,capEnd:true});
    loft(a,[rim(.011,.154,.155),rim(.049,.139,.138)],trim);
    return true;
  }
  if(style==='made-clovercap'){
    loft(a,[rim(-.034,.156,.175),rim(.013,.176,.179),rim(.072,.131,.126,.013)],
      (_,n)=>n.y<.1?shadow:cloth,{capEnd:[-.037,y+.093,.021]});
    loft(a,[rim(-.033,.161,.186,-.039),rim(-.019,.164,.183,-.038)],cloth,{capStart:true,capEnd:true});
    for(const side of [-1,1])for(const row of [-1,1]) {
      a.prim(UNIT.ico,-.088+.015*side,y+.018+.015*row,-.153,.039,.037,.028,trim);
    }
    return true;
  }
  if(style==='made-mooncrown'){
    loft(a,[rim(-.02,.164,.169),rim(.021,.163,.168)],cloth);
    loft(a,[rim(-.017,.166,.17),rim(-.005,.166,.17)],shadow);
    for(let i=-2;i<=2;i++){
      const x=Math.sin(i*.67),z=-Math.cos(i*.67),h=.165-.031*Math.abs(i);
      loft(a,[ring('y',[.148*x,y+.005,.15*z],.051,.027,6),
        ring('y',[.158*x,y+.044,.164*z],.037,.023,6)],cloth,
        {capEnd:[.177*x,y+h,.178*z]});
      a.prim(UNIT.ico,.167*x,y+.038,.179*z,.039,i?.048:.083,.036,trim);
    }
    return true;
  }
  if(style==='made-tinhelm'){
    loft(a,[rim(-.041,.171,.178),rim(.011,.176,.181),rim(.088,.119,.117)],
      (_,n)=>n.y>.6?shade(cloth,1.18):cloth,{capEnd:[0,y+.122,0]});
    loft(a,[rim(-.044,.173,.181),rim(-.019,.177,.184)],shadow);
    for(const side of [-1,1]) {
      loft(a,[ring('z',[0,y+.01,.18*side],.015,.021,6),
        ring('z',[0,y+.095,.116*side],.016,.023,6),ring('z',[0,y+.126,0],.013,.019,6)],trim);
      for(const x of [-.11,0,.11])a.prim(UNIT.ico,x,y-.023,side*(x?.14:.183),.025,.026,.024,trim);
    }
    return true;
  }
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
  const stitch=stitchStyle(style);
  if(stitch?.style[1])return stitchShoulders(a,stitch,side,width);
  const id=regaliaId(style);
  if(id)return royal[id].shoulder(a,side,width);
  const colors=artisanCosmetic('shoulders',style??'')?.colors;
  if(colors&&style==='made-sunbands'){
    const x=side*(width-.067);
    // Front and rear bosses keep the sunburst visible from the chase camera.
    for(const face of [-1,1]){
      const disc=(z:number,r:number)=>ring('z',[x,.508,face*z],r,r,12);
      loft(a,[disc(.113,.079),disc(.146,.077),disc(.153,.063)],colors[1],{capEnd:true});
      loft(a,[disc(.153,.062),disc(.162,.036)],colors[2],{capEnd:[x,.508,face*.179]});
      if(fine())for(let j=0;j<8;j++){
        const angle=j*Math.PI/4;
        a.prim(UNIT.ico,x+.068*Math.sin(angle),.508+.068*Math.cos(angle),face*.152,.021,.029,.014,colors[2],0,0,-angle);
      }
    }
  }
  if(colors&&style==='made-scaleguard')for(let j=-1;j<=1;j++){
    const z=j*.073;
    const scale=(x:number,y:number,w:number,d:number)=>ring('y',[side*(width+x),y,z],w,d,6);
    loft(a,[scale(-.064,.544,.068,.055),scale(-.041,.612,.058,.048)],
      (_,n)=>n.y>.35?colors[2]:colors[0],{capEnd:[side*(width+.049),.657,z+.052]});
  }
  if(colors&&style==='made-epaulettes'){
    const x=side*(width-.01);
    for(let i=-3;i<=3;i++){
      const z=i*.035,y=.402+.019*Math.abs(i);
      loft(a,[ring('y',[x,.516,z],.016,.013,5),ring('y',[x+side*.025,y,z],.016,.017,5)],
        colors[2],{capEnd:[x+side*.03,y-.027,z]});
    }
  }
  const theme=style==='made-pauldrons'?'thornback':craftTheme(style);
  if(theme)crest(a,theme,side,width-.066,.568,0,1.03);
  if(style==='made-pads')for(let i=0;i<3;i++){
    a.prim(UNIT.ico,side*(width-.048),.571,-.067+i*.069,.116,.065,.11,i===1?0x713e28:0x94a538,0,.15,side*.18);
  }
}

export function benchCoat(style?:string) {
  return !!stitchStyle(style)?.style[2]||style==='made-bloomcoat'||style==='made-mosscoat'||style==='made-copperplate'||style==='made-frostmail';
}

export function artisanChest(a:GeoAcc,style:string|undefined,span:number,depth:number) {
  const stitch=stitchStyle(style);
  if(stitch?.style[2])return stitchChest(a,stitch,span,depth);
  const id=regaliaId(style);
  if(id)return royal[id].chest(a,span,depth);
  if(!style?.startsWith('made-'))return;
  const colors=artisanCosmetic('uniform',style)?.colors;
  if(!colors)return;
  const [cloth,shadow,trim]=colors;
  const row=(y:number,t:number,width:number)=>ring('y',[0,y,0],span*width,depth*t,12,
    {lift:(_,q)=>-.043*Math.max(0,Math.cos(q))**4});
  if(style==='made-bloomcoat'||style==='made-mosscoat') {
    loft(a,[row(.137,1.01,.89),row(.288,1.09,.99),row(.455,1.14,1.041)],
      (_,n)=>n.z>.42?shadow:cloth);
    for(let j=0;j<4;j++) {
      const y=.162+.059*j,w=span*(.32+.041*j),z=depth*(1.07+j*.024);
      if(style==='made-bloomcoat')for(const s of [-1,1]){
        loft(a,[ring('x',[0,y-.014,-z],.008,.009,4),ring('x',[s*w*.54,y-.008,-z],.008,.009,4),
          ring('x',[s*w,y,-z+.018],.009,.008,4)],trim);
      }
      for(const s of [-1,1])a.prim(UNIT.ico,s*w,y,-z+.013,.032,.031,.026,trim);
    }
    return;
  }
  for(let i=0;i<3;i++){
    const y=.172+i*.075,w=.88+i*.09,d=1.06+i*.065;
    loft(a,[row(y,d,w),row(y+.024,d+.013,w+.014),row(y+.095,d+.033,w+.053)],
      (p,n)=>p.y<y+.014?shadow:n.z<-.69?cloth:shade(cloth,.83));
    if(fine())loft(a,[row(y,d+.016,w+.009),row(y+.009,d+.018,w+.014)],i===2?trim:shadow);
  }
  if(style==='made-copperplate'||style==='made-frostmail') {
    for(let j=0;j<3;j++)for(let i=-2;i<=2;i++){
      const y=.171+.076*j,x=i*span*.29;
      const z=-depth*(1.09+.063*j)*Math.sqrt(1-(i*.274)**2);
      if(style==='made-copperplate')a.prim(UNIT.ico,x,y,z,.026,.026,.021,trim);
      else loft(a,[ring('y',[x,y+.047,z],.035,.015,6),ring('y',[x,y+.016,z-.005],.031,.012,6)],
        i%2?trim:cloth,{capEnd:[x,y-.03,z-.009]});
    }
  }else if(style!=='made-vest'){
    a.prim(UNIT.ico,0,.326,-depth*1.22,.118,.137,.057,trim);
    a.prim(UNIT.ico,0,.329,-depth*1.32,.068,.086,.053,colors[3]??0xff8421);
  }
}

export function artisanCollar(a:GeoAcc,style:string|undefined,y:number,width:number,depth:number) {
  if(!style?.startsWith('made-'))return;
  const colors=artisanCosmetic('scarf',style)?.colors;
  if(!colors)return;
  const [cloth,trim,accent]=colors;
  if(style==='made-berryband'){
    const x=-width*.47,z=-depth-.012;
    a.prim(UNIT.ico,x,y-.013,z,.096,.083,.085,accent);
    for(const side of [-1,1])fin(a,[x-.03,y,z],[x+.026,y,z],
      [x+.056*side,y-.171+.039*side,z-.041],.022,side>0?cloth:trim);
  }else if(style==='made-torc'){
    const band=(dy:number)=>ring('y',[0,y+dy,0],width*1.013,depth*1.041,16,
      {lift:(_,t)=>-.046*Math.cos(t)**4});
    loft(a,[band(-.015),band(.011)],trim);
    a.prim(UNIT.ico,0,y-.078,-depth*1.073,.095,.113,.079,accent);
    a.prim(UNIT.ico,0,y-.079,-depth*1.183,.063,.076,.065,trim);
  }else if(style==='made-frostcollar'){
    for(let j=0;j<14;j++){
      const t=Math.PI*j/7;
      a.prim(UNIT.ico,width*.9*Math.sin(t),y+.01-.034*Math.cos(t),-depth*.96*Math.cos(t),
        .112,.108,.107,j%2?cloth:accent,t,.13);
    }
  }
}
