import { Color } from 'three/webgpu';
import { loft, quad, type V3 } from '../render/creatures/Sculpt';
import { UNIT } from '../world/Geo';
import { hewn, turned } from './Heroic';
import { Architecture, finish } from './IronwildArchitecture';
import { architectureKit } from './IronwildKit';

export const medicalPalette={green:0x365f42,ivory:0xf1e4cc,canvas:0xe9d7b2,oak:0x70432d,shadow:0x392529,gold:0xd6ab58,brass:0xbc904b,iron:0x523929,olive:0x737b4b};
const {green,ivory,oak,shadow}=medicalPalette;
const {gold,brass,iron,olive}=medicalPalette;
const sides=[-1,1],{sin,cos,PI}=Math;

// All dimensions are local metres. Furniture can be built into any artisan district.
export function medicalKit(a:Architecture){
  const kit=architectureKit(()=>a),{b}=kit;
  function block(x:number,y:number,z:number,w:number,h:number,d:number,c:number,r=0){
    const axis=w>=h&&w>=d?0:h>=d?1:2;
    const metal=c===gold||c===brass||c===iron;
    const first=a.vertexCount;
    const board=w>2.25&&h<.16&&d>.28;
    b(x,y,z,w,h,d,c,r,hewn(axis,Math.round(x*21+y*37+z*13),metal,Math.min(w,h,d)<.119||Math.max(w,h,d)<.425),
      0,metal||board||c===olive||c===green||c===ivory?finish.plain:finish.timber);
    // Paint a broad light plane across the chamfer and leave the joint cool.
    for(let i=first*3;i<a.pos.length;i+=3){
      const light=1+.24*a.nor[i+1]-.095*a.nor[i];
      const stain=board?1.34+.14*sin(a.pos[i]*3+z)+.11*cos(a.pos[i+2]*13):1;
      for(let j=0;j<3;j++)a.col[i+j]*=light*(metal?1.21:c===olive?1.46:c===ivory?1:stain*[.78,.91,1][j]);
    }
  }
  function cross(x:number,y:number,z:number,w:number,c=ivory){
    b(x,y,z,w*.34,w,.028,c,0,UNIT.box,0,finish.plain);
    b(x,y,z+.002,w,w*.34,.028,c,0,UNIT.box,0,finish.plain);
  }
  function bolt(x:number,y:number,z:number,d=.064){
    b(x,y,z,d,d,d*.72,gold,0,UNIT.ico,0,finish.plain);
  }
  // A two-sided woven panel. Separate rows allow hems to follow the cut precisely.
  function cloth(n:number,m:number,point:(u:number,v:number)=>V3,c:number,both=true){
    const start=a.vertexCount;
    let row=Array.from({length:n+1},(_,i)=>point(i/n,0));
    for(let j=1;j<=m;j++){
      const next=row.map((_,i)=>point(i/n,j/m));
      for(let i=0;i<n;i++){
        quad(a,row[i],next[i],next[i+1],row[i+1],c);
        if(both)quad(a,row[i+1],next[i+1],next[i],row[i],c);
      }
      row=next;
    }
    a.paint(start,8,(x,y,z)=>[.46*sin(x*1.7+z),.46*cos(y*1.6+z)]);
  }
  // Rounded folds use shared normals across the two triangles of each cell.
  // Tint is baked per sample, independent of the atlas and scene exposure.
  function weave(n:number,m:number,point:(u:number,v:number)=>V3,c:number,
                 tint:(u:number,v:number)=>number){
    const rows=Array.from({length:m+1},(_,j)=>Array.from({length:n+1},(_,i)=>point(i/n,j/m)));
    const attrs=new Map<V3,number[]>();
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const l=rows[j][Math.max(0,i-1)],r=rows[j][Math.min(n,i+1)];
      const t=rows[Math.max(j-1,0)][i],b=rows[Math.min(j+1,m)][i];
      const x=r[0]-l[0],y=r[1]-l[1],z=r[2]-l[2],u=b[0]-t[0],v=b[1]-t[1],w=b[2]-t[2];
      const nx=v*z-w*y,ny=w*x-u*z,nz=u*y-v*x,len=Math.hypot(nx,ny,nz)||1;
      attrs.set(rows[j][i],[nx/len,ny/len,nz/len,tint(i/n,j/m)]);
    }
    const dye=new Color(c);
    function vertex(p:V3,side:number){
      const [x,y,z,k]=attrs.get(p)!;
      a.pos.push(...p);a.nor.push(side*x,side*y,side*z);
      a.col.push(dye.r*k,dye.g*k,dye.b*(.14+.86*k));
    }
    for(let j=0;j<m;j++)for(let i=0;i<n;i++){
      const l=rows[j][i],r=rows[j][i+1],b=rows[j+1][i],d=rows[j+1][i+1];
      for(const v of [l,b,d,l,d,r])vertex(v,1);
      for(const v of [l,r,d,l,d,b])vertex(v,-1);
    }
  }

  function lantern(x:number,y:number,z:number,k=1){
    const housing=(rows:number[][],color:number)=>turned(a,'y',x,y,z,rows.map(([h,r])=>[h*k,r*k]),8,color,PI/8);
    housing([[-.216,.164],[-.16,.191],[.155,.19],[.201,.16]],0xffcf74);
    housing([[-.316,.074],[-.26,.157],[-.247,.243],[-.192,.247],[-.173,.202]],iron);
    housing([[.17,.206],[.198,.257],[.233,.257],[.254,.213],[.35,.104],[.38,.079]],iron);
    for(const t of sides){
      housing([[.196*t,.245],[.212*t,.252]],brass);
      for(const u of sides)block(x+t*.144*k,y,z+u*.144*k,.05*k,.408*k,.052*k,iron);
      block(x,y,z+.184*k,.021*k,.445*k,.023*k,brass,t*.638);
    }
    housing([[.358,.071],[.412,.074],[.438,.039],[.553,.039]],brass);
    bolt(x,y+.417*k,z+.036*k,.072*k);
  }
  function linen(x:number,y:number,z:number,w:number,h:number,d:number,c=ivory){
    const first=a.vertexCount;
    const power=(t:number)=>Math.sign(t)*Math.pow(Math.abs(t),.39);
    loft(a,[[0,.82],[.21,.99],[.55,1],[.88,.93],[1,.7]].map(([v,k])=>
      Array.from({length:16},(_,i):V3=>{
        const t=PI*i/8;
        return [x+w*.5*k*power(sin(t)),y+h*(v+.038*sin(3*t+x)),z+d*.5*k*power(cos(t))];
      })),c,{capStart:true,capEnd:[x,y+h*.966,z]});
    a.paint(first,8,(u,_,v)=>[(u-x)/w,(v-z)/d]);
  }
  function cot(x:number,z:number){
    for(const s of sides){
      block(x+s*.38,.399,z,.155,.245,2.34,oak);
      block(x,.42,z+s*1.12,.92,.267,.158,oak);
      for(const t of sides){
        const u=x+s*.378,v=z+t*1.1;
        block(u,.317,v,.183,.61,.183,shadow);
        block(u,.523,v,.194,.113,.196,brass);
        bolt(u,.408,v+t*.1);
      }
    }
    block(x,.681,z-1.12,.89,.421,.144,oak);
    linen(x,.414,z,.908,.277,2.28);
    linen(x,.675,z-.839,.791,.224,.531);
    const blanket=(u:number,v:number):V3=>{
      const t=2*u-1;
      return [x+.485*t,.781-.286*Math.pow(t,16)-.012*v+.015*sin(18*u+v*6)+.012*cos(19*v+u*3),z-.55+v*1.63+.029*sin(6*u)];
    };
    weave(20,12,blanket,green,(u,v)=>.89+.12*cos(18*u+v*6)-.23*Math.pow(2*u-1,8));
    linen(x,.67,z-.608,.884,.112,.158);
    cloth(20,2,(u,v)=>{const [p,q,r]=blanket(u,1);return [p,q-.165*v,r+.021*sin(PI*v)]},green);
    cloth(20,2,(u,v)=>{const [p,q,r]=blanket(u,v*.09);return [p,q+.022,r]},0x597653);
    cloth(20,1,(u,v)=>{const [p,q,r]=blanket(u,.068+v*.015);return [p,q+.026,r]},0xd3aa5a);
  }
  function chest(x:number,y:number,z:number,w:number,h:number,d:number){
    const face=z+d*.5;
    block(x,y+h*.435,z,w,.821*h,d*.928,shadow);
    block(x,y+h*.455,z,w*.965,h*.635,d*1.048,olive);
    // Front inset holds a continuous painted field inside the stiles.
    b(x,y+h*.454,face+.021,w*.789,h*.573,.021,olive,0,UNIT.box,0,finish.plain);
    block(x,y+h*.118,z,w*1.02,h*.151,d*1.05,oak);
    block(x,y+h*.874,z,w*1.052,h*.214,d*1.094,oak);
    block(x,y+h*.981,z,w*.928,h*.061,d*.896,olive);
    cross(x,y+h*.478,face+.044,.489*h);
    for(const s of sides){
      const u=x+s*w*.429;
      block(u,y+h*.461,z,.086*w,h*.719,d*1.073,iron);
      block(u,y+h*.897,z,.1*w,h*.208,d*1.112,brass);
      block(u,y+h*.76,z-d*.547,w*.154,h*.376,.049,iron);
      block(x+s*w*.557,y+h*.57,z,.046,.061,d*.47,iron);
      for(const t of sides){
        block(x+s*w*.518,y+h*.57,z+t*d*.208,w*.113,.063,.054,brass);
        for(const v of [.129,.823]){
          block(u,y+h*v,z+t*d*.546,w*.174,h*.197,.043,brass);
          block(x+s*w*.503,y+h*v,z+t*d*.463,.047,h*.192,d*.161,brass);
          bolt(u,y+h*v,z+t*(d*.546+.025),w*.046);
        }
      }
    }
  }
  function bottle(x:number,y:number,z:number,k:number,c:number){
    const shape=(rows:number[][],color:number)=>turned(a,'y',x,y,z,rows.map(([v,r])=>[v*k,r*k]),8,color);
    shape([[0,.06],[.024,.077],[.163,.073],[.198,.04],[.245,.035]],c);
    shape([[.057,.078],[.133,.077]],0xdab575);
    shape([[.237,.047],[.259,.047],[.261,.036],[.284,.035]],brass);
    b(x-.029*k,y+.161*k,z+.069*k,.014*k,.047*k,.008*k,ivory);
  }
  function bandages(x:number,y:number,z:number){
    for(const [dx,h] of [[-.078,.075],[.078,.075],[0,.205]]){
      turned(a,'z',x+dx,y+h,z,[[-.155,.066],[-.14,.076],[.141,.076],[.155,.067]],10,ivory);
      turned(a,'z',x+dx,y+h,z,[[.154,.043],[.161,.035]],9,0xab855d);
      turned(a,'z',x+dx,y+h,z,[[.161,.023],[.164,.021]],8,ivory);
      turned(a,'z',x+dx,y+h,z,[[-.035,.078],[.005,.078]],10,green);
    }
  }
  function cabinet(){
    for(const s of sides){
      block(s*1.029,.452,-2.88,.198,.827,.773,shadow);
      for(const t of sides)block(-1.79+s*.293,1.04,-1.85+t*1.16,.124,2.09,.14,oak);
    }
    block(0,.828,-2.88,2.37,.184,.892,oak);
    block(0,.172,-2.88,2.19,.107,.77,oak);
    block(0,.45,-3.18,2.1,.76,.11,shadow);
    block(0,.681,-2.834,2.12,.107,.731,shadow);
    for(const s of sides){
      block(.468*s,.547,-2.463,.894,.203,.099,oak);
      block(.468*s,.547,-2.406,.751,.132,.038,shadow);
      bolt(.468*s,.547,-2.378,.086);
    }
    chest(-.481,.23,-2.85,.751,.202,.56);
    for(let j=0;j<3;j++){
      block(-1.79,.739+j*.51,-1.85,.736,.116,2.51,oak);
      linen(.52,.23+.072*j,-2.82,.75,.074,.49);
    }
  }
  function supplies(){
    for(let i=0;i<4;i++)bottle(-.926+.21*i,.92,-2.88,1.23-i*.067,i%2?green:0x85432a);
    for(let j=0;j<3;j++){
      for(let i=0;i<4;i++)bottle(-1.61,.798+.51*j,-2.76+i*.242,.87+.2*((i+j)%3),[green,0x844221,0x387671][(i+j)%3]);
      if(j>0)linen(-1.78,.798+.51*j,-1.365,.49,.137,.397);
      bandages(-1.77,.798+.51*j,-.942);
    }
    bandages(.846,.92,-2.85);
    block(.086,.942,-2.774,.478,.038,.533,shadow);
    b(.086,.966,-2.774,.431,.01,.49,ivory);
    b(.086,.979,-2.973,.171,.023,.077,brass);
    for(let i=0;i<6;i++)b(.08,.974,-2.88+i*.046,.29-.033*(i%3),.005,.01,iron);
    turned(a,'y',.521,.92,-2.839,[[0,.1],[.041,.115],[.121,.167],[.138,.17],[.14,.15],[.069,.106]],12,ivory);
    turned(a,'y',.521,1.015,-2.839,[[0,.124],[.003,.126]],12,0x659894);
  }
  return {...kit,weave,lantern,block,cross,bolt,cloth,linen,cot,chest,bottle,bandages,cabinet,supplies};
}
