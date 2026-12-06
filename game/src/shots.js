// ASTRA SURVEYOR — shots.js
// One job: the four deterministic screenshot scenes. Each builds a fixed
// game state from the seed, advances a fixed number of sim steps, and draws
// one frame — same seed, same pixels, every time. The page reads ?shot=.

import { createGame, update } from './game.js';
import { draw } from './game.js';
import { planetPos } from './world.js';
import { SYSTEMS } from './config.js';

// A fake input that holds exactly the keys a scene needs.
function fakeInput(keys) {
  return {
    keys: new Set(keys),
    pressed: new Set(),
    clicks: [],
    endFrame() {},
  };
}

function baseGame() {
  const audio = {
    unlock() {}, setThrust() {}, scanTick() {}, scanDone() {},
    discover() {}, mission() {}, hit() {}, coin() {}, dock() {},
    jump() {}, toggleMute() { return false; }, muted: false,
  };
  const game = createGame(audio);
  game.screen = 'fly';
  return game;
}

function placeNearPlanet(game, planetId, dist, angle) {
  const p = game.world.planets.find((x) => x.id === planetId);
  const pos = planetPos(p);
  game.ship.x = pos.x + Math.cos(angle) * (p.radius + dist);
  game.ship.y = pos.y + Math.sin(angle) * (p.radius + dist);
  game.ship.angle = angle + Math.PI / 2;
  game.ship.vx = -Math.sin(angle) * 40;
  game.ship.vy = Math.cos(angle) * 40;
  return p;
}

// 1-flight (cover): the Kestrel thrusting past the ringed giant Keth,
// HUD full: fuel, hull, credits, mission, log, minimap.
export function shotFlight(ctx) {
  const game = baseGame();
  // Jump to Veskar with a believable expedition in progress.
  game.progress.helia.planets = { merrow: true, dune: true, glace: true };
  game.surveyedTotal = 3;
  game.credits = 342;
  game.creditsEarned = 342;
  game.samples = 4;
  game.samplesTotal = 4;
  game.log = [
    { text: 'Merrow surveyed (+40 cr, +1 sample). Liquid water confirmed.', kind: 'discover', t: 120 },
    { text: 'Dune-9 surveyed (+40 cr, +1 sample). Riverbeds, dry for a million years.', kind: 'discover', t: 260 },
    { text: 'Glace surveyed (+40 cr, +1 sample). Cryo geysers venting on schedule.', kind: 'discover', t: 410 },
    { text: 'Jumped to Veskar. New worlds to chart.', kind: 'discover', t: 480 },
  ];
  game.elapsed = 512;
  game._prevMissions = ['m1'];
  // Rebuild the world as Veskar with those surveys counted.
  GameModule.loadSystem(game, 'veskar');
  game.ship.x = 0;
  game.ship.y = 0;
  const p = placeNearPlanet(game, 'keth', 150, -0.6);
  game.ship.fuel = 78;
  game.ship.hull = 92;
  const input = fakeInput(['ArrowUp']);
  for (let i = 0; i < 90; i++) update(game, input, 1 / 60);
  draw(game, ctx);
  return game;
}

// 2-scan: mid-scan on the crystal world Spire, scan ring at 62%,
// discovery banner about to land, log showing the last find.
export function shotScan(ctx) {
  const game = baseGame();
  game.progress.helia.planets = { merrow: true, dune: true, glace: true, ferros: true };
  game.progress.veskar.planets = { keth: true };
  game.credits = 415;
  game.creditsEarned = 415;
  game.samples = 5;
  game.samplesTotal = 5;
  game.elapsed = 640;
  game.log = [
    { text: 'Ferros surveyed (+40 cr, +1 sample). Lava flows still moving.', kind: 'discover', t: 300 },
    { text: 'Keth surveyed (+40 cr, +1 sample). Rings made of shattered moons.', kind: 'discover', t: 520 },
    { text: 'Unknown signal detected near Spire. Investigate.', kind: 'info', t: 600 },
  ];
  game._prevMissions = ['m1', 'm3', 'm4'];
  GameModule.loadSystem(game, 'veskar');
  const p = placeNearPlanet(game, 'spire', 130, 2.4);
  p.scan = 0.62;
  game.ship.fuel = 64;
  game.ship.hull = 88;
  const input = fakeInput(['KeyE']);
  for (let i = 0; i < 30; i++) update(game, input, 1 / 60);
  // Hold the scan at 62% for the frame: re-set after the sim nudged it.
  p.scan = 0.62;
  draw(game, ctx);
  return game;
}

// 3-briefing: the expedition briefing — three systems, eight missions.
export function shotBriefing(ctx) {
  const game = baseGame();
  game.screen = 'briefing';
  game.titleT = 1.2;
  draw(game, ctx);
  return game;
}

// 4-station: docked at Helia Station, shop open — services, upgrades,
// ships, credits and cargo on the table.
export function shotStation(ctx) {
  const game = baseGame();
  game.credits = 486;
  game.creditsEarned = 486;
  game.samples = 6;
  game.samplesTotal = 6;
  game.ship.fuel = 42;
  game.ship.hull = 71;
  game.screen = 'station';
  game.shop = UpgradesModule.shopState(game);
  game.refuelCost = UpgradesModule.refuelCost(game);
  game.repairCost = UpgradesModule.repairCost(game);
  draw(game, ctx);
  return game;
}

// Imports at the bottom keep the shot functions readable up top; ES module
// imports are hoisted, so these are available when the functions run.
import * as GameModule from './game.js';
import * as UpgradesModule from './upgrades.js';

export const SHOTS = {
  flight: shotFlight,
  scan: shotScan,
  briefing: shotBriefing,
  station: shotStation,
};

export function takeShot(ctx, name) {
  const fn = SHOTS[name];
  if (!fn) throw new Error(`unknown shot: ${name}`);
  return fn(ctx);
}
