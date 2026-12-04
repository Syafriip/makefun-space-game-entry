// Seeded randomness for LONG DRIFT: every layout, name pick and drift of the
// Veil Nebula comes from one seed, so the same seed always builds the same
// galaxy and the same screenshot. No Date.now, no Math.random anywhere here.
export function createRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [min, max] from a seeded stream. */
export function int(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** One item from a list, by seeded stream. */
export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

/** Seeded in-place shuffle (Fisher-Yates); returns the same array. */
export function shuffle(rng, list) {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = list[i];
    list[i] = list[j];
    list[j] = tmp;
  }
  return list;
}
