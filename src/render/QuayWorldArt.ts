import { skylineTree } from '../world/SkylineTree';
import * as T from 'three/webgpu';
import { mulberry32, TAU } from '../core/math';
import { GeoAcc, UNIT } from '../world/Geo';

// All fixed scenery and each hull are baked into vertex-colour batches. The
// second batch is unlit so the panes, deck lights and markers survive dusk.
const pitch=0x192838, blue=0x194463, oak=0x79402c, teak=0xc4834d, rope=0xf0c580;
const cream=0xffe7bd, red=0xd7412e, gold=0xffb535, light=0xffe399, brass=0xdb8531;
const torus=new T.TorusGeometry(.5,.115,6,18).toNonIndexed();
const taper=new T.CylinderGeometry(.43,.5,1,16).toNonIndexed();
taper.computeVertexNormals();
const sides=[-1,1];
type Point=[number,number,number];

/** Rod with both endpoints specified in model space. */
function bar(g:GeoAcc,from:Point,to:Point,r:number,c:number){
  const [x,y,z]=from,dx=to[0]-x,dy=to[1]-y,dz=to[2]-z;
  const n=Math.hypot(dx,dy,dz);
  g.prim(UNIT.cyl6,x+dx*.5,y+dy*.5,z+dz*.5,r,n,r,c,Math.atan2(Math.hypot(dx,dz),dy),Math.atan2(dx,dz));
}
export function pennant(g:GeoAcc,x:number,y:number,z:number,w:number,h:number,c:number){
  // Folded triangular flags with a narrow contrasting hoist.
  for(let i=0;i<9;i++){
    const u=i/9;
    g.box(x+w*(u+.055),y+.095*Math.sin(u*6),z+.1*Math.sin(u*5),Math.abs(w)*.13,h*(1-u),.055,i===0?cream:c);
  }
}
function ring(g:GeoAcc,x:number,y:number,z:number,s:number,side=false){
  g.prim(torus,x,y,z,s,s,s,red,0,side?Math.PI/2:0);
  for(const d of sides){
    g.box(x+(side?0:d*s*.5),y,z+(side?d*s*.5:0),.225*s,.24*s,.225*s,cream);
    g.box(x,y+d*s*.5,z,.24*s,.225*s,.24*s,cream);
  }
}

// Hull sections are specified as [distance along keel, half-beam, sheer].
// The beams rise towards the bow. Separate strakes run continuously around it.
function hull(g:GeoAcc,sections:Point[],deck:number,c:number,paint?:readonly number[]){
  const face=(a:Point,b:Point,d:Point,e:Point,color:number)=>{
    const n=new T.Vector3().subVectors(new T.Vector3(...b),new T.Vector3(...a))
      .cross(new T.Vector3().subVectors(new T.Vector3(...d),new T.Vector3(...a))).normalize();
    const tint=new T.Color(color);
    for(const p of [a,b,d,d,e,a]){
      g.pos.push(...p);g.nor.push(n.x,n.y,n.z);g.col.push(tint.r,tint.g,tint.b);
    }
  };
  function stations([z,w,h]:Point,side:number):Point[]{
    return [[side*w*.67,-.38,z*.88],[side*w*.84,.065,z*.96],[side*w*.85,.14,z*.965],
      [side*w*.978,h-.22,z*.99],[side*w*.992,h-.13,z],[side*w,h-.065,z],
      [side*w,h,z],[side*w*.924,h,z*.97],[side*w*.924,deck,z*.97]];
  }
  const colors=paint?[pitch,paint[1],c,paint[2],paint[1],paint[2],c,oak]:[pitch,red,c,cream,c,brass,rope,oak];
  for(let j=1;j<sections.length;j++){
    const a=sections[j-1],b=sections[j];
    for(const side of sides){
      const p=stations(side===1?a:b,side),q=stations(side===1?b:a,side);
      for(let k=0;k<colors.length;k++)face(p[k],p[k+1],q[k+1],q[k],colors[k]);
    }
    face(stations(a,-1)[8],stations(b,-1)[8],stations(b,1)[8],stations(a,1)[8],teak);
  }
  for(const s of sides){
    const end=s===1?sections[sections.length-1]:sections[0];
    const p=stations(end,s),q=stations(end,-s);
    for(let k=0;k<colors.length;k++)face(p[k],p[k+1],q[k+1],q[k],colors[k]);
  }
}

export function launch(g:GeoAcc,glow:GeoAcc,kind:'player'|'rival'|'rescue',paint?:readonly number[]){
  const c=paint?.[0]??(kind==='player'?0x135e81:kind==='rival'?0xb9362c:0xe16a1e);
  hull(g,[[-3.15,.04,1.18],[-2.65,.72,1.08],[-1.73,1.14,.98],[-.66,1.3,.9],[1.32,1.27,.83],[2.65,1.11,.82]],.58,c,paint);
  for(let i=0;i<13;i++)g.box(0,.581,-1.52+.318*i,2.04,.003,.014,oak);
  g.box(0,.77,-.51,1.35,.4,.59,oak);
  g.box(0,1.01,-.51,1.41,.1,.66,teak);
  g.box(0,1.09,-.45,.72,.18,.38,blue);
  // Brass binnacle, wheel, two split windscreens.
  g.prim(torus,0,1.18,-.14,.43,.43,.43,brass,-.42);
  for(let i=0;i<3;i++)g.box(0,1.18,-.14,.44,.028,.03,rope,-.42,0,i*Math.PI/3);
  g.prim(UNIT.cyl,0,1.18,-.15,.105,.12,.105,brass,1.16);
  for(const s of sides){
    g.box(s*.53,1.145,-.55,.29,.15,.26,brass);
    g.box(s*.53,1.232,-.55,.24,.024,.21,pitch);
    g.box(s*.49,1.22,-.89,.91,.46,.045,0x75b2c3,.24,s*.17);
    g.box(s*.49,1.46,-.83,1,.048,.065,rope,0,s*.17);
    g.box(s*.94,1.17,-.75,.048,.58,.07,cream,.24);
    g.box(s*.875,.855,1.4,.36,.09,1.87,paint?.[0]??teak);
    g.box(s*.88,.802,1.4,.39,.045,1.91,rope);
    for(const z of [-1.1,.34,1.77]){
      g.prim(UNIT.cyl,s*1.245,.588,z,.19,.55,.19,cream,.15);
      g.prim(UNIT.cyl,s*1.245,.758,z+.026,.195,.063,.195,paint?.[1]??blue,.15);
    }
    bar(g,[s*1.01,1.15,-1.27],[s*.47,1.34,-2.72],.05,rope);
    for(const [w,z,y] of [[1.01,-1.27,1.15],[.47,-2.72,1.34]])g.prim(UNIT.cyl6,s*w,y-.14,z,.05,.3,.05,brass);
    glow.prim(UNIT.ico1,s*1.01,1.18,-1.27,.165,.145,.165,s<0?0xff6955:0x77ffbc);
    g.prim(UNIT.cyl6,s*.69,.87,2.48,.08,.14,.08,pitch);
    g.box(s*.69,.95,2.48,.21,.055,.075,brass);
  }
  g.box(0,1.19,-.91,.055,.55,.07,cream,.24);
  g.box(0,.79,2.23,1.93,.12,.35,teak);
  g.box(0,.51,2.73,.54,.82,.39,pitch);
  g.box(0,.895,2.73,.56,.23,.45,c);
  g.box(0,.933,2.959,.51,.04,.025,cream);
  g.box(0,1.025,2.73,.48,.036,.39,brass);
  g.prim(UNIT.cyl6,-.94,1.42,2.32,.043,1.28,.043,oak);
  pennant(g,-.94,1.79,2.32,-.68,.38,paint?.[1]??(kind==='player'?0x38cbe7:gold));
  ring(g,.72,.555,2.646,.438);
  for(const z of [-2.3,-1.99])g.box(0,.881,z,1,.086,.16,oak);
  g.prim(UNIT.cyl,0,1.065,-2.82,.26,.2,.26,brass);
  glow.prim(UNIT.dome,0,1.17,-2.82,.24,.2,.24,light);
}

export function ferry(g:GeoAcc,glow:GeoAcc){
  hull(g,[[-6.45,.41,1.74],[-5.73,1.52,1.62],[-4.56,2,1.47],[-3.1,2.2,1.29],[4.97,2.2,1.26],[6.15,1.96,1.32]],1.04,0x225760);
  for(let i=0;i<22;i++)g.box(0,1.041,-3.75+.442*i,3.77,.006,.018,oak);
  g.box(0,2.16,-2.98,3.34,2.24,3.97,cream);
  g.box(0,1.39,-2.98,3.4,.58,4,red);
  g.box(0,2.65,-2.98,3.45,.91,4.07,blue);
  g.box(0,3.39,-2.98,3.89,.21,4.56,oak);
  g.box(0,3.55,-2.98,3.79,.16,4.4,red);
  g.box(0,2.02,-.927,.86,1.91,.13,oak);
  g.box(0,2.42,-.851,.64,.67,.05,blue);
  g.prim(UNIT.cyl,0,4.26,-2.17,.85,1.4,.85,pitch);
  g.prim(UNIT.cyl,0,4.56,-2.17,.88,.42,.88,red);
  g.prim(UNIT.cyl,0,4.99,-2.17,1.04,.19,1.04,pitch);
  g.prim(UNIT.cyl,0,4.83,-4.17,.091,2.55,.091,brass);
  pennant(g,0,5.74,-4.17,1.72,.74,red);
  for(const s of sides){
    for(let j=-1;j<=1;j++){
      g.box(1.745*s,2.62,-3+j*.979,.083,1.02,.106,cream);
      g.box(.47*j*2.03,2.62,-2.98+s*2.074,.098,1.02,.082,cream);
    }
    for(let j=0;j<4;j++)glow.box(s*1.739,2.66,-4.48+j, .032,.71,.74,light);
    for(let j=0;j<5;j++){
      const z=-.74+j*1.47;
      if(j===0||j>=3)g.prim(UNIT.cyl,s*2.109,1.646,z,.072,.91,.072,cream);
      g.prim(UNIT.cyl,s*2.206,.879,z,.21,.69,.21,pitch);
    }
    g.box(s*2.11,2.06,4.33,.094,.084,1.78,cream);
    ring(g,s*2.15,1.68,4.38,.688,true);
    g.box(s*1.674,1.35,3.78,.47,.117,2.21,oak);
    g.prim(UNIT.cyl,s*1.674,1.21,3.78,.106,.33,.106,pitch);
    g.prim(UNIT.cyl,s*1.84,1.72,5.84,.075,.956,.075,cream);
  }
  g.box(0,2.13,5.84,3.75,.113,.088,cream);
}

function pine(g:GeoAcc,x:number,y:number,z:number,h:number){
  g.prim(UNIT.cyl6,x,y+h*.221,z,h*.066,h*.52,h*.066,oak);
  skylineTree(g,x,y+h*.17,z,h*.85,h*.23,x,0x144347,0x387360,3);
}
function cottage(g:GeoAcc,lights:GeoAcc,x:number,y:number,z:number,seed:number){
  const wall=[0xb95033,0xe2b36a,0x416b74,0xd77e3d,0x9d3a31][seed%5], roof=seed%2?0x303e52:0x6e3031;
  const h=4+seed%3*1.5,w=5.9;
  g.box(x,y+h/2-.22,z,6,h+.44,w,wall);
  g.prim(UNIT.prism,x,y+h+1.45,z,w,2.9,6,wall,0,Math.PI/2);
  g.box(x,y+.28,z,6.28,.59,w+.33,0x554858);
  for(const s of sides){
    g.box(x,y+h+1.21,z+s*1.69,7.09,.335,4.98,roof,s*.762);
    g.box(x-3.56,y+h+1.18,z+s*1.69,.14,.24,4.96,cream,s*.762);
    g.box(x-3.035,y+h*.5,z+s*2.68,.11,h,.203,cream);
    for(let i=0;i<(h>5?2:1);i++){
      const a=y+1.88+i*2.45;
      g.box(x-3.08,a,z+s*1.556,.18,1.65,1.15,oak);
      lights.box(x-3.199,a,z+s*1.556,.066,1.29,.892,light);
      g.box(x-3.245,a,z+s*1.556,.05,1.33,.076,oak);
      g.box(x-3.245,a+.2,z+s*1.556,.047,.09,.96,oak);
      g.box(x-3.241,a-.893,z+s*1.556,.71,.157,1.49,cream);
      for(const d of sides)lights.box(x+d*1.53,a,z+s*2.978,1,1.42,.07,light);
    }
  }
  g.box(x-3.08,y+1.18,z,.23,2.36,1.14,oak);
  g.prim(UNIT.cyl,x-3.1,y+h+1.11,z,1.03,.22,1.03,cream,0,0,Math.PI/2);
  g.prim(UNIT.cyl,x-3.239,y+h+1.11,z,.76,.106,.76,blue,0,0,Math.PI/2);
  g.box(x+1.67,y+h+2.14,z+1.39,.99,3.48,1.03,oak);
  g.box(x+1.67,y+h+3.9,z+1.39,1.25,.27,1.28,cream);
}

/** The landing and the staircase share a single straight, unobstructed path.
 * Landward of x=40 the deck rises one metre for every two metres east. */
function pier(g:GeoAcc,l:GeoAcc){
  const z=-56;
  g.box(35.57,.666,z,9.14,.39,7.17,oak);
  for(let i=0;i<24;i++)g.box(31.195+i*.376,.92,z,.361,.16,7.16,i%3?teak:0xb97647);
  for(const d of sides){
    const p=z+d*3.329;
    for(let i=0;i<4;i++){
      const x=31.33+i*2.77;
      g.prim(UNIT.cyl,x,.38,p,.494,2.83,.494,oak);
      for(let k=0;k<3;k++)g.prim(UNIT.cyl,x,1.287+k*.091,p,.54,.065,.54,rope);
      g.prim(UNIT.cyl,x,1.807,p,.57,.097,.57,brass);
      if(i===0||i===3){
        l.prim(UNIT.cyl,x,2.077,p,.374,.46,.374,light);
        g.prim(UNIT.cone,x,2.42,p,.75,.31,.75,blue);
      }
    }
    g.box(47,3.706,z+2.16*d,16.15,.41,.39,oak,0,0,Math.atan(.5));
    for(const i of [0,2,4,6,8,10,12,14]){
      const x=40+i,y=1+i*.5;
      g.prim(UNIT.cyl6,x,y*.5+.46,z+2.21*d,.21,y+1.33,.21,oak);
      g.prim(UNIT.cyl6,x,y+1.136,z+2.21*d,.251,.094,.251,brass);
      if(i%4===0)l.prim(UNIT.dome,x,y+1.188,z+2.21*d,.222,.29,.222,light);
    }
    bar(g,[40,2,z+2.21*d],[54,9,z+2.21*d],.125,rope);
    bar(g,[40,1.44,z+2.21*d],[54,8.44,z+2.21*d],.081,oak);
    bar(g,[54,9,z+2.21*d],[61,9,z+2.21*d],.125,rope);
    for(const x of [56,58,60])g.prim(UNIT.cyl6,x,8.53,z+2.21*d,.154,1.073,.154,oak);
  }
  for(let i=0;i<28;i++){
    g.box(40.25+i*.5,1.0+i*.25,z,.507,.25,4.41,i%2?teak:0xac6239);
    g.box(40.014+i*.5,1.102+i*.25,z,.056,.063,4.42,rope);
  }
  g.box(57.52,7.617,z,7.11,.503,6.13,oak);
  for(let i=0;i<17;i++)g.box(54.211+.414*i,7.935,z,.403,.13,6.14,teak);
  for(const d of sides)g.box(57.46,3.27,z+2.35*d,.387,8.58,.387,oak);
  // The hand-operated lamp is separate from the tower's harbour light.
  for(const [h,w,size,c] of [[8.082,1.44,.164,blue],[8.573,.714,1.03,red],[8.91,.779,.13,cream],[9.154,1.37,.13,brass],
    [9.249,1.264,.071,blue],[10.365,1.46,.145,blue]])g.prim(UNIT.cyl16,57,h,z,w,size,w,c);
  g.prim(UNIT.cone,57,10.75,z,1.92,.734,1.92,red);
  g.prim(UNIT.ico1,57,11.14,z,.235,.26,.235,gold);
  for(const d of sides)g.prim(UNIT.cyl6,57,9.769,z+d*.554,.062,1.041,.062,brass);
  g.prim(torus,56.555,8.968,z,.744,.744,.744,brass,0,Math.PI/2);
}

function lighthouse(g:GeoAcc,l:GeoAcc){
  const x=65,z=-56;
  g.prim(UNIT.cyl16,x,4,z,10,9,10,0x52465a);
  for(let i=0;i<4;i++){
    const w=7.88*Math.pow(.86,i);
    g.prim(taper,x,10.44+i*4,z,w,4.03,w,i%2?red:cream);
    g.prim(UNIT.cyl16,x,8.45+i*4,z,w+.24,.143,w+.24,i%2?0x8d342b:rope);
    if(!i)continue;
    g.prim(UNIT.cyl16,x-w*.463,10.497+i*4,z,1.16,.32,1.16,blue,0,0,Math.PI/2);
    l.prim(UNIT.cyl16,x-w*.463-.163,10.497+i*4,z,.809,.07,.809,light,0,0,Math.PI/2);
  }
  g.box(x-3.79,9.942,z,.438,3.06,1.86,blue);
  g.box(x-4.07,11.72,z,1.15,.24,2.62,red);
  g.prim(UNIT.cyl16,x,24.519,z,6.5,.66,6.5,blue);
  g.prim(UNIT.cyl16,x,25.163,z,3.96,.96,3.96,oak);
  l.prim(UNIT.cyl16,x,26.848,z,3.36,2.64,3.36,light);
  for(let i=0;i<16;i++){
    const a=i*TAU/16,dx=Math.cos(a),dz=Math.sin(a);
    g.prim(UNIT.cyl6,x+2.962*dx,25.364,z+2.962*dz,.096,1.09,.096,blue);
    if(i%2===0)g.prim(UNIT.cyl6,x+1.702*dx,26.86,z+1.702*dz,.174,2.86,.174,blue);
  }
  for(const h of [25.25,25.874])g.prim(torus,x,h,z,5.78,5.78,.436,blue,Math.PI/2);
  g.prim(UNIT.cyl16,x,28.225,z,4.43,.27,4.43,blue);
  g.prim(UNIT.cone,x,29.37,z,5.89,2.26,5.89,red);
  g.prim(UNIT.cyl,x,31.22,z,.16,2.4,.16,gold);
  pennant(g,x,31.76,z,2.91,1.11,red);
}

export function waterfront(g:GeoAcc,l:GeoAcc){
  const rand=mulberry32(6929);
  pier(g,l);lighthouse(g,l);
  for(let k=0;k<33;k++){
    const z=k*7-117,x=58+Math.sin(k*.45)*9,y=3+Math.sin(k*.85)*1.7;
    if(Math.abs(z+56)<11)continue;
    g.box(x+12,y/2-1,z,27,y+2,7.5,0x57475a);
    g.box(x+12,y-.23,z,27,.476,7.5,0x638151);
    g.prim(UNIT.ico1,x-1.9,0,z,9.5,y*1.85,10,0x795650,.12,k*.18);
    for(let j=0;j<4;j++)pine(g,x+13+rand()*5,y,z+rand()*5-2.5,8+rand()*10);
    if(k%8<6)cottage(g,l,x+4.14,y,z,k);
    else for(let i=0;i<5;i++)pine(g,x+2+rand()*5,y,z+rand()*6-3,6+rand()*10);
  }
  for(let i=0;i<48;i++){
    const a=TAU*i/48,w=6+rand()*9;
    const x=67+13*Math.cos(a),z=-56+11*Math.sin(a);
    if(Math.abs(z+56)<5&&x<63)continue;
    g.prim(UNIT.ico1,x,1,z,w,6+rand()*8,w,0x594d59,.14,i);
    if(x>62)pine(g,x,3.83,z,5+rand()*11);
  }
  g.prim(UNIT.ico1,69,-.6,-56,30,16,30,0x796059);
  g.box(64.81,7.86,-56,8,.42,8,0x7a654e);
  // Cargo wharves, brightly lit fishing sheds and harbour cranes.
  for(const z of [-87,-21,12,44,79]){
    g.box(47,1.07,z,29,.64,5,oak);
    for(let i=0;i<6;i++)for(const d of sides){
      const x=33+i*4.61;
      g.prim(UNIT.cyl6,x,.65,z+d*2.21,.42,3.11,.42,pitch);
      g.prim(UNIT.cyl6,x,2.23,z+d*2.21,.501,.13,.501,rope);
      if(i%2===0)l.prim(UNIT.dome,x,2.32,z+d*2.21,.44,.55,.44,light);
    }
    g.box(40,4.36,z,1.22,6.44,1.35,oak);
    bar(g,[40,4,z],[33,10,z],.42,brass);
    bar(g,[40,7.41,z],[33,10,z],.08,pitch);
    bar(g,[33,10,z],[33,4.67,z],.07,pitch);
    g.box(33,4.569,z,1.58,.28,1.58,teak);
    g.box(33,5.2,z,1.23,1.16,1.23,oak);
    for(let i=0;i<5;i++)g.box(36+i%2*1.36,2+i%3*1.21,z+Math.floor(i/3)*1.48,1.214,1.21,1.21,i%2?teak:oak);
  }
  // Mooring lines strung with the amber lights of the evening regatta.
  for(const z of [-4,30,61]){
    for(let i=0;i<17;i++){
      const y=6.5-Math.sin(Math.PI*i/16)*1.35;
      const next=6.5-Math.sin(Math.PI*(i+1)/16)*1.35;
      if(i<16)bar(g,[35,y,z+i*1.19],[35,next,z+(i+1)*1.19],.057,pitch);
      if(i===0||i===16)g.prim(UNIT.cyl6,35,3,z+i*1.19,.206,7.93,.206,oak);
      l.prim(UNIT.ico,35,y-.163,z+i*1.19,.26,.386,.26,i%2?gold:cream);
    }
  }
}

/** Receding ridges with a gap cut for the sun over the mouth of the sound. */
export function islands(g:GeoAcc,l:GeoAcc){
  const r=mulberry32(548);
  for(let band=0;band<2;band++)for(let i=0;i<48;i++){
    const a=i*TAU/48,x=Math.sin(a),z=-Math.cos(a),d=201+92*band+r()*33;
    const gap=Math.max(0,1-Math.abs(x+.28)*3.65)*Math.max(0,-z);
    const h=(38+band*32+r()*(band?94:42))*(1-.915*gap);
    const w=125+r()*84;
    g.prim(UNIT.ico,d*x,-2,d*z,w,h*1.62,w*.82,band?0x776391:0x353f64,.03,a);
    if(band&&h>96)g.prim(UNIT.ico,d*x,h*.534,d*z,w*.48,h*.575,w*.403,0xe2bfc8,.03,a);
  }
  for(let i=0;i<26;i++){
    const z=i*9-121,x=-98+r()*12,h=7+17*r();
    g.prim(UNIT.ico1,x,-1,z,44,h*1.99,40,0x42445c,0,i);
    g.prim(UNIT.ico1,x,h*.513,z,29,.801*h,27,0x235653,0,i);
    for(let j=0;j<8;j++){
      const X=x+r()*9;
      pine(g,X,h*.61,z+r()*8-4,8+r()*12);
    }
    for(let j=0;j<3;j++){
      const X=x+16+r()*7;
      g.prim(UNIT.ico1,X,-.08,z+r()*5,5+r()*8,3+r()*11,6+r()*7,0x544459,0,i);
    }
  }
  for(const [x,z] of [[23,-137],[-66,-139],[55,134],[-36,125]]){
    g.prim(UNIT.ico1,x,-2,z,68,14,36,0x42465d);
    for(let i=0;i<30;i++)pine(g,x+r()*36-18,1+r()*3,z+r()*10-5,3+r()*12);
    for(let i=0;i<4;i++){
      const p=x-14+i*8;
      g.box(p,1.3,z-Math.sign(z)*10,7,3.2,7,0x853d37);
      g.prim(UNIT.prism,p,4.1,z-Math.sign(z)*10,8,2.76,8,blue);
      l.box(p,1.72,z-Math.sign(z)*13.55,2.65,1.03,.14,light);
    }
  }
}
