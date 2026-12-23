import { WEAPONS, type ClassId, type WeaponDef } from '../config';
import { arsenal, arsenalItem, type Family } from '../core/Arsenal';
import type { EventBus } from '../core/Events';
import { kitFor, kitSlots } from '../core/Kits';
import type { Slot, Soldier } from './Soldier';

export interface FieldOffer {
  id: string;
  name: string;
  family: Family;
  price: number;
  level: number;
  owned: boolean;
  issued: boolean;
  equipped: boolean;
}

// Match credits are independent of the career, Workshop and Wild Frontiers ledgers.
const prices = {
  carbine: 180, smg: 180, assault: 220, shotgun: 240, battle: 270, marksman: 280,
  light: 300, hunt: 300, sniper: 350, heavy: 400, launcher: 450,
} satisfies Record<Exclude<Family, 'pistol' | 'melee'>, number>;
const tiers = [120, 220, 320];
const teamwork = (p: Soldier) => p.captures*35 + p.revives*30 + p.built*20 + p.eventsDone*50;

/** One instance per Match. A purchase travels with the human operator, while
 * each character keeps their own supplies, role tools and original kit. */
export class FieldShop {
  private balance = 300;
  private elapsed = 0;
  private score: number;
  private bonus: number;
  private readonly paid = new Set<string>();
  private readonly levels = new Map<string, number>();
  private readonly stock = new Map<string, Slot>();
  private readonly contributions = new WeakMap<Soldier, { life:number; time:number; by:Soldier }>();
  private readonly sites = new WeakSet<object>();
  private selected?: string;
  private previewId?: string;
  private original: Slot;
  private originalDef: WeaponDef;
  private active: Slot;
  assists = 0;

  constructor(private player: Soldier, private hunting = false, events?: EventBus) {
    this.score = player.score;
    this.bonus = teamwork(player);
    this.original = this.active = player.slots[0];
    this.originalDef = this.original.def;

    events?.on('control', ({player}) => this.setPlayer(player));
    events?.on('hurt', ({target, attacker, amount}) => {
      if (amount>0 && attacker===this.player && target.team!==attacker.team)
        this.contributions.set(target,{life:target.spawnCount, time:this.elapsed, by:attacker});
    });
    events?.on('kill', ({target, attacker}) => {
      const help = this.contributions.get(target);
      this.contributions.delete(target);
      if (!help || !attacker || attacker===help.by || attacker===this.player ||
          attacker.team!==this.player.team || target.spawnCount!==help.life || this.elapsed-help.time>10) return;
      this.assists++;
      this.balance += 35;
    });
    events?.on('scenarioGoal', ({team}) => { if (team===this.player.team) this.balance+=50; });
    if (hunting) {
      events?.on('beastBreak', () => { this.balance+=35; });
      events?.on('wildPickup', site => {
        if (site.kind==='drop' || this.sites.has(site)) return;
        this.sites.add(site);
        this.balance+=10;
      });
    }
  }

  rewardPackLeader() { this.balance+=75; }
  get credits() { return Math.floor(this.balance+1e-7); }
  get issued() { return this.previewId ?? this.originalDef.id; }
  get equipped() { return this.available(this.issued) ? this.selected ?? this.issued : this.issued; }
  get level() { return this.levels.get(this.equipped) ?? 0; }
  get upgradeCost(): number | null { return tiers[this.level] ?? null; }

  private available(id: string) {
    const item = arsenalItem(id);
    return item && (item.slot==='primary' || (this.hunting && item.slot==='hunt')) ? item : undefined;
  }

  offers(): FieldOffer[] {
    const issued=this.issued, equipped=this.equipped;
    return arsenal.filter(item => this.available(item.id)).map(({id,name,family}) => ({
      id, name, family, price: prices[family as keyof typeof prices],
      level: this.levels.get(id) ?? 0,
      owned: this.paid.has(id) || id===issued, issued: id===issued, equipped: id===equipped,
    }));
  }

  /** Accrue on game time only. Score penalties must not create a second
   * payout when the same points are recovered. Keep fractional support XP. */
  tick(dt: number) {
    if (!Number.isFinite(dt) || dt<0) return;
    this.elapsed+=dt;
    const p=this.player;
    if (p.state==='alive') this.balance+=dt;
    const score=Math.max(this.score, p.score), bonus=Math.max(this.bonus, teamwork(p));
    this.balance+=(score-this.score)*.5 + bonus-this.bonus;
    this.score=score;
    this.bonus=bonus;
  }

  /** Preview a deployment choice before Game assigns it to the character. */
  preview(cls: ClassId, kitId: string) {
    if (this.player.state==='dead') this.previewId=this.player.loot?.gear.primary?.baseId??kitSlots(kitFor(cls,kitId),this.hunting)[0];
  }

  /** Called just after Soldier.equip. A fresh issue is the only refill
   * boundary. Reopening the shop and returning to a body do not cross it. */
  spawn() {
    if (this.player.slots[0]===this.active) return;
    this.stock.clear();
    this.attach(this.player);
  }

  setPlayer(p: Soldier) {
    if (p===this.player) return;
    this.tick(0);
    // Return the exact slot (including any expenditure before the purchase)
    // to the outgoing operator. Strip personal bonuses from their definition.
    this.original.def=this.originalDef;
    this.install(this.original,false);
    this.player.loot?.transfer(this.player,p);
    this.attach(p);
    this.score=p.score;
    this.bonus=teamwork(p);
  }

  private attach(p: Soldier) {
    this.previewId=undefined;
    this.player=p;
    this.original=this.active=p.slots[0];
    this.originalDef=this.original.def;
    if (this.available(this.issued)) this.apply(false);
  }

  private install(slot: Slot, draw: boolean) {
    const p=this.player;
    if (p.cur===0 && this.active!==slot || draw && (p.cur!==0 || p.holstered)) {
      p.burstLeft=0;
      p.reloadT=0;
      if (draw) p.cooldown=Math.max(p.cooldown,.24);
    }
    if (draw) { p.cur=0; p.holstered=false; }
    this.active=p.slots[0]=slot;
  }

  private apply(draw: boolean) {
    if (this.previewId!==undefined) return;
    const id=this.equipped;
    let slot=this.original, base=this.originalDef;
    if (this.selected) {
      base=this.player.loot?.fieldDef(WEAPONS[id])??WEAPONS[id];
      slot=this.stock.get(id) ?? {def:base, ammo:base.mag, reserve:base.reserve, mode:0};
      this.stock.set(id,slot);
    }
    const factor=1-.08*this.level;
    // Rebuild from the original definition every time. The global catalogue
    // and all other players continue to use their unmodified definitions.
    slot.def=this.level ? {...base, modes:[...base.modes], reload:base.reload*factor, recoil:base.recoil*factor} : base;
    this.install(slot,draw);
  }

  /** Buy and equip, or return to an owned item at no charge. */
  buy(id: string): string | undefined {
    if (!this.available(this.issued)) return 'Your mission reserves this slot.';
    const item=this.available(id);
    if (!item) return 'This item is unavailable in this match.';
    if (id!==this.issued && !this.paid.has(id)) {
      const price=prices[item.family as keyof typeof prices];
      if (price>this.credits) return 'Earn '+(price-this.credits)+' more credits.';
      this.balance-=price;
      this.paid.add(id);
    }
    this.selected=this.paid.has(id) ? id : undefined;
    this.apply(true);
  }

  upgrade(): string | undefined {
    if (!this.available(this.equipped)) return 'Your mission reserves this slot.';
    const price=this.upgradeCost;
    if (price===null) return 'This item is fully upgraded.';
    if (price>this.credits) return 'Earn '+(price-this.credits)+' more credits.';
    this.balance-=price;
    this.levels.set(this.equipped,this.level+1);
    this.apply(false);
  }
}
