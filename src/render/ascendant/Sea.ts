import * as THREE from 'three/webgpu';
import {GeoAcc, UNIT} from '../../world/Geo';
import {tri,type V3} from '../creatures/Sculpt';
import {mulberry32, TAU, vnoise} from '../../core/math';
import {lands, margin, skerries} from './Coasts';
import {batch,tree} from './Relief';
import {destinations} from './Regions';

const eyeX=155,eyeZ=81.6;
const smooth=THREE.MathUtils.smoothstep;
const seaLevel=-.067;
const rim=9,sideSteps=24,spacing=2*rim/sideSteps;

// Cache the bounds, not a painted texture. Re-charting a shore or moving a
// skerry automatically changes the colour and direction of the water nearby.
const coasts=lands.filter(l=>l.id!=='shattered-isles').map(land=>{
  const xs=land.shore.map(p=>p[0]),zs=land.shore.map(p=>p[1]);
  return {land,left:Math.min(...xs)-14,right:Math.max(...xs)+14,north:Math.min(...zs)-14,south:Math.max(...zs)+14};
});
function offshore(x:number,z:number){
  let d=12;
  for(const c of coasts){
    if(x<c.left||x>c.right||z<c.north||z>c.south)continue;
    d=Math.min(d,-margin(c.land,x,z));
  }
  for(const rock of skerries){
    const dx=x-rock[0],dz=z-rock[1],r=rock[2];
    if(Math.abs(dx)>r+7||Math.abs(dz)>r+7)continue;
    const gap=Math.sqrt(dx*dx+dz*dz)-r*.82;
    d=Math.min(d,gap*1.58+.46);
  }
  return d;
}

const deep=new THREE.Color(0x051e2d),bay=new THREE.Color(0x062e41);
const shoal=new THREE.Color(0x084258),reef=new THREE.Color(0x0d6774),ice=new THREE.Color(0x135479);
function waterColour(out:THREE.Color,x:number,z:number){
  const d=Math.max(0,offshore(x,z));
  const current=vnoise(x*.128,z*.246,901);
  const cold=(1-smooth(z,15,32))*smooth(x,48,73);
  const depth=d*(.86+.34*current);
  out.copy(deep).lerp(bay,1-smooth(depth,3,12))
    .lerp(shoal,1-smooth(depth,.42,4.15))
    .lerp(reef,.8*(1-smooth(depth,0,1.91)))
    .lerp(ice,cold*(1-smooth(depth,.4,3.85)));
  const light=vnoise(x*.39,z*1.03,77);
  return out.multiplyScalar(.76+.3*current+.17*light);
}

// A square opening accepts the outer ring of the vortex, vertex for vertex.
// No translucent sheets intersect the sea or cut across the open throat.
function gridAxis(origin:number,lo:number,hi:number,compact:boolean){
  const result=[origin];
  for(const direction of [-1,1]){
    let u=origin;
    while(u>=lo-48&&u<=hi+48){
      const region=u>=lo&&u<=hi;
      const step=!region?5:Math.abs(u-origin)<rim?spacing:compact?1.5:1;
      u+=direction*step;
      if(direction===1)result.push(u);else result.unshift(u);
    }
  }
  result.push(origin+3000);result.unshift(origin-3000);
  return result;
}

export function ocean(root:THREE.Group,mat:THREE.Material,water:THREE.Material,compact:boolean){
  const rand=mulberry32(818),tint=new THREE.Color();
  const xs=gridAxis(eyeX,24,171,compact),zs=gridAxis(eyeZ,-3,121,compact);
  const position:number[]=[],rgb:number[]=[],faces:number[]=[];
  for(let j=0;j<zs.length;j++){
    for(let i=0;i<xs.length;i++){
      const u=xs[i]-eyeX,v=zs[j]-eyeZ;
      const boundary=Math.max(Math.abs(u),Math.abs(v));
      const wobble=boundary===rim?0:.34;
      const x=xs[i]+(rand()-.5)*wobble,z=zs[j]+(rand()-.5)*wobble;
      position.push(x,seaLevel,z);
      if(boundary<rim)tint.copy(deep);else waterColour(tint,x,z);
      rgb.push(tint.r,tint.g,tint.b);
      if(!i||!j||(u>-rim&&u<=rim&&v>-rim&&v<=rim))continue;
      const p=j*xs.length+i,q=p-xs.length;
      if(rand()<.5)faces.push(q-1,p-1,q,q,p-1,p);
      else faces.push(q-1,p-1,p,q-1,p,q);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
  geo.setIndex(faces);
  const sea=new THREE.Mesh(geo,water);
  sea.name='Sapphire shelf';
  root.add(sea);
  return ripples(root,compact);
}

/** Broken, tapering lines travel in little sets. As they reach a cove they
 * bend parallel to the coast, then fade away before the breaking surf. */
function ripples(root:THREE.Group,compact:boolean){
  const rand=mulberry32(765);
  const groups=[0,1,2].map(layer=>{
    const points:number[]=[],rgba:number[]=[],faces:number[]=[];
    for(let i=0;i<(compact?510:910);i++){
      const x=rand()*191-12,z=rand()*139-10;
      const d=offshore(x,z),r=Math.hypot(x-eyeX,z-eyeZ);
      if(d<1.23||r<9.8)continue;
      let a=.06+.83*(vnoise(x*.077,z*.073,71)-.5);
      if(d<5){
        const du=offshore(x+.8,z)-offshore(x-.8,z);
        const dv=offshore(x,z+.8)-offshore(x,z-.8);
        a=Math.atan2(du,-dv);
      }else if(r<14)a=Math.atan2(z-eyeZ,x-eyeX)+1.27;
      const cos=Math.cos(a),sin=Math.sin(a);
      const size=.64+rand()*1.18,turn=(rand()-.5)*.17;
      const shine=(rand()<.062?.54:.105+rand()*.18)*(.8+.51*(1-smooth(d,3,10)));
      const waves=rand()<.42?3:2;
      for(let j=0;j<waves;j++){
        const width=(.034+rand()*.067)*(j?.7:1);
        const length=size*(j?.31+rand()*.5:1),offset=j?(rand()-.5)*size:0;
        const drift=j*(.19+rand()*.19),k=points.length/3;
        for(const [along,across,alpha] of [[-.5,0,0],[-.18,turn-width*.5,1],[-.18,turn+width*.5,1],
          [.2,turn-width*.38,.76],[.2,turn+width*.38,.76],[.5,0,0]]){
          const u=offset+along*length,v=drift+across;
          points.push(x+u*cos-v*sin,seaLevel+.017,z+u*sin+v*cos);
          rgba.push(.21,.74,.93,alpha*shine*(j?.55:1));
        }
        faces.push(k,k+2,k+1,k+1,k+2,k+3,k+2,k+4,k+3,k+3,k+4,k+5);
      }
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(rgba,4));
    g.setIndex(faces);
    const material=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,toneMapped:false});
    const waves=new THREE.Mesh(g,material);
    waves.name='Wind on the sound';
    root.add(waves);
    return waves;
  });
  return (t:number)=>{
    for(let i=0;i<groups.length;i++){
      const phase=t*(.52+.08*i)+i*TAU/3;
      groups[i].position.set(.085*Math.sin(phase),0,.22*Math.cos(phase));
      groups[i].material.opacity=.64+.32*Math.sin(phase*1.8);
    }
  };
}

function ship(){
  const a=new GeoAcc();
  a.prim(UNIT.ico,0,.2,0,4.4,.99,1.9,0x5e3522);
  a.prim(UNIT.cyl,0,.42,0,3.3,.21,1.46,0xcc8433);
  a.box(1.05,.62,0,.83,.42,1.19,0x894928);
  a.box(-1.7,.62,0,1.64,.09,.1,0xc9843c,0,0,-.34);
  for(const [x,h,w] of [[.07,3.67,1.72],[.98,2.64,.93]]){
    a.prim(UNIT.cyl6,x,h/2,0,.085,h,.085,0x5c391f);
    a.box(x+.33,h-.21,0,.69,.32,.05,0xda4826);
    for(let j=0;j<2;j++){
      const y=.83+j*h*.32;
      const left=x-w+j*.22;
      a.prim(UNIT.prism,(x+left)/2,y+h*.15,.03,x-left,h*.29,.31,0xffe5ad,Math.PI/2,0,.05);
      a.box((x+left)/2,y,.02,x-left,.055,.33,0xa96836);
    }
  }
  return a;
}

/** The deep centre, raised lip and foam follow the same radial profile so
 * the current hugs the water even from a low, oblique viewing angle. */
function whirlpool(root:THREE.Group,water:THREE.Material){
  const rand=mulberry32(7221);
  const surface=(r:number)=>seaLevel+(1-smooth(r,6,8))*(-3.85/(1+.39*r*r)+.46*Math.exp(-((r-4.1)**2)/4)+.13-seaLevel);
  const pos:number[]=[],rgb:number[]=[],indices:number[]=[];
  const dark=new THREE.Color(0x020c1c),blue=new THREE.Color(0x073957);
  const light=new THREE.Color(0x1494ae),tint=new THREE.Color(),outer=new THREE.Color();
  const steps=sideSteps*4,rings=54;
  for(let j=0;j<=rings+1;j++){
    const r=j*.15;
    for(let i=0;i<steps;i++){
      const angle=i*TAU/steps-Math.PI/4,phase=angle+3.2*Math.log(r+.42);
      const cross=Math.sin(phase*2+.22*Math.sin(angle*4+r));
      const ripple=Math.sin(phase*7+1.2*Math.sin(angle*3-r));
      const crest=Math.max(0,cross*.58+.24*ripple+.2*rand())**2;
      let x=eyeX+r*Math.cos(angle),z=eyeZ+r*Math.sin(angle);
      if(j>rings){
        // Traverse the four edges in the grid's exact coordinates.
        const side=Math.floor(i/sideSteps),along=(i%sideSteps)*spacing-rim;
        x=eyeX+[rim,-along,-rim,along][side];
        z=eyeZ+[along,rim,-along,-rim][side];
      }
      pos.push(x,surface(r),z);
      tint.copy(dark).lerp(blue,smooth(r,.9,3)).lerp(light,crest*.75*smooth(r,1,2.7))
        .multiplyScalar(.86+rand()*.23);
      if(r>4)tint.lerp(waterColour(outer,x,z),smooth(r,4,8));
      rgb.push(tint.r,tint.g,tint.b);
      if(j){
        const p=(j-1)*steps+i,q=(j-1)*steps+(i+1)%steps;
        if(j>1)indices.push(p,q,p+steps);
        indices.push(p+steps,q,q+steps);
      }
    }
  }
  const basin=new THREE.BufferGeometry();
  basin.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  basin.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
  basin.setIndex(indices);
  const whirl=new THREE.Mesh(basin,water);
  whirl.name='abyssal-sea';
  root.add(whirl);

  // Break the two long swells into narrow, uneven trails. Shorter glints
  // shear past them on a second layer moving faster towards the eye.
  const mist=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,toneMapped:false});
  const foam=[0,1].map(layer=>{
    const points:number[]=[],rgba:number[]=[],faces:number[]=[];
    for(let k=0;k<(layer?225:100);k++){
      const glint=layer&&k%3!==0;
      const r0=(layer?2.2:3.8)+rand()*(layer?5.75:5.2);
      const span=glint?.05+rand()*.26:layer?.42+rand()*.84:.68+rand()*1.7;
      const angle=k%3?rand()*TAU:Math.PI*(k%2)-3.2*Math.log(r0+.42)+.3+rand();
      const count=Math.max(3,Math.ceil(span*13));
      const width=glint?.022+rand()*.067:layer?.028+rand()*.064:.058+rand()*.23;
      const opacity=glint?.92:layer?.38+rand()*.45:.08+rand()*.34;
      tint.setHex(glint?0xc6ffff:layer?0x63e8f6:0x18a4cb);
      for(let i=0;i<=count;i++){
        const t=i/count,a=angle+t*span;
        const r=(r0+.42)*Math.exp(-t*span*.3125)-.42+.045*Math.sin(8*a+r0);
        const w=width*Math.sin(t*Math.PI)**.7*(.57+rand()*.71);
        const alpha=opacity*smooth(r,.98,2.7)*(1-smooth(r,5.1,8.15))*(.43+rand()*.57);
        for(const d of [r-w,r+w]){
          points.push(d*Math.cos(a),surface(d)+.021,d*Math.sin(a));
          rgba.push(tint.r,tint.g,tint.b,alpha);
        }
        if(i){
          const p=points.length/3-4;
          faces.push(p,p+2,p+1,p+1,p+2,p+3);
        }
      }
    }
    const ribbons=new THREE.BufferGeometry();
    ribbons.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    ribbons.setAttribute('color',new THREE.Float32BufferAttribute(rgba,4));
    ribbons.setIndex(faces);
    const spray=new THREE.Mesh(ribbons,mist);
    spray.name='Abyssal foam';spray.position.set(eyeX,0,eyeZ);spray.renderOrder=layer+1;
    root.add(spray);
    return spray;
  });
  return (t:number)=>{
    foam[0].rotation.y=-.21*t;foam[1].rotation.y=-.34*t;
  };
}

export const skyIslands=[
  [143.6,14,8.5,3.8],[161.6,31,5.71,2.66],[147,27.2,6.8,1.67],
  [18.2,51,8.3,2.7],[24.8,51.4,6.5,2.2],[13.9,56.6,4,1.43],[64.9,12,5.7,2.34],
];

export function makeStrait(root:THREE.Group,mat:THREE.Material,water:THREE.Material){
  const rand=mulberry32(932),sky=new GeoAcc();
  const turn=whirlpool(root,water);
  const raise=(x:number,z:number,y:number,r:number)=>{
    const n=10+Math.floor(r*2);
    const rings:V3[][]=[[],[],[],[]];
    const centre:V3=[x,y+.09,z],depth=Math.min(1.05+r*1.38,y-.87);
    const tip:V3=[x+r*(rand()-.5)*.49,y-depth,z+r*(rand()-.5)*.41];
    for(let k=0;k<n;k++){
      const theta=(k+rand()*.51)*TAU/n,rad=r*(.81+.36*rand());
      const u=rad*Math.cos(theta),v=rad*Math.sin(theta)*.82;
      const point=(s:number,h:number):V3=>[x+s*u,y-h,z+s*v];
      rings[0].push(point(1,rand()*.12-.05));
      rings[1].push(point(1.02,.14+rand()*.19));
      rings[2].push(point(.78+.26*rand(),depth*(.16+.16*rand())));
      rings[3].push(point(.25+rand()*.33,depth*(.32+rand()*.45)));
      if(k%3===1){
        const [a,b,c]=rings[2][k],s=.55+rand()*.55;
        sky.prim(UNIT.ico,a,b,c,s,1.37*s,s,0x938782,.3*rand(),theta);
        sky.prim(UNIT.cone4,a,b-s*.69,c,s*.73,s*1.46,s*.68,rand()<.33?0x73ccdf:0x686075,Math.PI,theta);
      }
      if(k%4===0){
        const size=(.42+rand()*.57)*Math.min(r,2);
        tree(sky,x+u*.73,y,z+v*.71,size,'valen',rand());
        tree(sky,x+u*.6-.31,y,z+v*.62-.23,size*.6,'eldren',.78);
      }else if(k%2===0){
        sky.prim(UNIT.ico,x+u*.8,y+.06,z+v*.83,.58,.51,.53,rand()>.48?0xb4a993:0x719534,.15,theta);
      }
    }
    for(let k=0;k<n;k++){
      const next=(k+1)%n;
      tri(sky,centre,rings[0][next],rings[0][k],k%3?0x87ae38:0xa5bf4c,.8+.38*rand());
      for(let i=0;i<3;i++){
        const upper=rings[i],lower=rings[i+1];
        const col=[0x687c35,k%3?0xb8aba1:0x918991,k%2?0x4c4559:0x635d6e][i];
        tri(sky,upper[k],upper[next],lower[k],col,.74+.46*rand());
        tri(sky,upper[next],lower[next],lower[k],col,.59+.53*rand());
      }
      tri(sky,rings[3][k],rings[3][next],tip,0x48455f,.7+.41*rand());
    }
    sky.prim(UNIT.ico,tip[0],tip[1]+.16,tip[2],.53,1.45,.49,0x76c3dd,0,.18,.14);
    for(let j=0;j<3;j++){
      const theta=rand()*TAU,s=.21+rand()*.26;
      sky.prim(UNIT.ico,x+r*Math.cos(theta),y-depth*.66+rand()*.53,z+r*Math.sin(theta),s,s*1.34,s,0x625f71,.42,theta);
    }
    // Pale bell towers with a weathered copper steeple and stone galleries.
    if(r>2.2){
      const h=r*.73;
      sky.prim(UNIT.cyl,x,y+.14,z,1.75,.34,1.75,0xb3a691);
      sky.box(x,y+h*.5,z,.87,h,.87,0xffe6bf);
      sky.box(x,y+h*.67,z,1.04,.14,1.04,0xb08c56);
      sky.box(x,y+h,z,1.16,.17,1.16,0xf6d8a3);
      for(const a of [-1,1]){
        sky.box(x+a*.437,y+h*.83,z,.04,h*.22,.27,0x483847);
        sky.box(x,y+h*.83,z+a*.437,.27,h*.22,.04,0x483847);
      }
      sky.prim(UNIT.cone4,x,y+h+.59,z,1.91,1.12,1.91,0x31697b,0,Math.PI/4);
      sky.prim(UNIT.ico,x,y+h+1.14,z,.22,.37,.22,0xffbd3f);
      sky.box(x-.47,y+.47,z+.14,1.05,.83,.81,0xead1a7);
      sky.prim(UNIT.prism,x-.51,y+1.12,z+.14,1,.58,1.23,0x39596b,0,Math.PI/2);
      sky.box(x-.72,y+.5,z+.55,.24,.41,.04,0x664335);
      sky.box(x-.72,y+.56,z+.58,.17,.21,.04,0xffbf32);
    }
  };
  const link=new THREE.TorusGeometry(.21,.061,4,8).toNonIndexed();
  const chain=(a:V3,b:V3)=>{
    const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b);
    const dir=B.clone().sub(A),side=new THREE.Vector3(-dir.z,0,dir.x).normalize();
    const sag=Math.min(3.54,dir.length()*.36);
    const curve=new THREE.QuadraticBezierCurve3(A,A.clone().lerp(B,.5).addScaledVector(new THREE.Vector3(0,1,0),-2*sag),B);
    const n=Math.ceil(curve.getLength()/.46);
    const scale=new THREE.Vector3(1.5,.93,1),transform=new THREE.Matrix4();
    for(let i=0;i<=n;i++){
      const t=i/n,axis=curve.getTangentAt(t);
      const normal=i%2?side.clone():side.clone().cross(axis);
      normal.applyAxisAngle(axis,.27);
      transform.makeBasis(axis,normal,axis.clone().cross(normal)).scale(scale).setPosition(curve.getPointAt(t));
      sky.add(link,transform,rand()<.12?0x739489:i%2?0xd7a052:0x996434,.1);
    }
  };
  for(const [x,z,y,r] of skyIslands)raise(x,z,y,r);
  chain([143.6,7.9,14],[151,8.6,19.5]);chain([147,6.2,27.2],[143.6,7.9,14]);
  chain([143.6,7.5,14],[136.2,3.3,20]);chain([18.2,7.7,51],[24.8,5.9,51.4]);
  chain([13.9,3.4,56.6],[18.2,7.7,51]);
  link.dispose();
  batch(root,sky,mat,'shattered-isles');
  const hull=ship().build();
  const moored:((t:number)=>void)[]=[];
  for(const p of destinations){
    if(p.kind!=='ship'||!p.position)continue;
    const boat=new THREE.Mesh(hull,mat);
    boat.name=p.id;
    boat.position.set(p.position[0],0,p.position[1]);
    boat.rotation.y=p.position[0]%2?.43:-.42;
    boat.scale.setScalar(.83);
    const phase=p.position[0];
    moored.push(t=>{
      boat.position.y=.052+.066*Math.sin(1.64*t+phase);
      boat.rotation.x=.071*Math.sin(1.15*t+phase);
      boat.rotation.z=.038*Math.cos(1.48*t+phase);
    });
    if(p.fieldId==='farlantern'){
      const cage=new GeoAcc();
      for(const y of [3.66,4.38])cage.prim(UNIT.cyl,.07,y,0,.94,.12,.94,0x9b6337);
      cage.prim(UNIT.cone,.07,4.59,0,1,.43,1,0x43645a);
      for(const dx of [-.26,.26])for(const dz of [-.26,.26])
        cage.box(.07+dx,4.02,dz,.055,.71,.055,0xc1964b);
      const lantern=new THREE.Mesh(cage.build(),mat);
      const signal=new THREE.Mesh(new THREE.IcosahedronGeometry(.32,1),new THREE.MeshBasicMaterial({color:0xffed88,toneMapped:false}));
      signal.name='Far Lantern signal';
      signal.position.set(.07,4.02,0);
      boat.add(lantern,signal);
      moored.push(t=>{
        const flash=Math.max(0,Math.cos(t*2.2))**6;
        signal.scale.setScalar(.66+.64*flash);
      });
    }
    root.add(boat);
  }
  const boats=[[53,110,1.27],[124,110,.93],[34,29,.77],[112,56,.64],[152,59,.57],[84,55,.48],[157,41,.54],
    [38,79,.96],[33,83.5,.66]].map(([x,z,k],i)=>{
    const vessel=new THREE.Mesh(hull,mat);
    vessel.scale.setScalar(k);vessel.castShadow=true;
    vessel.position.set(x,0,z);vessel.rotation.y=i%2?.33:2.89;
    root.add(vessel);
    return (t:number)=>{
      vessel.position.x=x+Math.sin(.14*t+i)*1.42;
      vessel.position.y=.08+.09*Math.sin(t*1.73+i);vessel.rotation.x=.08*Math.sin(t*1.19);
    };
  });
  return (t:number)=>{turn(t);for(const tick of boats)tick(t);for(const tick of moored)tick(t)};
}
