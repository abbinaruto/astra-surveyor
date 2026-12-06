// ASTRA SURVEYOR — world.js
// One job: build a star system from the config — star, orbiting planets,
// asteroid belts, anomalies, jump gate and station — and advance the orbits.

import { SYSTEMS, TUNE } from './config.js';
import { mulberry32 } from './random.js';

export function buildSystem(sysDef, seed) {
  const rnd = mulberry32(seed);
  const planets = sysDef.planets.map((p, i) => ({
    ...p,
    angle: rnd() * Math.PI * 2,
    phase: i * 1.7,
    surveyed: false,
    scan: 0,
  }));
  const asteroids = [];
  for (const belt of sysDef.belts) {
    for (let i = 0; i < belt.count; i++) {
      const a = rnd() * Math.PI * 2;
      const r = belt.orbit + (rnd() - 0.5) * belt.width;
      asteroids.push({
        x: Math.cos(a) * r,
        y: Math.sin(a) * r,
        r: 5 + rnd() * 11,
        spin: (rnd() - 0.5) * 1.5,
        rot: rnd() * Math.PI * 2,
        drift: 0.02 + rnd() * 0.05,
        angle: a,
        orbit: r,
        ore: rnd() < 0.35,
        taken: false,
      });
    }
  }
  const anomalies = sysDef.anomalies.map((a) => ({ ...a, found: false, scan: 0 }));
  // The station orbits Helia's star; other systems get a jump gate at the rim.
  const station = sysDef.id === 'helia'
    ? { x: 0, y: 0, orbit: 300, angle: 0.6, radius: 26 }
    : null;
  const gate = { x: 0, y: -TUNE.worldRadius + 60, radius: 34 };
  // Fixed background stars for this system, so the sky never flickers.
  const stars = [];
  for (let i = 0; i < 220; i++) {
    stars.push({
      x: (rnd() - 0.5) * 4200,
      y: (rnd() - 0.5) * 4200,
      r: 0.6 + rnd() * 1.8,
      tw: rnd() * Math.PI * 2,
      warm: rnd() < 0.25,
    });
  }
  // Nebula blobs: soft colour washes behind everything.
  const nebulae = [];
  for (let i = 0; i < 7; i++) {
    nebulae.push({
      x: (rnd() - 0.5) * 3000,
      y: (rnd() - 0.5) * 3000,
      r: 420 + rnd() * 520,
      hue: [265, 210, 320, 190, 15][i % 5],
    });
  }
  return {
    def: sysDef,
    planets,
    asteroids,
    anomalies,
    station,
    gate,
    stars,
    nebulae,
    time: 0,
  };
}

// Advance orbits and asteroid drift by dt seconds.
export function stepWorld(world, dt) {
  world.time += dt;
  for (const p of world.planets) p.angle += p.speed * dt;
  for (const a of world.asteroids) {
    a.angle += a.drift * dt * 0.12;
    a.rot += a.spin * dt;
    a.x = Math.cos(a.angle) * a.orbit;
    a.y = Math.sin(a.angle) * a.orbit;
  }
  if (world.station) world.station.angle += 0.03 * dt;
}

// Planet's current position (planets circle the star at the origin).
export function planetPos(p) {
  return { x: Math.cos(p.angle) * p.orbit, y: Math.sin(p.angle) * p.orbit };
}

export function stationPos(world) {
  const s = world.station;
  return { x: Math.cos(s.angle) * s.orbit, y: Math.sin(s.angle) * s.orbit };
}

// Find the system definition by id.
export function systemDef(id) {
  return SYSTEMS.find((s) => s.id === id);
}
