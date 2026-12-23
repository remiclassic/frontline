import type { Object3D } from 'three/webgpu';
import type { ArmSupport } from './Arm';
import type { moves } from './WeaponMoves';

// Poses in view space. Pitch, yaw, roll (radians), grip centre (cm),
// support release and fingertip travel towards the nose (cm).
const poses = {
  show:   [.06,1.15, .07, 12,-3,-64, .04,0],
  close:  [.02,1.03, .34, 10,-2,-55, .47,2],
  tip:    [.37, .86, .22, 13,-8,-67, .17,1],
  salute: [.66, .61, .12, 11,-9,-71, .03,0],
  sky:    [.49,1.09,-.57, 17,-8,-72, .69,4],
  dive:   [-.38,.82,-.4,  10, 4,-68, .72,4],
  bow:    [-.2,1.13, .12, 16, 1,-70, .12,0],
  low:    [.08, .81,-.33, 10,-12,-73,.03,0],
  rise:   [.16, .95, .38, 13, 2,-66, .83,3],
  pop:    [.31,1.19,-.18, 14, 3,-66, 1,  2],
  catch:  [.05,1.09,-.08, 12,-8,-66, 0,  0],
  knock:  [.19,1.05, .13, 12,-3,-64, .02,0],
  wind:   [-.05,.98, .38, 12,-6,-66, .94,1],
  fan:    [.11, .93, .12, 17,-3,-63, 1,  9],
  cuff:   [.25, .68, .75,  8,-6,-60, .72,0],
  edge:   [.11, .86,1.31, 13,-5,-65, .51,3],
  over:   [.04,1.18,-1.3, 14,-4,-69, .56,2],
  pour:   [-.2,1.03,-.92, 12, 1,-69, .85,6],
  bank:   [.22,1.22, .71, 18,-5,-73, .24,2],
  keel:   [.13,1.22,-.73, 16,-4,-70, .17,0],
  left:   [.06,1.21,-.21,  4,-4,-76, .25,1],
  right:  [.16, .59, .17, 21,-5,-67, .39,2],
  peek:   [.13, .36, .54,  7,-6,-62, .09,0],
  thrust: [.09, .49,-.07, 11,-4,-82, .01,0],
  tuck:   [.11, .84,-.46,  5,-6,-59, .43,1],
  lock:   [.02,1.27, .01, 17,-3,-71, 0,  0],
  skim:   [-.09,.79,-.12, 18, 1,-63, .66,7],
  trail:  [.27,1.12,-.28,  8,-5,-74, .74,8],
} as const;

type Cue = readonly [percent:number, pose:keyof typeof poses];
type Motif = 'fox'|'wings'|'comet'|'sun'|'orbit'|'leaf'|'crown'|'tide'|'bloom'|
  'chime'|'snow'|'spark'|'fang'|'antler'|'storm'|'drake'|'moon';
function act(motif:Motif,color:number,accent:number,...beats:Cue[]){
  return {motif,color,accent,beats};
}
type Sidearm='pistol'|'copperhead'|'silverclaw'|'pebble'|'minnow'|'rosehip'|'brassjack'|'bluejay';
type LongGun=Exclude<keyof typeof moves,Sidearm>;

// Time is a percentage of the shared inspection clock. The accent is the
// instant the ornament lifts off. The entrance and exit belong to WeaponTracks.
export const inspections = {
  rifle: act('fox',0xffac48,34,[22,'show'],[30,'wind'],[34,'knock'],[40,'wind'],[44,'knock'],[57,'trail'],[68,'catch'],[75,'tip']),
  vanguard: act('crown',0xffcf62,39,[22,'peek'],[34,'low'],[43,'pop'],[55,'bank'],[62,'lock'],[74,'salute']),
  ashguard: act('spark',0xff7241,36,[24,'edge'],[36,'pour'],[49,'fan'],[57,'knock'],[72,'tuck']),
  suncrest: act('sun',0xffbf28,31,[22,'low'],[34,'show'],[49,'sky'],[59,'bank'],[75,'close']),
  northstar: act('orbit',0x6eeaff,35,[22,'peek'],[35,'salute'],[47,'sky'],[61,'trail'],[74,'show']),
  redoubt: act('crown',0xff9061,43,[24,'right'],[35,'bank'],[43,'lock'],[49,'catch'],[58,'lock'],[76,'thrust']),
  kingtide: act('tide',0x37cfff,32,[21,'dive'],[34,'rise'],[47,'pour'],[61,'sky'],[75,'catch']),
  foxglove: act('bloom',0xff76bc,36,[25,'cuff'],[36,'close'],[51,'fan'],[59,'tuck'],[70,'bank']),
  tamarack: act('leaf',0x75de76,29,[21,'salute'],[32,'bank'],[48,'bow'],[62,'skim'],[74,'tip']),
  sandlark: act('wings',0xffd574,39,[23,'skim'],[31,'dive'],[41,'pop'],[50,'trail'],[63,'right'],[73,'keel']),
  jetty: act('tide',0x40eac3,42,[24,'thrust'],[37,'tuck'],[44,'rise'],[56,'left'],[73,'pour']),
  brassrook: act('crown',0xf4a532,32,[22,'right'],[32,'lock'],[42,'rise'],[51,'catch'],[61,'left'],[72,'lock']),

  ironwood: act('leaf',0xc1e85b,38,[24,'low'],[38,'knock'],[49,'cuff'],[59,'show'],[75,'bow']),
  cairn: act('spark',0xf4ad70,40,[22,'bow'],[33,'rise'],[40,'catch'],[46,'knock'],[61,'lock'],[75,'low']),
  highpass: act('snow',0xb2e8ff,31,[22,'tuck'],[37,'sky'],[51,'salute'],[63,'trail'],[76,'low']),
  mariner: act('tide',0x3de7fe,30,[22,'keel'],[37,'bank'],[53,'pour'],[68,'cuff'],[75,'show']),
  oathkeeper: act('crown',0xffdf75,39,[22,'close'],[39,'salute'],[55,'salute'],[69,'bow'],[76,'lock']),
  dunestag: act('antler',0xffa342,33,[21,'dive'],[34,'tip'],[41,'low'],[51,'sky'],[66,'bank'],[75,'catch']),

  carbine: act('fang',0xffc64d,32,[22,'tuck'],[32,'thrust'],[40,'close'],[52,'pop'],[61,'over'],[72,'catch']),
  thornstrike: act('leaf',0xaaff63,40,[22,'bank'],[33,'wind'],[40,'knock'],[48,'trail'],[55,'thrust'],[72,'keel']),
  blackthorn: act('bloom',0xb896ff,30,[23,'edge'],[37,'show'],[45,'over'],[54,'pour'],[69,'close']),
  skiff: act('tide',0x53e7ff,37,[22,'bow'],[31,'low'],[38,'rise'],[46,'catch'],[54,'pop'],[66,'skim'],[75,'right']),
  cloudpine: act('leaf',0x80f5bd,35,[21,'low'],[36,'pop'],[48,'edge'],[57,'bank'],[67,'fan'],[75,'lock']),
  swift: act('wings',0x70d7ff,33,[21,'peek'],[30,'right'],[40,'trail'],[50,'dive'],[61,'sky'],[72,'tuck']),

  smr: act('wings',0xffdd69,31,[22,'low'],[30,'pop'],[38,'catch'],[47,'rise'],[54,'cuff'],[62,'trail'],[72,'lock']),
  pdw: act('fang',0xff9061,41,[21,'close'],[31,'peek'],[40,'edge'],[48,'bank'],[59,'over'],[68,'catch'],[76,'knock']),
  foxfire: act('fox',0x52ffd4,33,[22,'pour'],[33,'pop'],[43,'tuck'],[53,'trail'],[62,'peek'],[73,'fan']),
  pipit: act('wings',0xff9e62,35,[22,'bow'],[29,'tip'],[35,'bow'],[41,'tip'],[48,'low'],[58,'pop'],[72,'keel']),
  brine: act('tide',0x36dbde,39,[22,'cuff'],[31,'edge'],[43,'pour'],[52,'skim'],[63,'fan'],[71,'knock']),
  tunnelrat: act('spark',0xfbaa48,33,[21,'peek'],[32,'dive'],[40,'low'],[49,'right'],[56,'thrust'],[65,'tuck'],[74,'pop']),

  dmr: act('wings',0x88dfff,37,[24,'salute'],[38,'dive'],[45,'thrust'],[56,'tip'],[72,'trail']),
  longwatch: act('orbit',0xffcf72,31,[21,'right'],[37,'show'],[54,'left'],[61,'left'],[74,'peek']),
  frostline: act('snow',0x4cdfff,43,[21,'keel'],[36,'lock'],[43,'knock'],[51,'fan'],[63,'trail'],[73,'bow']),
  treeline: act('leaf',0x92ff90,34,[24,'low'],[34,'left'],[51,'skim'],[63,'tip'],[73,'salute']),
  bellspire: act('chime',0xffc052,32,[21,'bow'],[32,'salute'],[44,'tip'],[56,'sky'],[71,'catch']),
  sunhawk: act('sun',0xff9d35,38,[22,'bank'],[38,'sky'],[48,'trail'],[59,'dive'],[70,'thrust'],[76,'tip']),

  warden: act('antler',0x8ffbad,35,[22,'thrust'],[35,'lock'],[51,'bank'],[66,'salute'],[76,'tip']),
  snowblind: act('snow',0xaadcff,32,[24,'sky'],[38,'pour'],[50,'bow'],[58,'fan'],[72,'close']),
  whisper: act('moon',0xb6acff,27,[21,'tuck'],[35,'close'],[47,'close'],[64,'trail'],[76,'keel']),
  sundial: act('sun',0xffba40,30,[21,'edge'],[37,'bank'],[52,'show'],[65,'keel'],[75,'over']),
  belfry: act('chime',0xffdb83,34,[21,'bank'],[34,'keel'],[48,'bank'],[60,'keel'],[70,'lock']),
  seaglass: act('tide',0x46fbd6,40,[22,'peek'],[34,'skim'],[43,'close'],[55,'keel'],[70,'trail']),

  lmg: act('crown',0xffc34e,42,[23,'low'],[35,'wind'],[42,'knock'],[51,'lock'],[64,'thrust'],[76,'catch']),
  oakhammer: act('leaf',0xffa14a,38,[22,'tip'],[30,'rise'],[38,'catch'],[44,'knock'],[56,'sky'],[67,'catch'],[76,'show']),
  foghorn: act('chime',0x74fff7,31,[22,'low'],[33,'tip'],[42,'tip'],[49,'low'],[60,'salute'],[74,'right']),
  mountaincat: act('fang',0xffbc65,38,[22,'tuck'],[33,'low'],[42,'thrust'],[53,'trail'],[65,'cuff'],[74,'lock']),
  locust: act('wings',0xc7ff56,34,[22,'catch'],[34,'rise'],[45,'catch'],[54,'rise'],[64,'left'],[75,'low']),
  riveter: act('spark',0xff993d,30,[23,'wind'],[30,'knock'],[36,'wind'],[42,'knock'],[48,'wind'],[54,'knock'],[71,'fan']),

  ironfang: act('fang',0xff6053,38,[23,'bow'],[38,'sky'],[47,'catch'],[54,'tip'],[68,'thrust'],[76,'low']),
  oxcart: act('spark',0xffc168,36,[23,'right'],[36,'catch'],[48,'left'],[56,'catch'],[71,'bank']),
  grandfir: act('leaf',0x52eca2,34,[22,'low'],[39,'salute'],[51,'bank'],[65,'keel'],[76,'lock']),
  breakwater: act('tide',0x43c4ff,39,[21,'thrust'],[32,'tip'],[39,'catch'],[49,'lock'],[63,'rise'],[76,'bow']),
  avalanche: act('snow',0xc4f5ff,35,[24,'sky'],[35,'tip'],[43,'bow'],[50,'low'],[57,'knock'],[65,'catch'],[76,'show']),
  sandstorm: act('orbit',0xfaa446,29,[22,'left'],[36,'rise'],[50,'right'],[61,'low'],[73,'left']),

  thunderbark: act('storm',0xffbb4e,35,[21,'low'],[29,'wind'],[35,'knock'],[42,'sky'],[52,'catch'],[61,'tip'],[75,'tuck']),
  downpour: act('tide',0x53baff,34,[23,'salute'],[35,'pour'],[49,'fan'],[61,'bow'],[71,'rise']),
  boarbell: act('chime',0xff9664,43,[23,'bow'],[35,'tuck'],[43,'thrust'],[51,'sky'],[65,'keel'],[74,'catch']),
  drift: act('snow',0x8dedff,28,[22,'right'],[40,'skim'],[57,'left'],[68,'trail'],[76,'tip']),
  doorkeeper: act('crown',0xffc95b,31,[23,'wind'],[31,'knock'],[38,'wind'],[45,'knock'],[60,'thrust'],[72,'left']),
  dustdevil: act('orbit',0xffac58,34,[21,'tuck'],[33,'edge'],[46,'pop'],[58,'over'],[69,'low'],[77,'tip']),

  kingsguard: act('crown',0xffc945,38,[22,'low'],[38,'lock'],[47,'lock'],[58,'salute'],[73,'bow']),
  starfall: act('comet',0x7ddcff,32,[21,'peek'],[33,'sky'],[45,'trail'],[55,'bow'],[64,'catch'],[73,'knock']),
  cindercone: act('spark',0xff6025,41,[23,'bow'],[31,'catch'],[37,'low'],[45,'pop'],[56,'tip'],[74,'pour']),
  dewburst: act('tide',0x4aefff,36,[22,'skim'],[30,'wind'],[36,'knock'],[49,'sky'],[62,'fan'],[73,'catch']),
  moonpool: act('moon',0x9da5ff,31,[22,'keel'],[39,'show'],[56,'rise'],[70,'bank'],[77,'tip']),
  flarefin: act('comet',0xff8445,35,[22,'dive'],[35,'pop'],[47,'sky'],[59,'pour'],[70,'skim']),
  sunshard: act('sun',0xffdb45,40,[21,'bow'],[34,'cuff'],[40,'knock'],[52,'bank'],[62,'fan'],[75,'keel']),
  briarstar: act('bloom',0xf696ed,36,[22,'low'],[36,'bank'],[47,'keel'],[55,'trail'],[66,'rise'],[75,'catch']),

  beastbreaker: act('fang',0xff9437,40,[22,'sky'],[34,'bow'],[40,'catch'],[49,'knock'],[59,'thrust'],[74,'bank']),
  frostfang: act('snow',0x73faff,37,[23,'edge'],[37,'keel'],[46,'thrust'],[54,'tuck'],[67,'fan'],[76,'lock']),
  stormwing: act('storm',0x85a4ff,32,[22,'pour'],[34,'sky'],[45,'bank'],[54,'keel'],[67,'trail'],[76,'catch']),
  stonemaw: act('fang',0xffc17d,42,[21,'lock'],[36,'rise'],[42,'catch'],[51,'show'],[60,'low'],[74,'tip']),
  emberdrake: act('drake',0xff602b,34,[21,'tuck'],[34,'rise'],[46,'bank'],[57,'trail'],[67,'bow'],[75,'sky']),
  galefeather: act('wings',0x7affd3,31,[22,'low'],[33,'trail'],[46,'right'],[59,'skim'],[73,'left']),
  thornback: act('leaf',0xa6ef52,38,[23,'keel'],[32,'wind'],[38,'knock'],[48,'edge'],[62,'fan'],[74,'bow']),
  rosehart: act('antler',0xff97b2,33,[22,'bow'],[33,'show'],[45,'bank'],[59,'sky'],[73,'close']),
  nightglider: act('moon',0xab87ff,35,[22,'edge'],[39,'trail'],[51,'left'],[66,'pour'],[76,'tuck']),
  cragbell: act('chime',0xf9aa53,38,[23,'salute'],[38,'catch'],[45,'rise'],[53,'catch'],[62,'knock'],[76,'keel']),
  bloodbloom: act('bloom',0xff416b,41,[22,'over'],[34,'tuck'],[41,'knock'],[53,'pop'],[64,'fan'],[74,'bow']),
  skylark: act('wings',0x57cdff,33,[22,'bow'],[33,'rise'],[42,'low'],[55,'salute'],[65,'sky'],[75,'trail']),
  emberwake: act('drake',0xff872a,31,[22,'dive'],[34,'sky'],[47,'right'],[59,'trail'],[71,'pour'],[77,'knock']),
  shatterbell: act('chime',0x44eaff,35,[23,'wind'],[35,'knock'],[45,'keel'],[55,'bank'],[63,'catch'],[72,'fan']),
} satisfies Record<LongGun,ReturnType<typeof act>>;

function ease(t:number){
  const x=Math.max(0,Math.min(1,t));
  return x*x*(3-2*x);
}

// The same sample drives both rigs. Keep the gripping hand attached and
// solve the support hand relative to the moving stock, even during a catch.
export class Inspection {
  weight=0;
  spread=0;
  travel=0;
  progress=0;
  score?:ReturnType<typeof act>;
  private readonly values=new Float64Array(8);

  sample(id:string,phase:number,gain:number){
    this.weight=this.spread=this.travel=this.progress=0;
    const score=this.score=gain>0?inspections[id as LongGun]:undefined;
    if(!score)return;
    const t=phase*100, keys=score.beats;
    const w=this.weight=gain*ease((t-11)/15)*ease((91-t)/16);
    if(!w)return;
    this.progress=(t-score.accent)/40;
    let i=1;
    while(i<keys.length-1&&keys[i][0]<t)i++;
    const a=keys[i-1], b=keys[i], u=ease((t-a[0])/(b[0]-a[0]));
    const start=poses[a[1]],end=poses[b[1]],v=this.values;
    for(let j=0;j<v.length;j++)v[j]=start[j]+(end[j]-start[j])*u;
    this.spread=v[6]*w;
    this.travel=v[7]*w*.01;
  }

  present(root:Object3D,paw:ArmSupport){
    const w=this.weight,v=this.values;
    if(!w)return;
    const r=root.rotation,p=root.position;
    r.set(r.x+w*(v[0]-r.x),r.y+w*(v[1]-r.y),r.z+w*(v[2]-r.z),'YXZ');
    p.x+=w*(v[3]*.01-p.x);
    p.y+=w*(v[4]*.01-p.y);
    p.z+=w*(v[5]*.01-p.z);
    const k=this.spread;
    paw.sweep=(paw.sweep??0)*(1-w)-.063*k;
    paw.lift=(paw.lift??0)*(1-w)-.098*k;
    paw.slide=(paw.slide??0)*(1-w)-this.travel;
    // Unhook the little finger under the wide fore-ends before rolling
    // the released palm up. Reverse that order when taking the weight.
    const clear=ease((k-.32)/.45);
    paw.turn=(paw.turn??0)*(1-w)-(.52-.36*clear)*k;
    paw.flex=(paw.flex??0)*(1-w)+.94*k;
  }

  carry(gear:Object3D){
    const w=this.weight,v=this.values;
    if(!w)return;
    gear.rotation.x+=.61*w*(v[0]-.1);
    gear.rotation.y+=.44*w*(v[1]-.9);
    gear.rotation.z+=.65*w*v[2];
    gear.position.x+=.003*w*(v[3]-12);
    gear.position.y+=.004*w*(v[4]+4);
    gear.position.z+=.002*w*(v[5]+67);
  }
}
