// ASTRA SURVEYOR — upgrades.js
// One job: the station shop — what is for sale, what it costs, what it does,
// and which ships the player owns. The station screen reads this, nothing else.

import { SHIPS, UPGRADES } from './config.js';

export function shopState(game) {
  return {
    upgrades: UPGRADES.map((u) => ({
      ...u,
      owned: game.ownedUpgrades.has(u.id),
      afford: game.credits >= u.cost && !game.ownedUpgrades.has(u.id),
    })),
    ships: SHIPS.map((s) => ({
      ...s,
      owned: game.ownedShips.has(s.id),
      current: game.ship.def.id === s.id,
      afford: game.credits >= s.cost && !game.ownedShips.has(s.id),
    })),
  };
}

// Buy an upgrade: charge, mark owned, apply its effect to the live ship.
export function buyUpgrade(game, id) {
  const u = UPGRADES.find((x) => x.id === id);
  if (!u || game.ownedUpgrades.has(id) || game.credits < u.cost) return false;
  game.credits -= u.cost;
  game.ownedUpgrades.add(id);
  u.apply(game.ship);
  return true;
}

// Buy (or switch to) a ship: the new hull keeps the upgrades that fit it.
export function buyShip(game, id) {
  const def = SHIPS.find((s) => s.id === id);
  if (!def) return false;
  if (!game.ownedShips.has(id)) {
    if (game.credits < def.cost) return false;
    game.credits -= def.cost;
    game.ownedShips.add(id);
  }
  if (game.ship.def.id === id) return true;
  const keep = {
    fuelRatio: game.ship.fuel / game.ship.tankMax,
    hullRatio: game.ship.hull / game.ship.hullMax,
    upgrades: [...game.ownedUpgrades],
  };
  const { makeShip } = game._deps;
  const next = makeShip(def);
  for (const uid of keep.upgrades) {
    const u = UPGRADES.find((x) => x.id === uid);
    if (u) u.apply(next);
  }
  next.fuel = next.tankMax * keep.fuelRatio;
  next.hull = next.hullMax * keep.hullRatio;
  next.x = game.ship.x;
  next.y = game.ship.y;
  next.vx = game.ship.vx;
  next.vy = game.ship.vy;
  next.angle = game.ship.angle;
  game.ship = next;
  return true;
}

// Station services: refuel and repair, priced per unit.
export function refuelCost(game) {
  return Math.ceil((game.ship.tankMax - game.ship.fuel) * 0.6);
}

export function repairCost(game) {
  return Math.ceil((game.ship.hullMax - game.ship.hull) * 0.8);
}

export function refuel(game) {
  const cost = refuelCost(game);
  if (cost <= 0 || game.credits < cost) return false;
  game.credits -= cost;
  game.ship.fuel = game.ship.tankMax;
  return true;
}

export function repair(game) {
  const cost = repairCost(game);
  if (cost <= 0 || game.credits < cost) return false;
  game.credits -= cost;
  game.ship.hull = game.ship.hullMax;
  return true;
}

export function sellSamples(game) {
  if (game.samples <= 0) return 0;
  const value = game.samples * 15;
  game.credits += value;
  game.creditsEarned += value;
  game.samples = 0;
  return value;
}
