// rng.js — Deterministic seeded RNG (mulberry32) for FROSTHOLD GARDEN.
// One clear job: every random choice in the game comes from here, so a
// fixed seed replays byte-identical runs (determinism gate).
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
