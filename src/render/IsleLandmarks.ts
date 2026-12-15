import { Color } from 'three/webgpu';
import { UNIT, type GeoAcc } from '../world/Geo';
import { fin, loft, ring, tri, type V3 } from './creatures/Sculpt';

const gold = 0xffc353;

/** Local +Z faces the valley. Feet extend into the turf so a tilted shelf
 * still supports its skyline. All details share the island's draw. */
export function landmark(a: GeoAcc, kind: 'keep' | 'gate' | 'spire', accent: number) {
  // Bright facets are picked up by the island material even at night.
  const glow = new Color(accent);
  const emission = 3 / (Math.max(glow.r, glow.g, glow.b) || 1);
  glow.multiplyScalar(emission);

  if (kind === 'keep') {
    // A long hall with four staggered, flared turrets and a forked pennant.
    a.box(0,.032,0,.44,.27,.14,0xb08167)
      .prim(UNIT.prism,0,.198,0,.165,.09,.42,0xa1322a,0,Math.PI/2);
    for (const [x,z,w,h,peak] of [[.036,-.045,.079,.327,.546],[-.215,-.013,.057,.183,.32],
      [.218,.012,.061,.215,.368],[-.092,.075,.05,.253,.41]]) {
      const tier = (y:number,r:number) => ring('y',[x,y,z],r,r,6);
      const eaves = tier(h,w*1.31);
      loft(a,[tier(-.11,w),tier(h-.033,w),eaves],p => p.y < h-.033 ? 0xe0bc8c : gold);
      for (let i=0;i<eaves.length;i++)
        tri(a,eaves[(i+1)%eaves.length],eaves[i],[x,peak,z],0xc53728);
      if (h>.2) a.box(x,h-.075,z+w,.024,.052,.012,glow);
    }
    a.box(.036,.56,-.045,.011,.132,.011,gold);
    for (const y of [.552,.623])
      fin(a,[.036,y,-.045],[.036,.588,-.045],[.19,y,-.022],.007,0xc53728);
  } else if (kind === 'gate') {
    // Two broken voussoirs curve inward, leaving daylight over the jewel.
    for (const s of [-1,1]) {
      const profiles = [[.145,.297,-.12,-.12],[.179,.259,.232,.232],[.16,.28,.259,.259],
        [.153,.266,.302,.345],[.107,.211,.377,.46],
        s<0 ? [.036,.065,.417,.563] : [.096,.163,.386,.531]];
      const arc = profiles.map(([inner,outer,y,h]):V3[] => [
        [s*inner,y,.069],[s*outer,h,.069],[s*outer,h,-.069],[s*inner,y,-.069],
      ]);
      loft(a,arc,p=>p.y>.232 && p.y<.259 ? gold : p.y>.32 ? 0x797585 : 0x49405a,{capEnd:true});
      fin(a,[s*.182,.238,.071],[s*.257,.238,.071],[s*.219,.06,.077],.007,gold);
    }
    const jewel = ring('y',[0,.254,0],.077,.053,4);
    for (let i=0;i<4;i++) {
      const p = jewel[i], q = jewel[(i+1)%4];
      tri(a,q,p,[0,.388,0],accent,emission);
      tri(a,p,q,[0,.12,0],accent,emission*.62);
    }
  } else {
    // A fan of cleaved crystals. Offset shoulders break the straight line
    // between dark stone and luminous tips.
    const glass = new Color(0x302756).lerp(new Color(accent),.36).getHex();
    for (const [x,z,tip,h,r] of [[.008,-.03,.087,.628,.102],[-.096,-.023,-.282,.446,.077],
      [.113,.03,.287,.341,.063],[-.048,.091,-.122,.238,.055],[.065,.086,.117,.183,.041]]) {
      const base = ring('y',[x,-.107,z],r*.87,r*.87,4);
      const shoulder = ring('y',[x+(tip-x)*.72,h*.68,z],r,r,4,{lift:i=>i%2 ? .07*h : -.07*h});
      loft(a,[base,shoulder],(_,n)=>n.x>0 ? glass : 0x373559);
      for (let i=0;i<4;i++)
        tri(a,shoulder[(i+1)%4],shoulder[i],[tip,h,z],accent,emission*(i%2 ? 1 : .55));
    }
  }
}
