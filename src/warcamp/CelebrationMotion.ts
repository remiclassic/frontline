import type { Vector3 } from 'three/webgpu';
import type { Signature, SignatureId } from '../core/Celebrations';
import { lerp, smoothstep } from '../core/math';
import { FIGURE } from '../render/creatures/Figure';
import { CUT } from '../render/creatures/Limbs';

// Wrist landmarks relative to each shoulder, in arm spans. The left arm
// mirrors the lateral axis. The final field selects the finger and palm pose.
type Fingers = 'cheer'|'wave'|'clap'|'signal'|'shrug'|'approval'|'point'|'dance'|'stretch'|'salute';
type Paw = readonly [out:number|'touch',up:number,forward:number,fingers:Fingers];
const low:Paw=[.11,-.75,.31,'cheer'], hip:Paw=[.03,-.58,.38,'cheer'];
const drum:Paw=[-.3,-.14,.46,'cheer'], back:Paw=[.34,-.38,-.17,'cheer'];
const heart:Paw=[-.42,-.12,.48,'clap'], gather:Paw=['touch',-.1,.7,'clap'];
const offer:Paw=[-.24,-.14,.88,'shrug'], scoop:Paw=[-.2,-.57,.65,'shrug'];
const grab:Paw=[-.2,.23,.85,'cheer'], prize:Paw=[-.22,.51,.68,'shrug'];
const high:Paw=[.16,.82,.19,'cheer'], flex:Paw=[.36,.44,.36,'cheer'];
const up:Paw=[.29,.76,.23,'wave'], fan:Paw=[.75,.48,.24,'wave'];
const wing:Paw=[.87,.08,.19,'dance'], dip:Paw=[.73,-.48,.16,'dance'];
const halt:Paw=[.11,.13,.8,'wave'], crown:Paw=[.06,.73,.21,'stretch'];
const hide:Paw=[-.21,.32,.78,'signal'], call:Paw=[-.19,.19,.76,'clap'];
const highFive:Paw=[.27,.5,.64,'wave'], salute:Paw=[-.04,.4,.43,'salute'];
const point:Paw=[.07,.02,.87,'point'], thumb:Paw=[.02,.07,.74,'approval'];

// Cues use a percentage of the performance so the finish can be held for
// a photograph. Positive steps lift the right boot. Stride is in leg lengths.
const rest={lean:0,twist:0,roll:0,nod:0,tilt:0,gaze:0,lids:0,jaw:0,ear:0,tail:0,
  settle:0,crane:0,step:0,stride:.14};
type Accent=Partial<typeof rest>;
const cue=(at:number,right:Paw,left:Paw,accent:Accent)=>({at,right,left,...rest,...accent});
type Cue=ReturnType<typeof cue>;
const tracks:Record<SignatureId,Cue[]>={
  'fox-flourish':[
    cue(7,dip,hip,{twist:-.32,gaze:.3,tail:-.36}),
    cue(20,heart,back,{lean:-.31,nod:-.24,lids:.81,step:.72,stride:-.19,ear:.24,tail:.36}),
    cue(34,heart,hip,{lean:.08,nod:.13,jaw:.38,twist:.2}),
    cue(46,wing,dip,{twist:.36,roll:.13,step:-.86,tail:-.58}),
    cue(57,fan,hip,{nod:.21,tilt:-.19,jaw:.7,ear:-.2,tail:.51}),
    cue(68,salute,hip,{lean:.08,twist:-.18,nod:.07,tilt:.09,jaw:.29,tail:-.42}),
  ],
  'fox-trot':[
    cue(7,grab,hip,{settle:.12,gaze:.4,ear:.1}),
    cue(17,highFive,wing,{step:1,twist:.37,roll:.23,jaw:.45,tail:-.45}),
    cue(26,call,offer,{twist:-.12,lean:-.12,settle:.11,tail:.18}),
    cue(34,wing,highFive,{step:-1,twist:-.37,roll:-.23,jaw:.68,tail:.51}),
    cue(43,prize,grab,{step:.64,stride:-.16,tilt:.23,gaze:-.4,tail:-.41}),
    cue(51,offer,fan,{step:-.89,twist:-.42,tilt:-.16,ear:-.17,tail:.45}),
    cue(60,fan,wing,{twist:.44,lean:.11,nod:.12,jaw:.61}),
    cue(72,heart,dip,{twist:.14,lean:-.46,nod:-.17,tilt:.19,lids:.57,ear:.25,tail:-.46}),
  ],
  'fox-crown':[
    cue(7,hip,drum,{settle:.19,lean:-.23,gaze:.62,lids:.25,ear:.19}),
    cue(18,drum,hip,{settle:.2,step:-.56,gaze:-.66,twist:-.33,tail:.41}),
    cue(29,halt,halt,{step:.72,lean:-.28,ear:.19,gaze:.03,jaw:.21,tail:-.33}),
    cue(39,grab,grab,{lean:-.14,settle:.14,nod:.12,jaw:.61}),
    cue(53,high,high,{lean:.12,nod:.31,step:-.65,twist:-.16,tail:.47}),
    cue(62,crown,crown,{nod:-.16,lids:.78,ear:.23,settle:.08}),
    cue(72,offer,hip,{lean:.14,nod:.13,tilt:-.21,twist:.21,jaw:.47,ear:-.15,tail:-.52}),
  ],
  'badger-drum':[
    cue(7,flex,drum,{step:1,twist:.27,settle:.12,tail:-.24}),
    cue(15,drum,flex,{lean:-.14,twist:-.32,jaw:.53,ear:.18}),
    cue(24,flex,drum,{twist:.29,step:-.89,nod:.08,tail:.31}),
    cue(32,drum,flex,{lean:-.17,twist:-.34,lids:.42,jaw:.75}),
    cue(39,flex,drum,{twist:.29,step:.71,tail:-.33}),
    cue(48,high,high,{lean:.16,step:1,nod:.22,jaw:.81,ear:-.23}),
    cue(55,low,low,{settle:.23,lean:-.28,lids:.87,nod:-.15,ear:.29}),
    cue(68,high,drum,{lean:.11,twist:-.28,roll:.14,jaw:.86,tail:.39}),
  ],
  'badger-lift':[
    cue(8,dip,dip,{lean:-.21,nod:-.28,ear:.14}),
    cue(20,scoop,scoop,{settle:.28,lean:-.36,lids:.5,step:.46,tail:-.32}),
    cue(31,offer,offer,{settle:.17,lean:.03,roll:.12,lids:.36,jaw:.36}),
    cue(39,scoop,scoop,{settle:.24,step:-.5,roll:-.14,nod:-.28,lids:.72}),
    cue(51,prize,prize,{lean:.21,nod:.28,ear:-.13,tail:.33}),
    cue(61,up,up,{lean:.07,nod:.31,crane:.04,jaw:.84}),
    cue(72,flex,flex,{lean:.13,twist:.1,tilt:-.16,jaw:.38,ear:-.17,tail:-.39}),
  ],
  'badger-dig':[
    cue(7,grab,scoop,{settle:.2,lean:-.35,gaze:.24,ear:.21}),
    cue(16,scoop,back,{step:.71,lean:-.38,twist:-.41,tail:.33}),
    cue(24,back,scoop,{step:-.78,lean:-.31,twist:.43,nod:-.13}),
    cue(32,scoop,back,{step:.77,lean:-.32,twist:-.4,lids:.48,tail:-.35}),
    cue(40,back,scoop,{step:-.87,lean:-.34,twist:.45,ear:.31}),
    cue(49,scoop,scoop,{settle:.19,nod:-.33,tilt:.2,jaw:.42}),
    cue(59,gather,gather,{lean:.17,nod:-.23,jaw:.76,ear:-.2,tail:.17}),
    cue(70,prize,dip,{lean:.13,nod:.13,gaze:-.2,roll:.16,jaw:.73,tail:.47}),
  ],
  'rabbit-thump':[
    cue(9,drum,drum,{step:1,roll:.16,tilt:-.16,ear:.33,tail:-.23}),
    cue(18,low,low,{lean:-.13,settle:.21,lids:.76,nod:-.17}),
    cue(31,drum,drum,{step:-1,roll:-.16,tilt:.16,ear:-.17,tail:.25}),
    cue(40,low,low,{settle:.22,lean:-.14,nod:-.21,lids:.8,ear:.36}),
    cue(52,up,up,{crane:.06,lean:.14,nod:.18,jaw:.85,tail:-.29}),
    cue(61,call,call,{tilt:.25,ear:.3,nod:-.15}),
    cue(70,crown,crown,{tilt:-.25,roll:.12,jaw:.6,ear:-.18,tail:.26}),
  ],
  'rabbit-heart':[
    cue(9,dip,dip,{step:.62,roll:.18,tilt:-.23,tail:.26}),
    cue(21,back,back,{settle:.24,lean:-.24,nod:-.18,lids:.83,ear:.32}),
    cue(27,highFive,highFive,{crane:.04,nod:.16,jaw:.67,ear:-.2,tail:-.28}),
    cue(36,wing,wing,{tilt:.18,lean:.08,ear:.23,settle:.15}),
    cue(49,gather,gather,{nod:-.22,tilt:-.25,lids:.43,step:-.72,stride:-.16}),
    cue(59,call,call,{jaw:.36,lean:.1,lids:.81,ear:.28}),
    cue(71,offer,offer,{lean:-.24,tilt:.18,nod:.15,jaw:.59,ear:-.12,tail:.32}),
  ],
  'rabbit-kicks':[
    cue(7,hip,hip,{settle:.12,lean:-.13,nod:-.12}),
    cue(17,fan,hip,{step:-1,stride:.42,lean:.17,roll:-.2,ear:.23,jaw:.62,tail:.24}),
    cue(26,hip,hip,{settle:.13,nod:-.15,lids:.54,ear:-.16}),
    cue(35,hip,fan,{step:1,stride:.43,lean:.17,roll:.21,ear:.2,tail:-.31}),
    cue(43,dip,dip,{settle:.12,tilt:-.2,lids:.38}),
    cue(52,fan,wing,{step:-1,stride:.39,lean:.14,roll:-.21,ear:.21,jaw:.73}),
    cue(61,wing,dip,{settle:.08,ear:-.18,tilt:.23}),
    cue(72,fan,fan,{step:1,stride:.41,lean:.13,roll:.13,jaw:.73,tail:.36}),
  ],
  'otter-ripple':[
    cue(6,dip,low,{twist:.19,gaze:-.39,nod:-.2}),
    cue(16,up,dip,{step:-.91,roll:-.29,tilt:.22,gaze:-.48,tail:.45}),
    cue(27,call,call,{lean:.17,nod:.2,jaw:.51,ear:-.2}),
    cue(38,dip,up,{step:.95,roll:.3,tilt:-.21,gaze:.46,tail:-.49}),
    cue(48,hip,wing,{roll:.07,twist:-.28,gaze:.35,nod:-.13}),
    cue(57,prize,call,{roll:-.13,step:-.7,tilt:.18,tail:.46}),
    cue(70,fan,dip,{roll:.29,twist:.13,tilt:-.21,jaw:.66,tail:-.49}),
  ],
  'otter-shell':[
    cue(7,scoop,hip,{step:.48,nod:-.22,gaze:-.44,tilt:.23}),
    cue(18,offer,back,{twist:.3,lean:-.22,settle:.18,gaze:-.32,tail:-.42}),
    cue(30,up,wing,{lean:.13,nod:.36,step:-.78,ear:-.17,jaw:.67}),
    cue(41,dip,offer,{lean:.17,gaze:.45,nod:.42,twist:.23,tail:.49}),
    cue(50,low,prize,{step:.89,roll:.27,gaze:.49,nod:.11,ear:.18}),
    cue(58,hip,grab,{lean:-.15,nod:-.15,twist:.33,lids:.79,settle:.17}),
    cue(69,thumb,offer,{tilt:-.25,roll:.09,jaw:.54,tail:-.49}),
  ],
  'otter-swim':[
    cue(8,up,dip,{lean:.21,step:.85,twist:-.32,tilt:.17,ear:.1}),
    cue(18,back,offer,{lean:.2,twist:.32,nod:.14,tail:-.42}),
    cue(28,dip,up,{lean:.23,step:-1,stride:.3,twist:.33,jaw:.58}),
    cue(38,offer,back,{lean:.21,twist:-.32,nod:.13,tail:.44}),
    cue(48,up,dip,{lean:.2,step:1,stride:.32,twist:-.34,ear:.21}),
    cue(56,dip,dip,{lean:-.17,gaze:-.48,tilt:.26,lids:.85,tail:-.39}),
    cue(62,hip,hip,{lean:-.16,gaze:.54,tilt:-.29,lids:.87,tail:.43}),
    cue(72,halt,wing,{roll:-.24,nod:.09,jaw:.69,ear:-.18,tail:-.51}),
  ],
  'stag-antlers':[
    cue(8,heart,hip,{lean:-.36,nod:-.21,lids:.67,ear:.19}),
    cue(20,scoop,scoop,{settle:.17,step:.61,nod:-.11,tail:.28}),
    cue(32,wing,wing,{lean:.11,twist:.21,step:-.78,tail:-.29}),
    cue(44,fan,fan,{nod:.22,crane:.04,jaw:.48,ear:-.16}),
    cue(54,call,call,{nod:-.12,lean:-.12,ear:.32,settle:.11}),
    cue(69,crown,crown,{lean:.16,twist:-.14,nod:.16,crane:.04,jaw:.29,tail:.26}),
  ],
  'stag-prance':[
    cue(8,drum,back,{step:-1,twist:.32,roll:-.14,ear:-.11}),
    cue(19,hip,hip,{settle:.11,nod:-.1,tail:.24}),
    cue(28,back,drum,{step:1,twist:-.34,roll:.14,nod:.12}),
    cue(37,hip,hip,{settle:.09,nod:-.11,tail:-.24}),
    cue(45,high,back,{step:-1,twist:.34,lean:.15,jaw:.48}),
    cue(56,wing,wing,{lean:.08,ear:-.18,nod:.17}),
    cue(71,dip,heart,{lean:-.47,nod:-.21,tilt:-.14,lids:.58,ear:.21,tail:.28}),
  ],
  'stag-call':[
    cue(8,wing,wing,{lean:.17,step:.63,nod:.22,crane:.05}),
    cue(21,call,call,{lean:-.2,twist:.34,nod:.14,ear:-.23,jaw:.95,tail:-.32}),
    cue(33,drum,drum,{lean:.15,nod:.12,lids:.48,ear:.21}),
    cue(46,call,call,{lean:-.24,twist:-.37,nod:.21,step:-.71,jaw:1,tail:.33}),
    cue(56,fan,fan,{lean:.09,nod:.18,jaw:.71}),
    cue(69,highFive,hip,{lean:-.23,roll:-.23,tilt:.18,gaze:.42,ear:-.26,jaw:.25,tail:-.25}),
  ],
  'owl-wings':[
    cue(8,heart,drum,{lean:-.24,nod:-.21,lids:.74,settle:.18}),
    cue(21,fan,fan,{crane:.05,nod:.23,step:.7,tail:-.27}),
    cue(32,dip,dip,{lean:.12,nod:.12,jaw:.61,ear:.14}),
    cue(45,up,up,{step:-.85,crane:.06,roll:-.19,nod:.21,tail:.34}),
    cue(56,dip,dip,{settle:.16,lean:-.16,lids:.53}),
    cue(69,wing,wing,{lean:-.19,roll:.21,tilt:-.24,nod:.15,jaw:.36,tail:-.36}),
  ],
  'owl-peek':[
    cue(7,hide,hide,{lean:-.2,nod:-.16,lids:.92,settle:.18}),
    cue(18,wing,hide,{step:.94,roll:.21,tilt:-.32,gaze:.51,jaw:.43,tail:.33}),
    cue(28,hide,hide,{lean:-.22,nod:-.19,lids:.94,settle:.2}),
    cue(38,hide,wing,{step:-.96,roll:-.22,tilt:.33,gaze:-.54,jaw:.57,tail:-.32}),
    cue(51,hide,hide,{lean:-.23,nod:-.21,lids:1,settle:.24}),
    cue(65,highFive,highFive,{crane:.05,nod:.13,tilt:.3,lean:.12,jaw:.92,tail:.37}),
  ],
  'owl-clock':[
    cue(6,low,wing,{step:.87,roll:.2,gaze:.6,tilt:-.22,tail:-.28}),
    cue(17,dip,fan,{roll:-.21,gaze:-.57,tilt:.25,jaw:.48}),
    cue(27,wing,up,{step:-.9,roll:.21,gaze:.59,tilt:-.26,tail:.32}),
    cue(37,fan,up,{roll:-.22,gaze:-.62,tilt:.27}),
    cue(47,crown,crown,{step:.81,nod:.28,crane:.04,jaw:.73,tail:-.29}),
    cue(55,call,call,{settle:.19,lids:.87,nod:-.18}),
    cue(68,up,up,{lean:.11,nod:.21,tilt:.1,jaw:.88,crane:.05,tail:.36}),
  ],
  'squirrel-shuffle':[
    cue(7,gather,gather,{step:.85,roll:.22,nod:-.18,tail:-.38}),
    cue(16,grab,drum,{step:-1,roll:-.22,twist:.33,tail:.47}),
    cue(24,drum,grab,{step:1,roll:.22,twist:-.34,tail:-.49}),
    cue(32,gather,gather,{step:-1,nod:-.27,jaw:.53,tail:.42}),
    cue(41,prize,prize,{lean:.13,nod:.19,step:.78,ear:-.18}),
    cue(54,hip,heart,{twist:.42,settle:.19,nod:-.27,ear:.17,tail:-.51}),
    cue(68,hip,thumb,{roll:.14,tilt:.27,jaw:.75,tail:.51}),
  ],
  'squirrel-spring':[
    cue(10,back,back,{settle:.27,lean:-.29,step:.51,ear:.24,tail:-.51}),
    cue(21,fan,dip,{roll:.21,nod:.15,crane:.04,jaw:.62,tail:.44}),
    cue(31,dip,dip,{settle:.22,lean:-.21,lids:.63,ear:.23}),
    cue(40,back,back,{settle:.28,lean:-.29,step:-.55,tail:.49}),
    cue(51,dip,fan,{roll:-.21,nod:.17,crane:.05,jaw:.8,tail:-.44}),
    cue(61,dip,dip,{settle:.23,lean:-.21,lids:.72,ear:.27}),
    cue(72,point,high,{twist:.32,roll:-.16,jaw:.69,ear:-.18,tail:.53}),
  ],
  'squirrel-swing':[
    cue(7,grab,hip,{settle:.2,lean:-.12,nod:.23,tail:-.36}),
    cue(18,high,grab,{step:-1,stride:-.21,twist:-.31,roll:.18,nod:.18,tail:.49}),
    cue(29,grab,high,{step:1,stride:.27,twist:.32,roll:-.18,jaw:.57,tail:-.48}),
    cue(40,high,grab,{step:-1,stride:-.22,twist:-.32,roll:.18,tail:.52}),
    cue(51,high,high,{lean:.2,settle:.13,nod:.21,lids:.5,ear:.3}),
    cue(61,high,wing,{step:.82,stride:.28,tilt:.26,jaw:.73,tail:-.45}),
    cue(72,high,dip,{step:-1,stride:-.14,roll:-.27,tilt:.18,jaw:.67,tail:.54}),
  ],
  'beaver-timber':[
    cue(9,flex,grab,{step:.7,twist:-.45,roll:-.18,gaze:.39,tail:.41}),
    cue(20,grab,low,{lean:-.31,twist:.43,settle:.2,nod:-.15,jaw:.64,tail:-.52}),
    cue(32,grab,flex,{step:-.93,twist:.45,roll:.19,gaze:-.39,tail:.46}),
    cue(43,low,grab,{lean:-.32,twist:-.48,settle:.19,nod:-.14,lids:.54,tail:-.48}),
    cue(53,hip,hip,{lean:.16,gaze:.36,nod:.36,ear:-.18}),
    cue(62,point,hip,{step:.97,stride:-.13,gaze:-.31,nod:.1,jaw:.96,tail:.45}),
    cue(72,halt,fan,{roll:.38,tilt:-.19,lean:.12,jaw:.76,tail:-.51}),
  ],
  'beaver-stack':[
    cue(8,scoop,scoop,{lean:-.31,step:.61,nod:-.22,tail:-.42}),
    cue(18,offer,offer,{settle:.2,twist:.19,jaw:.49}),
    cue(26,scoop,scoop,{lean:-.29,step:-.7,nod:-.2,tail:.43}),
    cue(35,prize,prize,{twist:-.17,nod:.15}),
    cue(43,scoop,scoop,{lean:-.22,step:.74,lids:.48,tail:-.45}),
    cue(52,up,up,{lean:.13,nod:.28,jaw:.59,crane:.04}),
    cue(60,gather,gather,{lean:-.14,roll:.13,lids:.76}),
    cue(71,thumb,thumb,{lean:.1,tilt:-.24,jaw:.67,tail:.47}),
  ],
  'beaver-roll':[
    cue(7,wing,dip,{step:1,stride:.29,roll:-.19,gaze:-.38,tail:.51}),
    cue(16,dip,wing,{step:-1,stride:.27,roll:.22,tilt:-.16,tail:-.47}),
    cue(24,wing,dip,{step:1,stride:.31,roll:-.24,nod:-.19,tail:.54}),
    cue(32,dip,fan,{step:-1,stride:.28,roll:.31,jaw:.58,tail:-.53}),
    cue(42,fan,dip,{step:1,stride:-.18,roll:-.38,tilt:.19,jaw:.78,tail:.48}),
    cue(52,wing,fan,{roll:.32,gaze:.41,tilt:-.23,ear:.19}),
    cue(61,low,low,{lean:-.24,settle:.25,lids:.8}),
    cue(72,wing,thumb,{twist:-.21,nod:.12,tilt:.14,jaw:.59,tail:-.44}),
  ],
};

// Both soles leave and meet the ground together. Gravity is in m/s².
function hop(percent:number,start:number,end:number,duration:number){
  return Math.max(0,4.905*(percent-start)*(end-percent)*(duration/100)**2);
}

function wrist(out:Vector3,side:number,a:Paw,b:Paw,k:number,shoulder:number,reach:number,y:number,touch:number){
  const x0=a[0]==='touch'?touch:shoulder+reach*a[0];
  const x1=b[0]==='touch'?touch:shoulder+reach*b[0];
  out.set(side*lerp(x0,x1,k),y+reach*lerp(a[1],b[1],k),-reach*lerp(a[2],b[2],k));
  return k<.5?a[3]:b[3];
}

/** Sample in place. Ease through each accent, then let the rig's wrist
 * solver limit reach and its springs follow with the ears and tail. */
export class CelebrationMotion {
  readonly body={...rest};
  left:Fingers='cheer';
  right:Fingers='cheer';
  lift=0;
  sample(move:Signature,phase:number,reduced:boolean,left:Vector3,right:Vector3) {
    const f=FIGURE[move.character],span=f.arm+f.fore,touch=CUT[move.character].glove[2];
    const track=tracks[move.id],percent=reduced?80:phase*100/move.duration;
    let i=0;
    while(i+1<track.length&&percent>=track[i+1].at)i++;
    const a=track[i],b=track[i+1]??a;
    const k=b===a?0:smoothstep(a.at,b.at,percent);
    this.left=wrist(left,-1,a.left,b.left,k,f.shoulder,span,.47*f.torso,touch);
    this.right=wrist(right,1,a.right,b.right,k,f.shoulder,span,.47*f.torso,touch);
    for(const key of channels)this.body[key]=lerp(a[key],b[key],k);
    this.lift=move.id==='rabbit-heart'?hop(percent,23,32,move.duration):
      move.id==='squirrel-spring'?hop(percent,17,25,move.duration)+hop(percent,47,56,move.duration):0;
  }
}
const channels=Object.keys(rest) as (keyof typeof rest)[];
