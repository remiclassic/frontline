import type { GeoAcc } from '../../world/Geo';
import type { FOX } from './Fox';
import { fine, loft, shade, type V3 } from './Sculpt';

export type LongTail = 'fox' | 'otter' | 'beaver' | 'squirrel';
// Distance back, rise, half-width, half-depth and twist at each station.
// The cross sections turn with the tangent, including the return inside Acorn's curl.
type Station = [number, number, number, number, number?];
const sweeps: Record<LongTail, { path: Station[]; joints: number[] }> = {
  squirrel: {
    joints:[3,6],
    path:[[0,0,.056,.062],[.172,.043,.081,.093],[.294,.172,.103,.113],[.318,.328,.117,.127],
      [.29,.504,.132,.15],[.317,.657,.145,.161],[.403,.774,.15,.157],[.568,.821,.152,.146],
      [.698,.749,.135,.121],[.726,.609,.112,.098],[.649,.525,.086,.073],[.557,.545,.056,.045],[.531,.617,.009,.008]],
  },
  beaver: {
    joints:[3],
    path:[[0,0,.066,.057],[.109,-.162,.073,.058,.24],[.173,-.325,.081,.049,.46],
      [.26,-.447,.086,.039,.7],[.347,-.484,.12,.036,.96],[.495,-.479,.151,.037,1.1],
      [.656,-.404,.14,.036,1.2],[.745,-.338,.093,.027,1.21],[.788,-.295,.032,.012,1.22]],
  },
  otter: {
    joints:[2,5],
    path:[[0,0,.083,.08],[.099,-.124,.081,.076],[.162,-.237,.072,.07],
      [.222,-.398,.068,.061],[.311,-.527,.058,.052],[.435,-.585,.043,.044],[.589,-.55,.029,.031],[.67,-.457,.011,.012]],
  },
  fox: {
    joints:[2,4],
    path:[[0,0,.052,.06],[.109,-.131,.093,.101],[.204,-.254,.114,.131],
      [.352,-.36,.137,.164],[.515,-.442,.127,.151],[.632,-.517,.106,.128],
      [.728,-.622,.071,.083],[.8,-.73,.012,.016]],
  }
};

export function tailJoint(id:LongTail, parent:number):V3 {
  const {path,joints} = sweeps[id];
  const [z,y] = path[joints[parent]], [z0,y0] = path[parent ? joints[parent-1] : 0];
  return [0,y-y0,z-z0];
}

export function tailLengths(id:LongTail) {
  return sweeps[id].joints.map((_,i)=>Math.hypot(...tailJoint(id,i)));
}

/** Section centers and outer radii in the same bone space as the tail mesh. */
export function tailSections(id:LongTail, part:number): [y:number,z:number,radius:number][] {
  const {path,joints}=sweeps[id];
  const first=part?joints[part-1]:0, last=joints[part]??path.length-1;
  const [z0,y0]=path[first];
  return path.slice(first,last+1).map(([z,y,w,h])=>[y-y0,z-z0,Math.max(w,h)]);
}

// Width beyond the shared joint, at each of the five paddle stations.
const paddles={
  broad:[.15,.19,.19,.15,.076],
  diamond:[.108,.195,.118,.061,.009],
  tapered:[.126,.112,.083,.049,.012],
};
export function sweepTail(a:GeoAcc,id:LongTail,part:number,p:typeof FOX) {
  const {path,joints}=sweeps[id];
  const first=part ? joints[part-1] : 0, last=joints[part] ?? path.length-1;
  const [z0,y0]=path[first], paddle=id==='beaver'&&part===1;
  const shape=paddle?p.style?.paddle:undefined;
  const n=fine()? (id==='squirrel'?12:10) : 5;
  const rows:V3[][]=[];
  for(let i=first;i<=last;i++) {
    const [z,y,radius,h,twist=0]=path[i];
    // Preserve the animated joint seam at the base of the paddle.
    const w=shape&&shape!=='classic'&&i>first?paddles[shape][i-first-1]:radius;
    const before=path[Math.max(0,i-1)], after=path[Math.min(i+1,path.length-1)];
    const angle=Math.atan2(after[1]-before[1],after[0]-before[0]);
    const row:V3[]=[];
    // Each side covers half the bend. The thicker brush and curl need
    // more overlap than the otter to stay closed through a 0.4 rad turn.
    const overlap=Math.max(.018,Math.max(w,h)*.22);
    const end=i===first&&part>0?-overlap:i===last&&last<path.length-1?overlap:0;
    for(let j=0;j<n;j++){
      const t=j*2*Math.PI/n;
      const u=w*Math.sin(t), v=h*Math.cos(t);
      const x=u*Math.cos(twist)-v*Math.sin(twist), r=u*Math.sin(twist)+v*Math.cos(twist);
      const along=end+(id==='fox' && i===5 ? .045*Math.cos(t*5):0);
      row.push([x, y-y0+r*Math.cos(angle)+along*Math.sin(angle), z-z0-r*Math.sin(angle)+along*Math.cos(angle)]);
    }
    rows.push(row);
  }
  loft(a,rows,(c,normal)=>{
    if (paddle) {
      const lattice=Math.floor((c.z+c.y)*19)+Math.floor((c.z-c.y)*19);
      return Math.abs(normal.x)<.41?0x764734:lattice%2?0x432926:0x53332a;
    }
    if (id==='fox' && part===2) return c.z>.092 ? (normal.y<-.4?p.whiteD:p.white) : p.fur;
    if (id==='squirrel') {
      if(part===2 && c.y<-.085) return p.furD;
      return normal.y>.6?shade(p.furL,1.15):normal.x>.55?p.furL:normal.x<-.38?0xc3602a:p.fur;
    }
    return normal.y>.45?p.furL:normal.y<-.46?p.furD:p.fur;
  },{capStart:!part,capEnd:last===path.length-1});
}
