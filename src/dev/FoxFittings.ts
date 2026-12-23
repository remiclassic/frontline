import * as T from 'three/webgpu';
import {METAL,LEATHER,HORN} from './FoxSculpt';

const V=T.Vector3;
const lensRotation=new T.Quaternion().setFromEuler(new T.Euler(.31,0,.08));
const pivot=new V(0,.228,-.172),inverse=lensRotation.clone().invert();
const {cos,sin,PI,abs}=Math;

// Recognise the seven-sided barrel rings in Tailoring.glasses. Leave the
// bridge, leather lugs and mount alone, including their source transforms.
export function barrel(p:T.Vector3){
  const v=p.clone().sub(pivot).applyQuaternion(inverse);
  const r=Math.hypot(abs(v.x)-.045,v.z);
  return [[-.086,.045],[-.073,.047],[-.013,.042],[.064,.029],[.08,.025],[.013,.041],[.026,.041]]
    .some(([y,w])=>abs(y-v.y)<.0001&&(abs(w-r)<.0001||r<.0001));
}

export function fittings(level:number,emit:(p:T.Vector3,n:T.Vector3,c:T.Color,kind:number,chart?:[number,number,number])=>void,atlas=false){
  const sides=[0,9,14,20,28][level];
  function bridge(a:T.Vector3[],b:T.Vector3[],na:T.Vector3[],nb:T.Vector3[],tone:number,kind:number){
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length;
      const c=new T.Color(tone);
      const put=(p:T.Vector3,n:T.Vector3,u:number,v:number)=>emit(p,n,c,kind,
        atlas?[kind===METAL?7:kind===LEATHER?12:6,u/a.length,v]:undefined);
      // Duplicate the wrap coordinate at the closing edge, not the triangles.
      put(a[i],na[i],i,1);put(b[i],nb[i],i,0);put(a[j],na[j],i+1,1);
      put(a[j],na[j],i+1,1);put(b[i],nb[i],i,0);put(b[j],nb[j],i+1,0);
    }
  }
  for(const side of [-1,1]){
    const rows=[
      [-.083,.0001,0],[-.083,.037,0x202539],[-.089,.038,0x55311c],[-.089,.045,0xe8aa54],
      [-.085,.048,0xffd278],[-.074,.048,0xbd7332],[-.071,.044,0xf2bd64],
      [.011,.039,0x68452e],[.014,.042,0xd69543],[.025,.042,0xe3a54d],[.028,.037,0xffda88],
      [.061,.029,0x50372c],[.064,.031,0xd1843b],[.075,.031,0xebac4e],[.08,.026,0xffdb86],[.08,.0001,0x262431]
    ];
    for(let k=1;k<rows.length;k++){
      const [y,r,tone]=rows[k],[py,pr]=rows[k-1];
      const ring=(h:number,w:number)=>Array.from({length:sides},(_,i)=>{
        const a=i*PI*2/sides;
        return new V(.045*side+w*cos(a),h,w*sin(a)).applyQuaternion(lensRotation).add(pivot);
      });
      const normals=Array.from({length:sides},(_,i)=>{
        const a=i*PI*2/sides;
        return new V((y-py)*cos(a),pr-r,(y-py)*sin(a)).normalize().applyQuaternion(lensRotation);
      });
      bridge(ring(py,pr),ring(y,r),normals,normals,tone,k===1||k===15?HORN:k===7||k===11?LEATHER:METAL);
    }
  }
  // Short inset thread dashes on the flap, in the same axes as the bag.
  if(level>=2)for(const side of [-1,1]){
    const rot=new T.Quaternion().setFromEuler(new T.Euler(0,-side*.65,-side*.043,'YXZ'));
    const center=new V(.159*.742*side,.005,-.121*.736);
    const n=new V(0,0,-1).applyQuaternion(rot);
    const width=side>0?.066:.05;
    for(let i=0;i<10;i++){
      const x=(i-4.5)*width*.18,y=.068*(-.12+.32*abs(x)/width);
      const thread=(dx:number,dy:number)=>{
        const point=new V(x+dx,y+dy,-.071).applyQuaternion(rot).add(center);
        const fade=(v:number,r:number)=>1-T.MathUtils.smoothstep(abs(v),0,r);
        point.z-=.011*fade(abs(point.x)-.124,.073)*fade(point.y-.004,.083)*fade(point.z+.147,.06);
        return point;
      };
      const c=new T.Color(0xc78544);
      const a=thread(-.003,.001),b=thread(.003,.002),d=thread(.003,0),e=thread(-.003,-.001);
      for(const p of [a,b,d,a,d,e])emit(p,n,c,LEATHER);
    }
  }
  // Rolled keeper around the original tongue. Rounded corners have a short
  // highlight bevel and a recessed inner edge.
  const rim=(w:number,h:number,z:number)=>Array.from({length:16},(_,i)=>{
    const a=(Math.floor(i/4)+(i%4)/3)*PI/2;
    const b=(Math.floor(i/4)+.5)*PI/2;
    return new V((w-.007)*Math.sign(cos(b))+.007*cos(a),.042+(h-.007)*Math.sign(sin(b))+.007*sin(a),z);
  });
  const frames=[rim(.046,.036,-.149),rim(.046,.036,-.16),rim(.043,.033,-.164),rim(.035,.025,-.164),rim(.033,.023,-.152)];
  for(let k=1;k<frames.length;k++){
    const a=frames[k-1],b=frames[k];
    const n=a.map((p,i)=>b[i].clone().sub(p).cross(a[(i+1)%16].clone().sub(p)).normalize());
    bridge(a,b,n,n,[0,0x915229,0xffca6b,0xe7a044,0x754021][k],METAL);
  }
}
