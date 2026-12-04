// Star-map navigation: routes, jumps between systems, and the Lost Gates.
// A jump costs fuel by distance and one sol of ship time — the map rewards
// going further, and only if you can afford the way back.
import { jumpFuelCost } from './ship.js';
import { SECTORS, sectorCharted, SYSTEMS_PER_SECTOR } from './world.js';

/** Can the ship jump from `from` to `to` right now? Returns a reason when not. */
export function jumpCheck(state, from, to) {
  if (from.id === to.id) return 'Already here.';
  // Beyond the first sector, a system is only reachable once its gate stands open.
  if (to.sector > 0) {
    const gate = state.galaxy.gates[to.sector - 1];
    if (!gate.open) return `${SECTORS[to.sector]} lies beyond ${gate.name}. Chart ${SECTORS[gate.from]} first.`;
  }
  const cost = jumpFuelCost(from, to);
  if (state.ship.fuel < cost) return `Needs ${cost} fuel — ${Math.floor(state.ship.fuel)} aboard. Skim a gas giant or dock.`;
  return null;
}

/** Perform the jump: spend fuel, spend a sol, arrive at the system. */
export function doJump(state, to) {
  const from = state.galaxy.systems[state.currentSystem];
  const cost = jumpFuelCost(from, to);
  state.ship.fuel -= cost;
  state.sols += 1;
  state.currentSystem = to.id;
  to.visited = true;
  state.ship.x = 0;
  state.ship.y = 0;
  state.ship.vx = 0;
  state.ship.vy = 0;
  state.ship.trail = [];
  state.scan = null;
  state.prompt = null;
  state.view = 'flight';
  state.message = `SOL ${state.sols} — arrived ${to.name}, ${SECTORS[to.sector]}.`;
  state.log.push(`SOL ${state.sols}: Jumped to ${to.name} (${to.starKind}) — ${cost} fuel.`);
  return cost;
}

/** The nearest system to a map point, for clicks on the star map. */
export function systemAt(galaxy, mx, my, radius = 26) {
  let best = null;
  let bestD = radius;
  for (const s of galaxy.systems) {
    const d = Math.hypot(s.x - mx, s.y - my);
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best;
}

/** One-line sector progress, for the map panel and the log. */
export function sectorLine(galaxy, sector) {
  const n = sectorCharted(galaxy, sector);
  return `${SECTORS[sector]} — ${n}/${SYSTEMS_PER_SECTOR} charted`;
}
