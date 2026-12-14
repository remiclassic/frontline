import { savedAbilities } from '../core/AbilityLoadout';
import type { Input } from '../core/Input';
import type { Match } from '../sim/Match';
import { activatePower, powerState, type PowerId } from '../sim/Powers';
import { activateSignature, signatureState } from '../sim/Signatures';

export const ABILITY_KEYS=['Minus','Equal','Slash'] as const;

/** Resolve the equipped pair once per life. Input and HUD read the same
 * loadout even if control transfers to another class in the middle of a fight. */
export class InfantryBar {
  private soldier?: Match['player'];
  private spawn=-1;
  private cls?: Match['player']['cls'];
  private picks: PowerId[]=[];
  invalidate() { this.soldier=undefined; }
  private equipped(p:Match['player']) {
    if (this.soldier!==p || this.spawn!==p.spawnCount || this.cls!==p.cls) {
      this.soldier=p;
      this.spawn=p.spawnCount;
      this.cls=p.cls;
      this.picks=savedAbilities(p.cls);
    }
    return this.picks;
  }
  handle(m:Match, input:Pick<Input,'hit'>) {
    const [first, second, signature]=ABILITY_KEYS;
    const crown=m.zombies?.crown;
    if (crown) {
      if(input.hit(first))crown.activate('cinderfall');
      if(input.hit(second))crown.activate('hollowCrown');
    } else {
      if (input.hit(first)) activatePower(m,this.equipped(m.player)[0]);
      if (input.hit(second)) activatePower(m,this.equipped(m.player)[1]);
    }
    if (input.hit(signature)) activateSignature(m);
  }
  slots(m:Match) {
    const crown=m.zombies?.crown;
    if(crown)return [crown.state('cinderfall'),crown.state('hollowCrown'),signatureState(m)];
    const [a,b]=this.equipped(m.player);
    return [powerState(m,a),powerState(m,b),signatureState(m)];
  }
}
