import { indexFaces } from '../../world/indexFaces';
export { indexFaces };
import {chestnutWashV1,falloff,ironwildBrushV1,occlusion,type BrushSettings} from '../IronwildBrushV1';
import {carving} from './FoxCarving';
import {turned,hewn} from '../Heroic';
import * as THREE from 'three/webgpu';
import { attribute, smoothstep, uniform, vec3, vertexColor, texture, positionLocal, vec2, mix } from 'three/tsl';
import { GeoAcc, UNIT } from '../../world/Geo';
import { tri, quad, type V3, transformSince } from '../../render/creatures/Sculpt';
import { MAT_WOOD, type Collider, type ColliderWorld } from '../../world/Colliders';
import { INN } from './InnPlan';

export const cedar=0x785d40, oak=0xa67c50, beam=0x493828, walnut=0x362920, brass=0xc48b41, gold=0xf6bd58;
export const ivory=0xffe2ab, linen=0xe4cda5, red=0xb1242a, wine=0x8d1823, green=0x345a3d, iron=0x353c43;
export const slate=0x25483f, stone=0x928c81, glass=new THREE.Color(2.48,1.14,.21);
export const both=[-1,1], pi=Math.PI;
type Sign={x:number;y:number;z:number;w:number;h:number;lines:string[];yaw:number};
// A four metre pool can reach only the light's own cell and the surrounding
// 26 cells. The grid stays local to this landmark, including the two signs.
const cell=(x:number,y:number,z:number)=>Math.floor(x/4)+32*Math.floor(z/4)+1024*Math.floor(y/4);
const none:V3[]=[];
const posts=[-12,-7.85,-3.89,0,3.53,6.98,10];
function nearestPost(x:number){
  let d=Infinity;
  for(const u of posts)d=Math.min(d,Math.abs(x-u));
  return d;
}
const troughs=[[-9.63,4.18,1.68],[-2.07,4.18,1.32],[8.52,4.18,1.52],[-5.91,7.78,1.32],[5.26,7.78,1.52]];

/** A separate vertex channel carries baked lamplight and can brighten at
 * dusk without switching materials, affecting the entire camp or adding
 * point lights. Plaster and board colour changes preserve that channel. */
export class InnArt {
  readonly material=new THREE.MeshStandardNodeMaterial({roughness:.92});
  readonly dusk=uniform(0);
  readonly rests:Collider[]=[];
  readonly lights:V3[]=[];
  private cells=new Map<number,V3[]>();
  private indexed=0;
  private signs:Sign[]=[];
  constructor(private col:ColliderWorld,private brush:BrushSettings=ironwildBrushV1){
    const paint=vertexColor().rgb;
    // Four normalized bytes replace the old float. No extra vertex stream.
    const surface=attribute('pool','vec4'),p=positionLocal;
    const wash=chestnutWashV1();
    this.material.addEventListener('dispose',()=>wash.dispose());
    const uv=mix(vec2(p.x.add(p.z.mul(.69)),p.y.add(p.z.mul(.39))),
      vec2(p.y,p.x.add(p.z.mul(.57))),surface.w).mul(vec2(.246,.815));
    const stroke=texture(wash,uv).r.sub(.5).mul(surface.z);
    this.material.colorNode=paint.mul(stroke.add(1));
    this.material.roughnessNode=surface.y;

    this.material.emissiveNode=vec3(1,.54,.18)
      .mul(surface.x.mul(2.5).mul(this.dusk.mul(.94).add(.71))).mul(paint.add(.045))
      .add(vec3(1.12,.492,.076).mul(smoothstep(1.6,2.1,paint.r)));
  }
  block(x:number,y:number,z:number,w:number,h:number,d:number){
    const c=this.col.addBox(INN.x+x,INN.z+z,w/2,d/2,0,INN.y+y,INN.y+y+h,MAT_WOOD);
    this.rests.push(c);
    return c;
  }
  mesh(a:GeoAcc,name:string,parent:THREE.Object3D){
    // Index newly added sconces once. Dragging a piece of furniture then
    // needs only its local set of lights, independent of the district size.
    while(this.indexed<this.lights.length){
      const l=this.lights[this.indexed++],c=cell(...l);
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
        const key=c+i+32*j+1024*k;
        let set=this.cells.get(key);
        if(!set)this.cells.set(key,set=[]);
        set.push(l);
      }
    }
    const g=a.build(),m=new THREE.Mesh(g,this.material);
    const pool=new Uint8Array(4*a.vertexCount),settings=this.brush;
    const stairs=name==='stairs and landings',door=name.endsWith('sliding door');
    let key=Infinity,lights=none;
    const publicWall=name.endsWith('suite'),kitchen=name==='kitchen and tables',shell=name==='timber arcade';
    const rgb=g.getAttribute('color');
    for(let i=0;i<a.vertexCount;i++){
      const x=a.pos[i*3],y=a.pos[i*3+1],z=a.pos[i*3+2];
      const id=cell(x,y,z);
      if(key!==id){key=id;lights=this.cells.get(id)??none;}
      let p=0;
      for(const l of lights){
        const dy=y-l[1];if(Math.abs(dy)>3.1)continue;
        const d=(x-l[0])**2+dy*dy+(z-l[2])**2;
        if(d<16)p=Math.max(p,1.85/(1+.45*d)-.22);
      }
      const soffit=a.nor[3*i+1]<-.65&&z>2&&z<6.5&&y>3;
      const ceiling=a.nor[3*i+1]<-.65&&y>3&&z<2;
      const seat=shell&&z>5.42&&z<7.04&&y<1.06&&y>=0;
      const bar=kitchen&&z< -4&&x> -5.5&&x<3.7;
      const shelf=bar&&z< -6.27&&y>.75&&y<2.72;
      let light=p*(bar?.94:shell&&z>4.8?.82:.684)+(soffit?.58:ceiling?.332:0)+(shelf?.42:bar?.12:0);
      if(seat)light=.14+.416*Math.min(1,y/.39);
      const up=a.nor[3*i+1],front=a.nor[3*i+2];
      const red=rgb.getX(i),green=rgb.getY(i),blue=rgb.getZ(i);
      const phase=y-3.6*Math.floor(y/3.6);
      const external=shell||stairs||publicWall||door||kitchen;
      const painted=publicWall&&red===green&&green===blue;
      const timber=external&&!painted&&red<.585&&red>green*1.36&&red<green*3.9&&green>blue*1.41;
      const tile=shell&&y>10.6&&green>red*1.38&&blue>green*.48;
      const stone=seat&&red<green*1.34;
      const metal=!painted&&red<1.42&&red>.36&&green<red*.69&&blue<green*.43;
      const plaster=external&&red>.48&&red<1.4&&green>red*.61&&blue<green*.79;
      const ironwork=external&&!painted&&blue>red&&green>red&&red<.088;
      const mat=tile?settings.slate:stone?settings.masonry:metal?settings.brass:
        ironwork?settings.iron:plaster?settings.plaster:timber?settings.timber:undefined;
      const vertical=door||publicWall||shell&&phase>.23&&phase<3.02&&y<10.8;
      let ao=0,contact=0;
      if((shell||stairs)&&z>1.9&&z<7.6&&y<10.98){
        const shelter=falloff(z-3.4,4.48);
        ao+=shelter*(.15+.29*falloff(phase-3.15,.84))+(soffit?.19:0);
        contact+=.27*falloff(phase,.31)+.23*falloff(phase-3.52,.34);
        if(z>5.45){
          const joint=nearestPost(x);
          contact+=.32*falloff(joint,.73)*falloff(phase-3.16,.61);
          if(y>3.6&&phase<.82)for(const [u,h,w] of troughs)
            contact+=.28*falloff(x-u,w)*falloff(y-h,.51);
        }
      }
      if((publicWall||door)&&z>1.72){
        ao+=.19+.25*falloff(phase-3.22,.85);
        contact+=.29*falloff(phase,.48)+.17*falloff(phase-2.42,.28);
      }
      if(kitchen){
        contact+=.36*falloff(y,settings.contact.radius);
        if(bar){
          const edge=falloff(z+4.39,.56);
          contact+=.34*edge*falloff(y-.872,.134);
          const glow=falloff(x+.5,5.28);
          light+=glow*(.41*edge*falloff(y-1.06,.47)+.26*falloff(z+6.65,.69));
        }
      }
      if(!painted&&red<1.45&&external){
        const shade=occlusion(settings,ao,contact,up);
        const variation=mat===settings.timber?1+.057*Math.sin(x*1.13+y*.84+z):1;
        const edge=mat===settings.timber&&front>.21&&front<.94?1.108:1;
        const highlight=metal?.79+.48*Math.max(0,up*.76+front*.47):1;
        const gain=shade*variation*edge*highlight;
        const tint=mat?.tint;
        rgb.setXYZ(i,red*gain*(tint?.[0]??1),green*gain*(tint?.[1]??1),blue*gain*(tint?.[2]??1));
      }
      pool[i*4]=Math.round(Math.min(1,Math.max(0,light*.4))*255);
      pool[i*4+1]=Math.round((mat?.roughness??.92)*255);
      pool[i*4+2]=Math.round((mat?.grain??0)*255);
      pool[i*4+3]=vertical?255:0;
      // Public returns darken toward the slab. Do not tint paintable inner
      // faces or the HDR glass channel that drives lamp emission.
      if(rgb.getX(i)<1.45){
        const top=publicWall&&z>2.16?Math.max(0,(y%3.6-2.36)/1.24):0;
        const shade=1-(seat?.47*Math.max(0,1-y/.39):0)-.434*top-(kitchen?.27*Math.max(0,1-y/.55):0);
        if(shade!==1)rgb.setXYZ(i,rgb.getX(i)*shade,rgb.getY(i)*shade,rgb.getZ(i)*shade);
      }
    }
    g.setAttribute('pool',new THREE.BufferAttribute(pool,4,true));
    // Index only immutable batches. Apartment finish masks retain their
    // original vertex order, including the per-board paint offsets.
    if(name.endsWith('sliding door')||['timber arcade','stairs and landings','kitchen and tables'].includes(name))indexFaces(g);
    m.name='Golden Fox · '+name;
    if(!name.endsWith('sliding door')&&!name.startsWith('Furnishings'))m.matrixAutoUpdate=false;
    m.castShadow=m.receiveShadow=true;
    parent.add(m);
    return m;
  }
  lamp(a:GeoAcc,x:number,y:number,z:number,scale=1){
    this.lights.push([x,y,z]);
    const start=a.vertexCount;
    // Hexagonal Ironwild glass and rolled shoulders, sharing a single cap
    // profile instead of stacking concentric full cylinders.
    turned(a,'y',0,0,0,[[-.217,.151],[.151,.21],[.22,.174]],6,0xffcd72,pi/6);
    for(let j=start*3;j<a.col.length;j+=3){
      a.col[j]=2.42;a.col[j+1]=1.006+.75*a.pos[j+1];a.col[j+2]=.16;
    }
    for(const s of both){
      turned(a,'y',0,0,0,[[s*.203,.202],[s*.238,.267],[s*.29,.211],[s*.37,.062]],6,s>0?brass:iron,pi/6);
      for(const t of both)a.box(.147*s,0,.116*t,.042,.46,.044,iron,0,0,-s*.105);
    }
    a.prim(UNIT.cyl6,0,.405,0,.083,.124,.083,iron);
    const size=scale*1.105;
    transformSince(a,start,new THREE.Matrix4().makeScale(size,size,size).setPosition(x,y,z));
  }
  sign(a:GeoAcc,x:number,y:number,z:number,w:number,h:number,lines:string[],yaw=0){
    a.box(x,y,z,w+.12,h+.12,.116,walnut,0,yaw);
    for(const s of both){
      a.box(x,y+h*.5*s,z,w+.125,.035,.141,brass,0,yaw);
      a.box(x+Math.cos(yaw)*w*.5*s,y,z-Math.sin(yaw)*w*.5*s,.035,h,.141,brass,0,yaw);
    }
    this.signs.push({x,y,z,w,h,lines,yaw});
  }
  // One mipmapped sheet for the whole building, including the floor numbers.
  lettering(parent:THREE.Object3D){
    if(typeof document==='undefined')return;
    const sheet=document.createElement('canvas');
    sheet.width=1024;
    sheet.height=2**Math.ceil(Math.log2(160*Math.ceil(this.signs.length/2)));
    const ctx=sheet.getContext('2d');if(!ctx)return;
    ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillStyle='#301c1b';ctx.fillRect(0,0,1024,2048);
    const p:number[]=[],uv:number[]=[];
    for(const [i,{x,y,z,w,h,lines,yaw}] of this.signs.entries()){
      const left=i%2*512,top=Math.floor(i/2)*160;
      ctx.save();ctx.translate(left+256,top+80);
      ctx.scale(480/w,144/h);
      lines.forEach((line,j)=>{
        const size=Math.min(.77*h/lines.length,1.48*w/line.length);
        ctx.font='bold 50px Georgia, serif';ctx.fillStyle=j?'#ffdb96':'#fff0c2';
        ctx.save();ctx.translate(0,h*((j+.5)/lines.length-.5));
        ctx.scale(size/50,size/50);ctx.fillText(line,0,0,.94*w*50/size);ctx.restore();
      });
      ctx.restore();
      for(const j of [0,1,2,0,2,3]){
        const u=Number(j===1||j===2),v=Number(j>1),dx=w*(u-.5);
        p.push(x+dx*Math.cos(yaw)+.061*Math.sin(yaw),y+h*(v-.5),z-dx*Math.sin(yaw)+.061*Math.cos(yaw));
        uv.push((left+16+480*u)/sheet.width,1-(top+152-144*v)/sheet.height);
      }
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    const map=new THREE.CanvasTexture(sheet);
    map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
    const m=new THREE.MeshBasicMaterial({map});
    m.addEventListener('dispose',()=>map.dispose());
    const mesh=new THREE.Mesh(g,m);mesh.name='Golden Fox · gilt inscriptions';parent.add(mesh);
    return mesh;
  }
}

/** A framed alpine landscape made from overlapping inlaid silhouettes. */
export function landscape(a:GeoAcc,x:number,y:number,z:number,w:number,yaw=0,evening=false){
  const start=a.vertexCount;
  a.box(0,0,0,1.085,.737,.037,beam);
  a.box(0,0,.013,1.029,.681,.029,brass);
  a.box(0,0,.026,.986,.64,.014,evening?0xe59464:0x82aeb9);
  a.prim(UNIT.cyl16,-.24,.174,.036,.168,.005,.168,linen,pi/2);
  for(const [u,h,r] of [[-.21,.055,.261],[.204,.253,.279],[-.035,.159,.22]]){
    const base=-.183, depth=.039+h*.025;
    tri(a,[u-r,base,depth],[u+r,base,depth],[u,h,depth],evening?0x755462:0x4e7190);
    tri(a,[u-r*.278,h-(h-base)*.278,depth+.002],[u+r*.278,h-(h-base)*.278,depth+.002],[u,h,depth+.002],linen);
  }
  a.box(0,-.214,.051,.983,.206,.003,evening?0x965c49:green);
  for(let i=0;i<14;i++){
    const u=(i-6.5)*.063,h=.036+.096*Math.sin(i*8);
    tri(a,[u-.071,-.228,.055],[u+.071,-.228,.055],[u,h,.055],i%2?0x263d3c:0x284d45);
  }
  transformSince(a,start,new THREE.Matrix4().makeRotationY(yaw)
    .scale(new THREE.Vector3(w,w,w)).setPosition(x,y,z));
}

export function hangingIvy(a:GeoAcc,x:number,y:number,z:number,n:number,yaw=0){
  for(let j=0;j<n;j++){
    const u=.098*Math.sin(j*1.8),v=.149*Math.cos(.8*j);
    const px=x+Math.cos(yaw)*u+Math.sin(yaw)*v,pz=z-Math.sin(yaw)*u+Math.cos(yaw)*v;
    a.prim(UNIT.ico,px,y-j*.132,pz,.282-j*.012,.262,.198,j%2?0x627d27:0x8c9f31,0,yaw,j%2?.48:-.4);
    if(j%3===1)a.prim(UNIT.ico,px+.084,y-.121-j*.132,pz+.083,.118,.112,.109,gold);
  }
}

export function flowerBox(a:GeoAcc,x:number,y:number,z:number,w:number,hasBox=false){
  if(!hasBox)a.prim(hewn(0,5),x,y+.146,z,w,.292,.526,cedar);
  a.prim(hewn(0,2,false,true),x,y+.278,z,w+.083,.124,.621,oak);
  for(const s of both)a.box(x+s*w*.405,y+.159,z,.092,.338,.646,iron);
  const n=Math.ceil(w/.295),seed=Math.floor(Math.abs(x*19+z*31));
  // Folded broad leaves, with separate raised midribs and drooping tips.
  const leaf=(u:number,v:number,d:number,t:number,len:number,c:number)=>{
    const dx=Math.sin(t)*len,dy=Math.cos(t)*len;
    const base:V3=[u,v,d],tip:V3=[u+dx,v+dy,d+.086];
    const mid:V3=[u+dx*.46+dy*.067,v+dy*.46-dx*.067,d+.153];
    for(const sign of both){
      const edge:V3=[u+dx*.45+dy*(sign>0?.297:.226)*sign,v+dy*.45-dx*.259*sign,d+.071];
      if(sign>0)quad(a,base,edge,tip,mid,c);
      else quad(a,base,mid,tip,edge,c);
    }
  };
  for(let i=0;i<n;i++){
    const k=i+seed,u=x+w*((i+.5)/n-.5),h=y+.485+.083*Math.sin(k*3.73);
    a.prim(UNIT.ico,u,h-.081,z,.524,.343,.544,k%2?0x476326:0x35512a,0,k);
    for(let j=0;j<4;j++)leaf(u,h-.112,z+.19,j*1.57+k,.417+.064*Math.sin(j+k),[0x86a337,0xb1bd49,0x52863c][(j+k)%3]);
    if(k%3!==1){
      const c=[0xf63224,0xff7244,ivory,0xffb528][k%4];
      for(let j=0;j<5;j++){
        // Cupped petals with a bright lip and a recessed throat.
        const t=j*1.257+k,dx=Math.sin(t),dy=Math.cos(t);
        const petal=(r:number,w:number,depth:number):V3=>
          [u+r*dx+w*dy,h+.195+r*dy-w*dx,z+depth];
        const base=petal(.013,0,.238),tip=petal(.184,0,.251);
        const left=petal(.106,-.079,.217),right=petal(.106,.079,.217);
        const fold=petal(.118,0,.296);
        quad(a,base,right,tip,fold,c);
        quad(a,base,fold,tip,left,c);
        quad(a,base,left,tip,right,c);
      }
      a.prim(UNIT.ico,u,h+.195,z+.26,.085,.087,.066,gold);
    }
    if(k%5===1)for(let j=0;j<(x<0?9:5)+k%3;j++)
      leaf(u+.153*Math.sin(j*.63+k),h-.126*j,z+.394,pi+(j%2?.58:-.58),.399-j*.016,j%2?0x748f34:0x4a742b);
  }
}

/** Two shades of cloth, a swallow point, gold leaf fox mask and sprigs. */
export function standard(a:GeoAcc,x:number,y:number,z:number,w:number){
  const p=(u:number,v:number,d=0):V3=>[x+u*w,y-v*w,z+(d+.104*Math.abs(u)+.025*Math.sin(v*3.6))*w];
  a.prim(hewn(0,4,false,true),x,y,z,w*1.28,w*.076,w*.087,brass);
  for(const s of both)a.box(x+s*.439*w,y-.046*w,z+.041*w,.068*w,.139*w,.045*w,gold);
  for(const s of both){
    a.prim(UNIT.ico,x+s*w*.622,y,z,w*.12,w*.12,w*.12,gold);
    const patch=(q:number[][],c:number,d:number)=>{
      const points=q.map(([u,v])=>p(u*s,v,d));
      if(s>0)points.reverse();
      if(points.length===4)quad(a,points[0],points[1],points[2],points[3],c);
      else tri(a,points[0],points[1],points[2],c);
    };
    patch([[0,0],[.5,0],[.5,1.22],[0,1.6]],gold,0);
    patch([[0,.027],[.465,.027],[.465,1.193],[0,1.525]],s>0?red:wine,.006);
    patch([[0,.431],[.23,.472],[.307,.64],[0,1.008]],gold,.014);
    patch([[.113,.478],[.338,.263],[.286,.622]],gold,.016);
    patch([[.083,.692],[.226,.613],[.184,.696]],wine,.023);
    patch([[0,.846],[.07,.846],[0,.927]],beam,.023);
    for(let i=0;i<5;i++){
      const u=.055+i*.061,v=1.33-i*.047-i*i*.007;
      patch([[u,v],[u+.058,v-.144],[u+.071,v-.065]],gold,.017);
      patch([[u,v],[u+.132,v-.045],[u+.066,v+.019]],gold,.017);
    }
  }
}

export function rail(a:GeoAcc,x:number,y:number,z:number,len:number,side=false){
  const n=Math.round(len/(x<0?.436:.472));
  a.prim(hewn(side?2:0,n,false,true),x,y+.17,z,side?.197:len,.153,side?len:.197,beam);
  a.prim(carving('rail'),x,y+.983,z,len,.197,.259,oak,0,side?pi/2:0);
  for(let j=0;j<=n;j++){
    const t=len*(j/n-.5),post=j===0||j===n,w=post?.248:.116;
    const u=x+(side?0:t),v=z+(side?t:0);
    a.box(u,y+.516,v,w,1.029,w,post?beam:cedar);
    if(!post)turned(a,'y',u,y+.51,v,[[-.248,.072],[-.14,.123],[.105,.089],[.18,.122],[.244,.071]],4,j%3?oak:cedar,pi/4);
    if(post)a.box(x+(side?0:t),y+1.083,z+(side?t:0),.241,.086,.241,beam);
  }
}

export function planks(a:GeoAcc,x:number,y:number,z:number,w:number,d:number,paint=false){
  const n=Math.ceil(d/.34);
  for(let j=0;j<n;j++){
    const count=Math.ceil(w/4),offset=Math.sin(j*3.9)*.73;
    for(let k=0;k<count;k++){
      const left=-w/2+(k?w*k/count+offset:0),right=-w/2+(k<count-1?w*(k+1)/count+offset:w);
      const c=[0x916843,0x9c774e,0xa07a54,0x926949,0xaa8256][(j+3*k)%5];
      a.box(x+(left+right)/2,y-.026,z+d*((j+.5)/n-.5),right-left-.009,.052,d/n-.01,paint?0xffffff:c);
    }
  }
}

// A single stamped relief for the lintel and the furnishings counter.
const mask=new THREE.Shape();
mask.moveTo(0,-.44);
for(const [x,y] of [[.19,-.21],[.44,-.06],[.36,.1],[.42,.43],[.16,.25],[-.16,.25],[-.42,.43],[-.36,.1],[-.44,-.06],[-.19,-.21]])mask.lineTo(x,y);
mask.closePath();
const relief=new THREE.ExtrudeGeometry(mask,{depth:.061,bevelThickness:.026,bevelSize:.027,bevelSegments:1});
export function fox(a:GeoAcc,x:number,y:number,z:number,size:number,yaw=0){
  const start=a.vertexCount;
  a.prim(relief,0,0,0,1,1,1,0xbc8a44);
  for(const side of both){
    const jaw:V3=[0,-.374,.113],brow:V3=[0,.206,.176],ear:V3=[side*.386,.387,.093];
    const cheek:V3=[side*.351,-.051,.104];
    if(side>0){tri(a,jaw,cheek,brow,gold);tri(a,brow,cheek,ear,brass);}
    else{tri(a,jaw,brow,cheek,0xe2b467);tri(a,brow,ear,cheek,gold);}
  }
  for(const s of both)a.box(.172*s,.012,.151,.167,.048,.024,walnut,0,0,s*.394);
  a.prim(UNIT.ico,0,-.331,.137,.134,.087,.069,beam);
  transformSince(a,start,new THREE.Matrix4().makeRotationY(yaw)
    .scale(new THREE.Vector3(size,size,size)).setPosition(x,y,z));
}
