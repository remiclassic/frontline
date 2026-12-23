import { BUILD, FOB_COST, FOB_MAX, STRUCT_IDS, STRUCTS, type StructKind } from '../config';
import type { Input } from '../core/Input';
import { CAMP } from '../sim/BuildSites';
import type { Fob, Match, Structure } from '../sim/Match';
import type { Vehicle } from '../sim/Vehicle';
import { MAP_HALF } from '../world/Layout';

/** Own the controls from opening a plan through confirming or backing out.
 * Only a fresh confirm can spend supplies. Unloading is always its own action. */
export class FieldConstruction {
  open = false;
  kind: StructKind | 'camp' | null = null;
  site: Fob | null = null;
  x = 0;
  z = 0;
  yaw = 0;
  err = '';
  last: Structure | null = null;
  truck: Vehicle | null = null;
  guideUntil = 0;
  private rotation = 0;

  close() {
    this.open = false;
    this.site = this.kind = this.last = this.truck = null;
    this.err = '';
    this.guideUntil = 0;
  }

  private start(m: Match) {
    const s = m.player;
    this.close();
    this.site = m.buildSite(s.team, s.pos.x, s.pos.z);
    if (!this.site) {
      if (m.fobs.filter(f => f.team === s.team).length >= FOB_MAX) {
        m.notice(`Camp limit reached · build within ${BUILD.radius} m of a friendly OP`);
        return;
      }
      this.truck = m.supplyTruck(s.team, s.pos.x, s.pos.z, FOB_COST);
      if (!this.truck) {
        this.truck = m.supplyTruck(s.team, s.pos.x, s.pos.z, FOB_COST, MAP_HALF * 3)
          ?? m.supplyTruck(s.team, s.pos.x, s.pos.z, 0, MAP_HALF * 3);
        const message = !this.truck ? 'No friendly supply truck available' :
          this.truck.cargo < FOB_COST ? `Refill the truck at HQ · need ${FOB_COST} supplies` :
          `Forward camp · get within ${CAMP.truck} m of the marked supply truck`;
        this.guideUntil = m.time + 10;
        m.notice(message);
        return;
      }
      this.kind = 'camp';
    }
    this.open = true;
    s.burstLeft = 0;
    m.ev.emit('switch');
  }

  private choose(kind: StructKind | null, m: Match) {
    this.kind = kind;
    this.rotation = 0;
    this.err = '';
    m.ev.emit('switch');
  }

  update(m: Match, inp: Input): string {
    const s = m.player, opening = !this.open;
    if (opening) this.start(m);
    else if (inp.hit('KeyB') || (inp.btnPressed[2] && (!this.kind || this.kind === 'camp'))) this.close();
    if (!this.open) return '';
    const touch = inp.touchMode, pad = !touch && inp.padActive;
    const place = touch ? 'Tap Place' : pad ? '[RT] Place' : '[LMB] Place';
    const back = touch ? 'Back' : pad ? '[LT] Back' : '[RMB] Back';

    if (this.kind === 'camp') {
      const plan = m.campPlan(s);
      this.x = plan.x; this.z = plan.z; this.yaw = plan.yaw;
      this.err = plan.err; this.truck = plan.truck;
      if (opening || !inp.btnPressed[0] || this.err)
        return this.err || `${place} forward camp · ${back}`;
      this.err = m.buildFob(s);
      if (this.err) return this.err;
      this.site = m.buildSite(s.team, this.x, this.z);
      this.kind = null;
      m.ev.emit('place');
    }

    const site = m.buildSite(s.team, s.pos.x, s.pos.z);
    if (!site || site !== this.site) {
      this.close();
      m.notice(site ? 'Different camp · reopen construction' : `Build within ${BUILD.radius} m of a friendly camp`);
      return '';
    }
    // Don't let automatic fortification spend the player's budget mid-preview.
    site.manualUntil = m.time + 10;
    if (this.last && !m.built.includes(this.last)) this.last = null;
    this.truck = m.deliveryTruck(site) ?? null;
    const inReach = Math.hypot(s.pos.x - site.x, s.pos.z - site.z) <= CAMP.delivery;
    if (inp.hit('KeyF')) {
      const why = inReach ? m.unloadSupplies(s, site) : `Move within ${CAMP.delivery} m of the camp to unload`;
      if (why) m.notice(why);
      else {
        m.ev.emit('place');
        this.truck = m.deliveryTruck(site) ?? null;
      }
    }
    const previous = this.kind;
    if (inp.btnPressed[2]) this.choose(null, m);
    else {
      const delta = Math.sign(inp.wheel) || (pad ? Number(inp.hit('Digit2')) - Number(inp.hit('Digit1')) : 0);
      if (delta) {
        const i = this.kind ? STRUCT_IDS.indexOf(this.kind) : delta > 0 ? -1 : 0;
        this.choose(STRUCT_IDS[(i + delta + STRUCT_IDS.length) % STRUCT_IDS.length], m);
      } else {
        const id = STRUCT_IDS.find((_, i) => inp.hit('Digit' + (i + 1)));
        if (id) this.choose(this.kind === id ? null : id, m);
      }
    }
    if (this.kind) {
      const def = STRUCTS[this.kind];
      if (inp.hit('KeyR')) this.rotation = (this.rotation + 1) % 8;
      this.x = s.pos.x - Math.sin(s.yaw) * def.reach;
      this.z = s.pos.z - Math.cos(s.yaw) * def.reach;
      this.yaw = s.yaw + this.rotation * Math.PI / 4;
      const owner = m.buildSite(s.team, this.x, this.z);
      this.err = owner && owner !== site ? 'Across the camp boundary · move closer' :
        m.canBuild(s.team, this.kind, this.x, this.z, this.yaw);
      if (this.err) return this.err;
      if (!inp.btnPressed[0] || previous !== this.kind || inp.hit('KeyR')) {
        return touch ? `Tap Place to build ${def.name}` : `${place} ${def.name} · ${pad ? '[X]' : '[R]'} Rotate · ${back}`;
      }
      this.err = m.placeStructure(s, this.kind, this.x, this.z, this.yaw);
      if (this.err) return this.err;
      this.last = m.built[m.built.length - 1];
      this.kind = null;
      m.ev.emit('place');
    }
    const select = touch ? 'Tap a structure' : pad ? 'D-pad ◀ ▶ Choose' : 'Number or wheel to choose';
    return select + (touch ? ' · Back to close' : pad ? ' · [↓] Close' : ' · [B] Close');
  }
}
