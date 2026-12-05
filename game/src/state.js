// The game state and its one rules step. main.js drives this from live input;
// shots.js drives it from a scripted autopilot. Same state, same rules, same
// frames — a screenshot is a real moment of a real game.
import { createGalaxy } from './world.js';
import { createShip, stepShip } from './ship.js';
import { stepScan, stepSkim } from './scan.js';
import { discoveryNear, triggerDiscovery, stepStorm } from './discoveries.js';
import { sfx } from './audio.js';

export const STEP = 1 / 60;
export const MESSAGE_SECONDS = 5;

/** A fresh game: the Serai at Harborlight, Sol 1, tanks full, log open. */
export function createState() {
  const galaxy = createGalaxy();
  galaxy.systems[0].visited = true;
  return {
    galaxy,
    ship: createShip(),
    view: 'title',
    currentSystem: 0,
    selected: galaxy.systems[0],
    sols: 1,
    log: ['SOL 1: ISV Serai departs Harborlight Station. The Veil waits.'],
    message: '',
    messageTimer: 0,
    time: 0,
    scan: null,
    prompt: null,
    stationOffers: [],
    thrusting: false,
    skimming: false,
    skimLogged: false,
    stormWarning: false,
    best: 0,
    // Screenshot framing: flight-camera zoom for ?shot= scenes (1 = live
    // play). Set by shots.js per scene; resetState restores it to 1.
    shotZoom: 1,
  };
}

/** Reset a state to a fresh game (same seed, same galaxy). */
export function resetState(state) {
  const fresh = createState();
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
}

/** Advance the world one fixed step. `ctl` carries the live (or scripted) input. */
export function stepWorld(state, dt, ctl) {
  state.time += dt;
  if (state.messageTimer > 0) {
    state.messageTimer -= dt;
    if (state.messageTimer <= 0) state.message = '';
  }
  if (state.view !== 'flight') {
    state.thrusting = false;
    state.skimming = false;
    return;
  }
  const ship = state.ship;
  let thrusting = false;
  if (ctl.thrust && !state.prompt) {
    const angle = Math.atan2(ctl.thrust.y, ctl.thrust.x);
    stepShip(ship, dt, 1, angle);
    thrusting = true;
  } else {
    stepShip(ship, dt, 0, ship.angle);
  }
  state.thrusting = thrusting;
  if (thrusting && Math.floor(state.time * 8) !== Math.floor((state.time - dt) * 8)) sfx.thrust();
  if (ctl.scanning && !state.prompt) stepScan(state, dt);
  else if (state.scan) state.scan = null;
  state.skimming = stepSkim(state, dt);
  stepStorm(state, dt);
  if (ship.hull <= 0) {
    state.view = 'over';
    return;
  }
  if (!state.prompt) {
    const found = discoveryNear(state);
    if (found) {
      const kind = triggerDiscovery(state, found);
      if (kind === 'discovery' || kind === 'cache' || kind === 'wormhole') sfx.discovery();
      if (kind === 'derelict') sfx.discovery();
    }
  }
}

/** Show a message line for a few seconds. */
export function say(state, text) {
  state.message = text;
  state.messageTimer = MESSAGE_SECONDS;
}
