// ASTRA SURVEYOR — game.js
// One job: the game itself — screens, the expedition state, scanning,
// docking, jumping, missions and the discovery log. Rendering lives in
// render.js, movement in physics.js, the shop in upgrades.js.

import { SYSTEMS, SHIPS, MISSIONS, TUNE, DISCOVERY_LINES, UPGRADES } from './config.js';
import { buildSystem, stepWorld, planetPos, stationPos, systemDef } from './world.js';
import { makeShip, stepShip, starDanger, collideAsteroids, nearestTarget, nearStation, nearGate } from './physics.js';
import { missionStatus, currentMission, missionReward } from './missions.js';
import { shopState, buyUpgrade, buyShip, refuelCost, repairCost, refuel, repair, sellSamples } from './upgrades.js';
import { drawWorld, drawHUD, drawTitle, drawBriefing, drawStation, drawComplete } from './render.js';
import { seededPick } from './random.js';

export function createGame(audio) {
  const game = {
    screen: 'title',
    titleT: 0,
    seed: 20261204,
    audio,
    elapsed: 0,
    credits: TUNE.startCredits,
    creditsEarned: 0,
    samples: 0,
    samplesTotal: 0,
    surveyedTotal: 0,
    anomaliesFound: 0,
    visited: new Set(['helia']),
    ownedUpgrades: new Set(),
    ownedShips: new Set(['kestrel']),
    progress: {}, // systemId -> { planets: {id: true}, anomalies: {id: true} }
    log: [],
    banner: null,
    bannerT: 0,
    prompt: '',
    scanTarget: null,
    trail: [],
    gateOpen: false,
    paused: false,
    over: false,
    missionList: [],
    systemsPreview: [],
    shop: null,
    refuelCost: 0,
    repairCost: 0,
    currentMission: null,
    missionsDoneCount: 0,
    world: null,
    ship: null,
    systemIndex: 0,
    _deps: { makeShip },
    _prevMissions: [],
    _scanTick: 0,
  };
  for (const s of SYSTEMS) game.progress[s.id] = { planets: {}, anomalies: {} };
  game.ship = makeShip(SHIPS[0]);
  // Mission checks call these as methods on the game object.
  game.surveyedIn = (id) => surveyedIn(game, id);
  game.surveyedAnomaly = (id) => surveyedAnomaly(game, id);
  loadSystem(game, 'helia');
  log(game, 'Expedition launched. Helia system charted.', 'info');
  log(game, 'Scan 3 planets to open the Veskar gate.', 'info');
  refreshDerived(game);
  return game;
}

// ---- system loading: progress survives jumps, worlds rebuild fresh ----
export function loadSystem(game, id) {
  const def = systemDef(id);
  const seed = game.seed + SYSTEMS.findIndex((s) => s.id === id) * 7919;
  const world = buildSystem(def, seed);
  const prog = game.progress[id];
  for (const p of world.planets) {
    if (prog.planets[p.id]) { p.surveyed = true; p.scan = 1; }
  }
  for (const a of world.anomalies) {
    if (prog.anomalies[a.id]) { a.found = true; a.scan = 1; }
  }
  game.world = world;
  game.systemIndex = SYSTEMS.findIndex((s) => s.id === id);
  game.visited.add(id);
  game.gateOpen = nextSystem(game) !== null;
}

export function nextSystem(game) {
  const next = SYSTEMS[game.systemIndex + 1];
  if (!next) return null;
  return game.surveyedTotal >= next.unlock ? next : null;
}

function saveProgress(game) {
  const prog = game.progress[game.world.def.id];
  for (const p of game.world.planets) if (p.surveyed) prog.planets[p.id] = true;
  for (const a of game.world.anomalies) if (a.found) prog.anomalies[a.id] = true;
}

export function surveyedIn(game, sysId) {
  return Object.keys(game.progress[sysId].planets).length;
}

export function surveyedAnomaly(game, id) {
  return Object.values(game.progress).some((p) => p.anomalies[id]);
}

// Recompute everything the missions and the HUD derive from state.
export function refreshDerived(game) {
  game.surveyedTotal = SYSTEMS.reduce((n, s) => n + surveyedIn(game, s.id), 0);
  game.anomaliesFound = SYSTEMS.reduce((n, s) => n + Object.keys(game.progress[s.id].anomalies).length, 0);
  game.missionList = missionStatus(game);
  game.currentMission = currentMission(game);
  game.missionsDoneCount = game.missionList.filter((m) => m.done).length;
  game.systemsPreview = SYSTEMS.map((s) => ({
    name: s.name,
    sub: s.sub,
    planets: s.planets.length,
    anomalies: s.anomalies.length,
    unlock: s.unlock,
    locked: game.surveyedTotal < s.unlock && s.id !== 'helia',
  }));
  game.gateOpen = nextSystem(game) !== null;
}

export function log(game, text, kind) {
  game.log.push({ text, kind: kind || 'info', t: game.elapsed });
  if (game.log.length > 40) game.log.shift();
}

export function showBanner(game, title, sub, color) {
  game.banner = { title, sub: sub || '', color: color || '#5eff9d' };
  game.bannerT = 3.2;
}

// ---- per-frame update ----
export function update(game, input, dt) {
  game.titleT += dt;
  if (input.pressed.has('KeyM')) {
    const muted = game.audio.toggleMute();
    log(game, muted ? 'Audio muted.' : 'Audio on.', 'info');
  }
  if (game.screen === 'title') {
    if (input.pressed.has('Enter')) {
      game.screen = 'briefing';
      game.audio.unlock();
    }
    return;
  }
  if (game.screen === 'briefing') {
    if (input.pressed.has('Enter')) {
      game.screen = 'fly';
      log(game, 'SS Kestrel away. Good hunting, Surveyor.', 'info');
    }
    return;
  }
  if (game.screen === 'complete') {
    if (input.pressed.has('KeyR')) restart(game);
    return;
  }
  if (game.screen === 'station') {
    updateStation(game, input);
    return;
  }
  // ---- flying ----
  if (input.pressed.has('KeyP')) {
    game.paused = !game.paused;
    log(game, game.paused ? 'Paused.' : 'Resumed.', 'info');
  }
  if (game.paused) return;
  if (input.pressed.has('KeyR')) { restart(game); return; }
  game.elapsed += dt;
  if (game.bannerT > 0) {
    game.bannerT -= dt;
    if (game.bannerT <= 0) game.banner = null;
  }
  stepWorld(game.world, dt);
  stepShip(game.ship, input.keys, dt);
  game.audio.setThrust(game.ship.thrusting, Math.hypot(game.ship.vx, game.ship.vy));
  if (starDanger(game.ship, game.world, dt)) {
    if (Math.floor(game.elapsed * 2) !== Math.floor((game.elapsed - dt) * 2)) {
      log(game, 'WARNING: solar flare zone — hull cooking!', 'warn');
    }
  }
  const hits = collideAsteroids(game.ship, game.world);
  if (hits > 0) {
    game.audio.hit();
    log(game, `Rock strike! Hull -${hits * TUNE.asteroidDamage}.`, 'warn');
  }
  // Trail for the drift visual.
  game.trail.push({ x: game.ship.x, y: game.ship.y });
  if (game.trail.length > 26) game.trail.shift();

  updateScan(game, input, dt);
  updatePrompts(game, input);
  updateScoop(game, input);

  // Docking.
  if (nearStation(game.ship, game.world) && input.pressed.has('KeyE')) {
    openStation(game);
    return;
  }
  // Jumping.
  if (nearGate(game.ship, game.world) && input.pressed.has('KeyJ')) {
    const next = nextSystem(game);
    if (next) jumpTo(game, next.id);
    else log(game, `Gate locked — survey ${nextSystemLockedNeed(game)} more worlds first.`, 'warn');
  }
  // Missions: compare this frame's fresh status against the last frame's,
  // and remember the fresh status — never a stale list — so a mission can
  // only complete once.
  const status = missionStatus(game);
  const fresh = status.filter((m) => m.done && !game._prevMissions.includes(m.id));
  for (const m of fresh) {
    const idx = MISSIONS.findIndex((x) => x.id === m.id);
    const reward = missionReward(idx);
    game.credits += reward;
    game.creditsEarned += reward;
    game.audio.mission();
    showBanner(game, 'MISSION COMPLETE', `${m.text}  ·  +${reward} cr`, '#ffd94a');
    log(game, `Mission complete: ${m.text} (+${reward} cr)`, 'discover');
  }
  game._prevMissions = status.filter((m) => m.done).map((m) => m.id);
  refreshDerived(game);

  // Ship lost: respawn at the station, poorer but alive.
  if (game.ship.hull <= 0) {
    const lost = Math.floor(game.credits / 2);
    game.credits -= lost;
    log(game, `SHIP LOST — recovered by Helia Station. Lost ${lost} cr.`, 'warn');
    showBanner(game, 'SHIP RECOVERED', `Helia Station towed you in. Lost ${lost} cr.`, '#ff7a6e');
    loadSystem(game, 'helia');
    game.ship = makeShip(game.ship.def);
    for (const uid of game.ownedUpgrades) {
      const u = UPGRADES.find((x) => x.id === uid);
      if (u) u.apply(game.ship);
    }
    game.ship.x = 0;
    game.ship.y = 340;
    game.ship.angle = -Math.PI / 2;
    game.screen = 'fly';
  }
  // Expedition complete.
  if (game.surveyedTotal >= 12 && game.screen === 'fly') {
    game.screen = 'complete';
    game.audio.discover();
  }
}

function nextSystemLockedNeed(game) {
  const next = SYSTEMS[game.systemIndex + 1];
  return next ? next.unlock - game.surveyedTotal : 0;
}

function jumpTo(game, id) {
  saveProgress(game);
  game.audio.jump();
  loadSystem(game, id);
  game.ship.x = game.world.gate.x;
  game.ship.y = game.world.gate.y + 120;
  game.ship.vx = 0;
  game.ship.vy = 0;
  game.ship.angle = Math.PI / 2;
  game.ship.fuel = Math.max(game.ship.fuel, game.ship.tankMax * 0.4);
  log(game, `Jumped to ${game.world.def.name}. New worlds to chart.`, 'discover');
  showBanner(game, `WELCOME TO ${game.world.def.name}`, game.world.def.sub, '#7ec8f2');
  refreshDerived(game);
}

function updateScan(game, input, dt) {
  const target = nearestTarget(game.ship, game.world);
  game.scanTarget = null;
  if (!target) return;
  const inRange = target.dist < game.ship.scanRange + 60;
  if (!inRange) return;
  game.scanTarget = target;
  const scanning = input.keys.has('KeyE');
  if (!scanning) return;
  const obj = target.obj;
  obj.scan = Math.min(1, obj.scan + game.ship.scanRate * dt);
  game._scanTick += dt;
  if (game._scanTick > 0.25) {
    game._scanTick = 0;
    game.audio.scanTick();
  }
  if (obj.scan >= 1) completeScan(game, target);
}

function completeScan(game, target) {
  const obj = target.obj;
  if (target.kind === 'planet') {
    if (obj.surveyed) return;
    obj.surveyed = true;
    saveProgress(game);
    const reward = TUNE.surveyReward;
    game.credits += reward;
    game.creditsEarned += reward;
    if (game.samples < game.ship.cargoMax) {
      game.samples += 1;
      game.samplesTotal += 1;
    }
    const line = seededPick(game.seed + obj.name.length * 31 + game.surveyedTotal, DISCOVERY_LINES[obj.kind] || DISCOVERY_LINES.barren);
    game.audio.discover();
    showBanner(game, `${obj.name.toUpperCase()} SURVEYED`, line, '#5eff9d');
    log(game, `${obj.name} surveyed (+${reward} cr, +1 sample). ${line}`, 'discover');
  } else {
    if (obj.found) return;
    obj.found = true;
    saveProgress(game);
    const isArtifact = obj.kind === 'artifact';
    const reward = isArtifact ? TUNE.artifactReward : TUNE.anomalyReward;
    game.credits += reward;
    game.creditsEarned += reward;
    const line = seededPick(game.seed + obj.name.length * 17, DISCOVERY_LINES[obj.kind] || DISCOVERY_LINES.signal);
    game.audio.discover();
    showBanner(game, isArtifact ? 'ARTIFACT FOUND' : 'ANOMALY FOUND', `${obj.name} — ${line}`, '#c9a0ff');
    log(game, `${obj.name} found (+${reward} cr). ${line}`, 'discover');
  }
  refreshDerived(game);
}

function updatePrompts(game, input) {
  const ship = game.ship;
  if (nearStation(ship, game.world)) {
    game.prompt = 'Press E to dock at Helia Station';
    return;
  }
  if (nearGate(ship, game.world)) {
    game.prompt = game.gateOpen ? 'Press J to jump to the next system' : `Gate locked — survey ${nextSystemLockedNeed(game)} more worlds`;
    return;
  }
  const t = nearestTarget(ship, game.world);
  if (t && t.dist < ship.scanRange + 60) {
    game.prompt = `Hold E to scan ${t.obj.name}`;
    return;
  }
  if (ship.fuel <= 0) {
    game.prompt = 'OUT OF FUEL — drift to the station or press R to restart';
    return;
  }
  game.prompt = '';
}

function updateScoop(game, input) {
  if (!game.ship.scoop || !input.pressed.has('KeyF')) return;
  for (const a of game.world.asteroids) {
    if (a.taken || !a.ore) continue;
    if (Math.hypot(game.ship.x - a.x, game.ship.y - a.y) < 90) {
      if (game.samples >= game.ship.cargoMax) {
        log(game, 'Cargo full — sell samples at the station.', 'warn');
        return;
      }
      a.taken = true;
      game.samples += 1;
      game.samplesTotal += 1;
      game.audio.coin();
      log(game, 'Ore scooped from the belt (+1 sample).', 'discover');
      return;
    }
  }
}

function openStation(game) {
  game.screen = 'station';
  game.audio.dock();
  game.shop = shopState(game);
  game.refuelCost = refuelCost(game);
  game.repairCost = repairCost(game);
  log(game, 'Docked at Helia Station.', 'info');
}

function updateStation(game, input) {
  if (input.pressed.has('KeyE') || input.pressed.has('Escape')) {
    game.screen = 'fly';
    game.prompt = '';
    return;
  }
  if (input.pressed.has('Digit1')) {
    if (refuel(game)) log(game, 'Tanks full. Fly safe.', 'info');
    else log(game, 'Cannot refuel — not enough credits.', 'warn');
  }
  if (input.pressed.has('Digit2')) {
    if (repair(game)) log(game, 'Hull patched.', 'info');
    else log(game, 'Cannot repair — not enough credits.', 'warn');
  }
  if (input.pressed.has('Digit3')) {
    const v = sellSamples(game);
    if (v > 0) log(game, `Sold samples for ${v} cr.`, 'discover');
    else log(game, 'No samples to sell.', 'warn');
  }
  // Mouse clicks on shop rows: upgrades start at y=320, ships at 390 + rows*30
  // (must match the layout drawStation paints in render.js).
  for (const c of input.clicks) {
    const upTop = 320;
    const upRows = game.shop.upgrades.length;
    const upIdx = Math.floor((c.y - upTop) / 30);
    if (c.x > 100 && c.x < 1180 && upIdx >= 0 && upIdx < upRows) {
      const u = game.shop.upgrades[upIdx];
      if (buyUpgrade(game, u.id)) {
        log(game, `Bought ${u.name} for ${u.cost} cr.`, 'discover');
        game.audio.coin();
      }
    }
    const shipTop = upTop + upRows * 30 + 70;
    const shIdx = Math.floor((c.y - shipTop) / 30);
    if (c.x > 100 && c.x < 1180 && shIdx >= 0 && shIdx < game.shop.ships.length) {
      const s = game.shop.ships[shIdx];
      if (buyShip(game, s.id)) {
        log(game, s.current ? `Now flying ${s.name}.` : `Bought ${s.name} for ${s.cost} cr.`, 'discover');
        game.audio.coin();
      }
    }
  }
  game.shop = shopState(game);
  game.refuelCost = refuelCost(game);
  game.repairCost = repairCost(game);
}

export function restart(game) {
  const audio = game.audio;
  const fresh = createGame(audio);
  Object.assign(game, fresh);
}

export function draw(game, ctx) {
  if (game.screen === 'title') drawTitle(ctx, game);
  else if (game.screen === 'briefing') drawBriefing(ctx, game);
  else if (game.screen === 'station') drawStation(ctx, game);
  else if (game.screen === 'complete') drawComplete(ctx, game);
  else {
    drawWorld(ctx, game);
    drawHUD(ctx, game);
    if (game.paused) {
      ctx.fillStyle = 'rgba(2, 5, 14, 0.6)';
      ctx.fillRect(0, 0, 1280, 800);
      ctx.fillStyle = '#ffd94a';
      ctx.font = 'bold 40px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', 640, 400);
      ctx.textAlign = 'left';
    }
  }
}
