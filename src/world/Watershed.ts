import * as THREE from 'three/webgpu';
import { attribute, fract, mix, positionLocal, smoothstep, texture, time, vec2, vec3, vertexColor } from 'three/tsl';
import { hash2, mulberry32, vnoise } from '../core/math';
import { LOOK, NOISE_TEX, worldMat } from '../render/Look';
import { loft, tri, type V3 } from '../render/creatures/Sculpt';
import { GeoAcc, UNIT } from './Geo';
import { BRIDGE, FORD, MAP, MAP_HALF, cascadeHeight, riverX, roadDist } from './Layout';
import type { Terrain } from './Terrain';

/** RGBA holds depth, flow (two signed components), and local turbulence.
 * One texel per heightfield cell, sampled on its shared diagonal. */
export function shoreMap(terrain: Terrain, stones: number[], mill?: [number, number]) {
  const { N, step, half, heights } = terrain;
  const n=N-1, data=new Uint8Array(n*n*4);
  for (let j=0;j<n;j++) {
    const z=(j+.5)*step-half;
    const rx=riverX(z), dx=(riverX(z+1)-riverX(z-1))*.5;
    const speed=1/Math.hypot(dx,1);
    for (let i=0;i<n;i++) {
      const k=j*N+i, offset=(j*n+i)*4;
      const h=(heights[k+1]+heights[k+N])*.5;
      const depth=Math.max(0,Math.min(255,Math.round(-h*255/3.2)));
      const u=(i+.5)*step-half-rx;
      const current=Math.max(0,1-Math.abs(u)/12)*Math.min(1,depth/60)*speed;
      data[offset]=depth;
      data[offset+1]=Math.round(127.5+current*dx*127.5);
      data[offset+2]=Math.round(127.5+current*127.5);
    }
  }
  function eddy(x: number,z: number,rx: number,rz: number) {
    const a=(x+half)/step-.5, b=(z+half)/step-.5;
    for (let j=Math.max(0,Math.floor(b-rz));j<=Math.min(n-1,b+rz);j++) {
      for (let i=Math.max(0,Math.floor(a-rx));i<=Math.min(n-1,a+rx);i++) {
        const k=(j*n+i)*4+3;
        const foam=1-((i-a)/rx)**2-((j-b)/rz)**2;
        data[k]=Math.max(data[k],Math.round(255*foam));
      }
    }
  }
  if (BRIDGE.on) for(const t of [-1,1]) eddy(BRIDGE.x+t*7.5,BRIDGE.z+1,1.02,2.42);
  if (mill) eddy(mill[0],mill[1]+1.2,1.06,1.78);
  if (MAP.terrain.river && MAP.terrain.border>0) eddy(riverX(-MAP_HALF-50),-MAP_HALF-49,3.6,1.75);
  for(let i=0;i<stones.length;i+=9) {
    const r=stones[i+3];
    if (Math.abs(stones[i+1]) < r*.42) eddy(stones[i],stones[i+2],.72+r*.14,1+r*.24);
  }
  const map=new THREE.DataTexture(data,n,n,THREE.RGBAFormat);
  map.magFilter=map.minFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  return map;
}

/** Walk the terrain's actual zero contour. This follows painted shores,
 * ponds and estuaries too. Keep crossings and open boat lanes clear. */
export function shoreDetails(terrain: Terrain, batch: (x: number, z: number) => GeoAcc,
                             reed: (x: number, y: number, z: number, size: number, angle: number) => void) {
  const { N, heights: h, half, step } = terrain;
  const seed = MAP.terrain.seed;
  const rng = mulberry32(seed+9327);
  const snow = MAP.weather.precip === 'snow';
  function deposit(x: number, z: number) {
    if (Math.abs(z-BRIDGE.z)<7 || Math.abs(z-FORD.z)<9 || roadDist(x,z)<5) return;
    const cover = vnoise(x*.08,z*.07,seed+75);
    const a = batch(x,z);
    const tone = snow ? 0x728096 : cover > .47 ? 0x6f6457 : 0x9a8b71;
    if (cover > .51 || rng() < .14) {
      for (let j=0; j<3; j++) {
        const u = x + (rng()-.5)*1.7, v = z + (rng()-.5)*1.7;
        const size = (j===0 ? .47 : .17) * (.54+rng()*1.55);
        const y = terrain.heightAt(u,v);
        a.prim(UNIT.ico, u,y,v, size*1.4,size*.8,size, j===1?0x534e44:tone,rng()*.25,rng()*5);
      }
    }
    if (!snow && cover > .35 && cover < .84) {
      for (let j=0;j<4;j++) {
        const u=x+(rng()-.5)*2.7,v=z+(rng()-.5)*2.7,y=terrain.heightAt(u,v);
        if (y>-.21 && y<.57) reed(u,y-.08,v,.46+rng()*.63,rng()*6.28);
      }
    }
  }
  for (let j=1; j<N-1; j++) for (let i=1; i<N-1; i++) {
    const k = j*N+i;
    if (h[k]>2 || h[k]<-2.2) continue;
    const x = i*step-half,z=j*step-half;
    if ((h[k]<0)!==(h[k+1]<0)) deposit(x+step*h[k]/(h[k]-h[k+1]),z);
    else if ((h[k]<0)!==(h[k+N]<0)) deposit(x,z+step*h[k]/(h[k]-h[k+N]));
  }
}

// The falls share one draw on both render backends, with a separate
// attribute for spray so the falling water remains anchored to the ledge.
function cascadeMaterial() {
  const m = new THREE.MeshLambertNodeMaterial({ side: THREE.DoubleSide });
  const spray = attribute('spray','vec2');
  const clock = time.mul(LOOK.waterAnim).mul(LOOK.ice.mul(-.88).add(1));
  const u = fract(clock.mul(1.1).add(spray.y));
  const lift = u.mul(u.oneMinus()).mul(spray.x).mul(4);
  // Spray follows a short parabolic arc before falling below the surface.
  m.positionNode = positionLocal.add(vec3(0,lift,u.mul(spray.x).mul(1.9)));
  const uv = vec2(positionLocal.x.mul(.072),positionLocal.y.mul(.008).add(clock.mul(.071)));
  const streaks: any = texture(NOISE_TEX, uv);
  // Faster narrow ribbons over the main sheet, breaking into white water at impact.
  const ribbons = texture(NOISE_TEX,vec2(positionLocal.x.mul(.19).add(streaks.r.mul(.06)),
    positionLocal.y.mul(.021).add(clock.mul(.29))));
  const foam = smoothstep(.25,.87,streaks.r).mul(.42)
    .add(smoothstep(.44,.82,ribbons.g).mul(.26))
    .add(smoothstep(0,4,positionLocal.y).oneMinus().mul(.32));
  m.colorNode = mix(vertexColor().rgb, vec3(.88,.97,1), foam);
  m.emissiveNode = LOOK.mid.mul(foam).mul(.11);
  return m;
}

/** The surveyed upper river starts on a high shelf. Split the spillway
 * around stone ribs and widen the curtain as it falls to the plunge pool. */
export function headwaters(site?:{x:number;z:number;top:number}) {
  const source = new THREE.Group();
  const z = site?.z ?? -MAP_HALF-59, x = site?.x ?? riverX(z), top = site?.top ?? cascadeHeight();
  const channel = site ? () => site.x : riverX;
  const key = MAP.terrain.seed;
  const rocks = new GeoAcc(), water = new GeoAcc();
  const seed = mulberry32(key+561);
  const frost = MAP.weather.precip === 'snow';
  // Inclined, jointed buttresses. Slope breaks catch moss, packed snow
  // and the occasional pine rather than making a wall of vertical poles.
  for (const side of [-1,1]) {
    for (let j=0; j<9; j++) {
      const dx=side*(10+j*3.1),dz=seed()*6-4;
      const h = top*(.93+seed()*.31)-j*.9;
      const tone = j%2 ? 0x54535a : 0x696567;
      const width=5+seed()*3.6;
      const rings = [[-2,1.2,5],[h*.32,1,3],[h*.5,.96,0],[h*.56,.75,-2],[h*.83,.72,-3],[h,.47,-4]];
      const strata = rings.map(([y,r,d]) => Array.from({length:7},(_,k): V3=>{
        const angle=(k+seed()*.29)*Math.PI*2/7;
        return [x+dx+Math.sin(angle)*width*r+side*(1-y/h),
          y+(seed()-.5)*2.7,z+dz+Math.cos(angle)*width*r*1.39+d];
      }));
      loft(rocks,strata,(_,n)=>n.y>.6 ? (frost?0xc6d5e0:0x748042) : n.y<-.04 ? 0x3b414b : tone,{capEnd:true});
      if (j%3===2) {
        for (let n=0;n<4;n++) {
          const u=x+dx+(seed()-.5)*5,v=z+dz-4+(seed()-.5)*5,tall=5+seed()*6;
          rocks.prim(UNIT.cone,u,h+tall*.31,v,tall*.46,tall,tall*.46,frost?0x6b8292:0x294a39);
        }
      }
      for (let k=0;k<3;k++) {
        const size = 3+seed()*6;
        rocks.prim(UNIT.ico,x+dx+seed()*3,1,z+8+seed()*7,size,size*1.1,size, tone,seed(),seed());
      }
    }
  }
  const shape = [[-29,1],[-4,1],[0,1],[1.8,.993],[3.8,.948],[5.5,.83],[7,.59],[8.1,.3],[9,-.04]];
  for (let i=0;i<19;i++) {
    const shift = (i-9)*.78;
    const hue = hash2(i,1,key)>.59 ? 0xb4dae7 : 0x629db6;
    const point = (j: number,k: number): V3 => {
      const [dz,h] = shape[j];
      const edge = shift+(k-.5)*.79;
      const rib = hash2(i+k,4,key)-.5;
      return [channel(z+dz) + edge*(1+.16*(1-h)), top*h+rib*.28, z+dz+rib*2];
    };
    for (let j=0;j<shape.length-1;j++) {
      const a=point(j,0),b=point(j,1),c=point(j+1,1),d=point(j+1,0);
      tri(water,a,d,c,hue); tri(water,a,c,b,hue);
    }
  }
  const spray: number[] = Array(water.vertexCount*2).fill(0);
  for (let j=0;j<92;j++) {
    const u=channel(z+9)+(seed()-.5)*14, v=z+8+seed()*3;
    const size=.25+seed()*1.04;
    water.prim(UNIT.ico,u,-size*.47,v,size*1.4,size,size,0xc6e0e8);
    const h=seed()*2.65+.22, phase=seed();
    while (spray.length < water.vertexCount*2) spray.push(h,phase);
  }
  const geo = water.build();
  geo.setAttribute('spray',new THREE.Float32BufferAttribute(spray,2));
  geo.boundingSphere!.radius += 6;
  source.add(new THREE.Mesh(rocks.build(),worldMat), new THREE.Mesh(geo,cascadeMaterial()));
  source.name = 'River headwaters';
  return source;
}
