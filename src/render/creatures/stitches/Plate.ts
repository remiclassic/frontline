import type { Stitch } from '../../../core/Stitches';
import type { GeoAcc } from '../../../world/Geo';
import { fine, loft, quad, ring, shade, type V3 } from '../Sculpt';
import { orbit, seal, vane } from './Inlay';

/** All decoration follows the measured chest of the species. The lower
 * section of the surcoat ends above the hip hinge, clear of the belt. */
export function chest(a:GeoAcc,s:Stitch,w:number,d:number){
  const [cloth,night,trim,gem]=s.colors,n=s.id,cut=s.style[2];
  const sides=[-1,1], metal=cut==='plate'||cut==='scale';
  const width=(y:number)=>w*(.899+.439*y);
  const radius=(y:number)=>d*(1.036+.406*y);
  const surface=(x:number,y:number,z=.011):V3=>[
    width(y)*Math.sin(x),y,-radius(y)*Math.cos(x)-z];
  const row=(y:number,flare=1,fall=0)=>ring('y',[0,y,0],width(y)*flare,radius(y)*flare,fine()?18:24,{
    lift:(_,t)=>-fall*Math.max(0,Math.cos(t))**4,
  });
  const stitch=(path:number[][],r:number,color:number,z=.014)=>{
    const ribs=path.map(([x,y],i)=>{
      const root=path[Math.max(0,i-1)],next=path[Math.min(path.length-1,i+1)];
      const t=Math.atan2(next[1]-root[1],(next[0]-root[0])*w);
      const ux=Math.sin(t)*r/w,uy=Math.cos(t)*r;
      return [surface(x-ux,y+uy,z),surface(x,y,z+r*.58),surface(x+ux,y-uy,z),surface(x,y,z-r*.68)];
    });
    loft(a,ribs,color,{capStart:true,capEnd:true});
  };
  const stud=(x:number,h:number,r:number,color:number,z=.012)=>{
    const [u,,v]=surface(x,h,z);
    const circle=(k:number,depth:number)=>ring('z',[u,h,v+depth],k*r,k*r,8);
    loft(a,[circle(1,.009),circle(.9,-.006)],color,{capEnd:[u,h+.003,v-.011]});
  };
  const bottom=row(.123,1.013),welt=row(.139,1.01);
  loft(a,[bottom,welt],trim,{capStart:true});
  loft(a,[welt,row(.28),row(.476,1,.022)],(_,normal)=>normal.z>.15?night:cloth);
  if(cut==='quilt'){
    const scraps=[cloth,gem,0xb22348,trim,0x5d8495,0x814885,0xea792d];
    const size=n==='37'?.34:.301;
    for(let i=0;i<4;i++)for(let j=-3;j<=3;j++){
      const x=j*size*1.4+(i%2?.7*size:0),y=.181+i*.072;
      if(Math.abs(x)>1.31)continue;
      const color=n==='37'?scraps[(j+3+2*i)%7]:n==='20'?(i+j)%2?trim:night:cloth;
      const patch=(k:number,z:number)=>Array.from({length:n==='20'?6:4},(_,index)=>{
        const t=index*Math.PI/(n==='20'?3:2);
        return surface(x+size*.695*k*Math.sin(t),y+.068*k*Math.cos(t),z);
      });
      loft(a,[patch(1,.005),patch(.836,.009)],n==='07'?0x81a2c0:trim);
      loft(a,[patch(.837,.009),patch(.766,.013)],color,{capEnd:surface(x,y,.018)});
    }
    if(n==='07')stitch([[0,.148],[0,.311],[0,.437]],.019,gem,.022);
    if(n==='17')for(const sign of sides)for(let j=0;j<3;j++){
      const y=.16+j*.086;
      stitch([[sign*.059,y],[sign*.27,y+.034],[sign*.551,y+.049],[sign*.826,y+.034],[sign*1.07,y]],.009,gem,.024);
    }
    if(n==='S11')for(const sign of sides)stitch([[sign*.61,.17],[sign*.52,.39]],.013,trim,.021);
  }else if(cut==='plate'){
    for(const side of sides){
      const sheet=(k:number,z:number)=>[[.037,.157],[.874,.244],[1.05,.429],[.485,.406],[.037,.386]]
        .map(([x,y])=>surface(side*(.482+(x-.482)*k),.299+(y-.299)*k,z));
      loft(a,[sheet(1,.007),sheet(.934,.014)],trim);
      loft(a,[sheet(.934,.014),sheet(.806,.021)],(_,normal)=>normal.y>.27?shade(cloth,1.2):cloth,
        {capEnd:surface(.51*side,.319,.048)});
      const channels=n==='28'?4:n==='39'?3:n==='16'?5:2;
      for(let j=0;j<channels;j++){
        const t=(j+.4)/channels;
        const from=surface((.129+t*.452)*side,.177+t*.06,.039);
        const tip=surface((.478+t*.524)*side,.416,.022);
        vane(a,from,tip,[.018*side,-.004,0],[0,0,-.031],
          n==='39'?trim:n==='28'&&j%2?gem:shade(cloth,j%2?.81:1.26),true);
      }
      if(n==='12'||n==='25')for(let j=0;j<3;j++)stud(side*(.145+.214*j),.173+j*.029,.012,trim,.034);
    }
    if(n==='08')stitch([[.14,.45],[-.14,.357],[.104,.311],[-.252,.25],[-.121,.212],[-.38,.132]],.014,gem,.057);
    if(n==='10')for(const h of [.183,.245])stitch([[-.67,h+.036],[0,h],[.67,h+.036]],.017,trim,.047);
  }else if(cut==='scale'){
    const rows=n==='38'?4:3, broad=n==='15'||n==='06';
    for(let j=0;j<rows;j++){
      const y=.151+j*(.272/rows);
      const chips= n==='13'||n==='38'?9:broad?5:7;
      for(let k=0;k<chips;k++){
        const col=k-(chips-1)/2,x=col*2.65/chips;
        const l=1.283/chips, height=.298/rows;
        const drop=broad?.008:n==='02'?.046:.032;
        const plate=(v:number,z:number,lift:number)=>[-1,-.73,0,.73,1]
          .map(i=>surface(x+i*l,y+v+lift*Math.abs(i),z));
        const base=plate(0,.03,drop), edge=plate(.014,.03,drop),top=plate(height+.013,.004,drop*.51);
        const c=n==='18'||n==='29'?night:n==='15'?0x9c6131:cloth;
        for(let i=0;i<4;i++){
          quad(a,base[i],edge[i],edge[i+1],base[i+1],n==='29'?gem:trim);
          quad(a,edge[i],top[i],top[i+1],edge[i+1],shade(c,.81+.1*((k+i+j)%4)));
        }
        if(fine()&&(n==='13'||broad))stud(x,y+.044,.009,n==='13'?trim:night,.032);
      }
    }
  }else if(cut==='tabard'){
    const apron=(h:number,l:number,z:number)=>[-1,-.64,0,.64,1]
      .map(u=>surface(l*u,h-.04*(1-Math.abs(u)),z));
    const rows=[apron(.115,.44,.022),apron(.216,.423,.019),apron(.381,.56,.019),apron(.461,.701,.014)];
    for(let i=0;i<rows.length-1;i++)for(let j=0;j<4;j++){
      const u=rows[i],v=rows[i+1];
      quad(a,u[j],v[j],v[j+1],u[j+1],j===0||j===3?night:shade(cloth,1.1));
    }
    for(const sign of sides)stitch([[.438*sign,.11],[.428*sign,.22],[.566*sign,.382],[.705*sign,.461]],.011,trim,.026);
    if(n==='04')stitch([[-.77,.318],[-.44,.247],[0,.2],[.44,.247],[.77,.318]],.026,trim,.031);
    if(n==='35')loft(a,[row(.114,1.18),row(.16,1.106),row(.206,1.01)],trim);
    if(n==='32')stitch([[-.753,.396],[0,.418],[.753,.396]],.011,trim,.032);
  }else if(cut==='coat'){
    for(const sign of sides){
      const lapel=[[sign*.738,.476],[sign*.394,.341],[sign*.046,.2]];
      stitch(lapel,.041,night,.015);stitch(lapel,.007,trim,.04);
      for(let j=0;j<4;j++)stud(sign*(.486+j*.094),.16+j*.065,.012,trim);
      if(n==='03'||n==='09'||n==='33')stitch([[sign*.309,.182],[sign*.862,.194]],.013,n==='33'?gem:trim,.021);
    }
    if(n==='36')for(const sign of sides)for(let i=0;i<6;i++){
      const t=i/5;
      vane(a,surface(sign*.096,.299,.031),surface(sign*(.619+.318*Math.sin(t*Math.PI)),.144+t*.29,.028),
        [0,.009,0],[0,0,-.022],night);
    }
    if(n==='22'||n==='14')for(const side of sides)for(const h of [.18,.214])
      stitch([[side*.44,h],[side*.85,h+.029]],.007,gem,.032);
  }else if(cut==='braid'){
    const count=n==='21'?9:n==='40'?7:n==='34'?5:4;
    for(let j=0;j<count;j++){
      const h=.161+.263*j/(count-1), reach=.643+.208*j/count;
      const points=[-1,-.72,-.35,0,.35,.72,1].map(x=>[reach*x,h+.037*x*x]);
      stitch(points,n==='21'?.004:.008,n==='40'&&j%2?gem:trim);
      if(n==='21')stud(.611,h+.022,.012,trim,.021);
      else for(const sign of sides)stud(sign*reach,h+.037,.013,gem);
      if(n==='05')for(const sign of sides)orbit(a,surface(sign*reach,h+.036,.021),.029,.027,.006,trim);
    }
    if(n==='26')for(let j=0;j<3;j++)orbit(a,[0,.299+j*.007,-d*1.18-.031],.124-j*.024,.061+j*.019,.005,trim,0,.029*j);
    if(n==='S07')for(const side of sides)for(let j=0;j<4;j++)stud(side*.42,.176+j*.042,.013,night,.018);
  }else if(cut==='harness'){
    for(const sign of sides){
      const path=[[-.58,.123],[-.29,.23],[0,.305],[.311,.374],[.777,.47]].map(([x,h])=>[sign*x,h]);
      stitch(path,.027,night,.016);stitch(path,.009,trim,.034);
      const [x,y,z]=surface(sign*.713,.207,.02);
      a.box(x,y,z,.095,.089,.034,n==='31'?night:cloth,0,-sign*.61);
      a.box(x,y+.027,z-.002,.1,.02,.046,trim,0,-sign*.61);
      stud(sign*.713,.197,.01,gem,.043);
    }
  }
  const front=metal?.064:cut==='harness'||cut==='braid'?.047:.034;
  seal(a,s,0,.309,-radius(.309)-front,n==='36'?.042:n==='S11'?.076:.059);
}
