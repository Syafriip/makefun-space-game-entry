// The screenshot scenes behind ?shot=chart|drift|discovery|gate. Each one plays
// the real rules forward from a fresh galaxy for a fixed number of steps,
// steered by a small autopilot (thrust toward the target, brake when close,
// hold the scan when in range), so every frame is what a real flight looks
// like — and the same seed always gives the same frame.
import { STEP, resetState, stepWorld, say } from './state.js';
import { doJump } from './navigation.js';
import { planetPositionOf } from './scan.js';
import { discoveryPosition } from './discoveries.js';
import { tradeOffers, buyOffer } from './trade.js';

/** Fly until close to (tx, ty) and slow, or give up after `limit` steps. */
function flyTo(state, tx, ty, limit = 900) {
  for (let i = 0; i < limit; i += 1) {
    const dx = tx - state.ship.x;
    const dy = ty - state.ship.y;
    const d = Math.hypot(dx, dy);
    const speed = Math.hypot(state.ship.vx, state.ship.vy);
    let thrust = null;
    if (d > 50) thrust = { x: dx / d, y: dy / d };
    else if (speed > 45) thrust = { x: -state.ship.vx / speed, y: -state.ship.vy / speed };
    stepWorld(state, STEP, { thrust, scanning: false });
    if (state.prompt) return true; // a discovery opened a choice: stop here
    if (d < 50 && speed < 55) return true;
  }
  return false;
}

/** Fly to a planet and hold the scan until it completes (or until the scan
 * ring reaches `stopAt`, for a mid-scan frame). */
function scanPlanet(state, planet, limit = 900, stopAt = 1) {
  for (let i = 0; i < limit; i += 1) {
    if (planet.scanned) return true;
    if (state.scan && state.scan.planet === planet && state.scan.progress >= stopAt) return true;
    const pos = planetPositionOf(state, planet);
    const dx = pos.x - state.ship.x;
    const dy = pos.y - state.ship.y;
    const d = Math.hypot(dx, dy);
    const speed = Math.hypot(state.ship.vx, state.ship.vy);
    let thrust = null;
    let scanning = false;
    if (d > 70) thrust = { x: dx / d, y: dy / d };
    else {
      scanning = true;
      if (speed > 30) thrust = { x: -state.ship.vx / speed, y: -state.ship.vy / speed };
    }
    stepWorld(state, STEP, { thrust, scanning });
  }
  return planet.scanned;
}

/** Scan every body of the current system, genuinely, one at a time. */
function scanSystem(state) {
  const sys = state.galaxy.systems[state.currentSystem];
  for (const p of sys.planets) scanPlanet(state, p);
  return sys.charted;
}

/** Top the tanks up through the real mechanics: skim a gas giant here, or
 * jump home to Harborlight and buy fuel with scanned Data. */
function ensureFuel(state) {
  if (state.ship.fuel > 30) return;
  const sys = state.galaxy.systems[state.currentSystem];
  const gas = sys.planets.find((p) => p.type === 'gas');
  if (gas) {
    const pos = planetPositionOf(state, gas);
    flyTo(state, pos.x, pos.y);
    for (let i = 0; i < 60 * 14 && state.ship.fuel < state.ship.maxFuel; i += 1) {
      stepWorld(state, STEP, { thrust: null, scanning: false });
    }
    return;
  }
  if (state.currentSystem !== 0) {
    doJump(state, state.galaxy.systems[0]);
    state.view = 'flight';
  }
  if (state.ship.data >= 12) {
    state.stationOffers = tradeOffers(state);
    buyOffer(state, 'refuel');
  }
}

/** Jump (paying the real fuel cost, topping up first when needed). */
function jumpTo(state, id) {
  ensureFuel(state);
  doJump(state, state.galaxy.systems[id]);
  state.view = 'flight';
}

/** The first system with a ringed gas giant — the drift shot's stage. */
function gasGiantSystem(state) {
  for (const s of state.galaxy.systems) {
    if (s.planets.some((p) => p.type === 'gas' && p.ring)) return s;
  }
  return state.galaxy.systems[2];
}

/**
 * Set `state` to the named scene and return the screen to draw over it.
 * Scenes: chart (star map mid-survey), drift (in-system flight, scan ring),
 * discovery (the derelict's choice), gate (sector charted, gate open).
 */
export function stageShot(name, state) {
  resetState(state);
  state.view = 'flight';
  state.shotZoom = 1;
  if (name === 'drift') {
    // Zoom the flight camera onto the ship: at contact-sheet scale the
    // small row is ~230 px wide, and the unzoomed frame was a dark blur.
    state.shotZoom = 1.7;
    const sys = gasGiantSystem(state);
    jumpTo(state, sys.id);
    const gas = sys.planets.find((p) => p.type === 'gas');
    // First survey a small world outright, so the data panel is open and the
    // log holds a find; then hold the scan on the ringed giant at half.
    const small = sys.planets.find((p) => p !== gas);
    if (small) scanPlanet(state, small);
    scanPlanet(state, gas, 900, 0.55);
    const target = state.scan ? state.scan.planet : gas;
    say(state, `Scanning ${target.name} — a ringed giant, worth the fuel to reach.`);
    return { screen: 'flight' };
  }
  if (name === 'discovery') {
    // No zoom here: the choice panel already carries this frame at any
    // scale, and zooming only blows the star up over the planets.
    state.shotZoom = 1;
    jumpTo(state, 11);
    const pos = discoveryPosition({ kind: 'derelict' });
    flyTo(state, pos.x - 90, pos.y + 40);
    // Step until the derelict's choice opens (proximity triggers it).
    for (let i = 0; i < 300 && !state.prompt; i += 1) {
      stepWorld(state, STEP, { thrust: null, scanning: false });
    }
    return { screen: 'flight' };
  }
  if (name === 'gate') {
    for (let id = 0; id < 8; id += 1) {
      if (state.currentSystem !== id) jumpTo(state, id);
      scanSystem(state);
    }
    state.view = 'map';
    state.selected = state.galaxy.systems[8];
    // The fuel figure is real state, not staging text: name the tanks as
    // they are, and the route ahead as the decision.
    say(state, `FUEL ${Math.floor(state.ship.fuel)} — the Long Gate stands open. The Deep waits: 8 systems, mind the tanks.`);
    return { screen: 'map' };
  }
  // chart (default): a mid-survey star map.
  jumpTo(state, 3);
  scanSystem(state);
  state.view = 'map';
  state.selected = state.galaxy.systems[5];
  say(state, 'Route plotted to Pale Ember — the charts mark a wormhole there.');
  return { screen: 'map' };
}
