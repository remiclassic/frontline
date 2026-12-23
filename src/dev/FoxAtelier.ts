import * as T from 'three/webgpu';

const {sin,cos,abs,PI}=Math;
const bell=(x:number,r:number)=>Math.exp(-x*x/(r*r));
const V=T.Vector3;

// Work in the skull's local frame. Each lock starts inside the cheek or nape.
// Rotate its section along the curve, keeping the broad side against the skull.
export function ruff(level:number,tones:T.Vector3[],emit:(p:T.Vector3,n:T.Vector3,c:T.Vector3)=>void,flow=false,craft=false){
  const sides=[0,5,7,9,12][level],steps=[0,3,5,7,9][level];
  function lock(side:number,start:number[],guide:number[],end:number[],width:number,depth:number,kind:number){
    if(flow){
      end[1]+=end[0]>130?12:4;
      if(end[0]>130){end[0]+=9;guide[1]-=10;guide[2]-=14;width*=.93;}
      if(end[0]<85)end[0]+=side*8;
    }
    if(craft&&end[0]>130){end[0]+=10;guide[1]-=7;end[1]+=kind===2?-7:3;depth*=1.15;}
    const vec=(p:number[])=>new V(side*p[0],p[1],p[2]).multiplyScalar(.001);
    const path=new T.QuadraticBezierCurve3(vec(start),vec(guide),vec(end));
    const rows=[] as {p:T.Vector3;n:T.Vector3;c:T.Vector3}[][];
    for(let j=0;j<=steps;j++){
      const t=j/steps,axis=path.getTangent(t),center=path.getPoint(t);
      const across=new V().crossVectors(axis,new V(0,1,0)).normalize();
      const up=new V().crossVectors(across,axis);
      const r=(.88+.34*sin(PI*t))*(1-t**1.45);
      const ring=[];
      for(let i=0;i<sides;i++){
        const a=i*2*PI/sides,sa=sin(a),ca=cos(a);
        const p=center.clone().addScaledVector(across,ca*r*depth*.001).addScaledVector(up,sa*r*width*.001);
        const n=across.clone().multiplyScalar(ca).addScaledVector(up,sa*depth/width).addScaledVector(axis,t*t*.68).normalize();
        const c=tones[kind].clone().multiplyScalar(.88+.1*sa+.14*t+.045*cos(3*a+2*t));
        ring.push({p,n,c});
      }
      rows.push(ring);
    }
    const put=(v:typeof rows[number][number])=>emit(v.p,v.n,v.c);
    for(let j=0;j<steps;j++)for(let i=0;i<sides;i++){
      const k=(i+1)%sides,a=rows[j],b=rows[j+1];
      put(a[i]);put(b[i]);put(a[k]);
      if(j+1<steps){put(a[k]);put(b[i]);put(b[k]);}
    }
  }
  lock(1,[-9,226,78],[-14,166,147],[18,95,126],45,33,0);
  for(const s of [-1,1]){
    if(craft){
      lock(s,[86,157,-67],[141,134,-47],[172,143,-4],18,17,1);
      lock(s,[82,123,-49],[120,105,-23],[152,98,19],19,18,2);
      lock(s,[98,191,-20],[144,156,0],[159,185,46],19,18,0);
      lock(s,[34,98,-40],[51,70,-63],[54,37,-54],29,25,1);
    }
    lock(s,[90,172,-44],[135,181,21],[149+s*3,164,89],31,23,0);
    lock(s,[83,136,-54],[140,142,9],[163,136+s*4,65],29,22,1);
    lock(s,[83,119,-23],[136,112,19],[143,99,85+s*5],26,21,2);
    lock(s,[65,166,47],[100,158,113],[113,114+s*3,131],30,22,0);
    lock(s,[50,120,42],[98,110,89],[91,65,119],28,21,2);
    lock(s,[19,205,76],[55,145,138],[39,74+s*6,122],39,28,0);
  }
}

export function carve(p:T.Vector3,n:T.Vector3,c:T.Vector3,part:string){
  const {x,y,z}=p,w=abs(x),sign=Math.sign(x);
  if(part==='head'){
    // Blend the planes around the muzzle and crown without smoothing the eyelid seam.
    if(z<-.126&&z>-.21&&y>.08&&abs(y-.107)>.004){
      const radial=new V(x*1.05,(y-.119)*1.95,(z+.125)*.48).normalize();
      if(n.dot(radial)>.2)n.lerp(radial,.65).normalize();
    }else if(y>.218||z>.065){
      const radial=new V(x,(y-.17)*1.12,z).normalize();
      if(n.dot(radial)>.15)n.lerp(radial,.78).normalize();
    }
    const cheek=bell(w-.096,.042)*bell(y-.137,.035)*bell(z+.034,.067);
    p.x+=sign*.009*cheek;
    const lip=bell(y-.107,.017)*bell(z+.158,.04);
    p.y+=.005*lip*bell(w-.048,.02)-.004*bell(y-.082,.017)*bell(z+.137,.06);
    const muzzle=bell(y-.133,.032)*bell(z+.175,.04);
    p.z-=.007*muzzle*bell(x,.041);
    p.x+=.004*muzzle*sign*bell(w-.043,.018);
    p.z-=.003*bell(z+.225,.008)*bell(y-.131,.012);
    p.y+=.005*bell(y-.258,.046)*bell(x,.067);
    p.z+=.012*bell(z-.113,.04)*bell(y-.18,.072)*bell(x,.06);
    const brow=bell(y-.217,.018)*bell(w-.078,.041)*bell(z+.088,.047);
    p.z-=.004*brow;
    c.multiplyScalar(1-.14*brow-.1*bell(y-.08,.028)+.06*cheek);
  }else if(part==='ear'){
    const mid=bell(y-.08,.057);
    p.x*=1+.115*mid;
    if(z<-.006)c.multiplyScalar(1+.24*bell(x,.023)*mid);
    p.z+=mid*(.012*bell(x,.027)-.004);
    c.multiplyScalar(.86+.31*mid+.07*cos(x*109+y*15)*mid);
  }else if(part==='eye'||part==='lid'){
    p.z-=.0015*bell(w-.08,.034);
  }else if(part==='boot'){
    const toe=bell(z+.145,.07);
    p.x*=1+.065*toe*bell(y-.04,.048);
    p.z+=.019*toe*(w/.09)**2;
    if(z<-.12&&abs(n.y)<.6)n.lerp(new V(x*1.3,n.y*.05,z+.105).normalize(),.58).normalize();
    p.y+=.007*toe*bell(y-.069,.03)*bell(x,.049)-.002*bell(y-.012,.009);
  }else if(part==='glove'){
    p.x*=1.085;p.z*=1.055;
  }else if(part==='shoulder'||part==='knee'){
    const pad=bell(y+.045,.073);
    p.x*=1+.055*pad;p.z*=1+.064*pad;
    p.y+=.007*pad*bell(x,.062);
  }else if(part==='body'){
    const waist=bell(y-.18,.066);
    p.z+=Math.sign(z)*(.004*waist*sin(78*y+12*x)+.002*bell(y-.39,.086));
  }
}
