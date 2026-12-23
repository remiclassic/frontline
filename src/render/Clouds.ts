import * as THREE from 'three/webgpu';
import { dot, mix, normalWorld, smoothstep, vec3, vertexColor, normalize, positionWorld, cameraPosition, max, pow } from 'three/tsl';
import { mulberry32 } from '../core/math';
import { LOOK } from './Look';
import type { Region } from './Atmosphere';

// Altitude, span and rise, in fractions of distance to the cloud.
// Long windblown shelves over the passes, tall thunderheads by the sea.
const weatherBanks = {
  meadow: [.17,.19,.24], forest:[.19,.23,.25], marsh:[.13,.25,.21],
  sea:[.14,.22,.29], frost:[.24,.21,.18], sand:[.19,.15,.13],
  cinder:[.18,.25,.3], city:[.19,.2,.21],
};

/** A chain of billows with low, nearly level bases and irregular rising crowns.
 * One opaque pass behind the landscape. The higher cirrus layer moves separately. */
export function cloudGeometry(sky:Region|'kingsfall' = 'meadow') {
  const orchard = sky === 'kingsfall';
  const random = mulberry32(orchard ? 3607 : 1227);
  const banks: number[][] = [];
  if (orchard) {
    // Frame the eastward road. The shorter bank at right leaves an
    // opening between the abbey and wisteria for the early morning sun.
    banks.push(
      [-.96,.21,.21,.19],[-.65,.34,.23,.24],[-.36,.37,.2,.29],
      [-.09,.133,.185,.197],[.35,.145,.14,.112],[.61,.22,.225,.265],[.93,.23,.24,.23],
    );
    for(let i=0;i<12;i++){
      banks.push([1.29+i*.335,.14+random()*.23,.18+random()*.085,.13+random()*.21]);
    }
  } else {
    const [base, span, rise] = weatherBanks[sky];
    for (let i=0;i<17;i++) {
      // Two low saddles leave room for morning and late afternoon light.
      const low = i===0 || i===5;
      const angle = .555 + i*Math.PI*2/17 + (random()-.5)*.096;
      const width = (i===16 || i===1 || i===4 || i===6) ? Math.min(span,.19) : span;
      banks.push([angle,low ? .115 : base + random()*.17,
        width*(.79+.37*random()), low ? .117 : rise*(.48+.85*random())]);
    }
  }
  const sphere = new THREE.IcosahedronGeometry(1,1);
  const puff = sphere.getAttribute('position');
  const pos:number[]=[], normals:number[]=[], colors:number[]=[];
  for(const [angle,base,span,rise] of banks){
    const x=Math.cos(angle), z=Math.sin(angle), r=1410+random()*260;
    const summit=random()*.68-.34;
    // Keep each wisp anchored to a larger mass. Spend the silhouette
    // budget on the banks rising above the market, behind the islands.
    const lobes = Array.from({length:7}, (_,j) => {
      const u=(j-3)*.29+(random()-.5)*.08, bulk=Math.max(.22,1-Math.abs(u-summit)*.86);
      return { u:u*span, width:span*((orchard ? .236 : .305)+bulk*.154), height:rise*bulk*(.38+random()*.23) };
    });
    const count = orchard ? (angle<1.2 ? 26 : 10) : 18;
    for(let j=0;j<count;j++){
      const {u,width,height}=lobes[j%7];
      const fringe=j>=7, scale=fringe ? .24+random()*.34 : 1;
      const center=u+(fringe ? (random()-.5)*width*1.4 : 0);
      const w=width*scale, h=height*scale;
      const lift=base+height*(fringe ? .35+random()*(orchard ? .96 : .73) : .58);
      const depth=1-random()*.018-(fringe ? width*(orchard ? .76 : .59) : 0);
      const phase=j*5.1+angle*22;
      for(let k=0;k<puff.count;k++){
        const a=puff.getX(k), b=puff.getY(k), c=puff.getZ(k);
        // Wind combs the crests. Sample in local space, so shared corners
        // displace together and the distant outlines never crack in motion.
        const fold=(Math.sin(5*a+4*c+phase)*.107+Math.cos(6*b-3*c+phase)*.075)*(orchard ? 1 : .72);
        const t=center+w*(a*(1+fold)+b*.19);
        const d=depth-w*c*(.85+fold);
        const y=lift+h*(b*(b<0 ? .54 : 1)+fold);
        pos.push(r*(x*d-z*t),r*y,r*(z*d+x*t));
        // Smooth the lobes with radial normals while retaining the crisp
        // outer contour. The common cloud shader shades the crests in peach.
        // At the joins shade the whole bank as one mass. Keep smaller
        // folds on the rolling crest, with a shared lavender underside.
        const level=(y-base)/rise;
        const up=orchard ? b : b*.71+level-.29;
        normals.push(-x*c-z*a,up+fold*1.35,-z*c+x*a);
        colors.push(.33+.39*up+.61*level+fold,0,0);
      }
    }
  }
  sphere.dispose();
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  return geo;
}

export function cloudBanks() {
  const geo=cloudGeometry();
  const m=new THREE.MeshBasicNodeMaterial({fog:false});
  const dir=normalize(positionWorld.sub(cameraPosition));
  const incidence=dot(normalWorld,LOOK.sunDir);
  const high=vertexColor().r.mul(.47).add(incidence.mul(.39)).add(.26);
  const rim=pow(max(dot(dir,LOOK.sunDir),0),10).mul(LOOK.sunVis);
  const light=mix(vec3(.73,.82,1).mul(LOOK.cloudShade), LOOK.cloudCol.mul(1.4), smoothstep(.18,.91,high));
  const sun=max(dot(dir,LOOK.sunDir),0);
  m.colorNode = light.mul(LOOK.storm.mul(-.46).add(1))
    .add(LOOK.sunCol.mul(rim).mul(.49)).add(LOOK.lightning.mul(.8))
    .add(LOOK.sunCol.mul(pow(sun,310)).mul(LOOK.sunVis).mul(1.73));
  const banks = new THREE.Mesh(geo,m);
  banks.frustumCulled=false;
  banks.renderOrder=9;
  return banks;
}
