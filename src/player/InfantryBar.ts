import { savedAbilities } from '../core/AbilityLoadout';
import type { Input } from '../core/Input';
import type { Match } from '../sim/Match';
import { activatePower, castBlock, powerState, type PowerId } from '../sim/Powers';
import { activateSignature, signatureState } from '../sim/Signatures';
import { tryAutoAbility } from './AutoAbilities';

export const ABILITY_KEYS=['Minus','Equal','Slash'] as const;
type AbilityInput=Pick<Input,'hit'> & Partial<Pick<Input,'buttons'|'btnPressed'>>;

function canAuto(m:Match) {
  const night=m.zombies;
  return !night?.crown && night?.phase!=='break' && night?.phase!=='ready' && !castBlock(m);
}

/** Resolve the equipped pair once per life. Input and HUD read the same
 * loadout even if control transfers to another class in the middle of a fight. */
export class InfantryBar {
  private soldier?: Match['player'];
  private spawn=-1;
  private cls?: Match['player']['cls'];
  override?: PowerId[];
  private picks: PowerId[]=[];
  private nextCheck=0;
  invalidate() { this.soldier=undefined; }
  private equipped(p:Match['player']) {
    if (this.soldier!==p || this.spawn!==p.spawnCount || this.cls!==p.cls) {
      this.soldier=p;
      this.spawn=p.spawnCount;
      this.cls=p.cls;
      this.picks=this.override??savedAbilities(p.cls);
      if (p.loot) this.picks=p.loot.picks(this.picks);
    }
    return this.picks;
  }
  /** Spring must be applied on takeoff. After movement the caster is
   * already airborne and the normal ground-only guard would reject it. */
  groundJump(m:Match) {
    if (canAuto(m) && this.equipped(m.player).includes('spring') && (m.powers.spring?.readyAt??0)<=m.time &&
        activatePower(m,'spring',true)) this.nextCheck=m.time+1;
  }
  handle(m:Match, input:AbilityInput, automatic=false) {
    const first=input.hit(ABILITY_KEYS[0]), second=input.hit(ABILITY_KEYS[1]), signature=input.hit(ABILITY_KEYS[2]);
    const crown=m.zombies?.crown;
    if (first || second || signature) {
      if (crown) {
        if(first)crown.activate('cinderfall');
        if(second)crown.activate('hollowCrown');
      } else {
        if (first) activatePower(m,this.equipped(m.player)[0]);
        if (second) activatePower(m,this.equipped(m.player)[1]);
      }
      if (signature) activateSignature(m);
      this.nextCheck=m.time+1;
      return;
    }
    // Use the simulation clock. Pause with the match, cap scans at 5 Hz,
    // and leave a second between automatic effects for readable feedback.
    if (!automatic || m.time<this.nextCheck || !canAuto(m)) return;
    const attacking=!!(input.buttons?.[0] || input.btnPressed?.[0] || input.hit('KeyG'));
    const used=tryAutoAbility(m,this.equipped(m.player),attacking);
    this.nextCheck=m.time+(used?1:.2);
  }
  slots(m:Match) {
    const crown=m.zombies?.crown;
    if(crown)return [crown.state('cinderfall'),crown.state('hollowCrown'),signatureState(m)];
    const [a,b]=this.equipped(m.player);
    return [powerState(m,a),powerState(m,b),signatureState(m)];
  }
}
