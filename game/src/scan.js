// Scanning: get close, hold the scan, and the planet answers. A finished scan
// earns Data, writes the Captain's Log, and charting every body in a system
// charts the system itself — the next move changes because the map changed.
import { PLANET_TYPES, sectorCharted, updateGates, SECTORS, SYSTEMS_PER_SECTOR } from './world.js';

export const SCAN_RANGE = 110;
export const SCAN_SECONDS = 2.6;
export const SKIM_RANGE = 95;
export const SKIM_PER_SECOND = 6;

/** The nearest unscanned body in range, or null. */
export function scannableBody(state) {
  const sys = state.galaxy.systems[state.currentSystem];
  let best = null;
  let bestD = SCAN_RANGE;
  for (const p of sys.planets) {
    if (p.scanned) continue;
    const pos = planetPositionOf(state, p);
    const d = Math.hypot(pos.x - state.ship.x, pos.y - state.ship.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

/** Live position of a planet (orbits advance with ship time). */
export function planetPositionOf(state, planet) {
  const a = planet.angle + planet.speed * state.time;
  return { x: Math.cos(a) * planet.orbitR, y: Math.sin(a) * planet.orbitR * 0.62 };
}

/** Advance an in-progress scan by dt; completes it when the ring fills. */
export function stepScan(state, dt) {
  const target = scannableBody(state);
  if (!target) {
    state.scan = null;
    return;
  }
  if (!state.scan || state.scan.planet !== target) {
    state.scan = { planet: target, progress: 0 };
  }
  state.scan.progress += dt / SCAN_SECONDS;
  if (state.scan.progress >= 1) completeScan(state, target);
}

/** The scan lands: Data earned, log written, system possibly charted. */
export function completeScan(state, planet) {
  const sys = state.galaxy.systems[state.currentSystem];
  planet.scanned = true;
  const type = PLANET_TYPES[planet.type];
  state.ship.data += type.data;
  state.scan = null;
  state.log.push(
    `SOL ${state.sols}: ${planet.name} — ${type.label}, ${planet.resource}. +${type.data} Data.`,
  );
  state.message = `${planet.name} scanned: ${type.label} — ${planet.resource}.`;
  if (sys.planets.every((p) => p.scanned) && !sys.charted) {
    sys.charted = true;
    state.ship.data += 15;
    state.log.push(`SOL ${state.sols}: ${sys.name} charted. +15 Data. ${sectorCharted(state.galaxy, sys.sector)}/${SYSTEMS_PER_SECTOR} in ${SECTORS[sys.sector]}.`);
    for (const gate of updateGates(state.galaxy)) {
      state.log.push(`SOL ${state.sols}: ${gate.name} stands open — ${SECTORS[gate.to === 8 ? 1 : 2]} waits.`);
      state.message = `${gate.name} stands open.`;
    }
    if (state.galaxy.systems.every((s) => s.charted)) {
      state.view = 'win';
      state.log.push(`SOL ${state.sols}: The Veil is charted. ISV Serai, mission complete.`);
    }
  }
}

/** Skimming a gas giant refuels the ship — the slow, free way home. */
export function stepSkim(state, dt) {
  const sys = state.galaxy.systems[state.currentSystem];
  for (const p of sys.planets) {
    if (p.type !== 'gas') continue;
    const pos = planetPositionOf(state, p);
    const d = Math.hypot(pos.x - state.ship.x, pos.y - state.ship.y);
    if (d < SKIM_RANGE + p.radius && state.ship.fuel < state.ship.maxFuel) {
      const gain = Math.min(SKIM_PER_SECOND * dt, state.ship.maxFuel - state.ship.fuel);
      state.ship.fuel += gain;
      if (state.ship.fuel >= state.ship.maxFuel && !state.skimLogged) {
        state.skimLogged = true;
        state.log.push(`SOL ${state.sols}: Tanks full — skimmed ${p.name}'s hydrogen skies.`);
      }
      return true;
    }
  }
  return false;
}
