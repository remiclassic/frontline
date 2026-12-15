import type { AudioManager } from '../audio/Audio';
import { activeCelebration } from '../sim/FieldCelebration';
import type { Soldier } from '../sim/Soldier';

/** Sample the same clock as the actors. A fast frame can advance no ticks,
 * while a slow frame can include several. Never use the rig's settling
 * samples as sound triggers or consult live soldiers during a replay. */
export function playFieldCelebrations(audio:Pick<AudioManager,'celebration'>,
    people:readonly Soldier[],before:number,time:number,replay=false) {
  const dt=time-before;
  if(!(dt>0))return;
  for(const s of people){
    if(!s.spawnCount||s.state!=='alive')continue;
    if(s.celebration){
      const move=activeCelebration(s,time);
      if(!move)continue;
      const age=Math.max(0,move.duration-(s.celebrationUntil-time));
      audio.celebration(move.id,age,dt,s.pos,replay?.52:s.isPlayer?1:.7,s.id);
    }else if(s.isPlayer&&s.gesture==='cheer'&&s.gestureUntil>time&&!s.vehicle){
      // The wheel's shorter one-paw signal already has a whistle. Leave
      // dialogue gestures and automatic waves quiet.
      const age=2-(s.gestureUntil-time);
      if(age>=0)audio.celebration('cheer',age,dt,s.pos,replay?.32:.5,s.id);
    }
  }
}
