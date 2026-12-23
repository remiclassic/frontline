import type { Stitch } from '../../../core/Stitches';
import type { GeoAcc } from '../../../world/Geo';
import { fine, loft, ring, shade, type V3 } from '../Sculpt';
import { orbit, seal, vane } from './Inlay';

/** Span follows the outside of each character's existing arch. Keep the front
 * edge of the badge free and build the long ornaments out over the arm. */
export function shoulders(a:GeoAcc,s:Stitch,side:number,width:number){
  const [cloth,night,trim,gem]=s.colors, cut=s.style[1], n=s.id;
  const p=(offset:number,y:number,z:number):V3=>[side*(width+offset),y,z];
  const disk=(x:number,y:number,z:number,r:number,col:number,depth=.021,k=10)=>{
    const row=(u:number,d:number)=>ring('z',p(x,y,z+d),u*r,u*r,k);
    loft(a,[row(.94,depth),row(1,0),row(.81,-depth)],(_,normal)=>normal.y>.32?shade(col,1.24):col,
      {capStart:true,capEnd:true});
  };
  if(cut==='leaf'||cut==='feather'||cut==='fin'){
    // The outer vanes fan forward as well as back, so the same cut reads
    // from the fitting room, from above and over the wearer's shoulder.
    const count=n==='34'?(side<0?4:3):n==='14'?7:n==='27'||n==='40'?6:cut==='leaf'?4:5;
    const rise=cut==='leaf'?-.095:n==='19'?.161:n==='38'?.154:n==='36'?.136:cut==='fin'?.096:.078;
    for(let j=0;j<count;j++){
      const t=j/(count-1),z=t*2-1;
      const offset=.106-.082*z*z, h=.584+rise-z*z*.094+z*(n==='19'?.132:.016);
      const tip=p(offset,h,z*.194), root=p(-.142,.55,.087*z);
      const ink=n==='14'?(j%3===1?night:trim):n==='01'||n==='17'?trim:
        n==='34'?[trim,gem,cloth,0xc83947][j]:n==='19'||n==='27'||n==='36'||n==='S06'?cloth:
        j%2?shade(cloth,1.19):cloth;
      const across:V3=[.026*z*side,.024*z,cut==='fin'?.073:.058];
      const ridge:V3=[side*.022,.043,0];
      if(n==='14'){
        const reach=j%3===1?.093:.136;
        a.box(...p(-.018,.623+.018*(j%3===1?1:0),z*.102),reach*2,.046,.034,ink,0,-.16*side*z,.31*side);
      }else if(n==='S06'||n==='36'){
        const row=(u:number,w:number)=>ring('x',p(-.135+u*.236,.573+u*(n==='36'?.132:.058),(.06+.13*u)*z),.024*w,.057*w,4);
        loft(a,[row(0,.49),row(.93,1),row(1,1.02)],c=>Math.abs(c.x)>width+.087?trim:ink,{capEnd:true});
      }else{
        vane(a,root,tip,across,ridge,ink,cut!=='feather');
        if(fine())vane(a,p(-.109,.582,.091*z),tip,[0,0,.009],[side*.016,.055,0],
          n==='01'?gem:n==='40'||n==='17'?gem:trim);
      }
    }
    for(const f of [-1,1]){
      const rear=f>0;
      const root=p(-.111,.567,f*.116),tip=p(.059,.419,f*.136);
      vane(a,root,tip,[side*.039,.033,0],[0,0,f*.047],rear||cut==='fin'?trim:cloth);
      if(cut==='fin')for(let j=0;j<3;j++){
        const z=f*(.141-j*.023);
        vane(a,p(-.094,.565,z),p(.058,.415+j*.057,z),[side*.019,.042,0],[0,0,f*.045],j===1?gem:cloth,true);
      }
    }
    if(n==='24')for(const j of [-1,0,1])vane(a,p(-.04,.545,j*.079),p(.042,.354+.042*j*j,j*.069),
      [0,0,.049],[side*.046,0,0],trim,true);
  }else if(cut==='strap'){
    for(const z of [-.068,.053]){
      const section=(x:number,h:number,w:number)=>ring('x',p(x,h,z),.017,w,6);
      loft(a,[section(-.171,.532,.039),section(-.108,.62,.044),section(.003,.579,.047),section(.037,.493,.032)],
        (_,normal)=>normal.y<0?night:n==='30'?trim:cloth,{capEnd:true});
      if(n==='31')a.box(...p(-.031,.612,z),.043,.031,.101,trim,0,0,-side*.36);
    }
    if(n==='03'){
      const roll=(v:number,w:number)=>ring('z',p(-.029,.611,v),w,w,8);
      loft(a,[roll(-.142,.045),roll(.192,.045)],night,{capStart:true,capEnd:true});
      for(const z of [-.144,.042,.146])loft(a,[roll(z,.052),roll(z+.025,.052)],trim);
      disk(-.029,.611,-.158,.028,cloth);
    }
    if(n==='33')for(const f of [-1,1])orbit(a,p(-.023,.613,.065*f),.064,.046,.015,trim,0,.044*f);
  }else if(cut==='block'){
    const count=n==='15'?4:n==='04'?2:3;
    for(let j=0;j<count;j++){
      const x=-.157+.19*j/(count-1),y=.568-.052*(j/(count-1))**2;
      const ink=n==='15'?shade(0xc3824a,j%2?.95:1.23):cloth;
      a.box(...p(x,y,0),.24/count,.113,.284,ink,0,0,-.29*side);
      a.box(...p(x,y+.059,0),.17/count,.017,.291,j%2?trim:shade(ink,1.27),0,0,-.29*side);
      if(n==='23')disk(x,y,-.148,.024,gem,.009);
    }
    if(n==='23'){
      const flue=(x:number,r:number)=>ring('x',p(x,.619,.067),r,r,8);
      loft(a,[flue(-.146,.044),flue(.045,.044),flue(.051,.032)],trim,{capEnd:true});
    }
  }else if(cut==='round'){
    const r=n==='25'?.127:n==='S02'?.058:.094;
    for(const f of [-1,1]){
      const z=f*.13;
      disk(-.034,.528,z,r,trim,.052,n==='20'?6:14);
      disk(-.034,.528,z+f*.043,r*.886,n==='10'?cloth:night,.02,n==='20'?6:14);
      if(n==='05'||n==='S02'||n==='20')for(let j=0;j<6;j++){
        const t=j*Math.PI/3;
        disk(-.034+r*Math.sin(t),.528+r*Math.cos(t),z+f*.04,r*.29,n==='S02'?trim:j%2?gem:cloth,.009,6);
      }
    }
    if(n==='09'||n==='35'){
      const lamp=(h:number,w:number)=>ring('y',p(-.028,h,0),w,w,8);
      loft(a,[lamp(.568,.111),lamp(.589,.093),lamp(.66,.069)],n==='35'?trim:gem,{capEnd:true});
      loft(a,[lamp(.653,.092),lamp(.685,.034)],trim,{capEnd:true});
      for(const dir of [-1,1])a.box(...p(-.028+dir*.043,.617,-.068),.012,.094,.018,night);
      orbit(a,p(-.028,.693,0),.029,.03,.007,trim);
    }else if(n==='16'||n==='10'){
      const bowl=(h:number,w:number)=>ring('y',p(-.067,h,0),w,w*1.25,12);
      loft(a,[bowl(.501,.144),bowl(.571,.128),bowl(.627,.094),bowl(.636,.065)],cloth,{capEnd:true});
      loft(a,[bowl(.513,.146),bowl(.532,.142)],trim);
    }
    if(n==='S02')for(let j=0;j<5;j++)disk(.027-j*.033,.561+j*.011,-.106,.023,trim);
    seal(a,s,...p(-.034,.528,-.198),r*.62);
    return;
  }else if(cut==='fur'){
    const count=fine()?9:5;
    for(let j=0;j<count;j++){
      const t=j*Math.PI/(count-1);
      const x=-.116+.132*Math.sin(t),z=.132*Math.cos(t),y=.574+.018*Math.sin(j*2.41);
      const tuft=(h:number,r:number)=>ring('y',p(x,h,z),r,r,6);
      const color=n==='37'?[gem,trim,cloth,night][j%4]:j%2?trim:shade(trim,.84);
      loft(a,[tuft(y-.105,.058),tuft(y,.072),tuft(y+.048,.047)],color,{capEnd:p(x,y+.067,z)});
      if(n==='07'||j%2)vane(a,p(x,y,z),p(x+.062,y-(n==='07'?.204:.156),z*1.14),
        [0,.02,.046],[side*.054,0,.027],n==='07'?0xc7f7ff:color,true);
    }
    if(n==='21')for(const u of [-.046,.044])disk(u,.593,-.098,.041,gem);
  }else if(cut==='horn'){
    if(n==='26'){
      for(let j=-1;j<=1;j++)orbit(a,p(-.016,.573,j*.061),.147,.106,.012,j?trim:gem,0,.062*j);
    }else{
      const ivory=n==='06',crater=n==='29',d=.517;
      const arc=(x:number,y:number,r:number,tilt:number)=>Array.from({length:fine()?10:6},(_,i)=>{
        const t=i*Math.PI*2/(fine()?10:6);
        return p(x-r*Math.sin(tilt)*Math.cos(t),d+y+r*Math.cos(tilt)*Math.cos(t),r*Math.sin(t));
      });
      const path=[arc(-.103,0,.107,0),arc(.007,.011,.096,.26),arc(.082,.064,.064,.75),
        arc(.123,.13,.037,1.14),arc(.128,.194,crater?.027:.019,1.61)];
      loft(a,path,(_,normal)=>normal.y<-.22?shade(ivory?trim:night,.68):ivory?trim:night,
        {capEnd:crater?true:p(.102,.776,0)});
      loft(a,[arc(.021,.017,.098,.35),arc(.042,.026,.09,.45)],crater?gem:trim);
      if(!ivory)vane(a,p(-.077,.535,-.101),p(.129,.69,-.026),[.016,0,.012],[0,.018,-.019],crater?trim:gem);
    }
  }else if(cut==='crag'){
    const tower=n==='08'||n==='S10', count=tower?5:3;
    for(let j=0;j<count;j++){
      const x=-.146+j*.182/(count-1),y=.613+(n==='18'?.009:.08)*(j%2?1:.42)+.024*Math.cos(j*1.8);
      const radius=tower?.034:.059;
      const row=(v:number,w:number)=>ring('y',p(x+(v-.524)*.213,v,.007),w*radius,w*(tower?.066:.097),n==='28'?4:8);
      const color=n==='12'?trim:n==='22'?night:j%2?cloth:shade(cloth,.78);
      loft(a,[row(.482,1),row(.594,1.1),row(y,.88)],color,{capStart:true,capEnd:n==='28'?p(x+.046,y+.103,0):true});
      loft(a,[row(y-.024,1.029),row(y+.001,1)],trim);
      if(tower)loft(a,[row(y+.001,.75),row(y+.006,.62)],night,{capEnd:true});
      if(n==='22'||n==='S10')a.box(...p(x,.551,-.096),radius*1.51,.075,.022,n==='22'?trim:gem);
      if(n==='12')vane(a,p(x+.021,y-.013,0),p(x+.052,y+.087,.014),[.022,0,0],[0,0,-.022],gem);
    }
  }
  seal(a,s,...p(-.008,.524,-.164),.041);
}
