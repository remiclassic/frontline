import type { Match } from './Match';

/** Leave no passenger references behind when switching exercises or returning with Home. */
export function leaveRideDrill(m: Match) {
  if (!m.opts.training) return;
  for (const s of m.squad) {
    if (s.vehicle) m.exitVehicle(s);
    if (s.dragging) m.dropCasualty(s);
  }
}

function stageCrew(m: Match, type: 'truck' | 'heli') {
  if (!m.opts.training) return;
  const p = m.player;
  const ride = m.vehicles.find(v => v.home.team === p.team && v.type === type && !v.convoy);
  if (!ride) return;
  leaveRideDrill(m);
  for (const rider of [...ride.seats]) if (rider) m.exitVehicle(rider);
  const wreck = m.dyn.wrecks.get(ride.id);
  if (wreck) {
    m.col.remove(wreck.col);
    m.nav.removeDynamic(wreck.nav);
    m.dyn.wrecks.delete(ride.id);
    m.dyn.navDirty = true;
  }
  ride.reset();
  ride.team = p.team;
  ride.alt = type === 'heli' ? 27 : 0;
  ride.pos.y = m.homeY(ride) + ride.alt;
  ride.parked = type === 'truck';
  if (type === 'heli') for (const gun of ride.mounts) gun.pitch = -.32;
  const mates = m.squad.filter(s => s !== p && s.ai);
  for (const s of [p, ...mates]) {
    if (s.state !== 'alive' || s.knockdownT > 0) m.spawn(s, 'hq');
    if (m.enterVehicle(s, ride)) s.pos.copy(ride.pos);
  }
  return ride;
}

export function stageAircrew(m: Match) {
  return stageCrew(m, 'heli');
}

/** Seat the existing squad in the Mule's marked HQ bay, away from practice camps. */
export function stageRideDrill(m: Match) {
  const truck = stageCrew(m, 'truck');
  if (!truck) return;
  // The two bench riders face the open side. The player's first seat change
  // now goes straight to the empty bench directly opposite a squadmate.
  const rider = truck.seats[2];
  if (rider && truck.seats[3]) {
    m.switchSeat(rider);
    m.switchSeat(rider);
  }
  return truck;
}
