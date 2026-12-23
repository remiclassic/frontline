import {mapGarment,type Chart} from './FoxAtlas';
import {foxGlove} from './FoxGlove';
import {cutBoot} from '../render/ToeJoint';
import {uniform84} from './FoxUniform';
import {barrel,fittings} from './FoxFittings';
import {carve,ruff} from './FoxAtelier';
import * as T from 'three/webgpu';
import {sculpt,FUR,LEATHER,CLOTH,METAL,EYE,HORN} from './FoxSculpt';

const {abs,sin,cos,min,max}=Math;
const fall=(x:number,r:number)=>1-T.MathUtils.smoothstep(abs(x),0,r);
const basis=new T.Quaternion().setFromEuler(new T.Euler(.32,-.74,.13,'YXZ'));
const inverse=basis.clone().invert();
const socket=new T.Vector3(.079,.191,-.088);
const v=new T.Vector3();

function shape(p:T.Vector3,part:string,level:number,weight:number){
  const {x,y,z}=p,w=abs(x),side=x<0?-1:1;
  const strength=[0,.58,.86,1,1][level],k=strength*weight;
  if(part==='head'||part==='eye'||part==='lid'){
    const lid=part==='lid';
    // One orbital frame for all three objects. The lid pivots around eyeY.
    v.set(w,y+(lid?.191:0),z).sub(socket).applyQuaternion(inverse);
    const eye=fall(v.x,.064)*fall(v.y,.047)*fall(v.z,.063);
    if(eye||part!=='head'){
      const mask=part==='head'?min(1,eye*3):1;
      const arch=fall(v.x,.043);
      // Ease the sharp corners of the amber iris and pupil in their common plane.
      if(!lid&&v.z<-.00055&&v.z>-.0036&&Math.abs(v.y)<.015){
        const u=v.x+.00352;
        const round=fall(Math.abs(u)-.008,.008)*fall(Math.abs(v.y)-.009,.007);
        v.x+=strength*round*u*.14;
        v.y+=strength*round*v.y*.08;
      }
      const brow=v.y>.015;
      v.y*=1+strength*mask*(brow?.095:.22);
      v.x*=1+strength*mask*.065;
      // Rounded cornea, recessed outer socket, raised upper orbit.
      v.z+=strength*mask*(.001-.003*arch*fall(v.y,.029));
      if(part==='eye'&&brow){v.z-=.0018*strength;v.y+=.0013*arch*strength;}
      v.applyQuaternion(basis).add(socket);
      p.set(side*v.x,v.y-(lid?.191:0),v.z);
    }
    if(part!=='head')return;
    const cheek=fall(y-.134,.079)*fall(z+.009,.145);
    const muzzle=fall(z+.166,.085)*fall(y-.124,.062);
    p.x+=side*strength*(.015*cheek*min(1,w/.122)+.007*muzzle*min(1,w/.049));
    p.y+=strength*(.011*fall(y-.25,.065)*fall(z,.135)-.007*muzzle*fall(y-.095,.035)
      +.009*cheek*max(0,(w-.12)/.052)+.004*fall(y-.107,.02)*fall(z+.127,.045));
    p.z-=strength*(.006*fall(z+.222,.029)*fall(x,.028)+.004*cheek*fall(w-.104,.046));
    return;
  }
  if(part==='ear'){
    p.z+=strength*(.016*(y/.16)**2-.006*fall(y-.078,.071)*min(1,w/.045));
    p.x*=1+.075*strength*fall(y-.072,.072);
    p.y-=strength*.005*fall(y-.162,.018);
  }else if(part==='boot'){
    const toe=fall(z+.15,.1);
    p.x*=1+.044*k*fall(y-.032,.054);
    p.z-=k*toe*.011*fall(x,.063);
    p.y+=k*(.009*toe*fall(y-.066,.045)*fall(x,.08)+.005*fall(y-.023,.022));
    p.z+=k*.003*sin(125*y+9*x)*fall(y-.108,.04);
  }else if(part==='body'||part==='cape'){
    const shoulder=fall(y-.42,.15),waist=fall(y-.19,.105);
    p.x*=1+.045*k*shoulder;
    p.z+=Math.sign(z)*k*(.012*shoulder*fall(x,.21)+.0045*waist*sin(64*y+14*x)
      +.007*shoulder*sin(y*68+abs(x)*12));
    p.y+=k*.007*shoulder*sin(15*x+3*z);
  }else if(part==='shoulder'||part==='glove'||part==='leg'||part==='knee'){
    const elbow=part==='shoulder'?fall(y+.23,.075):fall(y+.035,.054);
    const cuff=fall(y+.192,.07);
    const bulge=part==='shoulder'?.08*fall(y+.04,.12):part==='leg'?.046*fall(y+.18,.14):
      part==='knee'?.075*fall(y+.01,.09):.045*cuff;
    const scale=1+k*(bulge+.032*elbow*sin(y*97+z*22)+.027*cuff*cos(y*132));
    p.x*=scale;p.z*=scale;
    if(part==='knee')p.z-=k*.008*fall(x,.073)*fall(y+.025,.086);
  }
}

type Corner={point:T.Vector3;normal:T.Vector3;rgb:T.Vector3;finish:number[];mask:number[];jaw:T.Vector3};
function average(a:number[],b:number[]){return a.map((x,i)=>(x+b[i])*.5);}
function pigment(c:Corner,part:string){
  const {x,y,z}=c.point, {rgb}=c;
  const [kind,ao,wear]=c.mask;
  if(kind===FUR){
    const chin=fall(y-.082,.05),brow=fall(y-.2,.033)*fall(abs(x)-.08,.06);
    if(part==='head'){
      if(rgb.y<rgb.x*.64)rgb.multiply(new T.Vector3(1.09,.91,.71));
      else rgb.multiply(new T.Vector3(1.03,1,.885));
      rgb.multiplyScalar(1-.12*chin-.11*brow+.11*fall(y-.247,.06));
    }
    if(part==='ear')rgb.multiplyScalar(.81+.4*fall(y-.082,.062));
  }else if(kind===METAL){
    rgb.multiply(new T.Vector3(1.04,.85,.64)).multiplyScalar(.78+.28*wear+.1*c.normal.y);
  }else if(kind===LEATHER){
    rgb.multiply(new T.Vector3(.96,.98,.89)).multiplyScalar(.91+.09*wear+.06*sin(21*x+14*z+6*y));
  }else if(kind===CLOTH){
    rgb.multiply(new T.Vector3(1.08,.88,.87)).multiplyScalar(.94+.08*cos(y*34-abs(x)*11));
  }else if(kind===EYE){
    if(rgb.x>.12&&rgb.y<.65)rgb.multiply(new T.Vector3(1.26,1.19,.97));
    if(rgb.x<.04)rgb.multiplyScalar(.64);
  }else if(kind===HORN)rgb.multiplyScalar(.86);
  rgb.multiplyScalar(1-.115*ao);
}

// Curvature is interpolated from both sides of an edge. Neighbours make
// identical split decisions, including across duplicate colour vertices.
export function heroGeometry(src:T.BufferGeometry,part:string,level:number,smooth:boolean,paint:boolean,premium=false,studio=false,craft=false,hinge=0,toe=false,cut=0,atlas=false,sculptWrap=false,refined=false,balance=false){
  const paw=src.userData.paw;
  if(balance&&part==='glove'&&level>0&&paw&&src.hasAttribute('skinIndex'))
    return foxGlove(paw.side,paw.colour,level);
  const g=sculpt(src,part,false,smooth);
  const pos=g.attributes.position,normal=g.attributes.normal,color=g.attributes.color;
  const tag=g.attributes.pilotPaint,finish=g.attributes.finish,delta=g.morphAttributes.position?.[0];
  if(premium&&level>0&&part==='glove'&&g.attributes.skinIndex){
    // Each joint ring has its own radius. Thicken it around its bind centre
    // while keeping the authored longitudinal curl and all four weights.
    const bones=g.attributes.skinIndex;
    const rings=new Map<string,T.Box3>();
    const point=new T.Vector3(),center=new T.Vector3();
    const ringId=(i:number)=>Math.ceil((bones.getX(i)||bones.getY(i))/3)+'/'+Math.round(pos.getZ(i)*1e5);
    for(let i=0;i<pos.count;i++){
      const id=ringId(i);
      if(!rings.has(id))rings.set(id,new T.Box3());
      rings.get(id)!.expandByPoint(point.fromBufferAttribute(pos,i));
    }
    for(let i=0;i<pos.count;i++){
      rings.get(ringId(i))!.getCenter(center);
      const palm=!bones.getX(i)&&!bones.getY(i);
      point.fromBufferAttribute(pos,i).sub(center);
      point.x*=palm?1.18:1.13;point.y*=palm?1.06:1.035;
      if(craft&&!palm){const knuckle=fall(point.z+center.z+.027,.013);point.y*=1+.12*knuckle;point.x*=1+.09*knuckle;}
      if(cut){
        const curl=fall(center.z+.053,.042);
        point.y*=1+.14*curl;point.x*=1+.055*curl;
        point.y-=.002*curl;
      }
      if(refined){
        const bend=fall(center.z+.043,.024);
        if(palm){point.x*=1.04;point.y*=1-.08*fall(center.z-.03,.025);}
        else {point.y*=1+.09*bend;point.y-=.003*fall(center.z+.065,.027);point.x*=1-.07*fall(center.z+.074,.014);}
      }
      point.add(center);pos.setXYZ(i,point.x,point.y,point.z);
      const shine=.94+.21*fall(point.z+.026,.016)+.14*fall(point.z-.033,.006);
      color.setXYZ(i,color.getX(i)*shine*1.12,color.getY(i)*shine,color.getZ(i)*shine*.94);
    }
    g.computeBoundingSphere();return g;
  }
  if(level===0&&delta&&src.morphTargetsRelative){
    g.setAttribute('jawDelta',delta);g.morphAttributes={};return g;
  }
  if(level===0||src.index||src.groups.length||src.attributes.skinIndex||src.attributes.uv||
    (pos as T.BufferAttribute).usage===T.DynamicDrawUsage||part==='weapon'||Object.keys(src.morphAttributes).some(k=>k!=='position')
    ||(delta&&(!src.morphTargetsRelative||src.morphAttributes.position?.length!==1)))return g;
  const count=min(pos.count,color.count,normal.count,src.drawRange.count);
  if(count%3||src.drawRange.start)return g;
  const head=['head','eye','lid','ear'].includes(part);
  const quality=premium?(head||part==='glove'||part==='boot'||part==='shoulder'||part==='knee'?Math.min(4,level+1):Math.max(1,level-1)):level;
  const garment=studio&&part==='body'&&src.userData.seams;
  const span=garment?(cut===2?[0,.075,.052,.036,.026]:[0,.075,.047,.029,.016])[level]:(head?[1,.047,.029,.019,.012]:[1,.102,.066,.044,.03])[quality]*
    (part==='lid'||part==='eye'?.31:part==='glove'||part==='boot'?.74:1);
  const corners:Corner[]=[];
  const sums=new Map<string,T.Vector3>();
  const key=(p:T.Vector3)=>[p.x,p.y,p.z].map(x=>Math.round(x*1e6)).join('/');
  for(let i=0;i<count;i++){
    const point=new T.Vector3().fromBufferAttribute(pos,i);
    const n=new T.Vector3().fromBufferAttribute(normal,i);
    const id=key(point);
    if(!sums.has(id))sums.set(id,new T.Vector3());
    sums.get(id)!.add(n);
    corners.push({point,normal:n,rgb:new T.Vector3().fromBufferAttribute(color,i),
      finish:finish?[finish.getX(i),finish.getY(i)]:[.87,1],
      mask:[tag.getX(i),tag.getY(i),tag.getZ(i),tag.getW(i)],
      jaw:delta?new T.Vector3().fromBufferAttribute(delta,i):new T.Vector3()});
  }
  for(const n of sums.values())n.normalize();
  // The skull carries three mirrored five-triangle cheek fans. A separate
  // head attachment carries two additional mirrored fans behind them.
  // Preserve other face cuts intact if the expected source topology changes.
  const tones:T.Vector3[]=[];
  const fans=new Set<number>();
  if(premium&&part==='head'){
    for(let i=0;i<count;i+=3){
      for(let j=0;j<3;j++){
        const v=corners[i+j],p=v.point;
        if(abs(p.x)<.148||p.z<.045||p.y>=.18)continue;
        const tip=[Math.round(abs(p.x)*1000),Math.round(p.y*1000),Math.round(p.z*1000)].join('/');
        if(!['165/166/66','174/139/56','154/105/66','167/122/97','174/152/107'].includes(tip))continue;
        tones[p.y>.15?0:p.y>.12?1:2]=v.rgb;
        fans.add(i);break;
      }
    }
    const attachment=count===120&&fans.size===20;
    if(!attachment&&(fans.size!==30||!tones[0]||!tones[1]||!tones[2]))fans.clear();
  }
  const replace=new Set<number>();
  if(garment)for(let i=garment.belt;i<garment.back;i+=3){
    if(corners.slice(i,i+3).every(c=>barrel(c.point)))replace.add(i);
  }
  if(replace.size<100)replace.clear();
  const joints=new Map<string,T.Vector3>();
  function half(a:Corner,b:Corner){
    const u=a.point,v=b.point,mid=u.clone().lerp(v,.5),id=key(mid);
    let point=joints.get(id);
    if(!point){
      const n=sums.get(key(u))!,m=sums.get(key(v))!;
      const d=v.clone().sub(u),len=d.length();
      const roll=min(head?.006:.008,len*.083)*max(0,1-n.dot(m));
      const bend=d.dot(m.clone().sub(n));
      if(premium&&part==='boot'&&u.z<-.095&&v.z<-.095&&abs(u.y-v.y)<.003){
        const axis=new T.Vector3(mid.x,0,mid.z+.105).normalize();
        point=mid.addScaledVector(axis,min(.009,(u.x-v.x)**2*.94));
      }else if(premium&&head&&part!=='eye'&&part!=='lid'){
        const bulge=T.MathUtils.clamp(bend*.12,-len*.095,len*.095);
        point=mid.addScaledVector(n.clone().add(m).normalize(),bulge);
      }else point=mid.addScaledVector(n.clone().add(m).normalize(),Math.sign(bend)*min(roll,abs(bend)*.102));
      joints.set(id,point);
    }
    const mask=average(a.mask,b.mask);
    mask[0]=a.mask[0];mask[2]*=.46;
    return {point,normal:a.normal.clone().add(b.normal).normalize(),rgb:a.rgb.clone().lerp(b.rgb,.5),
      finish:average(a.finish,b.finish),mask,jaw:a.jaw.clone().lerp(b.jaw,.5)};
  }
  const positions:number[]=[],normals:number[]=[],colors:number[]=[],masks:number[]=[],coats:number[]=[],jaw:number[]=[];
  function emit(c:Corner){
    const p=c.point.clone(),n=c.normal.clone();
    const metal=c.mask[0]===METAL;
    shape(p,part,level,1);
    if(metal&&level>1){
      const axis=sums.get(key(c.point));
      if(axis&&axis.dot(n)>.1)n.lerp(axis,.32).normalize();
    }
    const rgb=c.rgb.clone();
    if(paint)pigment({...c,point:p,rgb},part);
    if(premium){
      carve(p,n,rgb,part);
      if(studio){
        const axis=sums.get(key(c.point));
        if(axis&&n.dot(axis)>.14)n.lerp(axis,metal?.37:.69).normalize();
        if(garment){
          const pouch=fall(abs(p.x)-.124,.073)*fall(p.y-.004,.083);
          p.z-=.011*pouch*fall(p.z+.147,.06);
          p.z+=Math.sign(p.z)*.007*fall(p.y-.473,.125)*sin(73*p.y+13*abs(p.x));
          if(p.y<.09&&p.z<-.1)rgb.multiplyScalar(.91+.17*fall(p.y-.043,.012));
        }
      }
      if(metal)rgb.multiplyScalar(.9+.2*max(0,n.y)+.085*c.mask[2]);
    }
    if(cut&&!metal){
      if(part==='glove'||part==='shoulder'||part==='leg'){
        const elbow=part==='leg'?-.34:part==='glove'?-.063:-.22;
        const bulge=fall(p.y-elbow,.113);
        const envelope=1+bulge*( .042+(balance?.017:.047)*sin(113*p.y+21*p.x+29*p.z));
        p.x*=envelope;p.z*=envelope;
        rgb.multiplyScalar(1-(balance?.065:.13)*bulge*(1+sin(113*p.y+21*p.x+29*p.z)));
      }
      if(garment){
        const panel=fall(p.y-.24,.16)*fall(abs(p.x)-.128,.055);
        p.z+=Math.sign(p.z)*.012*panel;
        rgb.multiplyScalar(1-.27*fall(p.y-.38,.07)-.16*fall(p.y-.094,.036)+.09*panel);
      }
    }
    if(craft&&!metal){
      if(part==='leg'||part==='shoulder'){
        const t=part==='leg'?p.y+.34:p.y+.224;
        const r=1+(balance?.033:.088)*fall(t,.086)*sin(132*t+24*p.z+12*p.x);
        p.x*=r;p.z*=r;rgb.multiplyScalar(.88+1.9*(r-1));
      }
      if(garment&&p.y>.09&&p.y<.4){
        const fold=sin(94*p.y+abs(p.x)*23+sin(35*p.x));
        p.z+=Math.sign(p.z)*.005*fold*fall(p.y-.23,.14);
        rgb.multiplyScalar(.86+.13*fold);
      }
    }
    positions.push(p.x,p.y,p.z);normals.push(n.x,n.y,n.z);colors.push(rgb.x,rgb.y,rgb.z);
    masks.push(...c.mask);coats.push(...c.finish);if(delta)jaw.push(c.jaw.x,c.jaw.y,c.jaw.z);
  }
  function triangle(a:Corner,b:Corner,c:Corner){
    emit(a);emit(b);emit(c);
  }
  const long=(a:Corner,b:Corner)=>a.point.distanceToSquared(b.point)>span*span;
  for(let i=0;i<count;i+=3){
    const points=corners.slice(i,i+3);
    if(craft&&part==="boot")continue;
    if(craft&&balance&&part==='glove'&&src.userData.wristStart&&i>=src.userData.wristStart)continue;
    if(craft&&garment&&i>=garment.collarStart&&i<garment.collarEnd)continue;
    if(fans.has(i)||replace.has(i))continue;
    const edges=points.map((a,j)=>long(a,points[(j+1)%3])),splits=edges.filter(Boolean).length;
    if(!splits){triangle(points[0],points[1],points[2]);continue;}
    const k=splits===2?(edges.indexOf(false)+1)%3:edges.indexOf(true);
    const a=points[k],b=points[(k+1)%3],c=points[(k+2)%3],ab=half(a,b);
    if(splits===1){triangle(a,ab,c);triangle(ab,b,c);continue;}
    const bc=half(b,c);triangle(ab,b,bc);
    if(splits===2){triangle(a,ab,c);triangle(ab,bc,c);continue;}
    const ca=half(c,a);triangle(a,ab,ca);triangle(ab,bc,ca);triangle(ca,bc,c);
  }
  const charts=atlas?new Map<number,Chart>():undefined;
  const first=positions.length/3;
  // Reconcile split corners after tailoring. Leave hardware and sharp seams intact.
  if(balance&&(garment||['leg','shoulder','glove'].includes(part))){
    const groups=new Map<string,number[]>(),v=new T.Vector3(),sum=new T.Vector3();
    for(let i=0;i<first;i++){
      const k=masks[4*i];
      if(k!==LEATHER&&k!==CLOTH)continue;
      const id=k+':'+key(v.fromArray(positions,i*3));
      const group=groups.get(id);
      if(group)group.push(i*3);else groups.set(id,[i*3]);
    }
    for(const group of groups.values()){
      if(group.length<2)continue;
      sum.setScalar(0);
      for(const i of group)sum.add(v.fromArray(normals,i));
      sum.normalize();
      if(group.some(i=>v.fromArray(normals,i).dot(sum)<.86))continue;
      for(const i of group)sum.toArray(normals,i);
    }
  }
  const indices:number[]=[],shared=new Map<T.Vector3,number>();
  if(craft&&(garment?.collarEnd||["boot","glove","knee","shoulder","leg"].includes(part)))uniform84(level,(p,n,c,k,chart)=>{
    const old=shared.get(p);
    if(old!==undefined){indices.push(old);return;}
    const index=positions.length/3;
    positions.push(p.x,p.y,p.z);normals.push(n.x,n.y,n.z);colors.push(c.r,c.g,c.b);
    indices.push(index);shared.set(p,index);charts?.set(index,chart);
    masks.push(k,.12,.13,0);coats.push(k===METAL?-.39:.68,1);
  },part,cut,sculptWrap,refined,balance,Boolean(src.userData.wristStart));
  if(replace.size)fittings(level,(p,n,c,k,chart)=>{
    if(chart)charts?.set(positions.length/3,chart);
    positions.push(p.x,p.y,p.z);normals.push(n.x,n.y,n.z);colors.push(c.r,c.g,c.b);
    masks.push(k,.09,.17,0);coats.push(k===METAL?-.39:.68,1);
  },atlas);
  if(fans.size===30)ruff(level,tones,(p,n,c)=>{
    positions.push(p.x,p.y,p.z);normals.push(n.x,n.y,n.z);colors.push(c.x,c.y,c.z);
    masks.push(FUR,.12,.04,.7);coats.push(.88,1);if(delta)jaw.push(0,0,0);
  });
  const out=new T.BufferGeometry();
  for(const [name,data,size] of [['position',positions,3],['normal',normals,3],['color',colors,3],
    ['pilotPaint',masks,4],['finish',coats,2]] as const)out.setAttribute(name,new T.Float32BufferAttribute(data,size));
  if(indices.length){
    const all=Array.from({length:first},(_,i)=>i).concat(indices);
    for(let i=first+shared.size;i<positions.length/3;i++)all.push(i);
    out.setIndex(all);
  }
  if(delta)out.setAttribute('jawDelta',new T.Float32BufferAttribute(jaw,3));
  if(atlas)mapGarment(out,part,charts,balance);
  if(craft&&part==='boot'&&hinge){
    const halves=cutBoot(out.toNonIndexed(),hinge);
    const half=toe?halves.toe:halves.heel;
    half.computeBoundingSphere();
    return half;
  }
  out.computeBoundingSphere();
  return out;
}

// Preserve the existing speaking weight. Only the per-instance position
// stream is dynamic. No extra GPU morph texture on the outdoor face pass.
export class Speech {
  readonly geo=new T.BufferGeometry();
  private last=NaN;
  constructor(readonly rest:T.BufferGeometry){
    for(const [name,a] of Object.entries(rest.attributes))if(name!=='jawDelta')this.geo.setAttribute(name,a);
    this.geo.setAttribute('position',(rest.attributes.position as T.BufferAttribute).clone().setUsage(T.DynamicDrawUsage));
    this.geo.setIndex(rest.index);
    this.geo.setDrawRange(rest.drawRange.start,rest.drawRange.count);
    this.geo.boundingSphere=rest.boundingSphere?.clone()??null;
    if(this.geo.boundingSphere)this.geo.boundingSphere.radius+=.035;
  }
  private lift=NaN;
  update(amount:number,lift=0){
    if(this.last!==amount||this.lift!==lift){
      const p=this.geo.attributes.position,base=this.rest.attributes.position.array,d=this.rest.attributes.jawDelta.array;
      if(this.last!==amount)for(let i=0;i<base.length;i++)p.array[i]=base[i]+d[i]*amount;
      for(const {i,up,down} of this.rest.userData.brows??[]){
        const v=lift>0?up:down;
        p.array[i]=base[i]+v.x*abs(lift);
        p.array[i+1]=base[i+1]+v.y*abs(lift);
        p.array[i+2]=base[i+2]+v.z*abs(lift);
      }
      this.lift=lift;
      p.needsUpdate=true;this.last=amount;
    }
    return this.geo;
  }
}
