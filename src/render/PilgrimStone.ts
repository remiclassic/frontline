import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from 'three/webgpu';
import { mulberry32, smoothstep } from '../core/math';

// Flat stone faces, clipped corners and a narrow bevel at the joints.
// RG encode the bevel slope, B the tone and A the height of each stone.
let paving: DataTexture | undefined;
export function pilgrimStone() {
  if (paving) return paving;
  const n = 512, mask = n-1, random = mulberry32(45913);
  const data = new Uint8Array(n*n*4), heights = new Float32Array(n*n);
  // Each course has its own width, offset and number of stones. Jitter the
  // boundaries on both sides of a joint together so they never overlap.
  const rows = Array.from({length:16}, () => ({
    offset:random(), count:9+Math.floor(5*random()), edge:(random()-.5)*.23,
    cuts:Array.from({length:13}, () => (random()-.5)*.41),
    value:Array.from({length:13}, () => random()),
  }));
  const pack = (v:number) => Math.round(Math.min(1,Math.max(0,v))*255);
  for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
    // Undulate a whole joint together. Separate per-stone offsets would
    // leave holes in the mortar, especially at the repeating tile boundary.
    const i = y*n+x, u=x/32+.052*Math.sin(y*Math.PI*12/n+x*Math.PI*6/n);
    let row = Math.floor(u);
    if (u-row < rows[row&15].edge) row--;
    else if (u-row > 1+rows[(row+1)&15].edge) row++;
    const course = rows[row&15], count = course.count;
    const v = y/n*count+course.offset+.074*(u-row-.5)*Math.sin((row&15)*2.18);
    let col = Math.floor(v);
    if (v-col < course.cuts[(col+count)%count]) col--;
    else if (v-col > 1+course.cuts[(col+1)%count]) col++;
    const id = (col+count)%count, stone = course.value[id];
    const a = Math.min(u-row-course.edge,1+rows[(row+1)&15].edge-(u-row));
    const b = Math.min(v-col-course.cuts[id],1+course.cuts[(id+1)%count]-(v-col))*16/count;
    const edge = Math.min(a,b,(a+b-.097-stone*.134)*.71);
    const bevel = smoothstep(.008,.103,edge);
    heights[i] = bevel*.77;
    data[i*4+2] = pack((.365+.293*stone)*(.37+.63*bevel));
    data[i*4+3] = pack(bevel);
  }
  for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
    const i = y*n+x;
    data[i*4] = pack(.5+.58*(heights[y*n+((x-1)&mask)]-heights[y*n+((x+1)&mask)]));
    data[i*4+1] = pack(.5+.58*(heights[((y-1)&mask)*n+x]-heights[((y+1)&mask)*n+x]));
  }
  paving = new DataTexture(data,n,n);
  paving.wrapS = paving.wrapT = RepeatWrapping;
  paving.magFilter = LinearFilter;
  paving.minFilter = LinearMipmapLinearFilter;
  paving.anisotropy = 4;
  paving.generateMipmaps = true;
  paving.needsUpdate = true;
  return paving;
}
