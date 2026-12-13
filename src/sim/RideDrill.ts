import type { Match } from './Match';

/** Leave no passenger references behind when switching exercises or returning with Home. */
export function leaveRideDrill(m: Match) {
  if (!m.opts.training) return;
  for (const s of m.squad) {
    if (s.vehicle) m.exitVehicle(s);
    if (s.dragging) m.dropCasualty(s);
  }
}

/** Seat the existing squad in the Mule's marked HQ bay, away from practice camps. */
export function stageRideDrill(m: Match) {
  if (!m.opts.training) return;
  const p = m.player;
  const truck = m.vehicles.find(v => v.home.team === p.team && v.type === 'truck' && !v.convoy);
  if (!truck) return;
  leaveRideDrill(m);
  for (const rider of [...truck.seats]) if (rider) m.exitVehicle(rider);
  const wreck = m.dyn.wrecks.get(truck.id);
  if (wreck) {
    m.col.remove(wreck.col);
    m.nav.removeDynamic(wreck.nav);
    m.dyn.wrecks.delete(truck.id);
    m.dyn.navDirty = true;
  }
  truck.reset();
  truck.team = p.team;
  truck.pos.y = m.homeY(truck);
  truck.parked = true;
  const mates = m.squad.filter(s => s !== p && s.ai);
  for (const s of [p, ...mates]) {
    if (s.state !== 'alive' || s.knockdownT > 0) m.spawn(s, 'hq');
    if (m.enterVehicle(s, truck)) s.pos.copy(truck.pos);
  }
  // The two bench riders face the open side. The player's first seat change
  // now goes straight to the empty bench directly opposite a squadmate.
  const rider = truck.seats[2];
  if (rider && truck.seats[3]) {
    m.switchSeat(rider);
    m.switchSeat(rider);
  }
  return truck;
}
