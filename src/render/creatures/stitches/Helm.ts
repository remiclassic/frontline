import type { Stitch } from '../../../core/Stitches';
import type { CharacterId } from '../Fox';
import type { GeoAcc } from '../../../world/Geo';
import { fin, fine, loft, ring, shade, type V3 } from '../Sculpt';
import { orbit, seal, vane } from './Inlay';

/** All headwear sits above the expression mesh. Keep any high ornament
 * either ahead of the ears and antlers or well behind their swept volume. */
export function helm(a:GeoAcc,s:Stitch,id:CharacterId,height:number){
  const [cloth,night,trim,gem]=s.colors, cut=s.style[0], n=s.id;
  const y=height+(id==='badger'?.013:id==='rabbit'?.009:0);
  const sides=[-1,1],width=id==='owl'||id==='badger'?.184:id==='squirrel'?.156:.169;
  const edge=(h:number,w:number,d:number,z=0,tilt=0)=>ring('y',[0,y+h,z],w,d,16,
    {lift:(_,t)=>.012*Math.cos(t*2)+Math.sin(t)*tilt});
  const cap=(top:number,lean=0)=>{
    loft(a,[edge(-.026,width,.173),edge(.024,width+.006,.176),edge(top,.104,.098,.019,lean)],
      (_,normal)=>normal.y<.08?shade(cloth,.82):cloth,{capEnd:[0,y+top+.027,.031]});
  };
  const band=(r:number,h:number,color:number)=>{
    loft(a,[edge(h,width+r,.179+r),edge(h+.023,width+r,.179+r)],color);
  };
  const bead=(x:number,h:number,z:number,r:number,color:number)=>{
    loft(a,[ring('y',[x,y+h-r*.71,z],r*.68,r*.68,8),ring('y',[x,y+h,z],r,r,8),
      ring('y',[x,y+h+r*.72,z],r*.69,r*.69,8)],(_,normal)=>normal.y>.26?shade(color,1.3):color,
      {capStart:[x,y+h-r,z],capEnd:[x,y+h+r,z]});
  };
  const leaf=(x:number,h:number,u:number,v:number,z:number,col:number,w=.022)=>{
    vane(a,[x,y+h,z],[u,y+v,z+.014],[-(v-h)*w/.1,(u-x)*w/.1,0],[0,0,-.013],col);
  };
  const hood=cut==='hood'||cut==='halo';
  if(hood){
    loft(a,[edge(-.041,width+.011,.178),edge(.029,width+.009,.186),edge(.105,.09,.104,.041)],
      (_,normal)=>normal.y>.46?shade(cloth,1.15):normal.z>.4?night:cloth,
      {capEnd:[0,y+.151,n==='24'?.201:.087]});
    for(const sign of sides){
      const cheek=(h:number,x:number,w:number,d:number)=>ring('y',[sign*x,y+h,.011],w,d,8);
      loft(a,[cheek(.039,width-.028,.034,.094),cheek(-.049,width,.024,.119),cheek(-.128,width-.011,.029,.085)],
        (_,normal)=>normal.z<-.42?trim:cloth,{capEnd:[sign*.128,y-.196,.047]});
      if(n==='33')for(const v of [-.107,-.066])loft(a,[cheek(v,width-.006,.035,.112),cheek(v+.016,width-.004,.033,.115)],trim);
      if(n==='37')leaf(sign*.058,0,sign*.144,.071,-.146,gem);
    }
    band(.009,-.036,trim);
    if(n==='01')for(let j=0;j<7;j++){
      const t=j*Math.PI*2/7;
      leaf(0,.022,.068*Math.sin(t),.022+.068*Math.cos(t),-.203,trim,.035);
    }
    if(n==='09')for(const sign of sides)leaf(sign*.042,-.012,sign*.149,.027,-.155,trim);
    if(cut==='halo'){
      const lower=n==='40', r=lower?.226:n==='12'?.263:.241;
      const at:V3=[0,y+(lower?.018:.047),.166];
      orbit(a,at,r,lower?.161:r,.015,trim,n==='12'?3:n==='38'?2:0);
      if(n==='26'||n==='38'){
        orbit(a,at,r*.71,r*.99,.007,gem,0,.072);
        if(n==='26')orbit(a,at,r*1.1,.134,.009,trim,0,-.04);
      }
      const count=n==='12'?3:n==='38'?12:8;
      for(let j=0;j<count;j++){
        const t=(j+.5)/count*Math.PI*2;
        bead(r*Math.sin(t),at[1]-y+(lower?.161:r)*Math.cos(t),.164,.019,j%2?cloth:gem);
      }
      if(n==='40')for(const sign of sides)leaf(sign*.036,.029,sign*.151,.136,-.145,trim,.008);
    }
  }else if(cut==='sallet'){
    cap(n==='20'?.118:.086);
    band(.009,-.027,night);
    for(const sign of sides){
      const x=sign*(width-.011);
      vane(a,[x,y+.011,-.031],[x,y-.128,.027],[0,0,.075],[sign*.042,0,0],n==='06'?night:cloth);
      leaf(sign*.018,-.015,sign*.141,.051,-.146,trim,.011);
      if(n==='20'){
        const pt:V3=[sign*.073,y+.182,-.104];
        fin(a,[sign*.052,y+.066,-.085],[sign*.081,y+.066,-.076],pt,.016,night);
        bead(pt[0],pt[1]-y,pt[2],.021,gem);
      }
      if(n==='S09'){
        const bell=(h:number,w:number)=>ring('y',[sign*.168,y+h,-.087],w,w,8);
        loft(a,[bell(-.085,.05),bell(-.064,.033),bell(-.023,.024)],trim,{capEnd:true});
        bead(sign*.168,-.093,-.087,.018,gem);
      }
      if(n==='18')for(let j=0;j<3;j++)leaf(sign*(.068+j*.033),-.01,sign*(.081+j*.044),.094-j*.019,-.119,shade(cloth,1.18));
    }
    const beak=n==='02';
    vane(a,[0,y+.126,-.05],[0,y-(beak?.079:.039),beak?-.221:-.19],
      [.028,0,0],[0,0,-.046],trim);
    if(n==='06')for(const sign of sides)leaf(sign*.076,.021,sign*.147,.142,-.116,gem);
  }else if(cut==='band'||cut==='crown'){
    band(.004,-.022,cloth);band(.005,0,cloth);
    loft(a,[edge(.019,width+.006,.184),edge(.031,width+.005,.179)],trim);
    if(cut==='band'){
      for(const sign of sides)leaf(.106,.007,.205+sign*.022,sign*.062,.122,n==='30'?gem:cloth,.032);
      if(n==='S01'){
        for(let j=0;j<3;j++)leaf(-.077-.023*j,.024,-.091-.055*j,.141-j*.039,-.133,j===1?gem:cloth,.028);
      }else if(n==='10'){
        for(const sign of sides)for(const v of sides)bead(sign*.029,.006+v*.026,-.184,.032,trim);
      }
    }else{
      const count=n==='29'?8:n==='17'?10:12;
      for(let j=0;j<count;j++){
        const t=(j+.5)*Math.PI*2/count,x=Math.sin(t),z=-Math.cos(t);
        if(Math.abs(z)<.49)continue;
        const h=(j%3===0?.136:.086)*(n==='S05'?.45:1);
        const root:V3=[.154*x,y+.002,.15*z],tip:V3=[.204*x,y+h,z*.177];
        vane(a,root,tip,[-z*.055,0,x*.055],[.028*x,0,.028*z],n==='36'?cloth:trim,n==='29');
        bead(tip[0],h-(n==='17'?0:.043),tip[2],n==='17'?.025:.014,gem);
      }
      for(const sign of sides){
        if(n==='S05'||n==='32')for(let j=0;j<4;j++){
          const u=.063+.038*j,h=.006+j*.024;
          leaf(sign*u,h,sign*(u+.021),h+.079,-.149,trim);
          leaf(sign*u,h,sign*(u+.086),h+.032,-.145,n==='32'?gem:trim,.016);
        }
        if(n==='27'||n==='36')for(let j=0;j<3;j++)
          leaf(0,.021,sign*(.092+j*.037),.183-j*.051,-.139,j===1?trim:cloth,.014);
      }
    }
  }else if(cut==='cap'||cut==='plume'||cut==='brim'){
    const broad=cut==='brim', peak=n==='22'||n==='03', tilt=n==='14'?.048:n==='15'?-.029:.012;
    const top=peak?.107:cut==='plume'?.126:.088;
    loft(a,[edge(-.022,width,.171),edge(.042,width+.031,.201,0,tilt),
      edge(top,broad?.095:peak?.16:.141,broad?.104:.168,.01,tilt)],
      (_,normal)=>normal.y<-.22?night:cloth,{capEnd:[0,y+top+.028,.044]});
    band(.008,-.022,n==='21'||n==='22'?trim:night);
    if(broad){
      const w=n==='13'?.254:.283;
      loft(a,[edge(.019,width,.191),edge(-.025,w,w),edge(-.039,w,w)],(_,normal)=>normal.y>.3?cloth:trim);
      if(n==='13'){bead(-.147,.017,-.166,.041,gem);bead(-.147,.04,-.166,.027,trim);}
      else for(let j=0;j<3;j++)leaf(-.088,.006,-.124-j*.046,.142-j*.028,-.172,trim);
    }else{
      loft(a,[edge(-.025,.142,.166,-.066),edge(-.012,.149,.18,-.057)],night,{capStart:true,capEnd:true});
    }
    if(n==='15')orbit(a,[-.108,y+.053,-.166],.046,.039,.01,trim);
    if(n==='21')for(let j=0;j<11;j++){
      const t=j*Math.PI*2/11;
      bead(.15*Math.sin(t),-.008,.153*Math.cos(t),.034,j%2?trim:shade(trim,.87));
    }
    if(n==='22')for(const h of [.029,.071])orbit(a,[0,y+h,-.207],.022,.021,.007,gem);
    if(cut==='plume'){
      const count=n==='34'?7:n==='25'?4:3;
      for(let j=0;j<count;j++){
        const t=j/(count-1);
        const root:V3=[-.028,y+.056,-.154],top:V3=[.071+t*.055,y+.223-t*.117,-.122];
        const end:V3=[.258-t*.078,y+.143-t*.059,-.064];
        vane(a,root,top,[-.027,.025,0],[0,0,-.027],n==='25'?0x73d1f4:trim);
        vane(a,[.042+t*.05,top[1]-.049,-.125],end,[0,.046,0],[0,0,-.017],j%2?gem:trim);
      }
    }
  }else if(cut==='spire'){
    band(.002,-.022,night);
    for(let j=-2;j<=2;j++){
      const x=j*.068,h=.247-Math.abs(j)*(n==='08'?.039:.062);
      const row=(t:number,w:number)=>ring('y',[x*(1+t*.53),y+t*h,-.146+.021*j*j],w,.032,6);
      loft(a,[row(-.087,.041),row(.296,.057),row(.69,n==='08'?.045:.027)],
        (_,normal)=>normal.x>.4?shade(trim,.7):j%2===0?trim:cloth,{capEnd:[x*1.58,y+h,-.143+.021*j*j]});
      if(fine())leaf(x,-.007,x*1.45,h*.72,-.181+.021*j*j,gem,.007);
    }
  }else if(cut==='visor'){
    cap(.071);band(.007,-.014,night);
    for(const sign of sides){
      const x=sign*.077,h=n==='23'?.052:.033,round=n==='16'||n==='23';
      const lens=(k:number,z:number)=>ring('z',[x,y+h,z],.069*k,(round?.072:.044)*k,round?12:8);
      loft(a,[lens(1,-.105),lens(1.06,-.185),lens(.85,-.201)],trim);
      loft(a,[lens(.85,-.201),lens(.68,-.211)],(_,normal)=>normal.x<-.26?gem:night,{capEnd:true});
      fin(a,[x-.037,y+h+.013,-.212],[x-.013,y+h+.029,-.212],[x+.027,y+h-.018,-.212],.002,gem);
      if(n==='19'||n==='11')leaf(sign*.12,.038,sign*.216,.133,-.097,gem,.029);
      if(n==='35')for(const v of [-.025,0,.025])a.box(x+v,y+h,-.214,.012,.067,.011,trim);
    }
  }
  const raised=cut==='cap'||cut==='brim'||cut==='plume';
  if(cut!=='visor'&&n!=='22')seal(a,s,0,y+(cut==='band'?.006:raised?.051:.024),
    raised?-.21:n==='01'||n==='10'?-.203:-.185,cut==='band'?.032:.041);
  if(fine())seal(a,s,0,y+.008,.183,.034,1);
}
