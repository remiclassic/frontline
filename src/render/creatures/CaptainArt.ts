import { Color, Matrix4, TorusGeometry } from 'three/webgpu';
import { accents, type Style } from '../../core/Captain';
import type { FOX } from './Fox';
import { UNIT, type GeoAcc } from '../../world/Geo';
import { fine, loft, plate, ring, shade, transformSince, tri as triangle, type V3 } from './Sculpt';

const gold=0xffcc63, silver=0xc6e5f4;
const hoop=new TorusGeometry(1,.16,5,16).toNonIndexed();
const rim=new TorusGeometry(1,.077,5,24).toNonIndexed();
const pigment={...accents,chocolate:0x693725};
const half=(a:V3,b:V3):V3=>[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2];

function cheekPoint(a:GeoAcc,i:number,p:Style):V3{
  const x=a.pos[i],y=a.pos[i+1];
  const width=y<170&&Math.abs(x)>75?(p.cheeks==='fine'?.92:p.cheeks==='fluffy'?1.12:1):1;
  return [x*width,y,a.pos[i+2]];
}

// Skull coordinates are millimetres. Split the painted facets in place,
// appending extra faces after the original eye and brow animation ranges.
export function paintSkull(a:GeoAcc,start:number,end:number,p:Style,eye:readonly number[],crown:number,fur:number){
  const [ex,ey,ez]=eye;
  const mark=new Color(pigment[p.pigment]);
  const amount=p.strength==='bold'?1:p.strength==='medium'?.72:.44;
  const blaze=new Color(accents[p.secondary]??0xffefd0);
  function at(x:number,y:number,z:number){
    const u=Math.abs(x),v=y-ey;
    if(y<99)return;
    if(z<0){
      switch(p.marking){
        case 'blaze':if(u<12+Math.max(0,y-176)*.24&&y>136)return blaze;break;
        case 'patch':if((x+ex)**2+(v*1.2)**2<3050)return mark;break;
        case 'diamond':if(u+Math.abs(y-(ey+crown)/2)*.81<31)return blaze;break;
        case 'brows':if((u-ex*.8)**2+((v-34)*2.8)**2<750)return blaze;break;
        case 'freckles':if([[.41,-40],[.66,-50],[.74,-31],[.28,-56]].some(([f,h])=>
          (u-ex*f)**2+(v-h)**2<82))return mark;break;
      }
    }
    switch(p.pattern){
      case 'striped':if(y>144&&Math.cos((z+.38*u+.11*y)/11)>.38)return mark;break;
      case 'mask':if(z<24&&u>16&&Math.abs(v+.15*(u-ex))<38)return mark;break;
      case 'spotted':if(y>120&&Math.cos((x+z*.56)/9)+Math.sin((y-z*.66)/10)>1.03)return mark;break;
      case 'brindle':if(Math.sin(.105*z+.067*x+1.8*Math.sin(.05*y))+.5*Math.cos(x*.16+y*.13)>.36)return mark;break;
      case 'piebald':if(Math.sin(.021*x+.018*y)+Math.cos(z*.034-.014*x)>.5)return mark;break;
    }
  }
  const split=p.species==='badger'&&p.blaze==='split';
  const stripe=new Color(fur);
  const point=(i:number)=>cheekPoint(a,i,p);
  const tone=new Color();
  for(let i=start*3;i<end*3;i+=9){
    const normal=a.nor.slice(i,i+3);
    const base=new Color().fromArray(a.col,i);
    const A=point(i),B=point(i+3),C=point(i+6);
    if(Math.max(A[1],B[1],C[1])<98)continue;
    if(!split&&p.pattern==='plain'&&p.marking==='none'){
      a.pos.splice(i,9,...A,...B,...C);continue;
    }
    let first=true;
    function face(u:V3,v:V3,w:V3,depth:number){
      if(depth>0){
        const b=half(u,v),c=half(v,w),d=half(w,u);
        face(u,b,d,depth-1);face(b,v,c,depth-1);face(d,c,w,depth-1);face(b,c,d,depth-1);
        return;
      }
      let offset=first?i:a.pos.length;
      if(first){
        a.pos.splice(i,9,...u,...v,...w);
        first=false;
      }else{
        a.pos.push(...u,...v,...w);a.nor.push(...normal,...normal,...normal);
      }
      for(const vertex of [u,v,w]){
        const paint=at(...vertex);
        const [x,y,z]=vertex;
        tone.copy(base);
        if(split&&y>143)tone.lerp(stripe,Math.max(0,Math.min(1,1.6-Math.abs(x)/Math.max(7,19+z*.064))));
        if(paint)tone.lerp(paint,paint===blaze?1:amount);
        tone.toArray(a.col,offset);
        offset+=3;
      }
    }
    const front=Math.min(A[2],B[2],C[2])<ez+65||split&&Math.min(Math.abs(A[0]),Math.abs(B[0]),Math.abs(C[0]))<1;
    face(A,B,C,fine()?(front?2:1):front?1:0);
  }
}

// Clip each healed stripe to the original face triangles. Interpolating
// depth at each cut keeps it flush to a long snout or a flat facial disc.
// The Captain faces -Z. Positive X is their right, like the first eye.
export function onSide(side:Style['earringSide'],sx:number){
  return side==='both'||side===(sx>0?'right':'left');
}
export function scarLines(a:GeoAcc,start:number,end:number,p:Style,eye:readonly number[]){
  const {scar}=p;
  const [ex,ey,ez]=eye;
  const brow=scar==='brow';
  const low=ey-(brow?58:73),high=ey+(brow?57:-24);
  const ink=0x704337,light=0xe8bba1;
  function clip(poly:V3[],distance:(v:V3)=>number){
    const out:V3[]=[];
    for(let i=0;i<poly.length;i++){
      const v=poly[i],w=poly[(i+1)%poly.length],u=distance(v),t=distance(w);
      if(u>=0)out.push(v);
      if((u<0)!==(t<0)){
        const k=u/(u-t);
        out.push([v[0]+k*(w[0]-v[0]),v[1]+k*(w[1]-v[1]),v[2]+k*(w[2]-v[2])]);
      }
    }
    return out;
  }
  for(let i=start*3;i<end*3;i+=9){
    if(a.nor[i+2]>=-.04)continue;
    const tri=[i,i+3,i+6].map((j)=>{
      const v=cheekPoint(a,j,p);
      v[2]-=1.2;
      return v;
    });
    if(tri.every(v=>v[2]>ez+62)||tri.every(v=>v[1]<low)||tri.every(v=>v[1]>high))continue;
    const band=clip(clip(tri,v=>v[1]-low),v=>high-v[1]);
    for(const sx of [1,-1]){
      if(!onSide(p.scarSide,sx))continue;
      const area=clip(band,v=>sx*v[0]);
      if(area.length>=3)drawScar(area,sx);
    }
  }
  function drawScar(area:V3[],sx:number){
    for(const shift of scar==='twin'?[-8,8]:[0]){
      const offset=([x,y]:V3)=>sx*x-ex-shift-(brow?.35*(y-ey):.72*(y-ey+29));
      for(const sign of [-1,1]){
        const side=clip(area,v=>sign*offset(v));
        const patch=clip(clip(clip(side,v=>4.1-sign*offset(v)),
          v=>(v[1]-low)*.32-sign*offset(v)),v=>(high-v[1])*.32-sign*offset(v));
        for(let j=2;j<patch.length;j++)triangle(a,patch[0],patch[j-1],patch[j],sign>0?light:ink);
      }
    }
  }
}

// Local to the moving ear, including its resting tilt, emotes and flicks.
export function earDetail(a:GeoAcc,p:Style,f:typeof FOX,h:number){
  if(p.species==='rabbit'&&p.earTips==='folded'){
    // Rotate the cross section through the bend, down over the inner ear.
    const fold=(x:number,y:number,z:number,w:number,t:number)=>ring('y',[0,0,0],w,17,8)
      .map(([u,,v]):V3=>[x+u,h*y+v*Math.sin(t),z+v*Math.cos(t)]);
    loft(a,[fold(0,.68,1,37,0),fold(1,.78,-6,43,.6),fold(3,.82,-34,42,1.57),
      fold(6,.78,-59,38,2.5),fold(10,.68,-65,33,3.14),fold(14,.61,-60,21,3.25)],
      (c,n)=>c.y<h*.7?f.furD:n.y>.1?f.furL:f.fur,{capEnd:[19,h*.58,-56]});
    return;
  }
  const rabbit=p.species==='rabbit'&&p.earTips==='tufted';
  if(!rabbit&&(p.species!=='squirrel'||p.tassels==='classic'))return;
  const swept=!rabbit&&p.tassels==='swept', frost=!rabbit&&p.tassels==='frosted';
  for(let j=-1;j<=1;j++){
    const x=j*11,y=h*(rabbit?.81:.59),rise=(rabbit?105:swept?102:128)-Math.abs(j)*22;
    const bend=swept?52:10;
    loft(a,[ring('y',[x*.66,y,4],9,4,5),ring('y',[x*1.4+bend*.18,y+rise*.4,0],13,10,5),
      ring('y',[x*1.6+bend*.56,y+rise*.7,2],8,6,5)],
      (c,n)=>c.y>y+rise*.62?(frost?f.white:f.dark):n.z<0?f.furD:f.fur,
      {capEnd:[x*2+bend,y+rise,swept?39:5]});
  }
}

// Half a face, mirrored by the same builder as the muzzle. Append after
// the animated eye ranges so different Captains can share a species.
export function faceDetail(a:GeoAcc,p:Style,f:typeof FOX){
  if(p.species==='fox'&&p.ruff!=='classic'){
    const winter=p.ruff==='winter',flame=p.ruff==='flame';
    for(let i=0;i<(winter?5:3);i++){
      const y=172-i*(winter?19:27),x=winter?176-i*7:flame?160:178;
      const tip:V3=[x+(i===1?19:0),y+(winter?-16-i*9:flame?57-i*14:19),winter?9:flame?37:104];
      loft(a,[ring('x',[79,y,-13],48,31,6),ring('x',[126,y+(flame?15:0),4],39,winter?32:24,6)],
        (_,n)=>i===0||flame&&i===1?(n.y>0?f.furL:f.fur):n.y>-.4?f.white:f.whiteD,{capEnd:tip});
    }
  }
  if(p.species==='owl'&&p.hood==='none'){
    // Overlapping cheek feathers taper into the throat below each facial disc.
    for(let j=0;j<4;j++){
      const x=105-j*19,y=171-j*12,z=-58-j*9;
      loft(a,[ring('y',[x,y,z],25,28,6),ring('y',[x+7,y-27,z-13],21,18,6)],
        (_,n)=>n.z<-.3?(j===0?f.furL:f.whiteD):f.furD,{capEnd:[x+13,y-58,z-4]});
    }
  }
  if(p.species==='owl'&&p.plumes!=='classic'){
    const spread=p.plumes==='fanned',swept=p.plumes==='swept';
    for(let j=0;j<(spread?5:3);j++){
      const x=64+9*j,y=231-j*6,z=-53+j*7;
      const tip:V3=spread?[100+j*30,400-j*35,-61+j*11]:
        swept?[223-j*11,353-j*28,99+j*22]:[146+j*22,426-j*43,-51+j*8];
      loft(a,[ring('y',[x,y,z],21,27,6),ring('y',[x+(tip[0]-x)*.45,y+(tip[1]-y)*.59,z+(tip[2]-z)*.4],22,16,6)],
        (c,n)=>c.y>y+(tip[1]-y)*.67?f.white:n.z<-.3?j%2?f.furL:f.fur:f.furD,{capEnd:tip});
    }
  }
  if(p.species==='otter'&&p.whiskers!=='classic'){
    const fan=p.whiskers==='fan',curl=p.whiskers==='curled';
    for(let j=-1;j<=1;j++){
      const y=124+8*j;
      const path:V3[]=[[45,y,-161],[89,y+j*7,-173],[128,y+(fan?24*j:9*j-6),curl?-173:-149]];
      if(curl){
        const X=159-j*9,Y=y+9*j;
        path.push([X,Y-7,-166],[X+16,Y-3,-162],[X+22,Y+6,-159],
          [X+19,Y+15,-157],[X+11,Y+19,-155],[X+4,Y+15,-154]);
      }else path.push([202,y+(fan?53*j:17*j-39),fan?-126:-34]);
      const ribs=path.slice(0,-1).map(([x,y,z],i)=>{
        const prev=path[Math.max(0,i-1)],next=path[i+1],r=3.1*(1-i/path.length);
        const angle=Math.atan2(next[1]-prev[1],next[0]-prev[0]);
        return ring('x',[0,0,0],r,r,4).map(([,h,d]):V3=>[x-h*Math.sin(angle),y+h*Math.cos(angle),z+d]);
      });
      loft(a,ribs,f.white,{capEnd:path[path.length-1]});
    }
  }
}

export function jewelry(a:GeoAcc,p:Style,x:number,y:number,z:number){
  if(p.earring==='none')return;
  if(p.earring==='steel'||p.earring==='bronze'){
    const metal=p.earring==='steel'?0xaabcca:0xc78243;
    // Wrap the band around the rim and roll both edges outward.
    const band=(dy:number,r:number)=>ring('y',[x-5,y+dy,z+6],r,r*.84,10);
    loft(a,[band(-13,16),band(-11,18),band(-7,15),band(7,15),band(11,18),band(13,16)],
      (c,n)=>Math.abs(c.y-y)>7?metal:shade(metal,n.z<-.8?.65:.41),{capStart:true,capEnd:true});
    a.prim(UNIT.ico,x-5,y,z-8,10,10,7,metal);
    return;
  }
  if(p.earring==='rivets'||p.earring==='onyx'){
    const black=p.earring==='onyx';
    for(const i of black?[0]:[-1,0,1]){
      const X=x-i*3,Y=y+i*14;
      a.prim(UNIT.ico1,X,Y,z,black?25:14,black?25:14,12,black?0xa78455:0x333c4b);
      a.prim(UNIT.ico,X,Y,z-7,black?21:12,black?21:12,10,black?0x151622:silver);
    }
    return;
  }
  const metal=p.earring==='silver'?silver:gold;
  a.prim(UNIT.ico,x,y,z,13,13,12,metal);
  if(p.earring==='studs'){
    a.prim(UNIT.ico,x-4,y+14,z,11,11,11,silver);
    return;
  }
  a.prim(hoop,x+4,y-15,z,16,18,16,metal,0,.22);
  if(p.earring==='feather'){
    a.prim(UNIT.ico,x+7,y-35,z,12,12,12,0x56d5c9);
    a.prim(UNIT.ico,x+12,y-55,z,16,44,10,0x29959b,0,0,.25);
    a.prim(UNIT.ico,x+18,y-71,z,9,22,6,0xffe9ae,0,0,.25);
  }
}

// A bevelled pin mounted against the temple. Local front is negative Z.
function insignia(a:GeoAcc,id:Style['ornament'],x:number,y:number,z:number,angle:number){
  const start=a.vertexCount;
  const iron=0x252939,brass=0xce8e40,bone=0xffedc0;
  const face=(points:number[][],depth:number,colour:number,edge=iron)=>
    plate(a,points.map(([u,v]):V3=>[u,v,-depth]),[0,0,-1],3,colour,iron,edge);
  const shield=(r:number,d:number,colour:number)=>face(
    [[0,30],[29,19],[26,-9],[17,-22],[0,-33],[-17,-22],[-26,-9],[-29,19]]
      .map(([u,v])=>[u*r,v*r]),d,colour);
  a.prim(UNIT.ico,0,0,17,32,32,54,iron);
  shield(1,0,id==='chevrons'?silver:brass);
  shield(.87,3,id==='claw'?0x561725:iron);
  if(id==='claw'){
    for(const i of [-1,0,1]){
      const u=i*11,h=i===0?22:15;
      face([[u+10,h],[u+5,-3],[u-10,-h],[u-3,4]],7,silver);
    }
  }else if(id==='skull'){
    face([[-18,12],[-10,19],[10,19],[18,12],[16,-4],[9,-9],[9,-18],[-9,-18],[-9,-9],[-16,-4]],7,bone);
    for(const s of [-1,1]){
      a.box(s*9,3,-10,11,9,4,iron,0,0,s*.28);
      a.box(s*3,-15,-10,2,7,4,iron);
    }
    face([[0,-3],[4,-9],[-4,-9]],10,iron);
  }else if(id==='fangs'){
    for(const s of [-1,1]){
      loft(a,[ring('y',[s*13,10,-11],8,7,6),ring('y',[s*14,-5,-12],6,6,6),
        ring('y',[s*10,-18,-11],4,4,6)],bone,{capEnd:[s*2,-28,-9]});
      a.box(s*13,12,-11,17,8,15,brass);
    }
  }else{
    for(const h of [18,5,-8])for(const s of [-1,1])
      a.box(s*9,h-5,-8,22,7,5,gold,0,0,-s*.48);
  }
  transformSince(a,start,new Matrix4().makeRotationY(angle).setPosition(x,y,z));
}

export function adorn(a:GeoAcc,p:Style,eye:readonly number[],crown:number,fur:number){
  const [x,y,z,w,h]=eye;
  const owl=p.species==='owl',goggles=p.species==='otter'||p.species==='beaver';
  const hood=p.hood==='hood';
  if(p.earring!=='none'&&(owl||hood&&(goggles||p.species==='badger'))){
    for(const sx of [1,-1]){
      if(!onSide(p.earringSide,sx))continue;
      const start=a.vertexCount;
      if(owl)jewelry(a,p,hood?144:116,hood?192:168,hood?-117:-89);
      else jewelry(a,p,164,218,-72);
      if(sx<0)transformSince(a,start,new Matrix4().makeScale(-1,1,1));
    }
  }
  if(p.eyewear!=='none'){
    const radius=Math.max(w,h)+9,front=z-(owl?26:33);
    for(const side of [-1,1]){
      if(side<0&&p.eyewear!=='round')continue;
      const X=x*side;
      if(p.eyewear==='patch'){
        a.prim(UNIT.ico1,X,y,front,radius*2.25,radius*1.97,24,0x382434,0,-side*.35);
        a.box(X-27,y+radius,front+5,103,7,6,0x4c2a1e,0,.08,-.42);
      }else{
        a.prim(rim,X,y,front,radius,radius,radius,gold,0,-side*.29);
        if(p.eyewear==='monocle')for(let j=0;j<9;j++)
          a.prim(UNIT.ico,X+radius*.8+5*Math.sin(j*.45),y-radius*.66-j*7,front+6,6,8,6,gold);
      }
      const back=owl?22:53;
      a.box(side*(x+radius),y+2,front+back,5,6,back*2,gold);
    }
    if(p.eyewear==='round')a.box(0,y+5,front-11,2*(x-radius+5),5,6,gold);
  }
  const top=hood?(owl?277:330):crown;
  if(p.tuft!=='none'){
    const crest=p.tuft==='crest',swept=p.tuft==='swept';
    for(let i=-2;i<=2;i++){
      const x=i*14,base=top-(owl?0:25),z=owl&&hood?-124:goggles?2:-38;
      const rise=(crest?105:swept?79:66)-Math.abs(i)*11;
      loft(a,[ring('y',[x,base,z],22,27,6),ring('y',[x+(swept?16:0),base+rise*.62,z-10],15,16,6)],
        i%2?shade(fur,1.13):fur,{capEnd:[x*1.38+(swept?47:0),base+rise,z+(crest?30:-24)]});
    }
  }
  if(p.ornament!=='none'){
    const x=owl&&hood?-103:-69,y=owl&&hood?268:top-34,z=owl&&hood?-136:hood?-102:owl?-119:goggles?-88:-65;
    if(p.ornament!=='rose'&&p.ornament!=='leaf'&&p.ornament!=='star'){
      if(hood)insignia(a,p.ornament,owl?-102:-85,owl?285:302,owl?-135:-109,.22);
      else if(goggles)insignia(a,p.ornament,p.species==='beaver'?-129:-114,crown-40,-62,.92);
      else if(owl)insignia(a,p.ornament,-60,crown-23,-139,.25);
      else insignia(a,p.ornament,-64,crown-31,-74,.48);
      return;
    }
    const petals=p.ornament==='star'?5:p.ornament==='leaf'?3:7;
    for(let i=0;i<petals;i++){
      const t=i*2*Math.PI/petals;
      a.prim(UNIT.ico,x+16*Math.sin(t),y+16*Math.cos(t),z,18,33,18,
        p.ornament==='star'?gold:p.ornament==='leaf'?0x4bac6a:0xe94b64,0,0,-t);
    }
    a.prim(UNIT.ico1,x,y,z-7,24,24,22,0xffdc8a);
    a.prim(UNIT.ico,x,y,z+29,18,16,64,gold);
  }
}

export function keepsake(a:GeoAcc,p:Style,depth:number){
  if(p.keepsake==='none')return;
  const d=-Math.max(.199,depth+.05);
  for(const s of [-1,1])for(let i=0;i<11;i++){
    const t=i/10;
    a.prim(UNIT.ico,s*.125*t,.362+.126*t,d+.068*t*t,.021,.023,.019,gold);
  }
  const y=.334;
  a.prim(UNIT.ico1,0,y,d,.092,.098,.03,gold);
  a.prim(UNIT.ico1,0,y,d-.011,.078,.082,.022,0x283841);
  if(p.keepsake==='clover'){
    for(const s of [-1,1])for(const t of [-1,1])a.prim(UNIT.ico,s*.014,y+t*.014,d-.025,.031,.032,.018,0x60df8c);
  }else if(p.keepsake==='pip'){
    a.prim(UNIT.ico,0,y,d-.024,.036,.062,.019,0xd88d49,0,0,.4);
  }else{
    a.prim(UNIT.ico1,0,y,d-.024,.054,.054,.018,p.keepsake==='sun'?gold:silver);
    if(p.keepsake==='moon')a.prim(UNIT.ico1,.012,y+.008,d-.03,.039,.042,.013,0x283841);
  }
}
