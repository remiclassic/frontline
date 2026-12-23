import type { MotionClip } from '../render/creatures/LibraryPose';
import type { takes } from './takes';

type Take<T> = T extends `M_${infer K}` ? K : never;
export type Move=MotionClip|Take<keyof typeof takes>;
export type Route={
  label:string; cost:number; food:number; result:string; moves:Move[];
};
export type Stop={name:string;who:string;problem:string;scene:string;routes:[Route,Route]};
const way=(label:string,cost:number,food:number,result:string,...moves:Move[]):Route=>({label,cost,food,result,moves});
export const stops:Stop[]=[
  {name:'The flooded garden',who:'Pip',scene:'garden',problem:'Pip has stayed behind to save the seed stock. The kitchen needs food for the road.',routes:[
    way('Tend the beds',2,3,'The seedlings are safe. Pip fills three baskets.','Run01_Forward','Farm_PlantSeed','Farm_Watering','Farm_Harvest'),
    way('Open the cache',1,1,'Pip finds a ration beneath the floorboards.','StrafeRun01_Left','Chest_Open','Consume','Yes')]},
  {name:'The fallen pine',who:'Lark',scene:'timber',problem:'A pine has pinned the cart. Lark is trapped on the far side.',routes:[
    way('Clear the road',2,1,'The cart rolls free with a sack of oats.','Run01_Left','TreeChopping_Loop','Fixing_Kneeling','Push_Loop'),
    way('Lift the axle',1,-1,'Lark slips out under the raised cart.','StrafeRun01_Right','ObjectGripShoulder01_L','ObjectGripShoulder01_R','Push_Loop')]},
  {name:'The bell tower',who:'Ash',scene:'bell',problem:'Two bells answer from the fog. Only one belongs to Ash.',routes:[
    way('Signal from the rail',2,0,'Ash sees your light through the mist.','Run01_Right','Idle_Torch_Loop','Idle_Rail_Loop','Idle_Rail_Call'),
    way('Call the lookout',1,-1,'You reject a false report and guide Ash down.','StrafeRun01_BackwardLeft','Idle_TalkingPhone_Loop','Idle_No_Loop','Yes')]},
  {name:'The washed-out bridge',who:'Sorrel',scene:'bridge',problem:'Sorrel waits on the last intact span. The beam is narrow and the water is rising.',routes:[
    way('Balance across',2,0,'Sorrel follows your careful steps.','Run01_ForwardLeft','Walk_Formal_Loop','A_TPose','Idle_FoldArms_Loop'),
    way('Leap the gap',1,-1,'You land beside Sorrel and secure the rope.','StrafeRun01_ForwardRight','NinjaJump_Start','NinjaJump_Idle_Loop','NinjaJump_Land')]},
  {name:'The lantern house',who:'Briar',scene:'lantern',problem:'Briar cannot find the path home. Light the old ward or lead the way on foot.',routes:[
    way('Light the ward',1,-1,'A blue spark traces the trail home.','Run01_ForwardRight','Spell_Simple_Enter','Spell_Simple_Idle_Loop','Spell_Simple_Shoot','Spell_Simple_Exit'),
    way('Take the night watch',2,1,'Briar shares supper by the lantern.','StrafeRun01_ForwardLeft','Idle_Lantern_Loop','Sitting_Talking_Loop','Consume')]},
  {name:'The orchard wall',who:'Wren',scene:'orchard',problem:'A jammed gate blocks Wren. Break the rotten boards or throw a line over the wall.',routes:[
    way('Break through',1,0,'The gate gives way and Wren ducks through.','Run01_Backward','CombatIdle01','Punch_Jab','Punch_Cross','Melee_Hook','Melee_Hook_Rec'),
    way('Haul the line',2,1,'Wren lowers a pack before climbing down.','StrafeRun01_BackwardRight','OverhandThrow','ObjectGripShoulder02_L','ObjectGripShoulder02_R')]},
  {name:'The hollow road',who:'Fern',scene:'mist',problem:'The restless dead surround Fern. Slip through their ranks or draw them away.',routes:[
    way('Mimic the dead',2,0,'The crowd passes without noticing Fern.','Run01_BackwardLeft','Zombie_Idle_Loop','Zombie_Walk_Fwd_Loop','Zombie_Scratch'),
    way('Draw their attention',1,-1,'Fern escapes while the hollow ones turn.','Run01_BackwardRight','CombatIdlePolearm01','WeaponHoldPolearm01','AttackPolearm01','CombatDamage01')]},
  {name:'The broken arch',who:'Rue',scene:'gate',problem:'The arch is collapsing. Cover Rue with a shield or force the side gate.',routes:[
    way('Cover the crossing',2,0,'Your shield splinters, but Rue is safe.','Idle_Shield_Loop','Shield_Dash','Shield_OneShot','AttackShield01','Idle_Shield_Break'),
    way('Rush the side gate',1,-1,'The last bar falls from its hinges.','Sword_Idle','Sword_Dash','Sword_Attack','Sword_Block','Sword_Regular_A_Rec')]},
  {name:'The final crossing',who:'Reed',scene:'bell',problem:'Reed is holding the last crossing alone. Get the whole company home before the bell.',routes:[
    way('Guard both flanks',1,0,'Reed crosses between your alternating guards.','CombatIdle1H01','Attack1H01_L','Attack1H01_R','Sword_Regular_B_Rec'),
    way('Hold the line',2,0,'Reed brings up the rear. Every name is accounted for.','CombatIdle2H01','WeaponHold2H01','Attack2H01','Sword_Block')]}
];

export type State={index:number;bells:number;food:number;score:number};
export const start=():State=>({index:0,bells:14,food:1,score:0});
export const won=(s:State)=>s.index===stops.length;
export const finished=(s:State)=>won(s)||s.bells<=0;
export function resolve(s:State,r:Route,hit:boolean):State{
  if(finished(s)||!stops[s.index].routes.includes(r)||s.food+r.food<0)throw Error('Unavailable route');
  const cost=r.cost+Number(!hit&&r.cost===1);
  const saved=s.bells>=cost;
  return {index:s.index+Number(saved),bells:Math.max(0,s.bells-cost),
    food:s.food+r.food,score:s.score+(saved?100+Number(hit)*50:0)};
}
