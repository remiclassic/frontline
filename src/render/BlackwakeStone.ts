import * as T from 'three/webgpu';
import { mulberry32, TAU } from '../core/math';
import type { BlackwakeRun, WakeFixture } from '../sim/Blackwake';
import { GeoAcc, UNIT } from '../world/Geo';

const iron=0x263142, jet=0x101927,stone=0x586579,rim=0x8498a1,brass=0xca8445,gold=0xffcc7e,flag=0x9c3034;
const pi=Math.PI,sides=[-1,1];
type P=[number,number,number];
export function beam(g:GeoAcc,a:P,b:P,d:number,c:number) {
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
  g.prim(UNIT.cyl6,a[0]+x/2,a[1]+y/2,a[2]+z/2,d,Math.hypot(x,y,z),d,c,
    Math.atan2(Math.hypot(x,z),y),Math.atan2(x,z));
}

/** Dark joints and recessed brass compass cut into the masonry. Baked once per
 * chamber, including the pools of reflected light beneath the sconces. */
export function paving(run:BlackwakeRun,lamps:P[]){
  const w=run.width,d=run.depth;
  const k={coast:0,gatehouse:1,chapel:2,well:3,canal:4,works:5,vault:6,spire:7,sanctum:8,done:0}[run.zone];
  const rand=mulberry32(743+k);
  const c=document.createElement('canvas');c.width=c.height=k?1024:1536;
  const p=c.getContext('2d')!;
  p.setTransform(c.width/w,0,0,c.height/d,c.width/2,c.height/2);
  const fill=(x:number,z:number,sx:number,sz:number,color:string)=>{
    p.fillStyle=color;p.fillRect(x,z,sx,sz);
  };
  const shade=(x:number,z:number,w:number,d:number,col:string)=>{
    p.save();p.translate(x,z);p.scale(w,d);
    const gr=p.createRadialGradient(0,0,0,0,0,1);
    gr.addColorStop(0,col);gr.addColorStop(1,'transparent');
    p.fillStyle=gr;p.fillRect(-1,-1,2,2);p.restore();
  };
  fill(-w/2,-d/2,w,d,'#1d2a36');
  const stone=['#546373','#64717e','#566977','#586874','#506270','#647480'];
  const planks=['#765349','#78594a','#6d4d45','#89644f','#745847'];
  const rowCount=k>=4?Math.ceil(d*.86):k===2?24:k?20:52;
  for(let j=0;j<rowCount;j++){
    const dz=d/rowCount,z=j*dz-d/2;
    const n=k>=4?Math.ceil(w*.62):k===2?22:k?16:21;
    for(let i=0;i<=n;i++){
      const sx=w/n,x=-w/2+(i-(j%2)*.5)*sx;
      fill(x+.018,z+.016,sx-.036,dz-.032,stone[Math.floor(rand()*stone.length)]);
      fill(x+.03,z+.02,sx-.06,.036,'#c4e6eb56');
      fill(x+.035,z+.06,.028,dz-.1,'#c8e6ff30');
      if(rand()<.22){
        p.beginPath();p.moveTo(x,z+dz*.79);p.lineTo(x+sx*.23,z+dz*.51);
        p.lineTo(x+sx*.24,z+dz*.31);p.lineTo(x+sx*.6,z);
        p.strokeStyle='#1b253688';p.lineWidth=.032;p.stroke();
      }
    }
  }
  if(!k)for(const s of sides){
    const x=s*w*.5-(s>0?10:0);
    for(let z=-d/2;z<d/2;z+=.5){
      for(let j=0;j<2;j++){
        const a=x+j*5;
        fill(a,z,5,.5,'#31242a');fill(a+.01,z+.015,4.98,.467,planks[Math.floor(rand()*planks.length)]);
        fill(a+.02,z+.03,4.96,.019,'#dfc39c99');
        for(let i=0;i<9;i++)fill(a+rand()*3,z+rand()*.5,rand()*2,.02,'#32141c39');
        for(const e of [.16,4.84])fill(a+e,z+.2,.07,.07,'#22202a');
      }
    }
  }
  for(const s of sides){
    const x=(k?w*.5-1.1:9.6)*s;
    for(const dx of [-.17,.17])fill(x+dx,-d/2,.08,d,'#cca86f');
    for(let z=-d/2;z<d/2;z+=.8){
      p.save();p.translate(x+.046,z);p.rotate(pi/4);fill(-.11,-.11,.22,.22,'#dfb67a');p.restore();
    }
  }
  if(k===1){
    // A path worn into the floor by the Ferryman's chain.
    p.strokeStyle='#2c393fd8';
    p.lineWidth=.12;
    for(const s of sides){
      p.save();p.rotate(.86*s);
      for(let j=-20;j<=20;j++){
        p.beginPath();p.ellipse(j*.71,0,.51,j%2?.092:.26,0,0,TAU);p.stroke();
      }
      p.restore();
    }
  }
  if(k===2){
    fill(-3,-d/2,6,d,'#762639c9');
    for(const a of [-2.91,-2.67,2.67,2.91])fill(a,-d/2,.07,d,'#ddab66cc');
  }
  p.strokeStyle='#eac37d';p.lineWidth=.061;
  const r=k===3?9.4:k>=4?Math.min(w*.36,11):k?7.6:5.4;
  for(const size of [r,r-.27,r-.93,r*.62,r*.19]){
    p.beginPath();p.arc(0,0,size,0,TAU);p.stroke();
  }
  for(let i=0;i<64;i++){
    p.rotate(TAU/64);
    fill(-.053,r-.85,.106,i%4?.25:.5,'#efce8a');
    if(k===3&&!(i%4)){
      p.save();
      p.strokeStyle='#69d2c2';p.lineWidth=.17;
      p.beginPath();p.moveTo(1.65,1.12);
      p.bezierCurveTo(3.74,3.32,-1.81,6.4,.41,r-.9);
      p.bezierCurveTo(-.2,5.9,4.2,4.51,1.65,1.12);p.stroke();
      p.restore();
    }else if(k===2&&!(i%4)){
      p.beginPath();p.arc(0,r*.72,1.16,0,TAU);p.stroke();
      p.beginPath();p.arc(0,r*.52,.56,0,TAU);p.stroke();
    }else if(!(i%8)){
      p.beginPath();p.moveTo(0,r-.95);p.lineTo(.67,r*.48);p.lineTo(.12,r*.24);p.closePath();
      p.fillStyle='#d7bb7a7d';p.fill();p.stroke();p.scale(-1,1);
      p.beginPath();p.moveTo(0,r-.95);p.lineTo(.67,r*.48);p.lineTo(.12,r*.24);p.stroke();p.scale(-1,1);
    }
  }
  if(k===2){
    const gradient=p.createLinearGradient(-w/2,0,w/2,0);
    for(const [x,c] of [[0,'#ff6d3433'],[.4,'#611e4458'],[.55,'#5a133458'],[1,'#ff6d3433']] as const)gradient.addColorStop(x,c);
    p.fillStyle=gradient;p.fillRect(-w/2,-d/2,w,d);
  }
  if(k===3)fill(-w/2,-d/2,w,d,'#092e3ad1');
  if(k>=4){
    const tint=['#06353993','#311e25a5','#493728b8','#26415472','#171443ae'][k-4];
    fill(-w/2,-d/2,w,d,tint);
    // A tidal gauge on the banks, buried furnace tracks and the line of
    // a funeral procession, all painted on the actual traversable surface.
    if(k===6||k===8){
      fill(-2.1,-d/2,4.2,d,k===6?'#640f16c2':'#303766ce');
      for(const s of sides){
        for(const x of [1.65,1.94,2.02])fill(x*s,-d/2,.041,d,'#ca9c60');
        for(let j=-d/2+.35;j<d/2;j+=.38)fill(s*1.81-.06,j,.147,.164,'#efb873');
      }
    }
    for(const s of sides){
      if(k===4){
        fill(s*8.39,-d/2,.27,d,'#ccb881');
        for(let j=-d/2;j<d/2;j+=1)fill(s*8.42,j,s*(j%5?.32:.96),.066,'#c2b88c');
      }
      if(k===5){
        const x=s*w*.26;
        for(let j=-d/2;j<d/2;j+=.69){
          fill(x-1.26,j,2.52,.27,'#41261e');
          fill(x-1.26,j,2.52,.062,'#8e613f');
        }
        for(const dir of sides){
          fill(x+dir*.92-.11,-d/2,.22,d,'#201615');
          fill(x+dir*.92-.08,-d/2,.088,d,'#ab774c');
        }
      }
      // Horizontal tread marks help players read the slope in first person.
      if(k===7)for(let j=-d/2+.5;j<d/2;j+=.5){
        const delta=run.floorAt(0,j)-run.floorAt(0,j-.27);
        if(delta===0)continue;
        fill(-w/2,j,w,.063,'#171923');
        fill(-w/2,j+.06,w,.083,'#d4ddde63');
      }
    }
    for(let i=0;i<62;i++){
      const x=(rand()-.5)*w,z=(rand()-.5)*d;
      p.strokeStyle='#141e26a0';p.lineWidth=.039;
      p.beginPath();p.moveTo(x,z);
      for(let j=0;j<4;j++)p.lineTo(x+rand()*.61,z+j*.64);
      p.stroke();
    }
  }
  for(let i=0;i<630;i++)shade((rand()-.5)*w,(rand()-.5)*d,rand()*3+.5,rand()*2+.5,rand()<.73?'#06152558':'#b6ddf832');
  for(let i=0;i<34000;i++)fill((rand()-.5)*w,(rand()-.5)*d,rand()*.16,.025,rand()<.5?'#06142748':'#b0e0ff29');
  for(let i=0;i<4;i++){
    const a=[0,-d/2,0,d/2][i],b=[-w/2,0,w/2,0][i];
    const g=p.createLinearGradient(b,a,b-Math.sign(b)*6,a-Math.sign(a)*6);
    g.addColorStop(0,'#040d21ee');g.addColorStop(1,'transparent');p.fillStyle=g;p.fillRect(-w/2,-d/2,w,d);
  }
  for(const f of run.fixtures)if(f.solid&&f.kind!=='bridge'&&f.kind!=='sink'&&f.kind!=='gate'){
    shade(f.x+.24,f.z+.53,f.w*.7+.76,f.d*.72+1,'#020617ea');
    shade(f.x,f.z,f.w*.68+.26,f.d*.68+.32,'#020617dd');
    if(f.kind==='pillar'||f.kind==='rock'||f.kind==='crate'){
      for(let i=0;i<90;i++){
        p.save();p.translate(f.x+(rand()-.5)*f.w*1.83,f.z+(rand()-.5)*f.d*1.73);p.rotate(rand()*TAU);
        fill(0,0,.11+rand()*.23,.086+rand()*.081,rand()<.85?'#02041077':'#c98b5244');p.restore();
      }
    }
    if(f.kind==='clinic'||f.kind==='cargo')for(let i=0;i<11;i++){
      p.save();p.translate(f.x+(rand()-.5)*5,f.z+1.23+rand()*1.83);p.rotate(rand()*TAU);
      fill(0,0,.34,.49,'#d3bf9abc');for(let j=0;j<4;j++)fill(.067,.1+j*.074,.21,.04,'#42272396');p.restore();
    }
  }
  p.globalCompositeOperation='lighter';
  for(const s of sides){
    for(let j=-d*.5+3;j<d*.5;j+=4){
      if(k===3)shade(s*(w*.5-1.76),j,5.8,5,'#45d1bb5e');
      if(k===2)shade(s*(w*.5-2.46),j,5.9,5,'#cc20365a');
    }
  }
  for(const [x,,z] of lamps){
    shade(x,z,4.5,5,k===4?'#2de9c88b':k===8?'#7386f394':'#ff8124ac');
    shade(x,z+.6,.65,3.6,'#ffba495c');
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=2;
  return map;
}

export function chain(g:GeoAcc,a:P,b:P,n:number,slack=0){
  for(let j=0;j<n;j++){
    const t=j/n;
    const x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t-slack*Math.sin(t*pi),z=a[2]+(b[2]-a[2])*t;
    const lean=Math.atan2(a[0]-b[0],b[1]-a[1]-pi*slack*Math.cos(t*pi));
    for(const s of sides)g.box(x+s*(j%2?.09:0)*Math.cos(lean),y+s*(j%2?.09:0)*Math.sin(lean),z+(j%2?0:.09*s),.084,.42,.085,brass,0,0,lean);
    for(const s of sides)g.box(x-.18*s*Math.sin(lean),y+.18*s*Math.cos(lean),z,j%2?.24:.074,.074,j%2?.074:.24,brass,0,0,lean);
  }
}
export function needle(g:GeoAcc,l:GeoAcc,x:number,z:number,h:number,r:number){
  for(const [y,d,w,c] of [[h*.45,h,1,stone],[h*.56,.3,1.09,iron],[h-.2,.51,1.22,iron],[h+.11,.13,1.29,brass],[h+1.77,.37,1.2,iron]]){
    g.prim(UNIT.cyl,x,y,z,w*r,d,w*r,c);
  }
  l.prim(UNIT.cyl,x,h+.91,z,r*.91,1.55,r*.91,gold);
  for(let i=0;i<8;i++){
    const a=pi*i/4;
    g.prim(UNIT.cyl6,x+Math.sin(a)*r*.49,h+.93,z+Math.cos(a)*r*.49,.14,1.7,.14,jet);
  }
  g.prim(UNIT.cone,x,h+3.79,z,1.46*r,3.89,1.46*r,iron);
  g.prim(UNIT.ico,x,h+5.7,z,.33,.57,.33,gold);
}
function window(g:GeoAcc,l:GeoAcc,x:number,z:number,h:number,light:number){
  const y=h*.5+.12;
  g.box(x,y,z,1.64,h+.2,.26,jet);
  l.box(x,y,z+.15,1.28,h-.2,.089,light);
  for(const s of sides){
    g.box(x+.69*s,y,z+.21,.12,h,.17,rim);
    g.box(x+.38*s,h+.48,z+.18,.13,1.22,.24,rim,0,0,s*.676);
  }
  l.prim(UNIT.prism,x,h+.46,z+.15,1.24,.76,.083,light);
  g.box(x,y,z+.27,.08,h,.15,iron);
  for(let j=1;j<h;j+=1.3)g.box(x,j,z+.27,1.31,.056,.16,iron);
}
export function standard(g:GeoAcc,x:number,y:number,z:number,c:number){
  g.box(x,y,z,1.44,3.4,.12,c);
  g.prim(UNIT.prism,x,y-2.07,z,1.44,.78,.1,c,pi);
  g.box(x,y+1.75,z,1.93,.09,.15,brass);
  for(const a of sides){
    g.box(x+.57*a,y,z+.071,.038,3.42,.027,gold);
    g.box(x+.22*a,y-.35,z+.091,.11,.68,.046,gold,0,0,-a*.74);
  }
  g.box(x,y+.26,z+.091,.118,1.55,.048,gold);
  g.box(x,y+.57,z+.091,.81,.11,.053,gold);
}

export function ramparts(run:BlackwakeRun,g:GeoAcc,l:GeoAcc,lamps:P[]){
  const k=run.zone==='gatehouse'?1:run.zone==='chapel'?2:run.zone==='well'?3:0;
  const w=run.width/2,d=run.depth/2,rand=mulberry32(k*190+64),north=-d-.74;
  const fire=(x:number,z:number)=>{
    g.prim(UNIT.cyl6,x,.74,z,.49,1.78,.49,iron);
    g.prim(UNIT.cyl,x,1.51,z,.86,.32,.86,brass);
    l.prim(UNIT.ico1,x,1.97,z,.59,.96,.58,gold);lamps.push([x,2,z]);
  };
  g.box(0,-.98,0,2*w,1.92,2*d,jet);
  // Continue the path into shadow beyond the portcullis.
  for(let j=0;j<12;j++)g.box(0,j*.115-.152,-d-.29-j*.58,6.6,.31,.569,iron);
  g.box(0,4,-d-5.1,7.6,8,.41,jet);
  if(!k){
    for(const s of sides){
      const x=run.options.route==='alongside'?-14:run.options.route==='beacon'?14:0;
      for(const j of [2.05,5,8,12,16]){
        const b=x+s*j;
        if(Math.abs(b)>w)continue;
        g.prim(UNIT.cyl6,b,-.27,d+.13,.43,2.28,.43,0x78342b);
        g.prim(UNIT.cyl6,b,.67,d+.13,.54,.21,.54,brass);
      }
      fire(x+s*3.48,d-.31);
      beam(g,[x+s*2.05,.45,d+.13],[x+s*1.85,-.26,d+.97],.084,gold);
      for(let j=0;j<4;j++){
        const a=s*(w+3.64+j*.64);
        g.prim(UNIT.cyl6,a,.28,14-.8*j,.39,5,.39,iron);
        g.box(a,.25,14-.8*j,.66,.17,.66,brass);
      }
    }
    // Cantilevered dock crane. The broken hook still hangs over the quay.
    g.prim(UNIT.cyl,-w-1,2.2,12,1.12,8,1.12,iron);
    beam(g,[-w-1,6,12],[-w+.54,6.8,7],.34,brass);
    beam(g,[-w-1,3,12],[-w+.54,6.8,7],.26,stone);
    chain(g,[-w+.54,6.8,7],[-w+.54,1.27,7],17);
    for(let j=0;j<6;j++){
      const a=w+1.24+j*1.54;
      g.box(a,-.02-j*.16,19.6,1.51,.42,4,stone);
      l.box(a,.22-j*.16,19.6,.077,.061,3.84,0xffab6e);
    }
    needle(g,l,w+3.4,16.66,4.37,2.87);
  }
  // The southern approach remains visible when the Captain turns around.
  if(k){
    g.box(0,3.88,d+.97,w*2+2,10,1.84,iron);
    for(let j=-12;j<=12;j+=4){
      g.box(j,4.28,d+.24,1.25,9.82,1.17,stone);
      for(const y of [2.4,6.61,9.12])g.box(j,y,d+.18,1.44,.26,1.42,brass);
      if(j<12){
        g.box(j+2,3.3,d,2.3,6.57,.21,jet);
        l.box(j+2,4,d-.17,1.32,4.8,.067,k===3?0x52bdcd:0xfe9462);
        for(const a of [-1,0,1])g.box(j+2+a*.48,4,d-.25,.14,5,.14,iron);
      }
    }
    for(const s of sides){
      fire(8*s,d-.51);
      for(let i=0;i<6;i++){
        const z=-12+4.89*i;
        const x=s*14;
        beam(g,[x,5.43,z],[x*.76,9.85,z],.74,iron);
        beam(g,[x*.76,9.85,z],[0,14.8,z],.68,iron);
        beam(g,[x,7.5,z],[x*.52,11.44,z],.26,brass);
        if(i===1||i===4){
          chain(g,[x,7.08,z],[x*.31,8.2,z],31,1.92);
          chain(g,[x*.31,8.2,z],[x*.31,6.71,z],6);
          g.prim(UNIT.cyl,x*.31,6.47,z,1.03,.37,1.03,jet);
          l.prim(UNIT.ico1,x*.31,6.13,z,.73,.96,.73,k===3?0x63eae6:gold);
          lamps.push([x*.31,6.17,z]);
        }
      }
      if(k===2)g.box(s*8.01,12,0,19.07,.7,34,jet,0,0,-s*.44);
      if(k===3)for(let j=-13;j<14;j+=2.61){
        g.prim(UNIT.cone,s*14,7.4+rand()*2,j,1.49,7+rand()*3,1.4,0x243441,pi,0,.24*s);
      }
    }
    g.box(0,13.8,0,.69,1.2,28,iron);
    g.box(0,4.73,north-4,12,13.5,1,iron);
  }
  for(let i=0;i<46;i++){
    const a=TAU*i/46,x=Math.cos(a)*49,z=Math.sin(a)*49;
    const h=5+rand()*18;
    g.prim(UNIT.ico1,x,-1.9,z,9+rand()*8,h,17,iron,.06,a);
    if(i%3===0)needle(g,l,x,z,h*.74,5.1);
  }
  // Buttresses, slits and paired light towers.

  for(const s of sides){
    g.box((w+3.4)*.5*s,3,north,w-3.1,7.75,1.51,stone);
    g.box((w+3.4)*.5*s,6,north+.43,w-3.03,.29,1.5,iron);
    for(let a=4;a<w;a+=3.45){
      const x=s*a;
      if(a>4)window(g,l,x-1.64*s,north+.78,4.65,k===3?0x61c5ca:k===2?0xe87958:0xffb770);
      g.box(x,3.7,north+.39,1.16,8.7,1.7,iron);
      for(let j=0;j<3;j++)g.box(x,.18+j*3.39,north+.44,1.34,.26,1.89,rim);
      if(a>4)standard(g,x,4.51,north+1.31,k===3?0x1b535a:flag);
      if(k)g.prim(UNIT.cone4,x,9.38,north+.4,2.08,3,2.21,jet,0,pi/4);
    }
    fire(3.84*s,north+1.74);
    if(!k){
      needle(g,l,6.25*s,north-2.4,9.4,4.72);
      needle(g,l,15*s,north-3.3,12.3,3.9);
      for(let i=0;i<42;i++){
        const x=(w+2.89+rand()*7)*s,z=(rand()*2-1)*d;
        g.prim(UNIT.ico1,x,-1.66,z,2+rand()*4,rand()*6,3+rand()*4,iron,0,rand()*pi);
      }
    }else{
      g.box(s*(w+.91),2,0,1.81,7.64,d*2,iron);
      g.box(s*(w+.91),5.91,0,2.11,.28,d*2,iron);
      for(let j=-d+.5;j<d;j+=1.53){
        const height=.26+rand()*.44;
        g.box(s*(w+.91),6.11+height*.5,j,1.54,height,1.32,stone);
        if(k===3)g.prim(UNIT.ico1,s*(w+.91),6.12,j,.54,.94,.77,0x338e83,0,rand());
      }
    }
    for(let j=-d+2;j<=d;j+=4){
      const x=s*(w+.34);
      if(k){
        g.box(x,3,j,1.34,6.33,1.17,stone);
        for(const y of [.33,4.4,6.17])g.box(x,y,j,1.62,.24,1.44,brass);
        g.box(x-.33*s,2.12,j-2,.67,4.22,1.78,jet);
        if(k===2)l.box(x-.67*s,2.14,j-2,.09,3.69,1.48,0xda774b);
      }else{
        g.prim(UNIT.cyl6,x,.02,j,.63,4.51,.63,0x733931);
        g.prim(UNIT.cyl6,x,1.96,j,.75,.24,.75,brass);
        if(j+4<=d)beam(g,[x,1.13,j],[x,1.13,j+4],.14,0x936e51);
      }
      if((j+d)%8===2)fire(s*(w-.34),j);
    }
    chain(g,[s*3.97,7.41,north+1.66],[s*.3,5.43,north+1.66],17,.86);
  }
  g.box(0,6.54,north,7.52,2.72,1.5,iron);
  if(!k){
    for(const s of sides){
      const x=17*s;
      for(let j=0;j<5;j++){
        const h=7+rand()*9;
        needle(g,l,x+s*j*2.57,north+1.8*j-3.6,h,1.89+rand()*2);
      }
      for(let j=0;j<4;j++){
        const x=s*(1.69+j*2.35),h=14.13-j*1.9;
        g.box(x,h*.5,north-6,2.8,h,3.76,jet);
        g.prim(UNIT.cone4,x,h+2.88,north-6,3.79,6.41,4.49,iron,0,pi/4);
        for(const e of sides)l.box(x+e*.45,h-1.83,north-4.02,.34,2.74,.1,0xff963e);
      }
      chain(g,[18*s,9.91,north-2],[22.4*s,4.78,-2],35,2.98);
    }
  }
  for(let i=-6;i<=6;i++){
    const a=pi*i/12;
    g.box(Math.sin(a)*3.53,2.84+Math.cos(a)*3.53,north+.59,1.26,.99,1.61,i%2?stone:rim,0,0,-a);
  }
  for(const s of sides)g.box(s*3.53,1.46,north+.59,.97,3,1.61,stone);
  g.prim(UNIT.cyl16,0,6.72,north+1.69,1.98,.47,1.98,brass,pi/2);
  g.prim(UNIT.cyl16,0,6.72,north+1.94,1.74,.14,1.74,jet,pi/2);
  for(const s of sides){
    l.box(.27*s,6.6,north+2.03,.106,.87,.05,gold,0,0,-s*.74);
    l.prim(UNIT.ico,.56*s,6.91,north+2.04,.18,.19,.1,gold);
  }
  l.box(0,6.72,north+2.03,.094,1.28,.05,gold);
  l.box(0,7.08,north+2.05,.64,.093,.05,gold);
  if(k===3)for(const s of sides)for(let i=0;i<6;i++){
    const h=2+rand()*4,x=s*(w+.71),z=-d+2+i*5;
    g.prim(UNIT.cone,x,h*.49,z,2.1,h,2.6,0x3f766e,0,0,-.1*s);
    l.prim(UNIT.ico,x-.9*s,.61,z,.4,1.38,.43,0x60eee3);
  }
  for(let i=0;i<170;i++){
    const x=(rand()*2-1)*w,z=(rand()*2-1)*d,b=.04+rand()*.19;
    if(Math.abs(x)>w-2.1||Math.abs(z)>d-2.1||rand()<.28)
      g.prim(UNIT.ico,x,.02,z,b,b*.64,b*1.42,rand()<.5?stone:iron,0,rand()*pi);
  }
}

/** Rebuild only when this specific fixture changes state. Local coordinates
 * let the same prop work in any authored encounter layout. */
export function fixture(f:WakeFixture,g:GeoAcc,l:GeoAcc){
  const {kind,w,d,active}=f;
  const light=active?0x4ecfba:0xffd181;
  switch(kind){
    case 'pillar':{
      for(const y of [.15,.36])g.box(0,y,0,w*(1-y*.4),.27,d*(1-y*.4),stone);
      if(!active){
        g.prim(UNIT.cyl,0,1.43,0,1.62,2,1.62,rim);
        for(const y of [.57,2.19,2.53])g.prim(UNIT.cyl,0,y,0,2,.23,2,iron);
        for(const y of [.76,2.36])l.prim(UNIT.cyl,0,y,0,1.78,.11,1.78,light);
        g.prim(UNIT.cyl,0,2.71,0,1.76,.19,1.76,stone);
        for(const a of sides)l.box(0,2.82,0,.097,.05,1.29,light,0,a*pi/4);
      }else for(let i=0;i<8;i++)g.prim(UNIT.ico,Math.sin(i)*1.1,.19,Math.cos(i),.72,.54,.64,rim,0,i);
      break;
    }
    case 'rock':
      for(let i=0;i<7;i++)g.prim(UNIT.ico1,Math.sin(i*3)*w*.32,.27,Math.cos(i*3)*d*.27,w*.61,1.98-i*.18,d*.7,i%2?stone:iron,.21,i);
      break;
    case 'wall':
      g.box(0,.12,0,w,.24,d,iron);
      if(active)return;
      g.box(0,.68,0,w,1.16,d,stone);
      g.box(0,1.22,0,w+.09,.17,d+.09,iron);
      for(const s of sides)for(const t of sides)g.box((w-.59)*s*.5,.91,(d-.59)*t*.5,.63,1.85,.63,rim);
      for(let j=-w/2+.81;j<w/2-.43;j+=.61)g.box(j,1.36,0,.57,.18,d-.21,j%2>.74?stone:iron);
      if(w>d){
        for(const s of sides)g.box(s*w*.21,1.55,0,.16,.26,d-.08,brass);
        if(d>2)for(let j=-1;j<=1;j++)g.prim(UNIT.cyl6,j*1.74,1.68,0,.91,.52,.91,0x804a33);
      }
      for(const s of sides)g.box(w*.32*s,.82,d*.5,.18,.93,.18,brass);
      if(w===6)l.box(0,1.37,0,.53,.07,.53,light,0,pi/4);
      break;
    case 'bridge':
      if(!active){
        l.box(0,.036,0,w,.05,d,0x093042);
        for(const a of sides){
          g.box(0,.92,a*1.77,w,1.87,.29,0x905638);
          for(const s of sides)g.box(s*1.51,.94,a*1.77,.18,1.93,.38,brass);
        }
      }else for(let j=-4;j<4;j++)g.box(0,.066,(j+.5)*.5,w,.099,.475,j%2?0xa86f48:0x99623f);
      break;
    case 'lever':
      g.prim(UNIT.cyl,0,.45,0,1,.91,1,iron);
      g.prim(UNIT.cyl,0,1,0,.97,.22,.97,brass);
      g.box(0,1.33,0,.13,.89,.13,jet,active?.8:-.8);
      l.prim(UNIT.ico1,0,1.63,active?.3:-.3,.43,.43,.43,light);
      break;
    case 'gate':
      for(const a of sides){
        g.box(2.32*a,1.46,0,.48,3,d,stone);
        for(let j=1;j<6;j++)g.prim(UNIT.cyl6,a*(active?2.14:j*.41),1.43,0,.13,2.88,.13,iron);
        for(const y of [.3,2.58])g.box(a*(active?2.26:1.17),y,0,active?.66:2.3,.18,.39,brass);
        l.prim(UNIT.cyl,2.32*a,3.28,0,.46,.67,.46,light);
      }
      break;
    case 'sink':
      if(!active)return;
      l.box(0,.062,0,w,.068,d,0x065154);
      for(let i=0;i<80;i++){
        const x=Math.sin(i*1.87)*(w/2-.48),z=i*.37-d/2+.53;
        g.box(x,.12,z,.67+.28*Math.cos(i*1.8),.23,.45,0x1a2a38,i%2?.16:-.17,i*.45);
      }
      for(let i=0;i<62;i++){
        const x=Math.sin(i*16)*(w/2-.22),z=i*.48-d/2+.4;
        g.prim(UNIT.ico,x,.13,z,.63,.37,.52,iron);
        l.prim(UNIT.ico,x+.2,.25,z,.25,.27,.4,0x4be1cd);
      }
      for(const s of sides)l.box(s*w*.5,.095,0,.12,.12,d,0xff923d);
      break;
    case 'cage':
      g.prim(UNIT.cyl,0,.07,0,w,.1,w,iron);
      if(active)return;
      for(let j=0;j<14;j++){
        const x=Math.sin(j*TAU/14)*1.19,z=Math.cos(j*TAU/14)*1.19;
        g.prim(UNIT.cyl6,x,1.38,z,.097,2.8,.097,brass);
        l.prim(UNIT.ico,x,2.82,z,.18,.26,.18,0xffb973);
      }
      break;
    default:{
      const wood=kind==='clinic'?0xebe0bd:kind==='cache'?0x286376:0x9c623f;
      g.box(0,.65,0,w,1.28,d,wood);
      for(const a of sides){
        g.box(w*.36*a,.66,0,.16,1.35,d+.06,iron);
        g.box(0,.66,d*.36*a,w+.08,1.39,.14,iron);
      }
      if(kind==='clinic')for(const a of [0,pi/2])g.box(0,1.33,0,.29,.069,1.13,0xba272b,0,a);
      if(kind==='cargo')for(const a of [-1,0,1])g.prim(UNIT.ico1,.55*a,1.44,0,.49,.43,1.54,0xffb151);
      if(kind!=='crate'){
        l.box(0,.79,d*.52,.33,.36,.11,light);
        if(!active){
          l.prim(UNIT.cone4,0,2.27,0,.66,.78,.66,light,pi);
          l.prim(UNIT.cone4,0,2.9,0,.66,.48,.66,light);
        }
      }
    }
  }
}
