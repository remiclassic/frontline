import * as THREE from 'three/webgpu';
import { GeoAcc } from '../../world/Geo';

type V = THREE.Vector3;
const p = (x:number,y:number,z:number)=>new THREE.Vector3(x,y,z);
const ivory=0xe3dcd1, limestone=0xb1a494, chalk=0xf9f4ee, shale=0x635e66, flint=0x706869;

/** Each bone is a series of irregular polygonal cross sections. Orienting the
 * faces from the centre also lets us reflect the skull for the southern cape. */
class Bones {
  geometry=new GeoAcc();
  private normal=new THREE.Vector3();
  private edge=new THREE.Vector3();
  private color=new THREE.Color();

  private face(a:V,b:V,c:V,inside:V,tint:number,value=1){
    const e=this.edge, n=this.normal.subVectors(b,a).cross(e.subVectors(c,a));
    if(n.lengthSq()<1e-12)return;
    if(n.dot(e.subVectors(a,inside))<0){n.negate();[b,c]=[c,b]}
    n.normalize();
    const color=this.color.set(tint).multiplyScalar(value);
    const {pos,nor,col}=this.geometry;
    for(const v of [a,b,c]){
      pos.push(v.x,v.y,v.z);
      nor.push(n.x,n.y,n.z);
      col.push(color.r,color.g,color.b);
    }
  }

  shell(rings:V[][],tint:number,shade=.82){
    const centres=rings.map(row=>row.reduce((a,v)=>a.add(v),p(0,0,0)).divideScalar(row.length));
    for(let i=1;i<rings.length;i++){
      const a=rings[i-1],b=rings[i], n=a.length;
      const interior=centres[i-1].clone().lerp(centres[i],.5);
      for(let j=0;j<n;j++){
        const k=(j+1)%n;
        const gain=THREE.MathUtils.lerp(shade,1,(i-1)/Math.max(1,rings.length-2));
        this.face(a[j],a[k],b[j],interior,tint,gain);
        this.face(a[k],b[k],b[j],interior,tint,gain*.94);
        if(i===1)this.face(a[j],a[k],centres[0],interior,tint,shade);
        if(i===rings.length-1)this.face(b[j],b[k],centres[i],interior,tint);
      }
    }
  }

  /** Bent polygonal horns. The shoulder is deliberately broad at the root,
   * becoming a blade with an asymmetric bevel as it approaches the point. */
  thorn(base:V,bend:V,tip:V,width:number,tint:number,depth=1,curved=false){
    const axis=tip.clone().sub(base).normalize();
    const side=p(-axis.z,0,axis.x);
    if(side.lengthSq()<.001)side.set(1,0,0);
    side.normalize().multiplyScalar(width);
    const up=side.clone().cross(axis).multiplyScalar(depth);
    const section=(c:V,r:number)=>[
      c.clone().addScaledVector(up,r),
      c.clone().addScaledVector(up,.16*r).addScaledVector(side,.93*r),
      c.clone().addScaledVector(up,-.76*r).addScaledVector(side,.52*r),
      c.clone().addScaledVector(up,-.83*r).addScaledVector(side,-.64*r),
      c.clone().addScaledVector(up,.26*r).addScaledVector(side,-.95*r),
    ];
    const root=base.clone().addScaledVector(axis,-width*.84);
    const rings=[Array<V>(5).fill(root),section(base,1),section(bend,curved?.71:.58)];
    if(curved){
      const bow=bend.clone().sub(base.clone().lerp(tip,.5));
      rings.push(section(bend.clone().lerp(tip,.5).addScaledVector(bow,.23),.35));
    }
    rings.push(Array<V>(5).fill(tip));
    this.shell(rings,tint,.23);
  }
}

/** Local coordinates start at the hooked end of the beak. A deep gap
 * between the dental arch and braincase keeps the silhouette legible. */
function skull(b:Bones,origin:V,angle:number,size:number){
  const back=p(Math.cos(angle),0,Math.sin(angle)).multiplyScalar(size);
  const side=p(-back.z,0,back.x);
  const at=(x:number,y:number,z:number)=>{
    const a=origin.clone().addScaledVector(back,x).addScaledVector(side,z);
    a.y+=y*size;
    return a;
  };
  const ring=(x:number,y:number,w:number,h:number)=>[
    at(x,y+h,0),at(x,y+h*.68,w*.68),at(x,y+.02*h,w),
    at(x,y-h*.71,w*.78),at(x,y-h,w*.24),at(x,y-h,-w*.24),
    at(x,y-h*.71,-w*.78),at(x,y+.02*h,-w),at(x,y+h*.68,-w*.68),
  ];
  b.shell([ring(.07,-.33,.12,.3),ring(.66,.06,.74,.67),ring(1.9,.45,1.1,.81),
    ring(3.1,.8,1.39,1.13),ring(4.6,.78,1.78,1.44),ring(5.95,.56,1.82,1.53),
    ring(7,.29,1.52,1.17)],ivory);
  b.thorn(at(.52,.03,0),at(.01,-.75,0),at(.42,-2.35,.02),.45*size,ivory,1.1,true);
  b.thorn(at(.4,.24,0),at(2.44,1.53,0),at(5.35,2.32,0),.61*size,chalk,.78);
  for(const s of [-1,1]){
    const point=(x:number,y:number,z:number)=>at(x,y,s*z);
    const spike=(a:V,c:V,d:V,r:number,t:number,f=1)=>b.thorn(a,c,d,r*size,t,f,true);
    // Roof and floor of a long, pointed socket. Keep the eye just proud
    // of the surface so the amber glint survives the overview camera.
    const hollow=(x:number,y:number,z:number,w:number,h:number)=>[
      point(x,y+h,z),point(x,y+.7*h,z+w*.8),point(x,y,z+w),
      point(x,y-.75*h,z+w*.68),point(x,y-h,z),point(x,y,z-w),
    ];
    b.shell([hollow(2.24,.78,1.21,0,0),hollow(3.17,1.05,1.53,.68,.73),
      hollow(3.95,1.32,1.63,.75,.77),hollow(5.31,1.67,2.11,0,0)],0x271d1b);
    b.shell([hollow(2.84,1.08,2,0,0),hollow(3.39,1.29,2.17,.22,.37),
      hollow(3.74,1.46,2.24,.24,.33),hollow(4.33,1.81,2.28,0,0)],0xffbc32);
    b.shell([hollow(3.42,1.36,2.37,0,0),hollow(3.56,1.39,2.37,.12,.37),
      hollow(3.73,1.42,2.37,0,0)],0x1d1313);
    b.shell([hollow(3.25,1.46,2.3,0,0),hollow(3.39,1.55,2.28,.13,.14),
      hollow(3.5,1.57,2.29,0,0)],0xfff5ca,1.25);
    b.shell([hollow(.24,.12,.51,0,0),hollow(.8,.39,.7,.31,.24),
      hollow(1.45,.77,.87,0,0)],0x392a27);
    spike(point(.52,.4,.56),point(.96,.84,.59),point(1.93,1.33,.69),.18,ivory);
    spike(point(.87,.17,.73),point(3.68,.46,1.94),point(6.55,.73,3.16),.56,ivory,.69);
    spike(point(1.21,-.18,.57),point(3.7,-.03,1.42),point(6.95,-.68,2.52),.46,limestone);
    // Heavy ridged eyebrows sweep back into a crown of split antlers.
    spike(point(1.84,.95,.62),point(3.88,2.12,1.54),point(6.23,3.34,1.86),.76,chalk,.86);
    spike(point(2.32,1.11,1.17),point(3.85,2.22,2.07),point(6.31,3.1,2.83),.42,ivory);
    spike(point(4.45,1.22,1.22),point(6.61,2.57,2.25),point(9.56,4.15,2.8),.97,ivory);
    spike(point(4.24,1.13,1.38),point(6.7,1.94,2.59),point(8.98,1.59,3.33),.72,0x948a86,.93);
    spike(point(4.91,.66,1.44),point(7.42,1.6,3.07),point(10.26,.93,4.41),.74,chalk);
    spike(point(4.39,.12,1.26),point(6.74,.38,2.88),point(8.25,-.48,4.61),.83,ivory,.96);
    spike(point(3.28,-.13,1.22),point(5.18,-.52,1.98),point(6.52,-1.12,3.51),.48,ivory);
    // Thin, slightly curled points under the arch, with open space between them.
    for(let j=0;j<8;j++){
      const x=.5+j*.58,z=.49+Math.min(j,4)*.215, y=-.39+.055*j;
      const length=(j===0||j===2?2.05:1.69)-j*.079;
      spike(point(x,y+.27,z),point(x-.09,y-.47*length,z+.22),
        point(x+.32,y-length,z+.29),.235,j%2?ivory:chalk,.92);
    }
  }
  for(let i=0;i<4;i++){
    const x=1.55+i*1.22,y=.72+.26*i;
    b.thorn(at(x,y,0),at(x+.35,y+1.14,0),at(x+1.04,y+2.09+.42*i,0),(.34+.085*i)*size,chalk,1.2,true);
  }
}

/** The clock-face around each section follows the bend of the spine. */
function ridge(b:Bones,knots:V[],radii:number[],count:number,kind:'north'|'south'|'reef'){
  const curve=new THREE.CatmullRomCurve3(knots);
  const reef=kind==='reef',south=kind==='south';
  // Space the plates by distance along the arc, packing them closer
  // on the thin tips of the claws than on the shoulders.
  const spacing=[0];
  for(let i=1;i<knots.length;i++){
    const stride=Math.max(.81,(radii[i]+radii[i-1])*.5);
    spacing.push(spacing[i-1]+knots[i].distanceTo(knots[i-1])/stride);
  }
  const section=(progress:number)=>{
    const d=spacing[spacing.length-1]*progress;
    let i=0;
    while(i<spacing.length-2&&d>spacing[i+1])i++;
    const blend=(d-spacing[i])/(spacing[i+1]-spacing[i]);
    const t=(i+blend)/(knots.length-1);
    const f=curve.getTangent(t),right=p(-f.z,0,f.x).normalize(),up=right.clone().cross(f);
    const c=curve.getPoint(t);
    const r=THREE.MathUtils.lerp(radii[i],radii[i+1],blend);
    return (length:number,y:number,z:number)=>c.clone().addScaledVector(f,length*r)
      .addScaledVector(up,y*r).addScaledVector(right,z*r);
  };
  const trunk=Array.from({length:count+1},(_,i)=>{
    const at=section(i/count);
    return Array.from({length:9},(_,j)=>{
      const theta=j*Math.PI*2/9+i%2*.19;
      // The buried lengths sink into the shelf. Only the two large
      // arches expose the underside of the vertebrae above the sea.
      const h=Math.cos(theta);
      return at(0,(reef&&h<0?1.79:.87)*h,Math.sin(theta));
    });
  });
  b.shell(trunk,reef?shale:flint);
  for(let i=0;i<count;i++){
    const t=(i+.29)/count,at=section(t);
    const size=at(0,0,0).distanceTo(at(0,0,1));
    const scale=1+.12*Math.sin(2.37*i+1);
    const horn=(a:V,c:V,d:V,r:number,tint:number,f=1,curved=false)=>b.thorn(a,c,d,r*size,tint,f,curved);
    const stone=reef?0xbdb5a7:i%3===1?0xbeb5b0:0xdad2ca;
    // Shingles over the spine overlap the broad basal joint of each rib.
    horn(at(-.38,.61,0),at(.15,.91,0),at(1.3,.91,0),.74,stone,.66);
    if(reef&&i%3===1){
      horn(at(-.14,.72,0),at(.4,1.21,0),at(1.74,1.56,0),.23,ivory,1.16,true);
    }else if(!reef){
      horn(at(-.04,.87,0),at(.44,1.36,0),at(1.2,1.95*scale,0),.33,chalk,1.12,true);
    }
    for(const s of [-1,1]){
      const near=south?s===-1:s===1;
      horn(at(-.26,.5,.58*s),at(.35,.82,.96*s),at(1.33,.61,1.22*s),.59,stone,.76,true);
      horn(at(-.14,.29,.78*s),at(.45,.24,1.09*s),at(1.25,-.37,1.19*s),.48,i%2?0xaca29d:0x93898a,1.47);
      if(reef){
        horn(at(-.25,.16,.72*s),at(.46,-.24,1.07*s),at(1.41,-1.12,1.46*s),.33,stone,1,true);
      }else if(near&&south){
        const reach=THREE.MathUtils.lerp(2.35,1.61,THREE.MathUtils.smoothstep(t,.55,.92));
        horn(at(-.24,.06,.73*s),at(.19,-.51,1.05*s),at(.57,-1.14,1.29*s),.38,flint,1.25);
        horn(at(-.24,.51,.74*s),at(.23,-.19,.68*reach*s),at(1.51,-1.31,reach*s*scale),.47,ivory,1.17,true);
      }else{
        horn(at(-.24,.06,.73*s),at(.21,-.53,1.1*s),at(.63,-1.13,1.19*s),.43,flint,1.25);
        horn(at(-.13,.52,.63*s),at(.46,.95,1.18*s),at(1.39,.81,1.61*s*scale),.3,ivory,1,true);
      }
    }
  }
}

/** The necks turn into opposing shoulders. The wing spars surface again
 * at the coast, where they split into long talons beyond the cliffs. */
export function addWardens(root:THREE.Group,material:THREE.Material){
  const b=new Bones();
  ridge(b,[p(94.37,7.09,15.15),p(98.07,7.64,13.84),p(102.6,7.84,13.15),p(107.84,7.12,13.44),
    p(111.93,5.8,15.56),p(114.12,4.06,18.63),p(114.22,2.93,21.53),p(112.43,1.1,24.43),p(109.91,.24,26.9)],
    [1.56,2.03,2.39,2.57,2.75,2.97,2.97,2.27,1.17],14,'north');
  skull(b,p(88.67,7.04,17.03),-.33,1.085);
  ridge(b,[p(114.8,2.96,20.12),p(118.4,2.9,21.35),p(122.1,2.61,24.73),
    p(127.12,1.66,27.1),p(129,1.34,28)],[1.83,1.64,1.23,1.32,1.16],8,'reef');

  ridge(b,[p(102.37,4.88,103.35),p(97.27,4.74,102.22),p(91.57,4.01,102.46),
    p(86.02,3.2,101.59),p(81.89,2.85,99.18),p(78.96,2.81,95.63),
    p(75.52,2.14,91.69),p(71.9,1.46,90.14),p(68,1.1,90.48)],
    [1.59,2.04,2.28,2.24,2.12,2.02,1.87,1.46,.93],15,'south');
  skull(b,p(108.11,4.31,104.54),Math.PI+.19,1.046);
  ridge(b,[p(74,1.35,90.75),p(68.2,1.48,90.64),p(63.9,1.93,88.39),
    p(60.11,1.72,86.21),p(54.3,.62,84.21)],[1.12,1.45,1.42,1.38,.63],10,'reef');

  ridge(b,[p(127.81,1.17,27.2),p(134.69,2.21,30.96),p(140.9,2.24,32.01),
    p(145.84,2.14,33.98),p(150.16,1.89,36.65),p(152.66,.93,38.74)],[1.16,1.78,2.14,1.88,1.37,.78],12,'reef');
  b.thorn(p(151.29,1.61,37.1),p(153.76,1.28,39.21),p(155.03,-.14,42.02),1.27,ivory,1.44,true);
  ridge(b,[p(136.1,1.74,31.23),p(139.05,1.81,35.7),p(141.7,1.04,38.22)],[1.84,1.53,.71],5,'reef');
  b.thorn(p(140.5,1.73,36.7),p(142.71,1.27,38.66),p(143.82,-.17,40.64),1.14,ivory,1.29,true);

  ridge(b,[p(146.45,.77,45.41),p(152.38,1.98,49.1),p(156,2.47,54.3),p(156.9,1.96,59.7),
    p(155.73,.95,64.14)],[.79,1.53,2.09,1.78,.89],12,'reef');
  b.thorn(p(156.37,1.82,62.35),p(155.79,1.22,65.42),p(154.62,-.22,66.65),1.34,ivory,1.32,true);
  b.thorn(p(156.91,1.62,57.34),p(159.45,1.66,60.79),p(159.42,-.17,65.27),1.52,ivory,1.44,true);
  ridge(b,[p(50,.92,40.1),p(46.09,1.79,42.13),p(40.6,1.91,45.62),p(37.44,1.56,49.47),
    p(36.75,.96,51.39)],[.82,1.25,1.49,1.23,.83],9,'reef');
  b.thorn(p(37.11,1.31,50.11),p(36.41,1.37,52.91),p(36.35,-.18,55.3),1.12,ivory,1.38,true);
  b.thorn(p(39.83,1.53,45.37),p(36.63,1.65,47.66),p(34.86,-.21,51.51),1.21,ivory,1.4,true);
  b.thorn(p(40.54,2.21,45.43),p(39.8,2.98,43.25),p(41.72,3.36,40.72),.94,ivory,1.26,true);
  const fossil=new THREE.Mesh(b.geometry.build(),material);
  fossil.name='Worldwarden ridges';
  fossil.castShadow=fossil.receiveShadow=true;
  root.add(fossil);
}
