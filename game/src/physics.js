// ASTRA SURVEYOR — physics.js
// One job: how the ship moves — Newtonian thrust, drift, braking, fuel burn,
// collisions with rocks and the star, and the soft edge of the map.

import { TUNE } from './config.js';
import { planetPos, stationPos } from './world.js';

export function makeShip(shipDef) {
  return {
    def: shipDef,
    x: 0,
    y: 340,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2, // nose up, away from the station
    thrust: shipDef.thrust,
    turn: shipDef.turn,
    tankMax: shipDef.tank,
    hullMax: shipDef.hull,
    cargoMax: shipDef.cargo,
    fuel: shipDef.tank,
    hull: shipDef.hull,
    burn: TUNE.burnPerSec,
    scanRange: 150,
    scanRate: TUNE.scanRateBase,
    scoop: false,
    thrusting: false,
  };
}

// Step the ship one frame. `keys` is the live input set. Returns events.
export function stepShip(ship, keys, dt) {
  const events = [];
  ship.thrusting = false;
  if (keys.has('ArrowLeft') || keys.has('KeyA')) ship.angle -= ship.turn * dt;
  if (keys.has('ArrowRight') || keys.has('KeyD')) ship.angle += ship.turn * dt;
  if ((keys.has('ArrowUp') || keys.has('KeyW')) && ship.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * ship.thrust * dt;
    ship.vy += Math.sin(ship.angle) * ship.thrust * dt;
    ship.fuel = Math.max(0, ship.fuel - ship.burn * dt);
    ship.thrusting = true;
  }
  if (keys.has('ArrowDown') || keys.has('KeyS')) {
    // Retro burn: damp velocity, costs a little fuel.
    ship.vx *= Math.max(0, 1 - 2.2 * dt);
    ship.vy *= Math.max(0, 1 - 2.2 * dt);
    ship.fuel = Math.max(0, ship.fuel - ship.burn * 0.35 * dt);
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // Soft edge: the map pushes back instead of ending in a wall.
  const d = Math.hypot(ship.x, ship.y);
  if (d > TUNE.worldRadius) {
    const push = (d - TUNE.worldRadius) / TUNE.worldRadius;
    ship.vx -= (ship.x / d) * 260 * push * dt * 10;
    ship.vy -= (ship.y / d) * 260 * push * dt * 10;
    events.push('edge');
  }
  return events;
}

// Star gravity well: too close to the star and the hull cooks.
export function starDanger(ship, world, dt) {
  const d = Math.hypot(ship.x, ship.y);
  const dangerR = world.def.star.radius + 130;
  if (d < dangerR) {
    ship.hull = Math.max(0, ship.hull - TUNE.flareDrain * dt * (1 + (dangerR - d) / 100));
    return true;
  }
  return false;
}

// Rock hits: bounce off, lose hull, lose a little speed. Returns hits.
export function collideAsteroids(ship, world) {
  let hits = 0;
  for (const a of world.asteroids) {
    if (a.taken) continue;
    const dx = ship.x - a.x;
    const dy = ship.y - a.y;
    const rr = a.r + 12;
    const d2 = dx * dx + dy * dy;
    if (d2 < rr * rr && d2 > 0.01) {
      const d = Math.sqrt(d2);
      const nx = dx / d;
      const ny = dy / d;
      // Push out and reflect the velocity component into the rock.
      ship.x = a.x + nx * rr;
      ship.y = a.y + ny * rr;
      const vn = ship.vx * nx + ship.vy * ny;
      if (vn < 0) {
        ship.vx -= 1.6 * vn * nx;
        ship.vy -= 1.6 * vn * ny;
        ship.hull = Math.max(0, ship.hull - TUNE.asteroidDamage);
        hits++;
      }
    }
  }
  return hits;
}

// Nearest scannable thing within range: a planet or an anomaly.
// Returns the LIVE object (never a copy), so scan progress lands on it.
export function nearestTarget(ship, world) {
  let best = null;
  let bestD = Infinity;
  const consider = (obj, kind, pos, range) => {
    const d = Math.hypot(ship.x - pos.x, ship.y - pos.y) - (obj.radius || obj.r || 0);
    if (d < range && d < bestD) {
      bestD = d;
      best = { obj, kind, dist: d };
    }
  };
  for (const p of world.planets) {
    consider(p, 'planet', planetPos(p), ship.scanRange + p.radius);
  }
  for (const a of world.anomalies) {
    if (!a.found) consider(a, 'anomaly', { x: a.x, y: a.y }, ship.scanRange + 40);
  }
  return best;
}

// Is the ship close enough to dock with the station?
export function nearStation(ship, world) {
  if (!world.station) return false;
  const sp = stationPos(world);
  return Math.hypot(ship.x - sp.x, ship.y - sp.y) < 120;
}

// Is the ship close enough to the jump gate?
export function nearGate(ship, world) {
  return Math.hypot(ship.x - world.gate.x, ship.y - world.gate.y) < 130;
}

// Distance helper shared by the HUD and the minimap.
export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}
