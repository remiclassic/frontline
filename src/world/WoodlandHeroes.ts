import {BufferGeometry, Color, Float32BufferAttribute, Vector3 as V, CatmullRomCurve3} from 'three/webgpu';
import {TAU,hash2,vnoise} from '../core/math';
import {GeoAcc} from './Geo';
import {bough} from './Botany';
import {BarkPaint,beginWood,endWood} from './WoodlandBark';

export type Hero = 'tor'|'ledge'|'scree'|'windfall'|'heartwood'|'bracken'|'honey'|'drift';
export type Support = 'sorrel'|'anemone'|'sapling'|'twig';
const {sin,cos,abs,max,min,pow}=Math;
const clamp=(t:number)=>max(0,min(1,t));
const paint=(hex:number,k=1)=>new Color(hex).multiplyScalar(k);
const radial=(a:number,r:number,y:number)=>new V(r*cos(a),y,r*sin(a));
type Sample=[V,Color];

// Grid strips share vertices and normals around their circumference.
// Use a fresh strip at a sharp material boundary (cut wood, gill edge).
class Skin{
  xyz:number[]=[];rgb:number[]=[];indices:number[]=[];
  strip(n:number,m:number,fn:(u:number,v:number)=>Sample,closed=true,flip=false){
    const base=this.xyz.length/3,w=n+Number(!closed);
    for(let j=0;j<=m;j++)for(let k=0;k<w;k++){
      const [p,c]=fn(k/n,j/m);
      this.xyz.push(p.x,p.y,p.z);this.rgb.push(c.r,c.g,c.b);
      if(j<m&&k<n){
        const a=base+j*w+k,b=base+j*w+(k+1)%w;
        if(flip)this.indices.push(a,b,a+w,b,b+w,a+w);
        else this.indices.push(a,a+w,b,b,a+w,b+w);
      }
    }
  }
  append(g:GeoAcc){
    const start=this.xyz.length/3;
    this.xyz.push(...g.pos);this.rgb.push(...g.col);
    for(let i=0;i<g.pos.length/3;i++)this.indices.push(start+i);
  }
  finish(){
    const g=new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(this.xyz,3));
    g.setAttribute('color',new Float32BufferAttribute(this.rgb,3));
    g.setIndex(this.indices);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
    return g;
  }
}

// Each plane is a chisel cut in local metres. The main block has an offset
// shoulder and a pitched crown. The smaller slab splits along bedding.
type Cut=[number,number,number,number];
const tor:Cut[]=[
  [0,-1,0,.59],[1,.17,.05,1.07],[-1,.27,.17,1.11],[.12,.13,1,.82],[-.18,.18,-1,.86],
  [.49,1,.22,.87],[-.41,1,.09,.94],[.12,.76,.84,.89],[-.34,.55,-.8,.97],
  [-.83,.33,.67,1.01],[.84,.31,-.68,1.02],[.71,.62,.54,.96],[-.81,.68,-.41,1.12],
  [-.16,.64,.92,.91],[.99,.51,-.16,.972],[-.85,.99,.08,1.06],[.82,.62,-.76,1.02],[.78,.32,.91,.926],[.51,.29,-1,.88]
];
const slab:Cut[]=[
  [0,-1,0,.38],[1,.25,-.1,.66],[-1,.16,.3,.67],[0,.22,1,.49],[.15,0,-1,.45],
  [-.18,1,-.16,.34],[.62,.92,.21,.53],[-.77,.47,-.33,.55],[.64,.34,-.82,.59],
  [-.24,.56,.92,.51],[.78,.06,.84,.68]
];
function stone(s:Skin,center:V,scale:V,seed:number,n:number,large=false){
  const planes=(large?tor:slab).map(([x,y,z,h])=>{
    const l=Math.hypot(x,y,z);return [x/l,y/l,z/l,h/l];
  });
  const edge=large?.124:.09;
  // An exposed shear changes direction at a bedding plane. The broad
  // shoulder on one side stands proud of the other, worn down side.
  const fault=(y:number,z:number)=>z-.17+.53*y-.88*max(0,y-.24)+.019*sin(21*y);
  // Smooth maximum retains broad flat ledges. Off-axis joints actually
  // recess the surface; no lines or dark strips are drawn across it.
  function field(x:number,y:number,z:number){
    let d=-10;
    for(const [a,b,c,h] of planes){
      const f=a*x+b*y+c*z-h,k=max(0,edge-abs(d-f));
      d=max(d,f)-k*k/(4*edge);
    }
    const seam=abs(x+.34*y-.24*z+.036*sin(y*7+seed)+.27);
    const lip=abs(z+.22*x+.14*y+.19);
    if(large&&x>.12){
      const f=fault(y,z);
      d+=clamp((x-.12)*2.4)*(.107*clamp(1-abs(f)/.096)+.046*clamp(11*f));
    }
    return d+.079*clamp(1-seam/.082)*clamp((y+.06)*4)
      +.037*clamp(1-lip/.047)*clamp((-x+.24)*3);
  }
  // Six equal-angle charts avoid polar pinching. Use the same analytic
  // gradient on both sides of every chart boundary.
  const normals:number[]=[];
  const start=s.xyz.length;
  for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
    s.strip(n,n,(u,v)=>{
      const p=new V();
      p.setComponent(axis,sign).setComponent((axis+1)%3,Math.tan((u-.5)*(Math.PI/2)))
        .setComponent((axis+2)%3,Math.tan((v-.5)*(Math.PI/2))).normalize();
      let low=0,high=2;
      for(let j=0;j<13;j++){
        const t=(low+high)*.5;
        if(field(p.x*t,p.y*t,p.z*t)>0)high=t;else low=t;
      }
      p.multiplyScalar(low);
      const {x,y,z}=p,e=.016;
      const normal=new V(field(x+e,y,z)-field(x-e,y,z),field(x,y+e,z)-field(x,y-e,z),
        field(x,y,z+e)-field(x,y,z-e)).normalize();
      const wash=vnoise(4*x+2*z,4*y-3*z,seed),chips=vnoise(x*18-z*7,y*19+z*12,seed+3);
      const stripe=.5+.5*sin(23*(y+.15*x-.11*z)+wash*2.6);
      const coat=clamp((normal.y-.44)*2.7+(wash-.55)*4.6+(chips-.5)*1.23)*clamp((y+.06)*4);
      const light=.49+.48*clamp((y+.35)*2.1)+.14*wash+.09*chips+.07*stripe;
      const color=paint(large?0x988965:0x8c8069).lerp(paint(0xd3c396),.67*wash+.22*clamp(normal.y));
      if(large&&x>.12){
        const f=fault(y,z),rim=clamp((x-.12)*2.4);
        color.multiplyScalar(1+rim*(.23*clamp(1-abs(f+.115)/.09)-.33*clamp(1-abs(f)/.065)));
      }
      color.lerp(paint(0x637034).lerp(paint(0xadba42),chips*.76),coat*.96).multiplyScalar(light);
      p.addScaledVector(normal,(chips-.5)*.023+(wash-.5)*.032+coat*.023);
      normal.divide(scale).normalize();
      normals.push(normal.x,normal.y,normal.z);
      return [p.multiply(scale).add(center),color];
    },false,sign===1);
  }
  return {start,normals};
}

function cap(s:Skin,o:V,r:number,seed:number,far:boolean,shelf=false,aged=false){
  const n=far?9:30;
  const angle=seed*2.41,h=shelf?0:r*(1.22+.65*hash2(seed,11));
  const stem=(t:number)=>o.clone().add(radial(angle,r*(.26*t+.1*sin(4*t)),h*t));
  if(!shelf)s.strip(far?5:14,far?2:6,(u,t)=>{
    const radius=r*(.17+.21*(1-t)**3+.08*t**5+.015*sin(u*TAU*3));
    return [stem(t).add(radial(u*TAU,radius,0)),paint(0xffdfad,.48+t*.56)];
  });
  const top=stem(1);
  const bell=seed%3===0?.89:seed%3===1?.61:.44;
  // Underside, turned ivory lip, then a slightly off-centre velvet dome.
  const profile=[[.015,-.04,0xaa693c],[.63,-.17,0xe4ae6c],[.96,-.06,0xffdf98],
    [1,.04,0xffedbf],[.985,.12,shelf?0xc58343:0xf9a035],[.87,.31,shelf?0x8e4827:0xe67b1e],
    [.65,.57,shelf?0xb55c29:0xe28628],[.36,.71,shelf?0x713a26:0xffab3a],[.001,.78,shelf?0x683524:0xffb940]];
  s.strip(n,profile.length-1,(u,t)=>{
    const [radius,y,c]=profile[Math.round(t*(profile.length-1))],a=u*TAU;
    const d=r*radius*(1+.063*sin(3*a+seed)+.048*cos(5*a));
    const rise=y*(shelf?.48:bell)+(aged?.038*sin(a*7+seed)*radius+.049*t:0)+radius*(.09*cos(a+seed)+.047*sin(4*a));
    return [top.clone().add(new V(d*cos(a)+r*t*.12,r*rise,d*sin(a)*(shelf?.71:.94))),
      paint(aged&&shelf&&t>.43?(t<.62?0xe3c392:0x8d5838):c,.93+.07*sin(6*a+seed)+.07*cos(3*a))];
  });
}


function timber(s:Skin,stump:boolean,far:boolean,aged:boolean){
  const painter=new BarkPaint('oak',23);
  const wood=new GeoAcc();
  beginWood(wood,'oak',23);
  const axis=stump?
    [new V(0,-.21,0),new V(-.04,.15,0),new V(.018,.48,.04),new V(.055,.88,.018)]:
    [new V(-1.83,.31,-.11),new V(-1.21,.315,.01),new V(-.36,.25,.065),new V(.56,.255,-.065),new V(1.78,.19,.038)];
  function trunk(path:V[],base:number,tip:number,seed:number,main=false,root=false){
    const curve=new CatmullRomCurve3(path);
    const n=main?(far?30:108):(far?9:24);
    const m=main?(far?9:56):(far?4:13);
    let last:V|undefined;
    const frames=Array.from({length:m+1},(_,j)=>{
      const t=j/m,dir=curve.getTangent(t),at=curve.getPoint(t);
      const x:V=last?.clone()??(abs(dir.y)>.77?new V(1,0,0):new V(0,1,0));
      last=x;
      x.addScaledVector(dir,-dir.dot(x)).normalize();
      const z=x.clone().cross(dir);
      return {at,x,z,dir};
    });
    function ring(u:number,t:number,r=1,inset=0){
      const {x,z,dir,at}=frames[Math.round(t*m)],a=TAU*u;
      const w=a+.12*sin(4*t+a*3+seed)+.14*t;
      const rib=.5+.5*cos(13*w+1.4*sin(w*4+seed)+.28*sin(14*t));
      const groove=pow(rib,4);
      const flare=main&&stump?.46*pow(1-t,4):main?.12*pow(1-t,6):.24*pow(1-t,3);
      const radius=(base+(tip-base)*t)*(1+flare+.088*sin(5*w+seed)+.049*cos(8*w)-.105*groove);
      const tooth=.18*sin(7*a)+.11*cos(13*a+seed)+.41*pow(max(0,sin(17*a+seed)),8);
      const split=(aged&&stump?1+.54*cos(3*a):1)*(t===0&&!stump?-1:t===1?1:0)*tooth*tip*(stump?.48:main?1.1:.68);
      const p=at.clone().addScaledVector(x,radius*r*cos(a)).addScaledVector(z,radius*r*sin(a))
        .addScaledVector(dir,split*r+inset);
      return {p,groove,w,radius};
    }
    s.strip(n,m,(u,t)=>{
      const {p,groove,w}=ring(u,t);
      const grain=(aged?.09*sin(37*w+sin(t*13)):0)+.18*sin(w*24+sin(t*11))+.23*cos(7*w+seed);
      const c=painter.sample(p.x,p.y,p.z,u,1.15+grain-.65*groove,16).clone();
      const wet=vnoise(p.x*4+p.z*3,p.y*7-p.z*6,17);
      const upper=main&&stump?.91-p.y*1.74:cos(u*TAU);
      const moss=clamp((upper-.73)*3.7+(wet-.58)*3.2)*clamp(1.3-.77*groove);
      if(aged){
        const grit=vnoise(p.x*24+p.z*17,p.y*21-p.z*8,41);
        const cover=clamp(moss+(grit-.61)*1.21+.14*groove);
        const lift=cover*(.014+.023*grit);
        p.y+=lift;
        c.multiplyScalar(1.12-.28*groove).lerp(paint(0x737c31,.66+grit*.93),cover);
      }else c.lerp(paint(0x7c9133,.7+wet*.56),moss);
      c.multiplyScalar(.52+.61*clamp(p.y*4.2));
      return [p,c];
    });
    // Lift overlapping plates from the parent surface. Endpoints are on
    // actual frame rows, so the broken edges follow the curve into the bark.
    if(main&&!far){
      const courses=stump?3:6;
      for(let j=0;j<27;j++)for(let k=0;k<courses;k++){
        const roll=hash2(j,k,818);
        if(roll<.23)continue;
        const first=Math.floor(m*(k+.48*hash2(j,k,51))/courses);
        const count=Math.min(m-first,Math.ceil(m*(.44+.82*roll)/courses));
        const width=(.017+.031*hash2(k,j,61));
        const hue=hash2(j,k,11);
        s.strip(5,count,(u,v)=>{
          const t=(first+Math.round(count*v))/m;
          const a=j/27+width*(u-.5)+.009*sin(7*t+j)+.004*cos(21*t+k);
          const bevel=pow(sin(u*Math.PI),.48)*pow(max(0,sin(v*Math.PI)),.46);
          const curl=aged?.077*hue*pow(v,4)*sin(u*Math.PI):0;
          const {p,groove}=ring(a,t,.978+bevel*(.084+.067*hue)+curl);
          const shade=.63+hue*.43+(u<.31?.43:0)+.12*cos(14*v+j)-.28*groove;
          const c=painter.sample(p.x,p.y,p.z,a,shade,19).clone();
          const top=stump?1-p.y*1.8:cos(a*TAU);
          const lichen=clamp((top-.67)*2.4+vnoise(p.x*6,p.z*8+p.y*7,15)*2.8-1.49);
          if(aged)c.multiplyScalar(.86+.31*hue+.13*cos(11*v+seed));
          c.lerp(paint(aged?0x8a9c3c:0x9aaa33,.66+.31*bevel),lichen).multiplyScalar(.77+.32*bevel);
          return [p,c];
        },false);
      }
    }
    if(root)return;
    for(const t of main&&!stump?[0,1]:[1]){
      const hollow=main&&(stump||t===0),side=t?1:-1;
      const radii=hollow?[1,.885,.81,.72,.66,.59,.54]:[1,.87,.81,.71,.68,.57,.5,.46,.32,.28,.12,0];
      s.strip(n,radii.length-1,(u,v)=>{
        const j=Math.round(v*(radii.length-1)),a=u*TAU;
        const r=radii[j]*(1+.04*sin(4*a+seed)*v+.03*cos(7*a)*v);
        const c=aged?(j===0?0x463327:j===1?0xd8b788:j%3===0?0x795039:0xb8895e)
          :(j===0?0x64412c:j===1?0xffd492:j%3===0?0x925323:0xd59a55);
        return [ring(u,t,r,-side*tip*.09*v).p,paint(c,1+.16*sin(a*4))];
      },true,!t);
      if(hollow){
        s.strip(n,6,(u,v)=>{
          const r=.54*(1+.04*sin(u*TAU*4+seed)+.03*cos(u*TAU*7))*(v===1?0:1-.34*v);
          return [ring(u,t,r,-side*tip*(.09+.94*v)).p,paint(aged?0x39261e:0x683d23,.13+.8*(1-v)**3)];
        },true,!t);
      }
      if(main&&!far)for(let k=0;k<19;k++){
        if(hash2(k,23)<.41)continue;
        const a=k/19+(aged?.02*sin(7*k):0),b=.009+.021*hash2(seed,k),reach=tip*(.04+(stump?.16:.48)*hash2(k,37));
        s.strip(5,2,(u,v)=>{
          const r=.83+.07*cos(TAU*u)*(1-v);
          const p=ring(a+sin(TAU*u)*b*(1-v),t,r,side*v*reach).p;
          return [p,paint(aged?(u>.55?0xc3a277:0x775338):u>.55?0xd79956:0x8a552e,.92+.29*v)];
        },true,!t);
      }
    }
  }
  trunk(axis,stump?.48:.355,stump?.367:.206,1,true);
  if(stump){
    for(let k=0;k<9;k++){
      const a=k*2.4,l=(aged?1.03:.89)+.49*hash2(k,7),b=.26*sin(k*7);
      const path=[radial(a,.245,.52),radial(a+b,.51,.22),radial(a+b*.6,l*.72,.085),radial(a-.08,l,-.09)];
      trunk(path,aged?.239:.206,.025,k,false,true);
      if(k%2===0)bough(wood,[path[2].toArray(),radial(a+.37,l*.84,.043).toArray(),radial(a+.46,l*1.04,-.084).toArray()],.078,.012,0x765537,6,8);
    }
  }else{
    trunk([new V(-.64,.32,0),new V(-.57,.58,.07),new V(-.36,.88,.14),new V(-.096,1.085,.15)],.151,.043,3);
    trunk([new V(.59,.28,-.055),new V(.71,.42,-.24),new V(.94,.53,-.38)],.13,.064,9);
    bough(wood,[[-.46,.767,.12],[-.58,.901,.18],[-.714,.965,.28]],.047,.012,0x785332,5,8);
    bough(wood,[[-.31,.91,.14],[-.16,.956,.18],[.013,.985,.24]],.039,.008,0x785332,5,7);
    for(let k=0;k<3;k++){
      const a=.91*k+2.24;
      trunk([new V(-1.52,.29,-.04),new V(-1.86,.32+.27*cos(a),.32*sin(a)-.1),
        new V(-1.99-.08*sin(k),.29+.41*cos(a),.53*sin(a)-.14)],.104,.022,k,false,true);
    }
  }
  endWood(wood);s.append(wood);
  for(let k=0;k<(stump?4:5);k++){
    const p=stump?radial(.56+.31*k,.43,.21+.14*sin(2*k)):
      new V(-.27+k*.096,.315+.101*cos(k*2.33),.336-.013*k);
    cap(s,p,.092+.096*hash2(77,k),k,far,true,aged);
  }
}

// Folded blades. Positive and negative halves meet at a raised midrib.
function blade(s:Skin,foot:V,dir:V,width:number,c:Color,far:boolean,round=false){
  const side=new V(-dir.z,0,dir.x).normalize(),len=dir.length();
  s.strip(far?2:4,far?3:5,(u,t)=>{
    const a=2*u-1,shape=pow(max(.002,sin(Math.PI*t)),round?.54:.79);
    const p=foot.clone().addScaledVector(dir,t).addScaledVector(side,width*a*shape*(round?1:.79+.44*t));
    p.y+=len*(.18*shape-.16*t*t)-width*.41*abs(a)*shape;
    return [p,c.clone().multiplyScalar((.58+.57*t)*(1.16-.21*abs(a)+.093*a))];
  },false,true);
}
function fern(s:Skin,far:boolean,aged:boolean){
  const g=new GeoAcc();
  for(let k=0;k<(far?10:16);k++){
    const a=k*2.399,layer=k%3,L=(.65+.21*hash2(81,k))*(1-.135*layer);
    const curl=aged?.18*(hash2(k,71)-.46):0;
    const at=(t:number)=>radial(a+.133*sin(t*3+k)+curl*t,L*t*(1-.15*layer),-.042+L*((1.68+.4*layer)*t-(1.35+curl)*t*t));
    const stem=Array.from({length:7},(_,i)=>at(i/6).toArray());
    bough(g,stem,.012,.0026,0x96af3b,far?5:9,4);
    const steps=far?6:11;
    for(let j=0;j<steps;j++)for(const sign of [-1,1]){
      const t=.16+(j+(sign>0?.32:0))*.79/steps;
      const length=L*(.081+.174*sin(t*3.11))*(1-.25*t);
      const dir=radial(a+sign*(1.19-.56*t),length,length*(.73-.72*t));
      const c=paint(0x225030).lerp(paint(0xb3cc39),clamp(.11+.58*t+.105*layer+.16*sin(k)));
      if(aged)c.multiplyScalar(.68+.29*t+.085*sin(k));
      blade(s,at(t),dir,L*(far?.065:.043)*(.66+.51*sin(t*3)),c,far);
    }
    blade(s,at(.89),at(1.12).sub(at(.89)),.026,paint(0xa5c83d),far);
  }
  s.append(g);
}


function accents(s:Skin,id:Support|'drift',far:boolean){
  const g=new GeoAcc();
  if(id==='twig'||id==='drift'){
    beginWood(g,'oak',2);
    const y=id==='twig'?.04:.019,r=id==='twig'?.039:.012;
    bough(g,[[-.39,y,.07],[-.16,y*1.25,.04],[.07,y,-.06],[.34,y,.008]],r,r*.43,0x785336,8,6);
    bough(g,[[.055,y,-.056],[.105,y*.9,-.16],[.23,y*.8,-.27]],r*.67,.004,0x785336,5,6);
    endWood(g);
    if(id==='drift')for(let k=0;k<(far?8:19);k++){
      const a=k*2.4,p=radial(a,.42*hash2(k,33),.013+.011*hash2(5,k));
      const c=paint([0xada12c,0xf39022,0xad4921,0x6c7223,0xd16124][k%5]);
      for(let l=-1;l<=1;l++){
        blade(s,p,radial(a*.63+l*.63,l===0?.122:.083,.018),.028,c,true);
      }
    }
  }else if(id==='sapling'){
    beginWood(g,'oak',8);
    bough(g,[[0,-.03,0],[.04,.28,0],[-.016,.55,.04],[.014,.89,.01]],.025,.005,0x745437,9,6);
    for(let k=0;k<8;k++){
      const t=k/8,a=k*2.4,h=.23+t*.57,p=radial(a,.26-.14*t,h+.16);
      bough(g,[[.035*cos(t*5),h,.02],p.toArray()],.011,.003,0x755331,4,4);
      for(let j=-2;j<3;j++)blade(s,p,radial(a+j*.72,.172,.069),.054,paint(0x83ad33,.69+.39*t),far,true);
    }
    endWood(g);
  }else for(let k=0;k<11;k++){
    const a=k*2.4;
    blade(s,new V(0,-.02,0),radial(a,.21+.14*hash2(k,32),.13+.25*hash2(k,5)),.084,paint(0x679728,.53+.5*hash2(k,1)),far,true);
    if(id==='anemone'&&k<6){
      const p=radial(a,.19*hash2(k,61),.26+.23*hash2(55,k));
      bough(g,[[0,0,0],[p.x*.37,p.y*.58,p.z*.62],p.toArray()],.006,.004,0x638329,5,4);
      for(let j=0;j<9;j++)blade(s,p,radial(TAU*j/9,.079,.022+.025*sin(j)),.024,paint(0xfff8db,1.4),true,true);
      s.strip(9,4,(u,t)=>[p.clone().add(radial(TAU*u,.024*sin(t*Math.PI),.028*t)),paint(0xffba28)]);
    }
  }
  s.append(g);
}

export function heroMesh(id:Hero|Support,far=false,aged=false){
  const s=new Skin(),charts:ReturnType<typeof stone>[]=[];
  if(id==='tor')charts.push(stone(s,new V(0,.34,0),new V(1.03,1,.97),11,far?8:34,true));
  else if(id==='ledge')charts.push(stone(s,new V(0,.142,0),new V(.86,.86,.94),6,far?6:22));
  else if(id==='scree'){
    for(const [x,z,k,r] of [[0,0,.47,.46],[.33,.11,.24,.36],[-.24,.2,.18,.29],[-.37,-.13,.12,.2],[.24,-.21,.09,.12]]){
      charts.push(stone(s,new V(x,.11*k,z),new V(k,r,k*.87),Math.floor(k*100),far?3:k>.3?13:7,k===.24));
    }
  }else if(id==='heartwood'||id==='windfall')timber(s,id==='heartwood',far,aged);
  else if(id==='bracken')fern(s,far,aged);
  else if(id==='honey'){
    for(const [k,x,z,r] of [[0,.03,-.055,.113],[1,-.126,.062,.07],[2,.14,.074,.068],[3,-.056,.12,.04],[4,.24,-.036,.043]])
      cap(s,new V(x,-.014,z),r,k,far,false,aged);
  }else accents(s,id,far);
  const g=s.finish();
  for(const chart of charts)g.attributes.normal.array.set(chart.normals,chart.start);
  return g;
}
