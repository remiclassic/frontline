import {jobs} from './FieldJobs';
import type {Soldier} from './Soldier';

const clips=[...new Set(jobs.flatMap(j=>j.moves))];
export function campPose(d:Soldier['duty']){
  if(!d)return null;
  const i=clips.indexOf(d.key);
  return i<0?null:[i,Math.round(d.progress*255),+(d.variant==='F'),+d.native];
}
export function readPose(v?:number[]|null):Soldier['duty']{
  if(v&&clips[v[0]])return {key:clips[v[0]],progress:v[1]/255,variant:v[2]?'F':'M',native:!!v[3]};
}
export function occupied(s:Soldier){
  return s.state!=='alive'||s.vehicle||s.swimming||s.climbing||s.dragging||s.draggedBy||s.airborne||s.vaulting||
    s.prone||s.crouch||s.knockdownT>0||s.reloadT>0||s.speed>.8||s.celebration;
}
export type LiveAction={
  wounds?:number;hpLost?:number;
  duty?:Soldier['duty'];job?:number;index?:number;ready?:Record<string,number>;notice?:string;
  remoteUsing:boolean;winded:boolean;suppress:number;taggedFor:number;swimming:boolean;inspectAt:number;
  wardPoints:number;wardUntil:number;swordStep:number;swordId:string;vaulting:boolean;vaultPhase:number;climbing:boolean;
  throwAt:number;impactAt:number;impactX:number;impactZ:number;blast:boolean;aimWeight:number;
  gait:Pick<Soldier['gait'],'slide'|'slidePhase'|'roll'|'rollPhase'|'combatDive'|'divePhase'|'mode'|'travelSide'|'travelForward'|'dodge'|'dodgePhase'|'dodgeSide'|'dodgeForward'|'wallRun'|'wallSide'|'wallForward'|'wallPhase'|'wallKick'|'scramble'|'scramblePhase'|'ledgeHeight'|'onWall'|'dive'|'kick'|'chainJump'>;
};
