// Discoveries: the things that change the next move. A fuel cache, a wormhole
// pair, a derelict with a choice, and storm systems that punish the unshielded.
// Each one fires once, writes the log, and re-prices the route ahead.
export const DISCOVERY_RANGE = 130;

/** The system's undiscovered discovery, if the ship is close enough to find it. */
export function discoveryNear(state) {
  const sys = state.galaxy.systems[state.currentSystem];
  const d = sys.discovery;
  if (!d || d.found || (d.kind === 'derelict' && d.resolved)) return null;
  // Caches orbit the star; the wormhole hangs off-system; the derelict drifts
  // at the edge. Each sits away from the arrival point, so finding one is
  // a choice to fly there, never an accident of jumping in.
  const pos = discoveryPosition(d);
  const dist = Math.hypot(state.ship.x - pos.x, state.ship.y - pos.y);
  return dist < DISCOVERY_RANGE ? d : null;
}

/** Where a discovery sits in the system view, for the renderer. */
export function discoveryPosition(discovery) {
  if (discovery.kind === 'derelict') return { x: 260, y: -150 };
  if (discovery.kind === 'wormhole') return { x: 330, y: 190 };
  return { x: 0, y: 0 };
}

/** Resolve a discovery the ship has reached. Wormholes and caches resolve at
 * once; the derelict opens a choice and resolves when the player picks. */
export function triggerDiscovery(state, discovery) {
  const sys = state.galaxy.systems[state.currentSystem];
  if (discovery.kind === 'cache') {
    discovery.found = true;
    const gain = 40;
    state.ship.fuel = Math.min(state.ship.maxFuel, state.ship.fuel + gain);
    state.log.push(`SOL ${state.sols}: Fuel cache found in ${sys.name} — +${gain} fuel.`);
    state.message = `Fuel cache: +${gain} fuel.`;
    return 'cache';
  }
  if (discovery.kind === 'wormhole') {
    discovery.found = true;
    const pair = state.galaxy.systems[discovery.pair];
    pair.discovery.found = true;
    state.currentSystem = pair.id;
    pair.visited = true;
    state.ship.x = 0;
    state.ship.y = 0;
    state.ship.vx = 0;
    state.ship.vy = 0;
    state.ship.trail = [];
    state.scan = null;
    state.log.push(`SOL ${state.sols}: Through the wormhole — ${sys.name} to ${pair.name}, no fuel spent.`);
    state.message = `Wormhole: arrived ${pair.name}, no fuel spent.`;
    return 'wormhole';
  }
  if (discovery.kind === 'derelict') {
    state.prompt = {
      kind: 'derelict',
      title: 'Derelict — ISV Halcyon',
      text: 'Her holds are sealed. Her reactor is cold. Salvage risks the hull — but the Guild pays for her logs.',
      options: ['[1] Salvage her logs  (+25 Data, −8 Hull)', '[2] Leave her to the dark'],
    };
    state.message = 'Derelict found: ISV Halcyon.';
    return 'derelict';
  }
  return null;
}

/** Answer the derelict's choice. */
export function answerPrompt(state, index) {
  const sys = state.galaxy.systems[state.currentSystem];
  const d = sys.discovery;
  if (!state.prompt || !d || d.kind !== 'derelict') return;
  d.found = true;
  d.resolved = true;
  state.prompt = null;
  if (index === 0) {
    state.ship.data += 25;
    state.ship.hull = Math.max(0, state.ship.hull - 8);
    state.log.push(`SOL ${state.sols}: Salvaged the Halcyon's logs. +25 Data, −8 Hull.`);
    state.message = 'Salvaged: +25 Data, −8 Hull.';
    if (state.ship.hull <= 0) state.view = 'over';
  } else {
    state.log.push(`SOL ${state.sols}: Left the Halcyon adrift. Some doors stay shut.`);
    state.message = 'Left the derelict behind.';
  }
}

/** Storm systems bleed hull every second unless the shield is fitted. */
export function stepStorm(state, dt) {
  const sys = state.galaxy.systems[state.currentSystem];
  if (!sys.storm) return;
  if (state.ship.shield) return;
  state.ship.hull = Math.max(0, state.ship.hull - 3.5 * dt);
  state.stormWarning = true;
  if (state.ship.hull <= 0) state.view = 'over';
}
