import type { Stitch } from '../../../core/Stitches';
import type { GeoAcc } from '../../../world/Geo';
import type { CharacterId } from '../Fox';
import { loft, quad, ring, tri, type V3 } from '../Sculpt';

// Spend the triangles saved by removing the waist ring and cloak edge on
// the profile above the ears. A distant helmet costs at most 22 triangles.
export function distantHelm(a:GeoAcc,s:Stitch,id:CharacterId,neck:number,scale:number){
  const [cloth,,trim,gem]=s.colors,cut=s.style[0];
  const y=neck+scale*(id==='owl'?.313:id==='otter'?.248:id==='badger'?.273:.26);
  const w=(id==='owl'||id==='badger'?.209:.194)*scale;
  const rim=ring('y',[0,y-.027*scale,0],w,w,6);
  const cone=(height:number)=>{
    const top:V3=[0,y+height*scale,.02*scale];
    for(let j=0;j<6;j++)tri(a,rim[j],top,rim[(j+1)%6],j===0||j===5?gem:cloth);
  };
  const vane=(p:V3,q:V3,r:V3)=>{tri(a,p,q,r,trim);tri(a,p,r,q,trim);};
  if(cut==='halo'){
    cone(.15);
    const small=s.id==='40';
    const ray=(j:number,r:number):V3=>{
      const t=j*Math.PI/4;
      return [w*r*Math.sin(t),y+w*(.15+r*Math.cos(t)*(small?.7:1)),.163*scale];
    };
    for(let j=-2;j<2;j++){
      const p=ray(j,1.16),q=ray(j,1.37),r=ray(j+1,1.37),t=ray(j+1,1.16);
      quad(a,p,q,r,t,trim);quad(a,p,t,r,q,trim);
    }
  }else if(cut==='band'||cut==='crown'){
    const upper=ring('y',[0,y+.035*scale,0],w,w,6);
    loft(a,[rim,upper],c=>c.z<-.69*w?gem:c.z>.69*w?trim:cloth);
    if(cut==='crown')for(const j of [0,2,3,5]){
      const p=upper[j],q=upper[(j+1)%6];
      vane(p,q,[(p[0]+q[0])*.72,y+.134*scale,(p[2]+q[2])*.72]);
    }
  }else if(cut==='brim'||cut==='spire'){
    const brim=cut==='brim',r=brim?1.43:1.015;
    cone(brim?.12:.28);
    const edge=ring('y',[0,y+(brim?-.051:.006)*scale,0],w*r,w*r,6);
    loft(a,[rim,edge],trim);
  }else{
    const hood=cut==='hood',slant=cut==='cap'?.037*scale:0;
    const h=y+(hood?.089:cut==='visor'?.044:.068)*scale;
    const top=ring('y',[slant,h,.015],w*.71,w*.69,6);
    loft(a,[rim,top],c=>c.z<-.636*w?gem:cloth,{capEnd:[slant,h+(hood?.091:.04),hood?.123:.027]});
    if(cut==='plume'){
      vane([-.054,y+.07,0],[.076,y+.065,0],[.139,y+.313*scale,.069]);
    }else if(hood){
      for(const j of [1,4])vane(rim[j],rim[j+1],[rim[j][0],y-.141,0]);
    }else if(cut==='sallet')vane(top[1],top[5],[0,y-.064,-w*1.13]);
    else vane(rim[1],rim[5],[0,y-.018,-1.29*w]);
  }
}

// Two double-sided folds preserve the opposing tail sweeps and hem cuts.
// The brooch replaces the detailed embroidered design at this scale.
export function distantCloak(a:GeoAcc,s:Stitch|undefined,full:boolean,top:number,drop:number,base:number,lining:number){
  const hem=s?.style[3], [cloth,shade,trim]=s?.colors??[base,lining];
  const x=full?0:.156,centre=full?0:.213;
  const offset=hem==='fork'?.18:hem==='split'?.115:hem==='point'?-.158:hem==='square'?0:-.065;
  const p:V3=[x,top,.147],q:V3=[centre,top-drop*(1-offset),.272];
  for(const side of [-1,1]){
    const l:V3=[x+side*(full?.265:.167),top-.021,.132];
    const r:V3=[centre+side*(full?.366:.232),top-drop*(full||side>0?1:.871),.226];
    quad(a,p,side<0?l:q,r,side<0?q:l,cloth);
    quad(a,p,side<0?q:l,r,side<0?l:q,shade);
  }
  if(s){
    const cx=x+(centre-x)*.33,cy=top-drop*.33;
    const l:V3=[cx-.096,cy,.209],r:V3=[cx+.096,cy,.209];
    tri(a,[cx,cy+.111,.19],l,r,trim);
    tri(a,[cx,cy-.119,.246],r,l,s.colors[3]);
  }
}

export function distantPad(cut?:string){
  switch(cut){
    case 'feather':case 'fin':return {span:1.49,reach:.158,rise:.166};
    case 'horn':case 'crag':return {span:1.43,reach:.095,rise:.239};
    case 'leaf':case 'fur':return {span:1.71,reach:.05,rise:.1};
    case 'block':case 'round':return {span:1.58,reach:.037,rise:.136};
    default:return {span:1.22,reach:-.049,rise:.078};
  }
}
