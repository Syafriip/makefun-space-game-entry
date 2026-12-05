// The galaxy of LONG DRIFT: 24 named systems in 3 sectors of the Veil Nebula,
// built once from the seed. Every planet, station, cache, wormhole, derelict,
// storm and gate lives here; the other modules only read and change it.
import { createRandom, int, pick, shuffle } from './random.js';

export const SEED = 20261204;
export const SECTORS = ['The Shallows', 'The Veil Deep', 'The Far Reach'];
export const SYSTEMS_PER_SECTOR = 8;

export const PLANET_TYPES = {
  terran: { label: 'Terran World', color: '#5da85f', data: 8 },
  ocean: { label: 'Ocean World', color: '#3f8fd2', data: 9 },
  desert: { label: 'Desert World', color: '#d2a24a', data: 6 },
  ice: { label: 'Ice World', color: '#bfe3ea', data: 7 },
  gas: { label: 'Gas Giant', color: '#d98a4a', data: 10 },
  lava: { label: 'Lava World', color: '#e05a2e', data: 11 },
  barren: { label: 'Barren Rock', color: '#9a938a', data: 4 },
  crystal: { label: 'Crystal World', color: '#b678e0', data: 12 },
};

const SYSTEM_NAMES = [
  // The Shallows
  'Harborlight', 'Kestrel’s Rest', 'Vey Hollow', 'Tallow Star', 'Mira’s Cradle',
  'Pale Ember', 'Sable Drift', 'The Long Gate',
  // The Veil Deep
  'Veil Anchorage', 'Hollow Choir', 'Dusk Meridian', 'The Derelict', 'Widow’s Lantern',
  'Quiet Maw', 'Sister Static', 'The Second Gate',
  // The Far Reach
  'Far Beacon', 'Cold Psalm', 'The Last Choir', 'Amber Requiem', 'Glass Tide',
  'The Pale King', 'Endless Vigil', 'Serai’s Promise',
];

const STAR_TYPES = [
  { kind: 'amber dwarf', color: '#e8b34a' },
  { kind: 'blue giant', color: '#7fb8ff' },
  { kind: 'red dwarf', color: '#ff7a5c' },
  { kind: 'white star', color: '#f2f0e4' },
  { kind: 'violet star', color: '#c78bff' },
];

const PLANET_NAMES = [
  'Ash', 'Bruma', 'Cael', 'Dorne', 'Edda', 'Fenn', 'Gallow', 'Hale', 'Ivo',
  'Juno', 'Keth', 'Lira', 'Morrow', 'Ness', 'Orin', 'Pell', 'Quill', 'Rook',
  'Sable', 'Tove', 'Ulm', 'Vessa', 'Wren', 'Yara', 'Zev', 'Alder', 'Bryn',
  'Corin', 'Dara', 'Ember', 'Fable', 'Greer', 'Hollow', 'Iris', 'Jove',
  // Appended in the R2 revision: the galaxy holds up to ~69 planets and the
  // old 35-name list wrapped, so the same name recurred in different
  // systems. Appending keeps the first 35 assignments identical.
  'Aldous', 'Briar', 'Caspian', 'Delia', 'Elowen', 'Fenwick', 'Galen',
  'Hester', 'Ilya', 'Jasper', 'Kira', 'Lark', 'Maren', 'Nadia', 'Oren',
  'Petra', 'Quinn', 'Rowan', 'Sana', 'Tamsin', 'Ulric', 'Veda', 'Wilder',
  'Xanthe', 'Yusuf', 'Zelda', 'Ambrose', 'Beryl', 'Cato', 'Dunstan', 'Elara',
  'Frost', 'Gideon', 'Hazel',
];

/** Build the whole galaxy from the seed. Pure: same seed, same galaxy. */
export function createGalaxy() {
  const rng = createRandom(SEED);
  const names = shuffle(rng, [...PLANET_NAMES]);
  let nameAt = 0;
  const systems = [];
  for (let id = 0; id < 24; id += 1) {
    const sector = Math.floor(id / SYSTEMS_PER_SECTOR);
    const slot = id % SYSTEMS_PER_SECTOR;
    // Sectors fan out across the map; systems scatter inside their sector band.
    const bandX = 90 + sector * 360;
    const x = bandX + 40 + rng() * 260;
    const y = 70 + slot * 72 + rng() * 46;
    const star = pick(rng, STAR_TYPES);
    const planetCount = id === 0 ? 2 : int(rng, 2, 3);
    const planets = [];
    const types = shuffle(rng, Object.keys(PLANET_TYPES));
    for (let p = 0; p < planetCount; p += 1) {
      const type = types[p % types.length];
      planets.push({
        name: names[nameAt % names.length],
        type,
        orbitR: 120 + p * 95 + int(rng, 0, 30),
        angle: rng() * Math.PI * 2,
        speed: (0.02 + rng() * 0.03) * (rng() < 0.5 ? 1 : -1),
        radius: type === 'gas' ? 30 : 12 + int(rng, 0, 10),
        ring: type === 'gas' && rng() < 0.7,
        scanned: false,
        resource: pick(rng, ['Helium-3', 'Water ice', 'Rare earths', 'Exotic crystal', 'Ancient alloy', 'Bio-lumens']),
      });
      nameAt += 1;
    }
    systems.push({
      id,
      name: SYSTEM_NAMES[id],
      sector,
      x,
      y,
      starKind: star.kind,
      starColor: star.color,
      planets,
      charted: false,
      station: null,
      discovery: null,
      storm: false,
      visited: false,
    });
  }

  // Stations: one per sector, at the sector's first system.
  systems[0].station = { name: 'Harborlight Station', kind: 'station' };
  systems[8].station = { name: 'Veil Anchorage', kind: 'station' };
  systems[16].station = { name: 'Far Reach Beacon', kind: 'station' };

  // Fuel caches, hidden in three systems.
  systems[3].discovery = { kind: 'cache', name: 'Fuel Cache', found: false };
  systems[12].discovery = { kind: 'cache', name: 'Fuel Cache', found: false };
  systems[20].discovery = { kind: 'cache', name: 'Fuel Cache', found: false };

  // A wormhole pair: a shortcut across the Veil.
  systems[5].discovery = { kind: 'wormhole', name: 'Wormhole — Pale Mouth', pair: 19, found: false };
  systems[19].discovery = { kind: 'wormhole', name: 'Wormhole — Far Mouth', pair: 5, found: false };

  // The derelict: salvage or leave it.
  systems[11].discovery = { kind: 'derelict', name: 'Derelict — ISV Halcyon', found: false, resolved: false };

  // Storm systems: hull bleeds here without a shield.
  systems[14].storm = true;
  systems[21].storm = true;

  // The Lost Gates open when their sector is fully charted. They sit at the
  // bottom of the map, clear of the systems, on their sector's boundary.
  const gates = [
    { id: 0, name: 'The Long Gate', from: 0, to: 8, x: 470, y: 665, open: false },
    { id: 1, name: 'The Second Gate', from: 1, to: 16, x: 830, y: 665, open: false },
  ];

  return { systems, gates, rng };
}

/** How many systems of a sector are charted. */
export function sectorCharted(galaxy, sector) {
  return galaxy.systems.filter((s) => s.sector === sector && s.charted).length;
}

/** Open any gate whose sector is fully charted; returns the gates just opened. */
export function updateGates(galaxy) {
  const opened = [];
  for (const gate of galaxy.gates) {
    if (!gate.open && sectorCharted(galaxy, gate.from) === SYSTEMS_PER_SECTOR) {
      gate.open = true;
      opened.push(gate);
    }
  }
  return opened;
}

/** A system's planets, with their live positions. */
export function planetPosition(planet, time) {
  const a = planet.angle + planet.speed * time;
  return { x: Math.cos(a) * planet.orbitR, y: Math.sin(a) * planet.orbitR * 0.62, angle: a };
}
