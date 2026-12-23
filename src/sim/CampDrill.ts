import { MAP } from '../world/Layout';
import { CAMP, siteObstacle } from './BuildSites';
import type { Match } from './Match';

const meadows = [[-130, 130], [-190, 155], [-170, 155]];

/** Green Valley's practice meadow. Enter from the west, exit on the east,
 * and keep looking straight ahead to preview the first camp. */
export function stageCampDrill(m: Match) {
  if (!m.opts.training || MAP.id !== 'valley') return;
  const team = m.player.team;
  const truck = m.vehicles.find(v => v.type === 'truck' && v.home.team === team && !v.convoy);
  if (!truck) return;

  // Repeating this drill needs a fresh outpost slot and a clear practice area.
  for (const st of [...m.built]) if (st.team === team) m.removeStructure(st);
  for (const f of [...m.fobs]) if (f.team === team) m.destroyFob(f, null, true);
  for (const rider of [...truck.seats]) if (rider) m.exitVehicle(rider);
  const wreck = m.dyn.wrecks.get(truck.id);
  if (wreck) {
    m.col.remove(wreck.col);
    m.nav.removeDynamic(wreck.nav);
    m.dyn.wrecks.delete(truck.id);
    m.dyn.navDirty = true;
  }
  truck.reset();
  truck.team = team;
  // A previous exercise may have left a vehicle or squadmate in the first clearing.
  const ahead = truck.spec.hx + 1.1 + CAMP.reach;
  const [x, z] = meadows.find(([x, z]) =>
    !siteObstacle(m, x, z, Math.PI) && !siteObstacle(m, x + ahead, z, -Math.PI / 2)) ?? meadows[0];
  truck.pos.set(x, m.terrain.heightAt(x, z), z);
  truck.yaw = Math.PI;
  m.ev.emit('vehicleRespawn', truck);
}
