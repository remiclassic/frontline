import type {Fighter} from '../sim/Melee';
import type {MeleeMotion} from './MeleeMotion';

// Normalized phase, chest yaw/pitch/roll, knee flex, rear-foot load,
// wrist height and depth in metres. Offsets precede grip IK and edge alignment.
// Each phase resolves to its underlying pose so interruption snapshots retain
// the displayed offset exactly once.
type Frame=[number,number,number,number,number,number,number,number];
const rest:Frame=[0,0,0,0,0,0,0,0],end:Frame=[1,0,0,0,0,0,0,0];
const clips:Record<string,Frame[]>={
  windup:[rest,[.27,.08,-.13,.07,.22,.17,-.075,.05],
    [.73,-.24,.09,-.12,.08,.16,.106,.062],end],
  release:[rest,[.22,-.16,.055,-.09,.09,-.17,.069,.018],
    [.52,.11,-.126,.065,.16,-.21,.023,-.032],
    [.81,.21,-.081,.13,.11,-.075,-.047,0],end],
  recover:[rest,[.18,.19,-.105,.095,.22,-.14,-.072,.029],
    [.63,-.078,.048,-.06,-.055,.089,.047,.044],end],
  guard:[rest,[.44,-.15,-.095,-.085,.19,-.14,.066,.048],end],
  bash:[rest,[.36,-.16,-.095,-.07,.08,-.12,0,.025],
    [.69,.06,-.056,.06,.14,-.1,-.037,.02],end]
};
export function ironwildLayer(p:MeleeMotion,f:Fighter,time:number){
  const keys=clips[f.bashing&&f.phase==='release'?'bash':f.phase];
  if(!keys||time<=0||time>=1)return;
  let i=1;
  while(time>keys[i][0])i++;
  const a=keys[i-1],b=keys[i],u=(time-a[0])/(b[0]-a[0]);
  const k=u*u*(3-2*u),scale=f.combo===3?1.26:f.combo===2?.82:1;
  const value=(j:number)=>scale*(a[j]+(b[j]-a[j])*k);
  const side=f.bashing||f.phase==='guard'?1:f.side;
  p.twist+=side*value(1);
  p.lean+=value(2);
  p.bank+=side*value(3);
  p.load+=value(4);
  p.weight=Math.max(-1,Math.min(1,p.weight+side*value(5)));
  p.grip.y+=value(6);
  p.grip.z+=value(7);
}

// Sabre cut in shoulder space. Five evenly spaced keys per release.
// Lateral offset, height, depth, pitch, edge, chest yaw/pitch/bank,
// compression, support. Mirror across the sword shoulder, not the root.
type CutKey=[number,number,number,number,number,number,number,number,number,number];
const cuts:CutKey[][]=[
  [
    [.232,.126,-.31,.32,-.08,-.92,-.03,-.17,.31,.87],
    [.17,.11,-.45,.29,-.26,-.62,-.08,-.12,.37,.29],
    [.02,.018,-.54,.08,-.29,.14,-.21,-.03,.49,-.48],
    [-.128,-.102,-.455,-.16,-.16,.68,-.18,.115,.46,-.76],
    [-.186,-.143,-.323,-.26,.09,.85,-.084,.16,.39,-.81]
  ],[
    [.18,-.144,-.32,-.26,-.09,-.84,-.091,-.16,.39,.81],
    [.134,-.11,-.45,-.19,.14,-.5,-.16,-.095,.47,.44],
    [.009,-.012,-.535,.034,.31,.11,-.135,.04,.4,-.24],
    [-.149,.119,-.42,.31,.27,.74,-.04,.16,.29,-.71],
    [-.235,.161,-.29,.44,.09,.95,.02,.185,.26,-.84]
  ],[
    [.206,.216,-.28,.66,-.11,-1.04,.075,-.22,.38,.91],
    [.164,.17,-.414,.54,-.32,-.79,.008,-.138,.42,.25],
    [.018,.012,-.55,.117,-.493,.17,-.242,.01,.61,-.59],
    [-.142,-.157,-.448,-.274,-.27,.856,-.228,.156,.65,-.89],
    [-.195,-.182,-.324,-.36,.11,.98,-.161,.186,.49,-.87]
  ]
];
export function sabreCut(p:MeleeMotion,f:Fighter,t:number){
  const keys=cuts[f.evadeCounter?1:Math.max(0,f.combo-1)];
  const i=Math.min(3,Math.floor(t*4)),u=t*4-i;
  const a=keys[Math.max(0,i-1)],b=keys[i],c=keys[i+1],d=keys[Math.min(4,i+2)];
  // Cubic tangents carry wrist velocity across the contact key.
  function v(j:number){
    const m=i===0?0:(c[j]-a[j])*.5,n=i===3?0:(d[j]-b[j])*.5;
    return b[j]+u*(m+u*(3*(c[j]-b[j])-2*m-n+u*(2*(b[j]-c[j])+m+n)));
  }
  const s=f.side;
  p.set(.173+s*v(0),v(1),v(2),s*(1-2*t)*1.41,v(3),(s<0?Math.PI:0)+s*v(4),
    s*v(5),v(6),s*v(7),v(8),s*v(9));
}
