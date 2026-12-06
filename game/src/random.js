// ASTRA SURVEYOR — random.js
// One job: a tiny seeded RNG so the world, the shots and the replays agree.
// Mulberry32: small, fast, deterministic from one integer seed.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Roll `n` values in [min, max) from a seed without keeping the generator.
export function seededRange(seed, n, min, max) {
  const rnd = mulberry32(seed);
  const out = [];
  for (let i = 0; i < n; i++) out.push(min + rnd() * (max - min));
  return out;
}

// Pick one item from a list with a seeded roll.
export function seededPick(seed, list) {
  const rnd = mulberry32(seed);
  return list[Math.floor(rnd() * list.length)];
}
