import * as THREE from 'three/webgpu';
import { GeoAcc, UNIT } from './Geo';
import { MAP, WORLD_HALF, passAt, seaAt } from './Layout';
import { hash2, vnoise, TAU, lerp, smoothstep, clamp } from '../core/math';
import { tri, type V3 } from '../render/creatures/Sculpt';
import { worldMat } from '../render/Look';

// Profiles read left to right, from pass to pass. Asymmetric glacial horns,
// paired summits and long shoulders give the skyline a sense of direction.
const crests = [
  [.42,.47,.58,.56,.66,.71,.83,1,.88,.74,.69,.75,.65,.52,.49,.46,.42],
  [.42,.48,.64,.68,.62,.65,.58,.53,.58,.74,.85,.90,.73,.61,.57,.46,.42],
  [.42,.54,.73,.91,.79,.69,.65,.74,.86,.76,.70,.67,.56,.50,.46,.44,.42],
  [.42,.46,.51,.55,.54,.58,.72,.74,.70,.61,.62,.54,.51,.56,.51,.47,.42],
];

// Radii and elevation fractions along the slope. The closer terrace has a
// band of steep, exposed rock between the lower and upper forest.
const near = [[-27,0], [12,.37], [46,.51], [56,.76], [82,.8], [112,.9], [135,1], [226,.32]];
const far = [[64,0], [134,.29], [195,.46], [229,.51], [272,.59], [316,.66], [353,.75],
  [396,.84], [427,.9], [459,.96], [483,1], [566,.29]];
const sectors = 16, stride = 30, count = stride * sectors;

// A wide glacial saddle lets the low afternoon sun reach the capital.
// Bearings are relative to the north road. Heights are metres at the summit.
const crownSkyline = [
  [-70,315],[-54,237],[-49,263],[-45,171],[-40,132],[-35,176],[-31,246],
  [-28,231],[-24,321],[-21,298],[-16,388],[-14,366],[-13,373],[-10,302],
  [-5,260],[3,232],[10,321],[14,282],[17,303],[23,399],[25,352],[27,376],
  [32,244],[34,282],[39,208],[43,257],[48,175],[54,238],[67,320]
];
function royalPass(angle:number) {
  const i=crownSkyline.findIndex(p=>p[0]>=angle);
  if(i<1)return 310;
  const [l,a]=crownSkyline[i-1], [r,b]=crownSkyline[i];
  return lerp(a,b,(angle-l)/(r-l));
}

function relief(farther: boolean) {
  const { seed, border, dunes } = MAP.terrain;
  const key = seed + (farther ? 414 : 365);
  const carved = MAP.id!=='warcamp' && MAP.id!=='kingsfall' && MAP.id!=='frostfall';
  const hot = !!dunes;
  const north = MAP.weather.precip === 'snow';
  const humid = MAP.vegetation.treeA === 'jungle' || MAP.vegetation.treeA === 'palm';
  const alpine = north || MAP.vegetation.treeA === 'pine' || MAP.vegetation.treeA === 'fir';
  const scale = farther ? clamp(165 + border * 2.64, 200, 445) : clamp(64 + border * 1.32, 80, 188);
  const height = scale * (hot ? .81 : 1);
  const steps = farther ? far : near;
  const crown = steps.length - 2;
  const grid: V3[][] = [];
  for (let i = 0; i < count; i++) {
    const theta = TAU * (i + (hash2(i,1,key)-.5)*.38) / count;
    const dx = Math.sin(theta), dz = Math.cos(theta);
    const edge = WORLD_HALF / Math.max(Math.abs(dx), Math.abs(dz));
    const sea = seaAt(dx*edge,dz*edge);
    const mass = vnoise(4.5*dx,4.5*dz,key);
    const rib = vnoise(16*dx,16*dz,key+1);
    const crag = vnoise(41*dx,41*dz,key+2);
    const cut = .5 - Math.abs(vnoise(28*dx,28*dz,key+3)-.5);
    // Vary the extent of the massifs and keep the same fold all the way
    // down to the valley. A cut in a ridge continues as a gully below it.
    const u = i*8/count + mass*.18 + hash2(0,0,key) + .02;
    const profile = crests[(Math.floor(u) + key) & 3];
    const s = (u % 1)*16, a = Math.floor(s);
    let elevation = lerp(profile[a],profile[a+1],s-a) * (.78 + .32*mass) + (crag-.5)*.065;
    if (!farther) elevation = .25 + .53*mass + .24*rib + .075*crag;
    if (hot || humid) elevation = .22 + .63*smoothstep(.42,.73,elevation) + .064*rib + .025*crag;
    // Fold the upper ridge into spurs with steep flanks. The incision runs
    // down the whole cliff, then tapers away into the wooded foothills.
    const fold = carved ? Math.abs(crag*2-1)-.29 + (cut-.27)*.92 : 0;
    if (carved) {
      const cutDepth = hot ? .12 : humid ? .095 : alpine ? .18 : .15;
      elevation += cutDepth * fold * smoothstep(.25,.64,elevation);
      if (farther && alpine) elevation += .083*smoothstep(.58,.9,elevation);
    }
    // Open sea between isolated offshore headlands.
    const island = .43*smoothstep(.5,.82,mass) * smoothstep(.14,.57,rib);
    const land = lerp(1, island, sea);
    const pass = passAt(dx*edge,dz*edge);
    let heightHere = height*land*(farther ? 1.12-.14*pass : 1-.51*pass);
    if(MAP.id==='warcamp'){
      const angle=Math.atan2(dx,-dz)*180/Math.PI;
      const weight=1-smoothstep(53,67,Math.abs(angle));
      const top=farther?royalPass(angle)+29*(crag-.5)+16*(rib-.5):
        Math.max(56,royalPass(angle)*.39+44*(rib-.5)+18*(crag-.5));
      heightHere=lerp(heightHere,top/elevation,weight);
    }
    const row: V3[] = [];
    for (let j = 0; j < steps.length; j++) {
      const [radius,f] = steps[j], scatter = hash2(i,j,key+21)-.5;
      const taper = Math.sin(Math.PI*f);
      const fault = .14*(rib-.5) + .13*(crag-.5) - .13*(cut-.28) + fold*.12;
      const terrace = hot || humid ? (f>.72 ? .14 : -.062) * taper : 0;
      const h = (elevation * (f+terrace) + (fault + scatter*.032)*taper) * heightHere;
      // Ease the rectangular boundary into a rounded ridge. The small
      // tangential shift fans out the lower ends of each spur.
      const round = lerp(edge, WORLD_HALF*1.18, f*(farther ? .93 : .31));
      const r = round + radius + (mass-.5)*(farther?107:58)*f + ((rib-.5)*34 - fold*(farther?69:21))*taper + 9*scatter;
      const slide = (mass-.5)*(1-f)*(farther ? 120 : 22) + scatter*(farther ? 6 : 2);
      row.push([dx*r+dz*slide, h - (j===0?19:5), dz*r-dx*slide]);
    }
    grid.push(row);
  }
  return { grid, crown, height, key, hot, north, humid, alpine, carved };
}

/** Forest silhouettes at distances above the last regular tree LOD. Each
 * is a solid four-sided crown with an off-axis tip, rooted in a face. */
function grove(a: GeoAcc, p: V3, q: V3, r: V3, i: number, j: number, band: ReturnType<typeof relief>) {
  const { key, hot, north, humid } = band;
  if (hot || p[1] < 7 || q[1] < 7 || r[1] < 7) return;
  const cover = vnoise(p[0]*.017,p[2]*.017,key+11);
  if (cover < .24) return;
  const n = Math.min(2, Math.floor(cover*2.8));
  for (let k=0;k<n;k++) {
    const s = hash2(i*5+k,j,key+7), t = hash2(i*5+k,j,key+8)*(1-s);
    const x = p[0]*s + q[0]*t + r[0]*(1-s-t);
    const y = p[1]*s + q[1]*t + r[1]*(1-s-t) - 1.9;
    const z = p[2]*s + q[2]*t + r[2]*(1-s-t);
    const n0 = hash2(i*5+k,j,key+9), h = 7+n0*10, w = h*(humid ? .38 : .199);
    const tone = north ? 0x6c8590 : MAP.id==='oakheart' && s>.77 ? 0xb56b30 : humid ? 0x174a3f : s>.7 ? 0x495c38 : 0x1e4237;
    const tip: V3 = [x+n0-.5, y+h, z+s-.5];
    const base: V3[] = [[x-w,y,z],[x,y,z+w],[x+w,y,z],[x,y,z-w]];
    for (let d=0;d<4;d++) tri(a,base[d],base[(d+1)%4],tip,tone,.73+s*.38);
  }
}

/** A hill town follows one end of a high pass. Foundations extend into the
 * slope. The far landmarks share roof, stone and banner colours by region. */
function town(a: GeoAcc, p: V3, key: number, hot: boolean, north: boolean) {
  const [x,y,z] = p;
  if (y < 50) return;
  const wall = hot ? 0xd99a57 : north ? 0xa6b4ce : 0xb7ad95;
  const roof = hot ? 0xe2ae56 : north ? 0x334365 : 0x643431;
  const cloth = hot ? 0xf4942c : north ? 0x416aa8 : 0x9e2232;
  const yaw = Math.atan2(x,z);
  const world = (u:number,v:number) => [x+Math.cos(yaw)*u+Math.sin(yaw)*v, z-Math.sin(yaw)*u+Math.cos(yaw)*v];
  const side = hash2(5,1,key)>.5 ? 1 : -1;
  for (let k=-2;k<=2;k++) {
    const [tx,tz] = world(k*12, -7 + Math.abs(k)*3);
    const top = y + (k===side ? 35 : k===0 ? 25 : 13 + hash2(k,4,key)*7);
    const radius = k===side?11:7;
    a.prim(UNIT.cyl6,tx,top-33,tz,radius,66,radius,wall);
    a.prim(UNIT.cyl6,tx,top,tz,radius+2,3,radius+2,wall);
    a.prim(hot?UNIT.dome:UNIT.cone,tx,top+(hot?1.5:9),tz,radius+2,hot?12:16,radius+2,roof);
    if (k===side) {
      a.box(tx,top+17,tz,.5,17,.5,0x3c3539);
      a.box(tx+4,top+23,tz,8,4,.36,cloth);
    }
    if (k<2) a.box(tx+Math.cos(yaw)*6, y-3, tz-Math.sin(yaw)*6,13,24,4,wall,0,yaw);
  }
  for (let k=0;k<9;k++) {
    const [cx,cz]=world(k*7-28,-12-8*hash2(k,3,key));
    const level=y-4+hash2(k,2,key)*11;
    a.box(cx,level-20,cz,5.7,40,7,wall,0,yaw);
    a.prim(UNIT.prism,cx,level+2,cz,6.5,4,8,roof,0,yaw);
  }
}

/** Separate frustum-cullable sectors, all using the same material, no
 * shadow pass. Keep them outside gameplay distance culling as the summits
 * rise above the atmospheric layer even when their valleys are in mist. */
export function mountainRanges() {
  const ranges = new THREE.Group();
  ranges.name = 'Highlands';
  const bands = [relief(false), relief(true)];
  for (let sector = 0; sector < sectors; sector++) {
    const a = new GeoAcc();
    for (const [layer,band] of bands.entries()) {
      const { grid, crown, height, key, hot, north, humid, alpine, carved } = band;
      const line = (north ? .48 : MAP.id==='warcamp' ? .57 : .69)*height;
      for (let i=sector*stride;i<(sector+1)*stride;i++) {
        const col = grid[i], next = grid[(i+1)%count];
        // One extra break in exposed high crests. Share it between both
        // faces of the ridge to keep a closed silhouette from every bearing.
        const left=col[crown], right=next[crown], split=hash2(i,5,key+6);
        let spur: V3 | undefined;
        if (carved && layer && split>.36 && Math.min(left[1],right[1])>height*.48) {
          const t=.25+.51*hash2(i,6,key+6);
          const step=hot ? .022 : alpine ? .057 : .039;
          spur=[lerp(left[0],right[0],t), lerp(left[1],right[1],t)+height*step*(split-.6)*2,
            lerp(left[2],right[2],t)];
        }
        for (let j=0;j<=crown;j++) {
          const p=col[j], q=col[j+1], r=next[j], s=next[j+1];
          const sample = hash2(i,j,key);
          const tone = (mid: THREE.Vector3, n: THREE.Vector3) => {
            const drift = clamp(n.y,0,1);
            if (carved && MAP.id==='emberfall') return drift>.68 ? 0x9b5948 : drift>.34 ? 0x643848 : 0x37283d;
            if (hot) {
              const bed = Math.floor(mid.y*.069 + .7*Math.sin(mid.x*.022)) % 4;
              return drift>.69 ? 0xe3a361 : [0x874049,0xb15230,0xcc7247,0x914043][Math.max(0,bed)];
            }
            if (!layer) {
              if (north && drift>.48) return 0xa9c0d9;
              if (drift>.52) return humid ? 0x3a7156 : drift>.76 ? 0x778042 : 0x3d594b;
              return drift>.25 ? 0x666073 : 0x474655;
            }
            // Snow follows shelves and branching couloirs below the summit.
            const edge = line + (sample-.5)*height*.064 + (0.52-drift)*height*.34;
            if ((alpine || MAP.id==='warcamp') && mid.y > edge) return drift>.55 ? 0xfff3e2 : 0xb3c1df;
            if (humid) return drift>.56 ? 0x34584b : 0x394a55;
            return drift>.73 ? 0x85829a : drift>.42 ? 0x645f7b : 0x454964;
          };
          const shade = carved ? .81 + sample*.34 : .88 + sample*.22;
          if (spur && j===crown-1) {
            tri(a,p,q,spur,tone,shade); tri(a,p,spur,r,tone,shade); tri(a,r,spur,s,tone,shade);
          } else if (spur && j===crown) {
            tri(a,p,q,spur,tone,shade); tri(a,spur,q,s,tone,shade); tri(a,r,spur,s,tone,shade);
          } else if (sample>.5) {
            tri(a,p,q,r,tone,shade); tri(a,r,q,s,tone,shade);
          } else {
            tri(a,p,q,s,tone,shade); tri(a,p,s,r,tone,shade);
          }
          if (!layer && j!==2 && j>0 && j<crown) {
            grove(a,p,q,sample>.5?r:s,i,j,band);
            grove(a,r,sample>.5?q:p,s,i,j+11,band);
          }
        }
        if (!layer && (i===61 || i===188 || i===324 || i===427)) town(a,col[crown],key+i,hot,north);
      }
    }
    const mesh = new THREE.Mesh(a.build(), worldMat);
    mesh.matrixAutoUpdate = false;
    ranges.add(mesh);
  }
  return ranges;
}
