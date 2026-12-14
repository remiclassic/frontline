import * as THREE from 'three/webgpu';
import { attribute, smoothstep, uniform, vec3, vertexColor } from 'three/tsl';
import { GeoAcc, UNIT } from '../../world/Geo';
import { tri, quad, type V3, transformSince } from '../../render/creatures/Sculpt';
import { MAT_WOOD, type Collider, type ColliderWorld } from '../../world/Colliders';
import { INN } from './InnPlan';

export const cedar=0x87492e, oak=0xb07142, beam=0x543029, walnut=0x321f20, brass=0xc58432, gold=0xffbf4c;
export const ivory=0xffdfa3, linen=0xf4d89f, red=0xb42731, wine=0x771d29, green=0x337162, iron=0x38323a;
export const slate=0x344e68, stone=0xb3977c, glass=new THREE.Color(3.1,1.76,.38);
export const both=[-1,1], pi=Math.PI;
type Sign={x:number;y:number;z:number;w:number;h:number;lines:string[];yaw:number};
// A four metre pool can reach only the light's own cell and the surrounding
// 26 cells. The grid stays local to this landmark, including the two signs.
const cell=(x:number,y:number,z:number)=>Math.floor(x/4)+32*Math.floor(z/4)+1024*Math.floor(y/4);
const none:V3[]=[];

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
  constructor(private col:ColliderWorld){
    const paint=vertexColor().rgb;
    this.material.colorNode=paint;
    this.material.emissiveNode=vec3(1,.46,.12)
      .mul(attribute('pool','float').mul(this.dusk.mul(1.05).add(.58))).mul(paint.add(.045))
      .add(vec3(3.1,1.45,.32).mul(smoothstep(1.6,2.1,paint.r)));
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
    const pool=new Float32Array(a.vertexCount);
    let key=Infinity,lights=none;
    for(let i=0;i<pool.length;i++){
      const x=a.pos[i*3],y=a.pos[i*3+1],z=a.pos[i*3+2];
      const id=cell(x,y,z);
      if(key!==id){key=id;lights=this.cells.get(id)??none;}
      let p=0;
      for(const l of lights){
        const dy=y-l[1];if(Math.abs(dy)>3.1)continue;
        const d=(x-l[0])**2+dy*dy+(z-l[2])**2;
        if(d<16)p=Math.max(p,1.85/(1+.45*d)-.22);
      }
      pool[i]=p;
    }
    g.setAttribute('pool',new THREE.BufferAttribute(pool,1));
    m.name='Golden Fox · '+name;
    m.castShadow=m.receiveShadow=true;
    parent.add(m);
    return m;
  }
  lamp(a:GeoAcc,x:number,y:number,z:number,scale=1){
    this.lights.push([x,y,z]);
    a.box(x,y,z,.32*scale,.447*scale,.32*scale,glass);
    for(const s of both){
      a.box(x,y+s*.244*scale,z,.435*scale,.071*scale,.435*scale,iron);
      a.box(x,y+s*.188*scale,z,.373*scale,.029*scale,.373*scale,brass);
      for(const t of both)a.box(x+s*.162*scale,y,z+t*.162*scale,.038*scale,.45*scale,.038*scale,beam);
    }
    a.prim(UNIT.cone4,x,y+.354*scale,z,.65*scale,.17*scale,.65*scale,brass,0,pi/4);
    a.prim(UNIT.ico,x,y-.32*scale,z,.12*scale,.18*scale,.12*scale,gold);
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

export function flowerBox(a:GeoAcc,x:number,y:number,z:number,w:number){
  a.box(x,y+.146,z,w,.292,.526,cedar);
  a.box(x,y+.258,z,w+.061,.095,.576,oak);
  for(const s of both)a.box(x+s*w*.405,y+.159,z,.079,.317,.619,iron);
  const n=Math.ceil(w/.27);
  for(let i=0;i<n;i++){
    const u=x+w*((i+.5)/n-.5),v=z+.161*Math.sin(4*i),h=.48+.092*Math.cos(i*2.4);
    a.prim(UNIT.ico,u,y+.362,v,.531,.4,.464,[0x567d33,0x3c6637,0x8da333][i%3],0,i);
    a.prim(UNIT.ico,u,y+h+.085,v,.218,.193,.24,[0xffb82c,0xe03235,ivory,0xf66a2c][i%4]);
    if(i%4===1)for(let j=0;j<4;j++)
      a.prim(UNIT.ico,u+.08*Math.sin(i+j),y+.343-j*.123,z+.33,.217,.227,.173,0x7e972e,0,i,.35);
  }
}

/** Two shades of cloth, a swallow point, gold leaf fox mask and sprigs. */
export function standard(a:GeoAcc,x:number,y:number,z:number,w:number){
  const p=(u:number,v:number,d=0):V3=>[x+u*w,y-v*w,z+(d+.078*Math.abs(u))*w];
  a.box(x,y,z,w*1.28,w*.066,w*.068,brass);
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
  const n=Math.round(len/.365);
  for(const h of [.17,.945,1.028])a.box(x,y+h,z,side?.158:len,h>1?.06:.104,side?len:.158,h>1?oak:beam);
  for(let j=0;j<=n;j++){
    const t=len*(j/n-.5),post=j===0||j===n,w=post?.172:.078;
    a.box(x+(side?0:t),y+.516,z+(side?t:0),w,1.029,w,post?beam:cedar);
    if(post)a.box(x+(side?0:t),y+1.083,z+(side?t:0),.218,.086,.218,brass);
  }
}

export function planks(a:GeoAcc,x:number,y:number,z:number,w:number,d:number,paint=false){
  const n=Math.ceil(d/.34);
  for(let j=0;j<n;j++){
    const count=Math.ceil(w/4),offset=Math.sin(j*3.9)*.73;
    for(let k=0;k<count;k++){
      const left=-w/2+(k?w*k/count+offset:0),right=-w/2+(k<count-1?w*(k+1)/count+offset:w);
      const c=[0xac6942,0xb2704b,0xb97b52,0xaa6744,0xc0824f][(j+3*k)%5];
      a.box(x+(left+right)/2,y-.026,z+d*((j+.5)/n-.5),right-left-.009,.052,d/n-.01,paint?0xffffff:c);
    }
  }
}
